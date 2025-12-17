
export type StaffMember = {
  sNo: string;
  name: string;
  dept: string;
  dutyDate: string;
};

export type ExamHall = {
  hallName: string;
};

export type Assignment = {
  hallName: string;
  staffName: string;
};

export type Semester = {
  id: string;
  academicYearId: string;
  semester: 'Odd' | 'Even';
  studentYear: string;
  examDates: string[];
  halls: ExamHall[];
  staff: StaffMember[];
  assignments: Assignment[];
  createdAt: Date;
}

export type Roster = Omit<Semester, 'academicYearId'> & {
  academicYear: string;
};
