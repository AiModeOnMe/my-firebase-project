'use server';

/**
 * @fileOverview Assigns staff to exam halls based on duty dates and availability, filtering duplicates using an LLM.
 *
 * - assignStaffToExamHalls - A function that handles the staff assignment process.
 * - AssignStaffToExamHallsInput - The input type for the assignStaffToExamHalls function.
 * - AssignStaffToExamHallsOutput - The return type for the assignStaffToExamHalls function.
 */

import {ai} from '@/ai/genkit';
import {z} from 'genkit';

const StaffDetailsSchema = z.object({
  sNo: z.string().describe('Serial number of the staff member.'),
  name: z.string().describe('Name of the staff member.'),
  dept: z.string().describe('Department of the staff member.'),
  dutyDate: z.string().describe('Duty date of the staff member (DD/MM/YYYY).'),
});

export type StaffDetails = z.infer<typeof StaffDetailsSchema>;

const HallDetailsSchema = z.object({
  hallName: z.string().describe('Name of the exam hall (e.g., CS115).'),
});

export type HallDetails = z.infer<typeof HallDetailsSchema>;

const AssignStaffToExamHallsInputSchema = z.object({
  staffDetails: z.array(StaffDetailsSchema).describe('Array of staff details.'),
  hallDetails: z.array(HallDetailsSchema).describe('Array of exam hall details.'),
  examinationDates: z.array(z.string()).describe('Array of examination dates (DD/MM/YYYY).'),
});

export type AssignStaffToExamHallsInput = z.infer<typeof AssignStaffToExamHallsInputSchema>;

const AssignmentSchema = z.object({
  hallName: z.string().describe('The name of the exam hall.'),
  staffName: z.string().describe('The name of the assigned staff member.'),
});

const AssignStaffToExamHallsOutputSchema = z.array(AssignmentSchema).describe('Array of staff assignments to exam halls.');

export type AssignStaffToExamHallsOutput = z.infer<typeof AssignStaffToExamHallsOutputSchema>;

export async function assignStaffToExamHalls(input: AssignStaffToExamHallsInput): Promise<AssignStaffToExamHallsOutput> {
  return assignStaffToExamHallsFlow(input);
}

const assignStaffToExamHallsPrompt = ai.definePrompt({
  name: 'assignStaffToExamHallsPrompt',
  input: {
    schema: AssignStaffToExamHallsInputSchema,
  },
  output: {
    schema: AssignStaffToExamHallsOutputSchema,
  },
  prompt: `Given the following staff details, hall details, and examination dates, assign staff to exam halls based on their duty date.

Ensure that staff are only assigned to halls on their specified duty date and that no staff member is assigned to multiple halls on the same date.

Staff Details:
{{#each staffDetails}}
- Name: {{name}}, Dept: {{dept}}, Duty Date: {{dutyDate}}
{{/each}}

Hall Details:
{{#each hallDetails}}
- Hall Name: {{hallName}}
{{/each}}

Examination Dates:
{{#each examinationDates}}
- {{this}}
{{/each}}

Output the assignments in the following format:
[{
  "hallName": "Hall Name",
  "staffName": "Staff Name"
}]

Only assign staff to halls if their duty date matches an examination date. Do not assign staff if their duty date does not match any of the examination dates.
Also, ensure there are no duplicate staff from being scheduled to multiple halls on the same date.
`,
});

const assignStaffToExamHallsFlow = ai.defineFlow(
  {
    name: 'assignStaffToExamHallsFlow',
    inputSchema: AssignStaffToExamHallsInputSchema,
    outputSchema: AssignStaffToExamHallsOutputSchema,
  },
  async input => {
    const {output} = await assignStaffToExamHallsPrompt(input);
    return output!;
  }
);
