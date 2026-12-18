import { type ReactNode, Suspense, use } from "react";
import type {
  PlayerResponse,
  PlayerResponsePlayer,
} from "../../interfaces/API";
import { API_ENDPOINT } from "../../lib/api-endpoint";
import { characterImages } from "../../lib/character-images";
import { getMessages } from "../../lib/i18n";
import { getCharacter } from "../../lib/ladder-characters";
import type { Pagination } from "../../lib/pagination";
import { ladderPlayerHref, type PlayerView } from "../../lib/player";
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

function ProfileSlot({
  streaming,
  fallback = null,
  children,
}: {
  streaming: boolean;
  fallback?: ReactNode;
  children: ReactNode;
}) {
  return streaming ? (
    <Suspense fallback={fallback}>{children}</Suspense>
  ) : (
    children
  );
}

function ProfileMetadata({
  player,
  aliases,
  language,
  fullProfileLink,
}: {
  player: PlayerResponse;
  aliases: string[] | null | Promise<string[] | null>;
  language: Language;
  fullProfileLink: string | null;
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
  return (
    <div className={styles.profileFooter}>
      <div className={styles.profileMeta}>
        <ProfileList items={badges} variant="badges" language={language} />
        <div className={styles.aliasSlot}>
          {fullProfileLink && (
            <noscript>
              <a className={styles.fullProfileLink} href={fullProfileLink}>
                {getMessages(language).player.loadFullProfile}
              </a>
            </noscript>
          )}
          <ProfileSlot streaming={fullProfileLink !== null}>
            <ProfileAliases
              player={player}
              aliases={aliases}
              language={language}
            />
          </ProfileSlot>
        </div>
      </div>
    </div>
  );
}

function ProfileAliases({
  player,
  aliases,
  language,
}: {
  player: PlayerResponse;
  aliases: string[] | null | Promise<string[] | null>;
  language: Language;
}) {
  const names = (aliases instanceof Promise ? use(aliases) : aliases) ?? [];
  return (
    <ProfileList
      items={names
        .filter((name) => name !== player.name)
        .map((name) => ({ id: name, label: name }))}
      variant="names"
      language={language}
    />
  );
}

const avatarFallback = (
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
);

function ProfileAvatar({
  avatar,
  alt,
}: {
  avatar: string | null | Promise<string | null>;
  alt: string;
}) {
  const src = avatar instanceof Promise ? use(avatar) : avatar;
  return src ? (
    // biome-ignore lint/performance/noImgElement: inline PNG supplied by the server.
    <img src={src} alt={alt} />
  ) : (
    avatarFallback
  );
}

function ProfileComment({
  comment,
  language,
}: {
  comment: string | null | Promise<string | null>;
  language: Language;
}) {
  const text = comment instanceof Promise ? use(comment) : comment;
  const messages = getMessages(language).player;
  return (
    <div
      className={styles.comment}
      data-profile-comment={text ? "" : undefined}
      aria-hidden={!text || undefined}
      inert={!text}
    >
      {text ? (
        <p className={styles.commentPreview}>{text}</p>
      ) : (
        <div className={styles.commentPreview} />
      )}
      <details>
        <summary>
          <span>{messages.expandComment}</span>
          <span>{messages.collapseComment}</span>
        </summary>
        {text && <p>{text}</p>}
      </details>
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
  fullProfile,
}: {
  player: PlayerResponse;
  selected: PlayerResponsePlayer | null;
  pagination: Pagination;
  language: Language;
  view: PlayerView;
  requestedPage?: string;
  fullProfile: boolean;
}) {
  const messages = getMessages(language).player;
  const profileRequests = [
    optionalJson<string[]>(`/alias/${player.id}`),
    getPlayerAvatar(player.id),
    getPlayerComment(player.id),
  ] as const;
  const historyRequest =
    selected && view === "overview"
      ? getPlayerActivity(player.id, selected, pagination)
      : null;
  const [aliases, avatar, comment] = fullProfile
    ? await Promise.all(profileRequests)
    : profileRequests;
  const history = await historyRequest;
  const profileQuery = new URLSearchParams({ profile: "full" });
  if (view !== "overview") profileQuery.set("view", view);
  if (requestedPage) profileQuery.set("page", requestedPage);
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
      fullProfile={fullProfile}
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
          fullProfile={fullProfile}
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
        fullProfile={fullProfile}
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
            href={ladderPlayerHref(player.id, selected.char_short, {
              fullProfile,
            })}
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
                <ProfileSlot streaming={!fullProfile} fallback={avatarFallback}>
                  <ProfileAvatar avatar={avatar} alt={messages.avatar} />
                </ProfileSlot>
              </div>
              <div className={styles.identityText}>
                <h1 id="player-title">{player.name}</h1>
                <div className={styles.profileComment}>
                  <div>
                    <ProfileSlot
                      streaming={!fullProfile}
                      fallback={
                        <ProfileComment comment={null} language={language} />
                      }
                    >
                      <ProfileComment comment={comment} language={language} />
                    </ProfileSlot>
                  </div>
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
          aliases={aliases}
          language={language}
          fullProfileLink={fullProfile ? null : `?${profileQuery}`}
        />
      </header>
      <div className={styles.content} id="player-content">
        {content}
      </div>
    </>
  );
}
