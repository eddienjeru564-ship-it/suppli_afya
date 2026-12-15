import Link from "next/link";
import { saveLead } from "@/app/admin/actions";
import { LeadFields } from "@/components/admin/LeadFields";
import { StatefulForm } from "@/components/admin/StatefulForm";
import { Card, PageHeader } from "@/components/portal/ui";

export const metadata = { title: "Add a lead" };

export default function NewLead() {
  return (
    <div>
      <Link href="/admin/leads" className="inline-flex min-h-11 items-center text-[0.9rem] font-semibold text-forest">
        ← Leads
      </Link>
      <PageHeader title="Add a lead" />
      <Card className="max-w-3xl p-5 sm:p-6">
        <StatefulForm action={saveLead} submit="Add lead">
          <LeadFields />
        </StatefulForm>
      </Card>
    </div>
  );
}
