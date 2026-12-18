import { readFile } from "node:fs/promises";
import { join } from "node:path";
import type { NextRequest } from "next/server";
import sharp from "sharp";
import { getCharacter } from "../../../lib/ladder-characters";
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

  const character = getCharacter(
    request.nextUrl.searchParams.get("character") ?? "",
  );
  const image = character
    ? await sharp(
        join(publicDir, "ladder", "portraits", `${character.art}.webp`),
      )
        .resize(192, 192)
        .png()
        .toBuffer()
    : await readFile(join(publicDir, "logo192.png"));
  return new Response(new Uint8Array(image), { headers });
}
