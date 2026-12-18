import { type ReactNode, Suspense } from "react";
import type {
  PlayerResponse,
  PlayerResponsePlayer,
} from "../../interfaces/API";
import { API_ENDPOINT } from "../../lib/api-endpoint";
import { characterImages } from "../../lib/character-images";
import { getMessages } from "../../lib/i18n";
import { getCharacter } from "../../lib/ladder-characters";
import type { Pagination } from "../../lib/pagination";
import type { PlayerView } from "../../lib/player";
import {
  getPlayerActivity,
  getPlayerAvatar,
  getPlayerChartData,
  getPlayerComment,
  getPlayerMatchupData,
  optionalJson,
} from "../../lib/server/player";
import type { Language } from "../../lib/site-preferences";
import { AppLink as Link } from "../AppLink";
import { PlayerProfileRefresh } from "../classic/PlayerControls";
import Matchup from "../PlayerMatchup";
import RatingChart from "../RatingChart";
import { CharacterStats } from "./CharacterStats";
import { FullHistory } from "./FullHistory";
import { PlayerActivityContent } from "./PlayerActivity";
import { PlayerCharacters } from "./PlayerCharacters";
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
  pagination,
  language,
  view,
  requestedPage,
}: {
  player: PlayerResponse;
  selected: PlayerResponsePlayer | null;
  pagination: Pagination;
  language: Language;
  view: PlayerView;
  requestedPage?: string;
}) {
  const messages = getMessages(language).player;
  // Render the complete header with the page so late profile data can't move the history.
  const [history, aliases, avatar, comment] = await Promise.all([
    selected && view === "overview"
      ? getPlayerActivity(player.id, selected, pagination)
      : null,
    optionalJson<string[]>(`/alias/${player.id}`),
    getPlayerAvatar(player.id),
    getPlayerComment(player.id),
  ]);
  const character = selected?.char_short;
  const selectedCharacter = character ? getCharacter(character) : null;
  const totalGames = player.ratings.reduce(
    (sum, rating) => sum + rating.match_count,
    0,
  );
  const characterRoster = (
    <PlayerCharacters
      key={player.id}
      id={player.id}
      ratings={player.ratings}
      character={character}
      language={language}
      view={view}
    />
  );

  let content: ReactNode;
  if (!selected) {
    content = (
      <>
        {characterRoster}
        <p>
          {player.ratings.length ? messages.noCharacter : messages.noRatings}
        </p>
      </>
    );
  } else if (view === "history") {
    content = (
      <div className={styles.workspace}>
        {characterRoster}
        <FullHistory
          id={player.id}
          selected={selected}
          language={language}
          requestedPage={requestedPage}
        />
      </div>
    );
  } else if (view === "overview") {
    content = (
      <PlayerActivityContent
        key={`${player.id}-${character}-${pagination.count}-${pagination.offset}`}
        id={player.id}
        character={selected.char_short}
        pagination={pagination}
        initialData={history}
        language={language}
        characters={characterRoster}
        characterSummary={
          <div
            key={selected.char_short}
            className={`${styles.panel} ${styles.characterHeader}`}
          >
            <CharacterStats character={selected} language={language} />
          </div>
        }
      />
    );
  } else {
    content = (
      <div className={styles.workspace}>
        {characterRoster}
        <section
          className={styles.panel}
          aria-labelledby={
            view === "rating" ? "player-chart-title" : "player-matchups-title"
          }
        >
          <Link
            className={styles.backLink}
            href={`/player/${player.id}/${encodeURIComponent(selected.char_short)}`}
            scroll={false}
          >
            ← {messages.backToPlayer}
          </Link>
          {view === "rating" ? (
            <div className={styles.ratingChart}>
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
            </div>
          ) : (
            <Suspense
              key={`${player.id}-${character}-matchups`}
              fallback={
                <>
                  <h2 id="player-matchups-title">{messages.matchups}</h2>
                  <p>{messages.loadingMatchups}</p>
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
          )}
        </section>
      </div>
    );
  }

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
              <div className={styles.avatar} data-avatar-frame="">
                {avatar ? (
                  // biome-ignore lint/performance/noImgElement: inline PNG supplied by the server.
                  <img src={avatar} alt={messages.avatar} />
                ) : (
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
                )}
              </div>
              <div className={styles.identityText}>
                <h1 id="player-title">{player.name}</h1>
                <div className={styles.profileComment}>
                  {comment && <p className={styles.comment}>{comment}</p>}{" "}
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
      <div className={styles.content} id="player-content">
        {content}
      </div>
    </>
  );
}
