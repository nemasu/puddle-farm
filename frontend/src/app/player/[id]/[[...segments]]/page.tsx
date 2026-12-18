import { Typography } from "@mui/material";
import type { Metadata } from "next";
import { notFound, redirect } from "next/navigation";
import { PlayerContent } from "../../../../components/classic/PlayerContent";
import { LadderPlayerContent } from "../../../../components/ladder/PlayerContent";
import { getPageCopy } from "../../../../lib/i18n/classic";
import { characterLabel } from "../../../../lib/ladder-characters";
import { playerMetadata } from "../../../../lib/metadata";
import { firstParam, type PageSearchParams } from "../../../../lib/pagination";
import { ladderPlayerHref, parsePlayerRoute } from "../../../../lib/player";
import { ApiError } from "../../../../lib/server/api";
import { getPlayer } from "../../../../lib/server/player";
import { getRequestPresentation } from "../../../../lib/server/site-preferences";
import {
  findCharData,
  findHighestRatedChar,
  isEmptyPlayer,
} from "../../../../utils/playerUtils";
import { Utils } from "../../../../utils/Utils";

type Props = {
  params: Promise<{ id: string; segments?: string[] }>;
  searchParams: Promise<PageSearchParams>;
};

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const route = await params;
  const parsed = parsePlayerRoute(route.id, route.segments);
  const presentation = await getRequestPresentation();
  const base = playerMetadata({ language: presentation.language });
  if (!parsed) return base;
  try {
    const player = await getPlayer(parsed.id);
    const character = parsed.character ?? findHighestRatedChar(player.ratings);
    const selected = character ? findCharData(player.ratings, character) : null;
    if (isEmptyPlayer(player)) return base;
    return playerMetadata({
      language: presentation.language,
      name: player.name,
      character: selected
        ? characterLabel(
            selected.char_short,
            selected.character,
            presentation.language,
          )
        : undefined,
      rank: selected ? Utils.getRankDisplayName(selected.rating) : undefined,
      rating: selected
        ? `${(selected.rating >= 10000000 ? selected.rating - 10000000 : selected.rating).toLocaleString(presentation.language)} ${selected.rating >= 10000000 ? "DR" : "RP"}`
        : undefined,
      globalPosition: player.top_global,
      characterPosition: selected?.top_char,
      games: selected?.match_count,
      url: `/player/${parsed.id}${selected ? `/${character}` : ""}`,
      image: `/player-preview/${parsed.id}${selected ? `?${new URLSearchParams({ character: selected.char_short })}` : ""}`,
    });
  } catch {
    return base;
  }
}

export default async function PlayerPage({ params, searchParams }: Props) {
  const route = await params;
  const parsed = parsePlayerRoute(route.id, route.segments);
  if (!parsed) notFound();
  const { id, character, pagination } = parsed;
  const presentation = await getRequestPresentation();
  let player: Awaited<ReturnType<typeof getPlayer>>;
  try {
    player = await getPlayer(id);
  } catch (error) {
    if (error instanceof ApiError && error.status === 404) notFound();
    console.error("Could not load player:", error);
    return (
      <Typography role="alert" color="error" sx={{ m: 3 }}>
        {getPageCopy(
          presentation,
          "Could not load this player. Please try again later.",
          (messages) => messages.player.error,
        )}
      </Typography>
    );
  }
  if (isEmptyPlayer(player)) notFound();
  const query = presentation.design === "ladder" ? await searchParams : {};
  const fullProfile = firstParam(query.profile) === "full";
  if (!character && player.ratings.length) {
    const highest = findHighestRatedChar(player.ratings);
    if (highest) redirect(ladderPlayerHref(id, highest, { fullProfile }));
  }
  const selected = character ? findCharData(player.ratings, character) : null;
  if (presentation.design === "ladder") {
    const requestedView = firstParam(query.view);
    const view =
      requestedView === "matchups" ||
      requestedView === "rating" ||
      requestedView === "history"
        ? requestedView
        : "overview";
    return (
      <LadderPlayerContent
        player={player}
        selected={selected}
        pagination={route.segments?.[1] ? pagination : { count: 30, offset: 0 }}
        language={presentation.language}
        view={view}
        requestedPage={firstParam(query.page)}
        fullProfile={fullProfile}
      />
    );
  }
  return (
    <PlayerContent
      player={player}
      selected={selected}
      character={character}
      pagination={pagination}
      language={presentation.language}
    />
  );
}
