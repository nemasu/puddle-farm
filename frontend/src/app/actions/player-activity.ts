"use server";

import type { Pagination } from "../../lib/pagination";
import { type PlayerActivity, parsePlayerRoute } from "../../lib/player";
import { getPlayer, getPlayerActivity } from "../../lib/server/player";
import { findCharData } from "../../utils/playerUtils";

export async function loadPlayerActivity(
  id: bigint,
  character: string,
  page: Pagination,
): Promise<PlayerActivity | null> {
  if (typeof id !== "bigint" || typeof character !== "string" || !page)
    return null;
  const route = parsePlayerRoute(id.toString(), [
    character,
    String(page.count),
    String(page.offset),
  ]);
  if (!route) return null;
  const player = await getPlayer(id);
  const selected = findCharData(player.ratings, character);
  if (!selected) return null;
  return getPlayerActivity(id, selected, route.pagination);
}
