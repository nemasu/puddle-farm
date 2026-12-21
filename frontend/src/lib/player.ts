import type {
  PlayerGamesResponse,
  PlayerResponse,
  PlayerSet,
} from "../interfaces/API";
import { groupMatches } from "../utils/player";
import { type Pagination, parsePagination } from "./pagination";

export type PlayerView = "overview" | "history" | "matchups" | "rating";

export function ladderPlayerHref(
  id: bigint,
  character: string,
  {
    view = "overview",
    fullProfile = false,
    page,
  }: {
    view?: PlayerView;
    fullProfile?: boolean;
    page?: number;
  } = {},
) {
  const query = new URLSearchParams();
  if (view !== "overview") query.set("view", view);
  if (page !== undefined) query.set("page", String(page));
  if (fullProfile) query.set("profile", "full");
  return `/player/${id}/${encodeURIComponent(character)}${query.size ? `?${query}` : ""}`;
}

export function parsePlayerRoute(rawId: string, segments: string[] = []) {
  const id = normalizePlayerId(rawId);
  const pagination = parsePagination(segments.slice(1));
  if (
    id === null ||
    segments.length > 3 ||
    !pagination ||
    !Number.isSafeInteger(pagination.count + 2)
  )
    return null;
  return { id, character: segments[0], pagination };
}

export function normalizePlayerId(value: string): bigint | null {
  let id: bigint;
  if (/^\d{1,19}$/.test(value)) id = BigInt(value);
  else if (/^(?:0x)?[0-9a-f]{1,16}$/i.test(value))
    id = BigInt(`0x${value.replace(/^0x/i, "")}`);
  else return null;
  return id <= 9223372036854775807n ? id : null;
}

export function normalizePlayer(player: PlayerResponse): PlayerResponse {
  return {
    ...player,
    ratings: player.ratings.map((rating) => ({
      ...rating,
      rating: Number(Number(rating.rating).toFixed(2)),
    })),
  };
}

export function historyRequest({ count, offset }: Pagination): Pagination {
  return offset > 0
    ? { count: count + 1, offset: offset - 1 }
    : { count, offset };
}

export function buildPlayerHistory(
  data: PlayerGamesResponse,
  player: PlayerResponse,
  character: string,
  pagination: Pagination,
) {
  const overlap = pagination.offset > 0 ? 1 : 0;
  // groupMatches mutates its input; never mutate a cached/previous response.
  const matches = data.history.map((match) => ({
    ...match,
  }));
  return {
    groups:
      matches.length > overlap
        ? groupMatches(matches, player, character, overlap > 0)
        : [],
    tags: data.tags,
    showNext: matches.length - overlap >= pagination.count,
  };
}

export type PlayerActivityMatch = PlayerSet & { ratingChange: number | null };

export function seriesControlType(
  matches: readonly PlayerSet[],
  side: "own_control_type" | "opponent_control_type",
) {
  const control = matches[0]?.[side];
  return (control === 0 || control === 1) &&
    matches.every((match) => match[side] === control)
    ? control
    : null;
}

export type PlayerActivity = {
  matches: PlayerActivityMatch[];
  tags: PlayerGamesResponse["tags"];
  hasMore: boolean;
  nextOffset: number;
  now: number;
};

export function buildPlayerActivity(
  data: PlayerGamesResponse,
  currentRating: number,
  pagination: Pagination,
): PlayerActivity {
  const overlap = pagination.offset > 0 ? 1 : 0;
  const limit = pagination.count + overlap;
  let newerRating = overlap ? data.history[0]?.own_rating_value : currentRating;
  const matches: PlayerActivityMatch[] = [];
  for (const match of data.history.slice(overlap, limit)) {
    const ratingChange =
      match.own_rating_value && newerRating
        ? Number((newerRating - match.own_rating_value).toFixed(2))
        : null;
    if (match.own_rating_value) newerRating = match.own_rating_value;
    matches.push({ ...match, ratingChange });
  }
  return {
    matches,
    tags: data.tags,
    hasMore: data.history.length > limit,
    nextOffset: pagination.offset + matches.length,
    now: Date.now(),
  };
}

export function appendActivity(
  current: PlayerActivity,
  next: PlayerActivity,
): PlayerActivity {
  // New games can shift the page boundary between requests.
  const key = (match: PlayerSet) =>
    `${match.timestamp}-${match.opponent_id}-${match.opponent_character_short}`;
  const seen = new Set(current.matches.map(key));
  const added = next.matches.filter((match) => !seen.has(key(match)));
  const firstRated = added.findIndex((match) => match.own_rating_value);
  if (firstRated >= 0 && added[firstRated].ratingChange === null) {
    const previous = current.matches.findLast(
      (match) => match.own_rating_value,
    );
    if (previous) {
      const match = added[firstRated];
      added[firstRated] = {
        ...match,
        ratingChange: Number(
          (previous.own_rating_value - match.own_rating_value).toFixed(2),
        ),
      };
    }
  }
  return {
    ...next,
    matches: current.matches.concat(added),
    tags: { ...current.tags, ...next.tags },
  };
}

export function activityRatings(matches: PlayerActivityMatch[]) {
  const ratings = matches.map((match) => match.own_rating_value).reverse();
  const newest = matches[0];
  if (newest && newest.ratingChange !== null)
    ratings.push(newest.own_rating_value + newest.ratingChange);

  // RP and DR use different scales. Joining them would draw a drop at promotion.
  return {
    preVanq: ratings.filter((rating) => rating > 0 && rating <= 10000000),
    vanq: ratings.filter((rating) => rating > 10000000),
  };
}

export function groupActivityMatches(matches: PlayerActivityMatch[]) {
  const groups: {
    matches: PlayerActivityMatch[];
    wins: number;
    losses: number;
    ratingChange: number | null;
  }[] = [];
  for (const match of matches) {
    let group = groups.at(-1);
    if (
      !group ||
      group.matches[0].opponent_id !== match.opponent_id ||
      group.matches[0].opponent_character_short !==
        match.opponent_character_short
    ) {
      group = { matches: [], wins: 0, losses: 0, ratingChange: null };
      groups.push(group);
    }
    group.matches.push(match);
    if (match.result_win) group.wins++;
    else group.losses++;
    if (match.ratingChange !== null) {
      group.ratingChange = Number(
        ((group.ratingChange ?? 0) + match.ratingChange).toFixed(2),
      );
    }
  }
  return groups;
}

export function summarizeMatches(matches: PlayerSet[]) {
  const opponents = new Map<
    string,
    { character: string; short: string; wins: number; games: number }
  >();
  for (const match of matches) {
    const short = match.opponent_character_short;
    const row = opponents.get(short) ?? {
      character: match.opponent_character,
      short,
      wins: 0,
      games: 0,
    };
    row.games++;
    if (match.result_win) row.wins++;
    opponents.set(short, row);
  }
  return [...opponents.values()].sort(
    (a, b) =>
      b.games - a.games ||
      b.wins - a.wins ||
      a.character.localeCompare(b.character),
  );
}
