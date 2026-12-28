import { revalidatePath } from "next/cache";
import { getAdmin } from "@/server/admin/auth";
import { db } from "@/server/db";
import { MAX_CARD_BYTES, cardFile, cardResponse, isCardSide, removeCard, saveCard, sniffCardType } from "@/server/cards";

/**
 * Staff upload, preview and remove a distributor's designed card (front or back).
 * A route rather than a form action because form actions stop at 1 MB and print files are bigger.
 */

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

async function workspace(id: string) {
  if (!UUID.test(id)) return null;
  const [w] = await (await db()).query<{ id: string; slug: string | null }>(`select id, slug from workspaces where id = $1`, [id]);
  return w ?? null;
}

export async function GET(req: Request, ctx: RouteContext<"/admin/card-design/[id]">) {
  if (!(await getAdmin())) return new Response("Not found", { status: 404 });
  const w = await workspace((await ctx.params).id);
  const side = new URL(req.url).searchParams.get("side");
  if (!w || !isCardSide(side)) return new Response("Not found", { status: 404 });
  const file = await cardFile(w.id, side);
  if (!file) return new Response("Not found", { status: 404 });
  return cardResponse(file, `${w.slug ?? "card"}-card-${side}`, new URL(req.url).searchParams.has("download"));
}

export async function POST(req: Request, ctx: RouteContext<"/admin/card-design/[id]">) {
  // Only from this site's own pages: the cookie is SameSite=Lax too, this makes it explicit.
  const origin = req.headers.get("origin");
  if (!origin || new URL(origin).host !== new URL(req.url).host) return new Response("Forbidden", { status: 403 });
  const admin = await getAdmin();
  if (!admin) return new Response("Not found", { status: 404 });
  const w = await workspace((await ctx.params).id);
  if (!w) return new Response("Not found", { status: 404 });

  const back = (result: string) =>
    new Response(null, { status: 303, headers: { Location: `/admin/distributors/${w.id}?cards=${result}#cards` } });

  let fd: FormData;
  try {
    fd = await req.formData();
  } catch {
    return back("too-big");
  }
  const side = fd.get("side");
  if (!isCardSide(side)) return back("error");

  if (fd.get("intent") === "remove") {
    await removeCard(w.id, side);
    revalidatePath("/portal", "layout");
    return back(`removed-${side}`);
  }

  const file = fd.get("file");
  if (!(file instanceof File) || file.size === 0) return back("no-file");
  if (file.size > MAX_CARD_BYTES) return back("too-big");
  const bytes = new Uint8Array(await file.arrayBuffer());
  const type = sniffCardType(bytes);
  if (!type) return back("wrong-type");
  await saveCard(w.id, side, bytes, type, admin.email);
  revalidatePath("/portal", "layout");
  return back(`saved-${side}`);
}
