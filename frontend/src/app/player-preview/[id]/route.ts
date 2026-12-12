import { readFile } from "node:fs/promises";
import { join } from "node:path";
import type { NextRequest } from "next/server";
import sharp from "sharp";
import { getCharacterPortrait } from "../../../lib/character-portraits";
import { normalizePlayerId } from "../../../lib/player";
import { readPlayerAvatar } from "../../../lib/server/player";

const publicDir = join(process.cwd(), "public");

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> },
) {
  const id = normalizePlayerId((await params).id);
  if (id === null) return new Response(null, { status: 404 });

  const headers = { "Content-Type": "image/png", "Cache-Control": "no-store" };
  const avatar = await readPlayerAvatar(id);
  if (avatar) return new Response(avatar, { headers });

  const portrait = getCharacterPortrait(
    request.nextUrl.searchParams.get("character") ?? "",
  );
  const image = portrait
    ? await sharp(
        join(publicDir, "ladder", "characters", `${portrait.art}.webp`),
      )
        .extract({
          left: portrait.x,
          top: portrait.y,
          width: portrait.size,
          height: portrait.size,
        })
        .resize(192, 192)
        .png()
        .toBuffer()
    : await readFile(join(publicDir, "logo192.png"));
  return new Response(new Uint8Array(image), { headers });
}
