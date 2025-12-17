import { getRostersAction } from "@/lib/actions";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import { Calendar, Users, Home as HomeIcon, PlusCircle } from "lucide-react";

export default async function Home() {
  const rosters = await getRostersAction();

  return (
    <div className="container mx-auto px-4 py-8">
      <div className="flex justify-between items-center mb-8">
        <h1 className="text-3xl font-bold tracking-tight">Duty Rosters</h1>
      </div>

      {rosters.length === 0 ? (
        <div className="text-center py-16 border-2 border-dashed rounded-lg">
          <h2 className="text-2xl font-semibold text-muted-foreground">No Rosters Found</h2>
          <p className="text-muted-foreground mt-2 mb-6">Get started by creating a new duty roster.</p>
          <Button asChild>
            <Link href="/create">
              <PlusCircle className="mr-2 h-4 w-4" />
              Create New Roster
            </Link>
          </Button>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {rosters.map((roster) => (
            <Link href={`/${roster.id}`} key={roster.id}>
              <Card className="hover:shadow-lg hover:border-primary/50 transition-all duration-300 h-full flex flex-col">
                <CardHeader>
                  <CardTitle className="text-primary">
                    {roster.academicYear}
                  </CardTitle>
                  <CardDescription>{roster.semester} Semester - Year {roster.studentYear}</CardDescription>
                </CardHeader>
                <CardContent className="flex-grow flex flex-col justify-end gap-4">
                  <div className="space-y-2 text-sm text-muted-foreground">
                    <div className="flex items-center gap-2">
                       <Calendar className="h-4 w-4" />
                       <span>{roster.examDates.length} Exam Dates</span>
                    </div>
                     <div className="flex items-center gap-2">
                       <HomeIcon className="h-4 w-4" />
                       <span>{roster.halls.length} Halls</span>
                    </div>
                    <div className="flex items-center gap-2">
                       <Users className="h-4 w-4" />
                       <span>{roster.staff.length} Staff Members</span>
                    </div>
                  </div>
                </CardContent>
              </Card>
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}
