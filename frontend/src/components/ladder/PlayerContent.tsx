import { Suspense } from "react";
import type {
  PlayerResponse,
  PlayerResponsePlayer,
} from "../../interfaces/API";
import { API_ENDPOINT } from "../../lib/api-endpoint";
import { characterImages } from "../../lib/character-images";
import { getMessages } from "../../lib/i18n";
import { characterLabel, getCharacter } from "../../lib/ladder-characters";
import type { Pagination } from "../../lib/pagination";
import {
  getPlayerChartData,
  getPlayerComment,
  getPlayerMatchupData,
  optionalJson,
} from "../../lib/server/player";
import type { Language } from "../../lib/site-preferences";
import { Utils } from "../../utils/Utils";
import { AppLink as Link } from "../AppLink";
import { PlayerAvatar } from "../classic/PlayerAvatar";
import {
  PlayerAutoRefresh,
  PlayerProfileRefresh,
  PlayerSync,
} from "../classic/PlayerControls";
import Matchup from "../PlayerMatchup";
import RatingChart from "../RatingChart";
import { CharacterStats } from "./CharacterStats";
import { LadderPlayerHistory, loadPlayerHistory } from "./PlayerHistory";
import { ProfileList } from "./ProfileList";
import styles from "./player.module.css";

const platformNames: Record<string, string> = { PS: "PlayStation", XB: "Xbox" };

function ProfileMetadata({
  player,
  aliases,
  language,
}: {
  player: PlayerResponse;
  aliases: string[];
  language: Language;
}) {
  const badges = [];
  if (player.status && player.status !== "Public") {
    badges.push({ id: "status", label: player.status });
  }
  for (const tag of player.tags ?? []) {
    badges.push({
      id: `badge-${tag.tag}`,
      label: tag.tag,
      style: JSON.parse(tag.style),
    });
  }
  if (!badges.length && !aliases.length) return null;
  return (
    <div className={styles.profileFooter}>
      <div className={styles.profileMeta}>
        <ProfileList items={badges} variant="badges" language={language} />
        <ProfileList
          items={aliases.map((name) => ({ id: name, label: name }))}
          variant="names"
          language={language}
        />
      </div>
    </div>
  );
}

async function Comment({ id }: { id: bigint }) {
  const comment = await getPlayerComment(id);
  return comment ? <p className={styles.comment}>{comment}</p> : null;
}
async function Chart({
  player,
  selected,
  language,
}: {
  player: PlayerResponse;
  selected: PlayerResponsePlayer;
  language: Language;
}) {
  if (selected.match_count <= 0)
    return <p>{getMessages(language).player.noChart}</p>;
  const initialHistory = await getPlayerChartData(
    player.id,
    selected.char_short,
    selected.match_count,
  );
  return (
    <RatingChart
      key={`${player.id}-${selected.char_short}`}
      player_id={player.id}
      char_short={selected.char_short}
      API_ENDPOINT={API_ENDPOINT}
      latest_rating={selected.rating}
      total_games={selected.match_count}
      initialHistory={initialHistory}
      language={language}
    />
  );
}
async function Matchups({
  player,
  selected,
  language,
}: {
  player: PlayerResponse;
  selected: PlayerResponsePlayer;
  language: Language;
}) {
  const data = await getPlayerMatchupData(player.id, selected.char_short);
  return (
    <Matchup
      key={`${player.id}-${selected.char_short}`}
      player_id={player.id}
      char_short={selected.char_short}
      API_ENDPOINT={API_ENDPOINT}
      initialData={data.personal}
      initialGlobal={data.global}
      language={language}
      presentation="ladder"
    />
  );
}

