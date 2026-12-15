import { prettyPhone } from "@/components/portal/ui";
import { AdminField, adminInput } from "./StatefulForm";
import { LEAD_STAGES, type Lead } from "@/server/admin/data";

/** The lead form's fields, shared by "Add a lead" and a lead's own page. */
export function LeadFields({ lead }: { lead?: Lead }) {
  return (
    <>
      {lead && <input type="hidden" name="id" value={lead.id} />}
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        <AdminField label="Name">
          <input name="name" required defaultValue={lead?.name} className={adminInput} />
        </AdminField>
        <AdminField label="Phone or WhatsApp">
          <input name="phone" inputMode="tel" defaultValue={lead?.phone ? prettyPhone(lead.phone) : ""} placeholder="0712 345 678" className={adminInput} />
        </AdminField>
        <AdminField label="Email">
          <input name="email" type="email" defaultValue={lead?.email ?? ""} className={adminInput} />
        </AdminField>
        <AdminField label="Business">
          <input name="business" defaultValue={lead?.business ?? ""} className={adminInput} />
        </AdminField>
        <AdminField label="Location">
          <input name="location" defaultValue={lead?.location ?? ""} className={adminInput} />
        </AdminField>
        <AdminField label="Where they came from">
          <input name="source" defaultValue={lead?.source ?? ""} placeholder="Referral, WhatsApp group, event…" className={adminInput} />
        </AdminField>
        <AdminField label="Stage">
          <select name="stage" defaultValue={lead?.stage ?? "new"} className={adminInput}>
            {LEAD_STAGES.map((s) => (
              <option key={s.id} value={s.id}>
                {s.label}
              </option>
            ))}
          </select>
        </AdminField>
        <AdminField label="Next follow-up">
          <input type="date" name="follow_up_on" defaultValue={lead?.follow_up_on ?? ""} className={adminInput} />
        </AdminField>
      </div>
    </>
  );
}
