import "server-only";

import { cache } from "react";
import type {
  MatchupResponse,
  PlayerGamesResponse,
  PlayerResponse,
  PlayerResponsePlayer,
  RatingsResponse,
} from "../../interfaces/API";
import type { Matchups } from "../../interfaces/PlayerMatchups";
import type { Pagination } from "../pagination";
import {
  buildPlayerActivity,
  buildPlayerHistory,
  historyRequest,
  normalizePlayer,
} from "../player";
import { fetchApi, readApiResponse, readJson } from "./api";

export const getPlayer = cache(async (id: bigint) =>
  normalizePlayer(await readJson<PlayerResponse>(`/player/${id}`)),
);

export async function getPlayerHistory(
  player: PlayerResponse,
  character: string,
  pagination: Pagination,
) {
  const request = historyRequest(pagination);
  const data = await readJson<PlayerGamesResponse>(
    `/player/${player.id}/${encodeURIComponent(character)}/history?count=${request.count}&offset=${request.offset}`,
  );
  return buildPlayerHistory(data, player, character, pagination);
}

export async function optionalJson<T>(path: string): Promise<T | null> {
  try {
    return await readJson<T>(path);
  } catch {
    return null;
  }
}

export async function getPlayerComment(id: bigint): Promise<string | null> {
  try {
    const response = await readApiResponse(`/comment/${id}`);
    return response.ok ? response.body : null;
  } catch {
    return null;
  }
}

export async function readPlayerAvatar(id: bigint) {
  try {
    const response = await fetchApi(`/avatar/${id}`);
    if (!response.ok || response.headers.get("content-type") !== "image/png")
      return null;
    const image = await response.arrayBuffer();
    return image.byteLength ? image : null;
  } catch {
    return null;
  }
}

export const getPlayerAvatar = cache(async (id: bigint) => {
  const image = await readPlayerAvatar(id);
  return image
    ? `data:image/png;base64,${Buffer.from(image).toString("base64")}`
    : null;
});

export async function getPlayerChartData(
  id: bigint,
  character: string,
  games: number,
) {
  return optionalJson<RatingsResponse[]>(
    `/ratings/${id}/${encodeURIComponent(character)}/${Math.min(100, games)}`,
  );
}

export const getPlayerMatchupData = cache(
  async (id: bigint, character: string) => {
    const [personal, global] = await Promise.all([
      optionalJson<Matchups>(
        `/matchups/${id}/${encodeURIComponent(character)}/12`,
      ),
      optionalJson<MatchupResponse>("/matchups"),
    ]);
    return {
      personal,
      global:
        global?.data_all.find((entry) => entry.char_short === character)
          ?.matchups ?? null,
    };
  },
);

export async function getPlayerActivity(
  id: bigint,
  selected: PlayerResponsePlayer,
  pagination: Pagination,
) {
  const { count, offset } = historyRequest(pagination);
  // One extra match tells us whether there is another page.
  const data = await optionalJson<PlayerGamesResponse>(
    `/player/${id}/${encodeURIComponent(selected.char_short)}/history?count=${count + 1}&offset=${offset}`,
  );
  return data ? buildPlayerActivity(data, selected.rating, pagination) : null;
}