export async function LadderPlayerContent({
  player,
  selected,
  character,
  pagination,
  language,
}: {
  player: PlayerResponse;
  selected: PlayerResponsePlayer | null;
  character?: string;
  pagination: Pagination;
  language: Language;
}) {
  const messages = getMessages(language).player;
  const [history, aliases] = await Promise.all([
    selected && character
      ? loadPlayerHistory(player, character, pagination)
      : null,
    optionalJson<string[]>(`/alias/${player.id}`),
  ]);
  const selectedCharacter = selected ? getCharacter(selected.char_short) : null;
  const totalGames = player.ratings.reduce(
    (sum, rating) => sum + rating.match_count,
    0,
  );
  return (
    <>
      <header className={styles.profile}>
        <section className={styles.hero} aria-labelledby="player-title">
          {selectedCharacter && (
            <div className={styles.art} aria-hidden="true">
              {/* biome-ignore lint/performance/noImgElement: decorative art uses the original asset. */}
              <img
                src={characterImages[selectedCharacter.art].src}
                width={1600}
                height={1600}
                style={{
                  transform: `translate(${selectedCharacter.profile.x}%, ${selectedCharacter.profile.y}%) scale(${selectedCharacter.profile.scale})`,
                }}
                alt=""
              />
            </div>
          )}
          <div className={styles.heroInner}>
            <div className={styles.identity}>
              <div className={styles.avatar}>
                <svg
                  className={styles.avatarFallback}
                  viewBox="0 0 64 64"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2"
                  aria-hidden="true"
                >
                  <circle cx="32" cy="22" r="10" />
                  <path d="M13 57v-6a19 19 0 0 1 38 0v6" />
                </svg>
                <PlayerAvatar playerId={player.id} alt={messages.avatar} />
              </div>
              <div className={styles.identityText}>
                <h1 id="player-title">{player.name}</h1>
                <div className={styles.profileComment}>
                  <Suspense fallback={null}>
                    <Comment id={player.id} />
                  </Suspense>{" "}
                  <span className={styles.profileRefresh}>
                    <PlayerProfileRefresh
                      key={player.id}
                      playerId={player.id}
                      language={language}
                      compact
                    />
                  </span>
                </div>
              </div>
            </div>
            <div className={styles.accountStats}>
              <div>
                <span>{messages.overall}</span>
                <b>
                  {player.top_global ? (
                    <Link href="/top_global">
                      #{player.top_global.toLocaleString(language)}
                    </Link>
                  ) : (
                    "—"
                  )}
                </b>
              </div>
              <div>
                <span>{messages.totalGames}</span>
                <b>{totalGames.toLocaleString(language)}</b>
              </div>
              <div>
                <span>{messages.platform}</span>
                <b>{platformNames[player.platform] ?? player.platform}</b>
              </div>
            </div>
          </div>
        </section>
        <ProfileMetadata
          key={player.id}
          player={player}
          aliases={(aliases ?? []).filter((name) => name !== player.name)}
          language={language}
        />
      </header>
      <div className={styles.content}>
        {selected && (
          <div className={`${styles.panel} ${styles.characterHeader}`}>
            <CharacterStats character={selected} language={language} />
          </div>
        )}
        <h2 className={styles.label}>{messages.characters}</h2>
        <nav className={styles.characters} aria-label={messages.characters}>
          {[...player.ratings]
            .sort((a, b) => b.rating - a.rating)
            .map((rating) => (
              <Link
                key={rating.char_short}
                href={`/player/${player.id}/${encodeURIComponent(rating.char_short)}`}
                aria-current={
                  rating.char_short === character ? "page" : undefined
                }
              >
                {Utils.displayRankIcon(rating.rating, "40px", rating.is_legend)}
                <span>
                  <b>
                    {characterLabel(
                      rating.char_short,
                      rating.character,
                      language,
                    )}
                  </b>
                  <small>
                    {Utils.displayRating(rating.rating)} ·{" "}
                    {rating.match_count.toLocaleString(language)}{" "}
                    {messages.games}
                  </small>
                </span>
              </Link>
            ))}
        </nav>
        <div className={styles.main}>
          {selected && character ? (
            <>
              <div className={styles.selected}>
                <h2>
                  {characterLabel(character, selected.character, language)} ·{" "}
                  {Utils.displayRating(selected.rating)}
                </h2>
                <PlayerSync playerId={player.id} language={language} />
              </div>
              <PlayerAutoRefresh
                key={`${player.id}-${character}`}
                language={language}
              />
              <section
                className={`${styles.panel} ${styles.ratingChart}`}
                aria-labelledby="player-chart-title"
              >
                <h2 id="player-chart-title">{messages.chart}</h2>
                <Suspense
                  key={`${player.id}-${character}-chart`}
                  fallback={<p>{messages.loadingChart}</p>}
                >
                  <Chart
                    player={player}
                    selected={selected}
                    language={language}
                  />
                </Suspense>
                <noscript>
                  <p>{messages.chartNoscript}</p>
                </noscript>
              </section>
              <section
                className={styles.panel}
                aria-labelledby="player-matchups-title"
              >
                <Suspense
                  key={`${player.id}-${character}-matchups`}
                  fallback={
                    <>
                      <div className={styles.winRateHeading}>
                        <h2 id="player-matchups-title">{messages.matchups}</h2>
                      </div>
                      <div className={styles.matchupToolbar}>
                        <span className={styles.winRatePeriod}>
                          {messages.threeMonths}
                        </span>
                      </div>
                      <div className={styles.matchupBody}>
                        <p role="status">{messages.loadingMatchups}</p>
                      </div>
                      <noscript>
                        <Link href="/matchup">{messages.matchupsNoscript}</Link>
                      </noscript>
                    </>
                  }
                >
                  <Matchups
                    player={player}
                    selected={selected}
                    language={language}
                  />
                </Suspense>
              </section>
              <LadderPlayerHistory
                player={player}
                character={character}
                pagination={pagination}
                data={history}
                language={language}
              />
            </>
          ) : (
            <p>
              {player.ratings.length
                ? messages.noCharacter
                : messages.noRatings}
            </p>
          )}
        </div>
      </div>
    </>
  );
}
