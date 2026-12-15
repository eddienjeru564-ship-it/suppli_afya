import Link from "next/link";
import { requireAdmin } from "@/server/admin/auth";
import { notFound } from "next/navigation";
import { addNote, saveLead } from "@/app/admin/actions";
import { Section, StatusPill } from "@/components/admin/bits";
import { LeadFields } from "@/components/admin/LeadFields";
import { AdminField, StatefulForm, adminInput } from "@/components/admin/StatefulForm";
import { Card, longDate, prettyPhone } from "@/components/portal/ui";
import { lead } from "@/server/admin/data";

/** A stuck query fails fast instead of holding the request for minutes. */
export const maxDuration = 30;
export const metadata = { title: "Lead" };
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const NOTE_LABEL: Record<string, string> = { note: "Note", call: "Call", whatsapp: "WhatsApp", meeting: "Meeting", email: "Email" };

export default async function LeadPage(props: PageProps<"/admin/leads/[id]">) {
  // Layouts and pages render in parallel: each page checks the session before it reads anything.
  await requireAdmin();
  const { id } = await props.params;
  if (!UUID.test(id)) notFound();
  const l = await lead(id);
  if (!l) notFound();
  const wa = l.phone && /^254\d{9}$/.test(l.phone) ? `https://wa.me/${l.phone}` : null;
  return (
    <div className="grid grid-cols-1 gap-10">
      <div>
        <Link href="/admin/leads" className="inline-flex min-h-11 items-center text-[0.9rem] font-semibold text-forest">
          ← Leads
        </Link>
        <div className="mt-1 flex flex-wrap items-center gap-3">
          <h1 className="font-display text-[1.7rem] leading-tight text-ink sm:text-[2rem]">{l.name}</h1>
          <StatusPill status={l.stage} />
        </div>
        <p className="mt-1.5 text-ink-soft">
          {[l.business, l.location, l.source && `from ${l.source}`, `added ${longDate(l.created_at)}`].filter(Boolean).join(" · ")}
        </p>
        <div className="mt-4 flex flex-wrap gap-2">
          {wa && (
            <a href={wa} target="_blank" rel="noopener noreferrer" className="inline-flex h-11 items-center rounded-full bg-wa px-4 text-[0.9rem] font-semibold text-[#06331f]">
              WhatsApp {prettyPhone(l.phone)}
            </a>
          )}
          {l.workspace_id && (
            <Link href={`/admin/distributors/${l.workspace_id}`} className="inline-flex h-11 items-center rounded-full bg-forest px-4 text-[0.9rem] font-semibold text-cream">
              Signed up: open their account
            </Link>
          )}
        </div>
      </div>

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.2fr)]">
        <Section title="Log a conversation">
          <Card className="p-5 sm:p-6">
            <StatefulForm action={addNote} submit="Save" reset>
              <input type="hidden" name="lead_id" value={l.id} />
              <input type="hidden" name="contacted" value="1" />
              <div className="grid grid-cols-2 gap-3">
                <AdminField label="Kind">
                  <select name="kind" className={adminInput} defaultValue="whatsapp">
                    {Object.entries(NOTE_LABEL).map(([k, v]) => (
                      <option key={k} value={k}>
                        {v}
                      </option>
                    ))}
                  </select>
                </AdminField>
                <AdminField label="Follow up on">
                  <input type="date" name="follow_up_on" className={adminInput} />
                </AdminField>
              </div>
              <AdminField label="What happened">
                <textarea name="body" rows={4} className={adminInput} placeholder="Sells to about 40 regulars. Wants to see the demo with her upline." />
              </AdminField>
            </StatefulForm>
          </Card>
        </Section>
        <Section title="History">
          <Card className="overflow-hidden">
            {l.notes.length === 0 ? (
              <p className="p-5 text-[0.95rem] text-ink-soft">Nothing logged yet.</p>
            ) : (
              <ol className="divide-y divide-ink/10">
                {l.notes.map((n) => (
                  <li key={n.id} className="px-4 py-3.5 sm:px-5">
                    <div className="flex flex-wrap items-center gap-2 text-[0.78rem] text-ink-mute">
                      <span className="rounded-full bg-sand px-2 py-0.5 font-semibold text-ink-soft">{NOTE_LABEL[n.kind] ?? n.kind}</span>
                      <span>{new Date(n.created_at).toLocaleString("en-KE", { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit", timeZone: "Africa/Nairobi" })}</span>
                      <span>· {n.author}</span>
                    </div>
                    <p className="mt-1.5 whitespace-pre-wrap text-[0.95rem] leading-relaxed text-ink">{n.body}</p>
                  </li>
                ))}
              </ol>
            )}
          </Card>
        </Section>
      </div>

      <Section title="Details">
        <Card className="p-5 sm:p-6">
          <StatefulForm action={saveLead} submit="Save details">
            <LeadFields lead={l} />
          </StatefulForm>
        </Card>
      </Section>
    </div>
  );
}
