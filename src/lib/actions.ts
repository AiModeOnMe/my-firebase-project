
'use server'

import { z } from 'zod'
import { redirect } from 'next/navigation'
import { revalidatePath } from 'next/cache'
import { db } from './firebase-admin'
import { FieldValue, Timestamp } from 'firebase-admin/firestore'
import { assignStaffToExamHalls, type StaffDetails, type HallDetails } from '@/ai/flows/assign-staff-to-exam-halls'
import type { Roster, Assignment, Semester, StaffMember } from './types'

// Helper function to parse staff schedule from text (handles multiple dates per staff)
const parseStaffCsv = (csvText: string): StaffDetails[] => {
    try {
        const lines = csvText.trim().split('\n').slice(1); // Skip header
        const staffMap = new Map<string, { sNo: string; name: string; dept: string; dutyDates: string[] }>();

        for (const line of lines) {
            const values = line.split(',').map(s => s.trim());
            if (values.length < 4) continue;

            const [sNo, name, dept, dutyDate] = values;

            if (staffMap.has(name)) {
                staffMap.get(name)!.dutyDates.push(dutyDate);
            } else {
                staffMap.set(name, { sNo, name, dept, dutyDates: [dutyDate] });
            }
        }
        
        const staffDetails: StaffDetails[] = [];
        staffMap.forEach(({ sNo, name, dept, dutyDates }) => {
            dutyDates.forEach(dutyDate => {
                 staffDetails.push({ sNo, name, dept, dutyDate });
            })
        });

        return staffDetails.filter(s => s.name && s.dutyDate);

    } catch (error) {
        console.error("Error parsing staff CSV:", error);
        return [];
    }
}


// Helper function to parse hall CSV
const parseHallCsv = (csvText: string): HallDetails[] => {
    try {
        const lines = csvText.trim().split('\n');
        // Skip header if it exists
        const start = lines[0].toLowerCase().includes('hall') ? 1 : 0;
        return lines.slice(start).map(line => ({
            hallName: line.trim()
        })).filter(h => h.hallName);
    } catch (error) {
        console.error("Error parsing hall CSV:", error);
        return [];
    }
}

const formSchema = z.object({
  academicYear: z.string().regex(/^\d{4}-\d{4}$/, "Format must be YYYY-YYYY (e.g., 2025-2026)"),
  semester: z.enum(['Odd', 'Even']),
  studentYear: z.enum(['1', '2', '3', '4']),
  hallFile: z.instanceof(File).refine(file => file.size > 0, "Hall details file is required."),
  staffFile: z.instanceof(File).refine(file => file.size > 0, "Staff details file is required."),
});


export async function createRosterAction(prevState: any, formData: FormData) {
  const validatedFields = formSchema.safeParse({
    academicYear: formData.get('academicYear'),
    semester: formData.get('semester'),
    studentYear: formData.get('studentYear'),
    hallFile: formData.get('hallFile'),
    staffFile: formData.get('staffFile'),
  });

  if (!validatedFields.success) {
    console.error(validatedFields.error.flatten().fieldErrors);
    return {
      message: 'Invalid form data. Please check your inputs.',
    }
  }

  const { hallFile, staffFile, academicYear, ...semesterData } = validatedFields.data;

  try {
    const hallFileText = await hallFile.text();
    const staffFileText = await staffFile.text();

    const hallDetails = parseHallCsv(hallFileText);
    const staffDetails = parseStaffCsv(staffFileText);

    if (hallDetails.length === 0 || staffDetails.length === 0) {
        return { message: "Failed to parse files or files are empty. Please check file formats."};
    }
    
    const examinationDates = [...new Set(staffDetails.map(staff => staff.dutyDate))].filter(Boolean);
    if (examinationDates.length === 0) {
        return { message: "No valid duty dates found in the staff file." };
    }

    const assignments = await assignStaffToExamHalls({
        staffDetails,
        hallDetails,
        examinationDates,
    });
    
    // Find or create AcademicYear document
    const academicYearQuery = await db.collection('academicYears').where('year', '==', academicYear).limit(1).get();
    let academicYearRef;

    if (academicYearQuery.empty) {
        academicYearRef = await db.collection('academicYears').add({
            year: academicYear,
            semesters: [], // Will be updated later if needed
            createdAt: FieldValue.serverTimestamp(),
        });
    } else {
        academicYearRef = academicYearQuery.docs[0].ref;
    }
    
    const newSemester = {
        academicYearId: academicYearRef.id,
        ...semesterData,
        studentYear: String(semesterData.studentYear),
        examDates: examinationDates,
        halls: hallDetails,
        staff: staffDetails,
        assignments: assignments,
        createdAt: FieldValue.serverTimestamp(),
    };

    const semesterRef = await academicYearRef.collection('semesters').add(newSemester);
    
    await academicYearRef.update({
        semesters: FieldValue.arrayUnion(semesterRef.id)
    });


    revalidatePath('/');
    redirect(`/${semesterRef.id}`);

  } catch (error) {
    console.error("Error creating roster:", error);
    return {
      message: 'An unexpected error occurred. Could not create roster.',
    }
  }
}

