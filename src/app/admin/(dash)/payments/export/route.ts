import { getAdmin } from "@/server/admin/auth";
import { paymentList } from "@/server/admin/data";

const day = (v: string | null) => (v && /^\d{4}-\d{2}-\d{2}$/.test(v) ? v : undefined);
/** Quotes a CSV cell, and stops a spreadsheet reading a leading =, +, - or @ as a formula. */
const cell = (v: unknown) => {
  let s = v === null || v === undefined ? "" : String(v);
  if (/^[=+\-@]/.test(s)) s = `'${s}`;
  return `"${s.replace(/"/g, '""')}"`;
};

/** The payments in view, for the accountant or a spreadsheet. */
export async function GET(req: Request) {
  if (!(await getAdmin())) return new Response("Sign in first.", { status: 401 });
  const sp = new URL(req.url).searchParams;
  const status = ["succeeded", "pending", "failed"].includes(sp.get("status") ?? "") ? sp.get("status")! : undefined;
  const rows = await paymentList({ status, from: day(sp.get("from")), to: day(sp.get("to")) });
  const head = ["Date", "Distributor", "Business", "Email", "Amount (KES)", "Method", "Provider", "Status", "Receipt", "Phone", "Recorded by", "Failure reason", "Payment ID"];
  const lines = rows.map((p) =>
    [
      new Date(p.created_at).toISOString(),
      p.owner_name,
      p.business_name,
      p.email,
      p.amount,
      p.method,
      p.provider,
      p.status,
      p.receipt,
      p.phone,
      p.recorded_by,
      p.failure_reason,
      p.id,
    ]
      .map(cell)
      .join(","),
  );
  const csv = [head.map(cell).join(","), ...lines].join("\r\n");
  return new Response(`﻿${csv}`, {
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": `attachment; filename="suppli-afya-payments-${new Date().toISOString().slice(0, 10)}.csv"`,
      "Cache-Control": "no-store",
    },
  });
}
