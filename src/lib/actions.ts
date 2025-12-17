
'use server'

import { z } from 'zod'
import { redirect } from 'next/navigation'
import { revalidatePath } from 'next/cache'
import { db } from './firebase-admin'
import { FieldValue } from 'firebase-admin/firestore'
import { assignStaffToExamHalls, type StaffDetails, type HallDetails } from '@/ai/flows/assign-staff-to-exam-halls'
import type { Roster, Assignment, Semester } from './types'

// Helper function to parse staff schedule from text (handles multiple dates per staff)
// This is more robust to handle the schedule format.
const parseStaffCsv = (csvText: string): StaffDetails[] => {
    try {
        const lines = csvText.trim().split('\n');
        const header = lines[0].split(',').map(h => h.trim());
        
        const staffDetails: StaffDetails[] = [];
        // Skip header line
        for (let i = 1; i < lines.length; i++) {
            const line = lines[i];
            const values = line.split(',').map(s => s.trim());
            const sNo = values[0];
            const name = values[1];
            const dept = values[2];
            const dutyDate = values[3]; // Assuming the date is in the 4th column

            if (sNo && name && dept && dutyDate) {
                 staffDetails.push({ sNo, name, dept, dutyDate });
            }
        }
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
  academicYear: z.string().regex(/^\d{4}-\d{2}$/, "Format must be YYYY-YY (e.g., 2025-26)"),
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
                const semesterData = semesterDoc.data() as Omit<Semester, 'id'>;
                rosters.push({
                    id: semesterDoc.id,
                    academicYear: yearData.year,
                    ...semesterData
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
        // This is tricky because we don't know the academic year ID from the semester ID alone.
        // We have to search for it. This is a weakness in the data model for this query pattern.
        const semestersSnapshot = await db.collectionGroup('semesters').where('__name__', '==', `semesters/${id}`).get();

        if (semestersSnapshot.empty) {
            // A more robust search if the above fails due to path complexity
             const allYearsSnapshot = await db.collection('academicYears').get();
             for (const yearDoc of allYearsSnapshot.docs) {
                const semesterDoc = await yearDoc.ref.collection('semesters').doc(id).get();
                if (semesterDoc.exists) {
                    const semesterData = semesterDoc.data() as Omit<Semester, 'id'>;
                    const yearData = yearDoc.data();
                    return {
                        id: semesterDoc.id,
                        academicYear: yearData.year,
                        ...semesterData
                    };
                }
             }
             return null; // Not found in any academic year
        }

        const semesterDoc = semestersSnapshot.docs[0];
        const semesterData = semesterDoc.data() as Omit<Semester, 'id'>;
        const academicYearRef = semesterDoc.ref.parent.parent;

        if (!academicYearRef) return null;

        const academicYearSnap = await academicYearRef.get();
        if (!academicYearSnap.exists) return null;

        const academicYearData = academicYearSnap.data();

        return { 
            id: semesterDoc.id, 
            academicYear: academicYearData!.year,
            ...semesterData
        };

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
