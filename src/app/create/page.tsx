import { RosterForm } from "@/components/RosterForm";

export default function CreateRosterPage() {
  return (
    <div className="container mx-auto px-4 py-8 max-w-4xl">
      <div className="mb-8 text-center">
        <h1 className="text-4xl font-bold tracking-tight text-primary">Create a New Duty Roster</h1>
        <p className="mt-2 text-lg text-muted-foreground">
          Fill in the details below to automatically generate exam duty assignments.
        </p>
      </div>
      <RosterForm />
    </div>
  );
}
