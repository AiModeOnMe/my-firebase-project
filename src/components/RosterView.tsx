"use client";

import type { Roster, Assignment } from "@/lib/types";
import { useState } from "react";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Button } from "@/components/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Badge } from "./ui/badge";
import { Calendar, Edit, Save, Users, X, HomeIcon, UserCheck, School } from "lucide-react";
import { updateRosterAssignmentsAction } from "@/lib/actions";
import { useToast } from "@/hooks/use-toast";
import { Loader2 } from "lucide-react";

type RosterViewProps = {
  initialRoster: Roster;
};

export function RosterView({ initialRoster }: RosterViewProps) {
  const [roster, setRoster] = useState(initialRoster);
  const [isEditing, setIsEditing] = useState(false);
  const [assignments, setAssignments] = useState<Assignment[]>(initialRoster.assignments);
  const [isSaving, setIsSaving] = useState(false);
  const { toast } = useToast();

  const handleAssignmentChange = (hallName: string, staffName: string) => {
    setAssignments(currentAssignments =>
      currentAssignments.map(a => (a.hallName === hallName ? { ...a, staffName } : a))
    );
  };

  const handleSaveChanges = async () => {
    setIsSaving(true);
    const result = await updateRosterAssignmentsAction(roster.id, assignments);
    if (result.success) {
      setRoster(prev => ({ ...prev, assignments }));
      setIsEditing(false);
      toast({
        title: "Success",
        description: result.message,
      });
    } else {
      toast({
        variant: "destructive",
        title: "Error",
        description: result.message,
      });
    }
    setIsSaving(false);
  };

  const handleCancel = () => {
    setAssignments(roster.assignments);
    setIsEditing(false);
  };

  const getAvailableStaffForDate = (dutyDate: string) => {
    return roster.staff.filter(s => s.dutyDate === dutyDate);
  };
  
  const findDateForHall = (hallName: string) => {
    const originalAssignment = initialRoster.assignments.find(a => a.hallName === hallName);
    if (!originalAssignment) return null;
    const staffMember = initialRoster.staff.find(s => s.name === originalAssignment.staffName);
    return staffMember?.dutyDate || null;
  }

  return (
    <div className="container mx-auto px-4 py-8">
      <Card className="mb-8 bg-card/80 backdrop-blur-sm">
        <CardHeader>
          <div className="flex justify-between items-start">
            <div>
                <CardTitle className="text-3xl font-bold text-primary">{roster.academicYear}</CardTitle>
                <CardDescription className="text-lg">{roster.semester} Semester - Year {roster.studentYear}</CardDescription>
            </div>
            {!isEditing ? (
                <Button variant="outline" onClick={() => setIsEditing(true)}><Edit className="mr-2 h-4 w-4"/> Edit Assignments</Button>
            ) : (
                <div className="flex gap-2">
                    <Button variant="outline" onClick={handleCancel} disabled={isSaving}><X className="mr-2 h-4 w-4"/> Cancel</Button>
                    <Button onClick={handleSaveChanges} disabled={isSaving} className="bg-accent hover:bg-accent/90">
                        {isSaving ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <Save className="mr-2 h-4 w-4" />}
                        Save Changes
                    </Button>
                </div>
            )}
          </div>
        </CardHeader>
        <CardContent>
            <div className="flex flex-wrap gap-4 text-sm">
                <Badge variant="secondary" className="flex items-center gap-2 py-1 px-3">
                    <School className="h-4 w-4"/> {roster.halls.length} Halls
                </Badge>
                <Badge variant="secondary" className="flex items-center gap-2 py-1 px-3">
                    <Users className="h-4 w-4"/> {roster.staff.length} Staff
                </Badge>
                <Badge variant="secondary" className="flex items-center gap-2 py-1 px-3">
                    <UserCheck className="h-4 w-4"/> {roster.assignments.length} Assignments
                </Badge>
            </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Staff Assignments</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="border rounded-lg overflow-hidden">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead className="w-[40%]"><HomeIcon className="inline-block mr-2 h-4 w-4"/>Exam Hall</TableHead>
                  <TableHead className="w-[20%]"><Calendar className="inline-block mr-2 h-4 w-4"/>Duty Date</TableHead>
                  <TableHead className="w-[40%]"><Users className="inline-block mr-2 h-4 w-4"/>Assigned Staff</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {assignments.map(assignment => {
                  const dutyDate = findDateForHall(assignment.hallName);
                  return (
                    <TableRow key={assignment.hallName}>
                      <TableCell className="font-medium">{assignment.hallName}</TableCell>
                      <TableCell>{dutyDate || 'N/A'}</TableCell>
                      <TableCell>
                        {isEditing && dutyDate ? (
                          <Select
                            value={assignment.staffName}
                            onValueChange={(newStaffName) => handleAssignmentChange(assignment.hallName, newStaffName)}
                          >
                            <SelectTrigger>
                              <SelectValue placeholder="Select staff" />
                            </SelectTrigger>
                            <SelectContent>
                              {getAvailableStaffForDate(dutyDate).map(staff => (
                                <SelectItem key={staff.sNo} value={staff.name}>
                                  {staff.name} ({staff.dept})
                                </SelectItem>
                              ))}
                            </SelectContent>
                          </Select>
                        ) : (
                          assignment.staffName
                        )}
                      </TableCell>
                    </TableRow>
                  );
                })}
              </TableBody>
            </Table>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
