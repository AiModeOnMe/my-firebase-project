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

export type Roster = {
  id: string;
  academicYear: string;
  semester: 'Odd' | 'Even';
  studentYear: string;
  examDates: string[];
  halls: ExamHall[];
  staff: StaffMember[];
  assignments: Assignment[];
  createdAt: Date;
};
