import { getRosterAction } from "@/lib/actions";
import { notFound } from "next/navigation";
import { RosterView } from "@/components/RosterView";

type RosterPageProps = {
  params: {
    rosterId: string;
  };
};

export default async function RosterPage({ params }: RosterPageProps) {
  const roster = await getRosterAction(params.rosterId);

  if (!roster) {
    notFound();
  }

  return <RosterView initialRoster={roster} />;
}