export async function getRostersAction(): Promise<Roster[]> {
    try {
        const academicYearsSnapshot = await db.collection("academicYears").orderBy("year", "desc").get();
        const rosters: Roster[] = [];

        for (const yearDoc of academicYearsSnapshot.docs) {
            const yearData = yearDoc.data();
            const semestersSnapshot = await yearDoc.ref.collection('semesters').get();

            semestersSnapshot.forEach(semesterDoc => {
                const semesterData = semesterDoc.data() as Omit<Semester, 'id' | 'createdAt'> & { createdAt: Timestamp };
                rosters.push({
                    id: semesterDoc.id,
                    academicYear: yearData.year,
                    ...semesterData,
                    createdAt: semesterData.createdAt.toDate(),
                });
            });
        }
        
        return rosters;
    } catch (error) {
        console.error("Error fetching rosters: ", error);
        return [];
    }
}

export async function getRosterAction(id: string): Promise<Roster | null> {
    try {
        const allYearsSnapshot = await db.collection('academicYears').get();
        for (const yearDoc of allYearsSnapshot.docs) {
           const semesterDoc = await yearDoc.ref.collection('semesters').doc(id).get();
           if (semesterDoc.exists) {
               const semesterData = semesterDoc.data() as Omit<Semester, 'id' | 'createdAt'> & { createdAt: Timestamp };
               const yearData = yearDoc.data();
               return {
                   id: semesterDoc.id,
                   academicYear: yearData.year,
                   ...semesterData,
                   createdAt: semesterData.createdAt.toDate(),
               };
           }
        }
        return null; // Not found in any academic year


    } catch (error) {
        console.error("Error fetching roster: ", error);
        return null;
    }
}

export async function updateRosterAssignmentsAction(rosterId: string, assignments: Assignment[]) {
    try {
        // To update an assignment, we first need to find which academic year it belongs to.
        const allYearsSnapshot = await db.collection('academicYears').get();
        let semesterRef: FirebaseFirestore.DocumentReference | null = null;

        for (const yearDoc of allYearsSnapshot.docs) {
            const semesterDoc = await yearDoc.ref.collection('semesters').doc(rosterId).get();
            if (semesterDoc.exists) {
                semesterRef = semesterDoc.ref;
                break;
            }
        }
        
        if (semesterRef) {
            await semesterRef.update({ assignments });
            revalidatePath(`/${rosterId}`);
            return { success: true, message: "Assignments updated successfully!" };
        } else {
             return { success: false, message: "Could not find the roster to update." };
        }
    } catch (error) {
        console.error("Error updating assignments:", error);
        return { success: false, message: "Failed to update assignments." };
    }
}
