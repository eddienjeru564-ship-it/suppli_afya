import { getAccount } from "@/server/auth";
import { customersCsv } from "@/server/export";

/**
 * The signed-in distributor's customer list as a spreadsheet file, from Settings.
 * Outside /portal so the app's offline copies never hold it.
 */
export async function GET() {
  const a = await getAccount();
  if (!a) return new Response("Sign in to download your customers", { status: 401 });
  const csv = await customersCsv(a.workspace.id);
  const date = new Date().toISOString().slice(0, 10);
  return new Response(csv, {
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": `attachment; filename="suppli-afya-customers-${date}.csv"`,
      "Cache-Control": "private, no-store",
      "X-Content-Type-Options": "nosniff",
    },
  });
}
