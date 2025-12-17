
'use server'

import { z } from 'zod'
import { redirect } from 'next/navigation'
import { revalidatePath } from 'next/cache'
import { db } from './firebase-admin'
import { addDoc, collection, getDocs, doc, getDoc, updateDoc, serverTimestamp } from 'firebase/firestore'
import { assignStaffToExamHalls, type StaffDetails, type HallDetails } from '@/ai/flows/assign-staff-to-exam-halls'
import type { Roster } from './types'
import { addDocumentNonBlocking, updateDocumentNonBlocking } from '@/firebase/non-blocking-updates'

// Helper function to parse staff schedule from text (handles multiple dates per staff)
// This is more robust to handle the schedule format.
const parseStaffCsv = (csvText: string): StaffDetails[] => {
    try {
        const lines = csvText.trim().split('\n');
        const header = lines[0].split(',').map(h => h.trim());
        const dateColumns = header.slice(3); // Assumes dates start from column 4

        const staffDetails: StaffDetails[] = [];
        // Skip header line
        for (let i = 1; i < lines.length; i++) {
            const line = lines[i];
            const values = line.split(',').map(s => s.trim());
            const sNo = values[0];
            const name = values[1];
            const dept = values[2];

            // A staff member can have multiple duty dates.
            // Create a separate entry for each duty date.
            for (let j = 0; j < dateColumns.length; j++) {
                const dutyDate = values[j + 3];
                if (dutyDate) {
                    staffDetails.push({ sNo, name, dept, dutyDate });
                }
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
  academicYear: z.string().regex(/^\d{4}-\d{2}$/),
  semester: z.enum(['Odd', 'Even']),
  studentYear: z.enum(['1', '2', '3', '4']),
  hallFile: z.instanceof(File).refine(file => file.size > 0),
  staffFile: z.instanceof(File).refine(file => file.size > 0),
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

  const { hallFile, staffFile, ...rosterData } = validatedFields.data;

  try {
    const hallFileText = await hallFile.text();
    const staffFileText = await staffFile.text();

    const hallDetails = parseHallCsv(hallFileText);
    const staffDetails = parseStaffCsv(staffFileText);

    if (hallDetails.length === 0 || staffDetails.length === 0) {
        return { message: "Failed to parse files or files are empty. Please check file formats."};
    }
    
    // Extract unique exam dates from the staff details
    const examinationDates = [...new Set(staffDetails.map(staff => staff.dutyDate))];
    if (examinationDates.length === 0) {
        return { message: "No duty dates found in the staff file." };
    }

    const assignments = await assignStaffToExamHalls({
        staffDetails,
        hallDetails,
        examinationDates,
    });
    
    const newRoster = {
        academicYear: rosterData.academicYear,
        semester: rosterData.semester,
        studentYear: rosterData.studentYear,
        examDates: examinationDates,
        halls: hallDetails,
        staff: staffDetails,
        assignments: assignments,
        createdAt: serverTimestamp(),
    };

    const docRef = await addDoc(collection(db, "rosters"), newRoster);

    revalidatePath('/');
    redirect(`/${docRef.id}`);

  } catch (error) {
    console.error("Error creating roster:", error);
    return {
      message: 'An unexpected error occurred. Could not create roster.',
    }
  }
}

export async function getRostersAction(): Promise<Roster[]> {
    try {
        const querySnapshot = await getDocs(collection(db, "rosters"));
        const rosters = querySnapshot.docs.map(doc => ({
            id: doc.id,
            ...doc.data()
        } as Roster));
        return rosters.sort((a, b) => b.academicYear.localeCompare(a.academicYear));
    } catch (error) {
        console.error("Error fetching rosters: ", error);
        return [];
    }
}

export async function getRosterAction(id: string): Promise<Roster | null> {
    try {
        const docRef = doc(db, "rosters", id);
        const docSnap = await getDoc(docRef);

        if (docSnap.exists()) {
            return { id: docSnap.id, ...docSnap.data() } as Roster;
        } else {
            return null;
        }
    } catch (error) {
        console.error("Error fetching roster: ", error);
        return null;
    }
}

export async function updateRosterAssignmentsAction(rosterId: string, assignments: Roster['assignments']) {
    try {
        const docRef = doc(db, "rosters", rosterId);
        await updateDoc(docRef, { assignments });
        revalidatePath(`/${rosterId}`);
        return { success: true, message: "Assignments updated successfully!" };
    } catch (error) {
        console.error("Error updating assignments:", error);
        return { success: false, message: "Failed to update assignments." };
    }
}
