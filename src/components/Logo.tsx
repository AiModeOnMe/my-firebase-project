import { ClipboardList } from 'lucide-react';

export function Logo() {
  return (
    <div className="flex items-center gap-2">
      <ClipboardList className="h-8 w-8 text-primary" />
      <h1 className="text-2xl font-bold tracking-tight text-primary-foreground sm:text-foreground">
        <span className="text-primary">DutyRoster</span> <span className="text-accent">Pro</span>
      </h1>
    </div>
  );
}
