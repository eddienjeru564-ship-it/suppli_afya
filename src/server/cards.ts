import { db } from "./db";

/**
 * Designed business cards: the front and back the team makes for each distributor, uploaded
 * from /admin and downloaded from Settings. Files are checked by their first bytes, not by the
 * name or the type the browser claims, so only real images and PDFs are stored or served.
 */

export const CARD_SIDES = ["front", "back"] as const;
export type CardSide = (typeof CARD_SIDES)[number];
export const isCardSide = (v: unknown): v is CardSide => v === "front" || v === "back";

/** Vercel accepts request bodies up to 4.5 MB; one side is uploaded at a time. */
export const MAX_CARD_BYTES = 4 * 1024 * 1024;

const TYPES = [
  { type: "image/png", ext: "png", test: (b: Uint8Array) => b[0] === 0x89 && b[1] === 0x50 && b[2] === 0x4e && b[3] === 0x47 },
  { type: "image/jpeg", ext: "jpg", test: (b: Uint8Array) => b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff },
  {
    type: "image/webp",
    ext: "webp",
    test: (b: Uint8Array) => String.fromCharCode(...b.slice(0, 4)) === "RIFF" && String.fromCharCode(...b.slice(8, 12)) === "WEBP",
  },
  { type: "application/pdf", ext: "pdf", test: (b: Uint8Array) => String.fromCharCode(...b.slice(0, 5)) === "%PDF-" },
] as const;

/** The file's real type from its first bytes, or null if it isn't one we accept. */
export function sniffCardType(bytes: Uint8Array): string | null {
  return TYPES.find((t) => t.test(bytes))?.type ?? null;
}

export const extensionFor = (type: string) => TYPES.find((t) => t.type === type)?.ext ?? "bin";
export const isImage = (type: string) => type.startsWith("image/");

export interface CardInfo {
  side: CardSide;
  content_type: string;
  bytes: number;
  updated_at: Date;
}

/** What's been uploaded for a workspace, without the files themselves. */
export async function cardsFor(workspaceId: string): Promise<Partial<Record<CardSide, CardInfo>>> {
  const d = await db();
  const rows = await d.query<CardInfo>(
    `select side, content_type, bytes, updated_at from card_designs where workspace_id = $1`,
    [workspaceId],
  );
  return Object.fromEntries(rows.map((r) => [r.side, r]));
}

export async function cardFile(workspaceId: string, side: CardSide) {
  const d = await db();
  const [row] = await d.query<{ content: Uint8Array; content_type: string; updated_at: Date }>(
    `select content, content_type, updated_at from card_designs where workspace_id = $1 and side = $2`,
    [workspaceId, side],
  );
  return row ?? null;
}

export async function saveCard(workspaceId: string, side: CardSide, content: Uint8Array, contentType: string, by: string) {
  const d = await db();
  await d.query(
    `insert into card_designs (workspace_id, side, content, content_type, bytes, updated_by)
     values ($1, $2, $3::bytea, $4, $5, $6)
     on conflict (workspace_id, side) do update
       set content = excluded.content, content_type = excluded.content_type, bytes = excluded.bytes,
           updated_at = now(), updated_by = excluded.updated_by`,
    [workspaceId, side, Buffer.from(content), contentType, content.byteLength, by],
  );
}

export async function removeCard(workspaceId: string, side: CardSide) {
  const d = await db();
  await d.query(`delete from card_designs where workspace_id = $1 and side = $2`, [workspaceId, side]);
}

/** The response for a card file: inline to show it, or as a download with a clear file name. */
export function cardResponse(file: { content: Uint8Array; content_type: string; updated_at: Date }, name: string, download: boolean) {
  const filename = `${name}.${extensionFor(file.content_type)}`;
  return new Response(Buffer.from(file.content), {
    headers: {
      "Content-Type": file.content_type,
      "Content-Length": String(file.content.byteLength),
      "Content-Disposition": `${download ? "attachment" : "inline"}; filename="${filename}"`,
      // Only the signed-in owner (or staff) may see it; the address carries the version, so
      // the browser can keep it until a new design is uploaded.
      "Cache-Control": "private, max-age=31536000, immutable",
      "X-Content-Type-Options": "nosniff",
      // A PDF opened in the browser can't run anything or reach other pages.
      "Content-Security-Policy": "default-src 'none'; img-src 'self'; style-src 'unsafe-inline'; sandbox",
    },
  });
}
