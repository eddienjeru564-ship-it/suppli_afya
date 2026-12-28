import { getAccount } from "@/server/auth";
import { cardFile, cardResponse, isCardSide } from "@/server/cards";

/**
 * The signed-in distributor's own designed card, one side. ?download=1 saves it as a file.
 * Outside /portal so the app's offline copies never hold a card file.
 */
export async function GET(req: Request, ctx: RouteContext<"/card-design/[side]">) {
  const { side } = await ctx.params;
  if (!isCardSide(side)) return new Response("Not found", { status: 404 });
  const a = await getAccount();
  if (!a) return new Response("Sign in to see your cards", { status: 401 });
  const file = await cardFile(a.workspace.id, side);
  if (!file) return new Response("Not found", { status: 404 });
  const download = new URL(req.url).searchParams.has("download");
  return cardResponse(file, `${a.workspace.slug ?? "suppli-afya"}-card-${side}`, download);
}
