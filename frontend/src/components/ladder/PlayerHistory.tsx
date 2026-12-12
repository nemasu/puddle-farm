import type { PlayerResponse } from "../../interfaces/API";
import { getMessages } from "../../lib/i18n";
import { characterLabel } from "../../lib/ladder-characters";
import type { Pagination } from "../../lib/pagination";
import { getPlayerHistory } from "../../lib/server/player";
import type { Language } from "../../lib/site-preferences";
import { Utils } from "../../utils/Utils";
import { AppLink as Link } from "../AppLink";
import { PlayerRatingChange } from "../classic/PlayerFormatting";
import { CharacterPortrait } from "./CharacterPortrait";
import { HistoryTime } from "./HistoryTime";
import playerStyles from "./player.module.css";
import styles from "./player-history.module.css";

export async function loadPlayerHistory(
  player: PlayerResponse,
  character: string,
  pagination: Pagination,
) {
  try {
    return await getPlayerHistory(player, character, pagination);
  } catch (error) {
    console.error("Could not load player history:", error);
    return null;
  }
}

function PageArrow({ previous = false }: { previous?: boolean }) {
  return (
    <svg
      width="16"
      height="16"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.5"
      aria-hidden="true"
    >
      <path d={previous ? "m14 6-6 6 6 6" : "m10 6 6 6-6 6"} />
    </svg>
  );
}

function RatingChange({ change }: { change: number | null }) {
  return (
    <b className={styles.change} data-rating-change>
      {change === null ? (
        "—"
      ) : change === 0 ? (
        <span className={styles.zeroChange}>0</span>
      ) : (
        <PlayerRatingChange change={change} ladder />
      )}
    </b>
  );
}

function MatchOutcome({ win, language }: { win: boolean; language: Language }) {
  const messages = getMessages(language).player;
  return (
    <span className={styles.outcome}>
      <svg
        width="12"
        height="12"
        viewBox="0 0 16 16"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.75"
        aria-hidden="true"
      >
        <path d={win ? "m3 8 3 3 7-7" : "m4 4 8 8m0-8-8 8"} />
      </svg>
      {win ? messages.win : messages.loss}
    </span>
  );
}

export function LadderPlayerHistory({
  player,
  character,
  pagination,
  data,
  language,
}: {
  player: PlayerResponse;
  character: string;
  pagination: Pagination;
  data: Awaited<ReturnType<typeof loadPlayerHistory>>;
  language: Language;
}) {
  const { player: messages, ladder: navigationMessages } =
    getMessages(language);
  const matchCount =
    data?.groups.reduce((count, group) => count + group.matches.length, 0) ?? 0;
  const now = Date.now();
  const previous = (
    <>
      <PageArrow previous />
      <span className={styles.pageLabel}>{navigationMessages.prev}</span>
    </>
  );
  const next = (
    <>
      <span className={styles.pageLabel}>{navigationMessages.next}</span>
      <PageArrow />
    </>
  );
  const pagePath = (offset: number) =>
    `/player/${player.id}/${encodeURIComponent(character)}/${pagination.count}/${offset}`;
  return (
    <section
      className={playerStyles.panel}
      aria-labelledby="player-history-title"
      data-player-history
    >
      <div className={styles.heading}>
        <div>
          <h2 className={styles.title} id="player-history-title">
            {messages.history}
          </h2>
          {data && (
            <p className={styles.range}>
              {matchCount
                ? `${(pagination.offset + 1).toLocaleString(language)}–${(pagination.offset + matchCount).toLocaleString(language)}`
                : "0"}{" "}
              · {messages.games}
            </p>
          )}
        </div>
        {(pagination.offset > 0 || data?.showNext) && (
          <nav className={styles.pagination} aria-label={messages.history}>
            {pagination.offset > 0 ? (
              <Link
                href={pagePath(
                  Math.max(0, pagination.offset - pagination.count),
                )}
                aria-label={navigationMessages.prev}
                title={navigationMessages.prev}
                scroll={false}
              >
                {previous}
              </Link>
            ) : (
              <button
                type="button"
                aria-label={navigationMessages.prev}
                title={navigationMessages.prev}
                disabled
              >
                {previous}
              </button>
            )}
            {data?.showNext &&
            Number.isSafeInteger(pagination.offset + pagination.count) ? (
              <Link
                href={pagePath(pagination.offset + pagination.count)}
                aria-label={navigationMessages.next}
                title={navigationMessages.next}
                scroll={false}
              >
                {next}
              </Link>
            ) : (
              <button
                type="button"
                aria-label={navigationMessages.next}
                title={navigationMessages.next}
                disabled
              >
                {next}
              </button>
            )}
          </nav>
        )}
      </div>
      {!data ? (
        <p role="alert">{messages.historyError}</p>
      ) : !matchCount ? (
        <p>{messages.emptyHistory}</p>
      ) : (
        <div
          className={styles.viewport}
          key={`${player.id}-${character}-${pagination.count}-${pagination.offset}`}
        >
          <ol className={styles.matches}>
            {data.groups.map((group) => {
              const match = group.matches[0];
              const firstMatch = group.matches[group.matches.length - 1];
              const name =
                language === "en"
                  ? match.opponent_character || match.opponent_character_short
                  : characterLabel(
                      match.opponent_character_short,
                      match.opponent_character,
                      language,
                    );
              const change = group.matches.some(
                (game) => game.ratingChange !== undefined,
              )
                ? Number(group.ratingChange.toFixed(2))
                : null;
              return (
                <li key={`${match.timestamp}-${match.opponent_id}`}>
                  <details className={styles.match}>
                    <summary className={styles.summary}>
                      <span className={styles.identity}>
                        <CharacterPortrait
                          short={match.opponent_character_short}
                          className={styles.portrait}
                        />
                        <span className={styles.identityText}>
                          <span className={styles.nameLine}>
                            <Link
                              className={styles.opponent}
                              href={`/player/${match.opponent_id}/${encodeURIComponent(match.opponent_character_short)}`}
                              title={match.opponent_name}
                            >
                              {match.opponent_name}
                            </Link>
                            {(
                              data.tags[match.opponent_id.toString()] ?? []
                            ).map((tag) => (
                              <span
                                className={styles.tag}
                                key={tag.tag}
                                style={JSON.parse(tag.style)}
                                title={tag.tag}
                              >
                                {tag.tag}
                              </span>
                            ))}
                          </span>
                          <span className={styles.metadata}>
                            <Link
                              className={styles.character}
                              href={`/top/${encodeURIComponent(match.opponent_character_short)}`}
                              title={name}
                            >
                              {name}
                            </Link>
                            <span aria-hidden="true">•</span>
                            <HistoryTime
                              value={match.timestamp}
                              language={language}
                              now={now}
                            />
                          </span>
                        </span>
                      </span>
                      <span className={styles.rating}>
                        {Utils.displayRankIcon(
                          firstMatch.opponent_rating_value,
                          "32px",
                          firstMatch.opponent_is_legend,
                        )}
                        {Utils.displayRating(firstMatch.opponent_rating_value)}
                      </span>
                      <span
                        className={styles.score}
                        role="img"
                        aria-label={`${messages.win}: ${group.wins}, ${messages.loss}: ${group.losses}`}
                      >
                        <span>{group.wins}</span>
                        <span className={styles.scoreDivider}>–</span>
                        <span>{group.losses}</span>
                      </span>
                      <RatingChange change={change} />
                      <svg
                        className={styles.chevron}
                        width="16"
                        height="16"
                        viewBox="0 0 24 24"
                        fill="none"
                        stroke="currentColor"
                        strokeWidth="1.5"
                        aria-hidden="true"
                      >
                        <path d="m6 9 6 6 6-6" />
                      </svg>
                    </summary>
                    <div className={styles.matchBody}>
                      <ol
                        className={styles.games}
                        data-history-matches
                        aria-label={messages.details}
                      >
                        {group.matches.map((game) => (
                          <li
                            className={styles.game}
                            key={`${game.timestamp}-${game.opponent_id}`}
                            data-result={game.result_win ? "win" : "loss"}
                          >
                            <MatchOutcome
                              win={game.result_win}
                              language={language}
                            />
                            <span className={styles.gameRatings}>
                              <span className={styles.screenReaderOnly}>
                                {messages.rating}:{" "}
                              </span>
                              <span>
                                {Utils.displayRating(game.own_rating_value)}
                              </span>
                              <span aria-hidden="true">vs</span>
                              <span className={styles.screenReaderOnly}>
                                {messages.opponentRating}:{" "}
                              </span>
                              <span>
                                {Utils.displayRating(
                                  game.opponent_rating_value,
                                )}
                              </span>
                            </span>
                            <span className={styles.gameTime}>
                              <span
                                className={styles.timeSeparator}
                                aria-hidden="true"
                              >
                                •
                              </span>
                              <HistoryTime
                                value={game.timestamp}
                                language={language}
                                now={now}
                                ellipsis
                              />
                            </span>
                            <RatingChange
                              change={
                                game.ratingChange === undefined
                                  ? null
                                  : Number(game.ratingChange)
                              }
                            />
                          </li>
                        ))}
                      </ol>
                    </div>
                  </details>
                </li>
              );
            })}
          </ol>
        </div>
      )}
    </section>
  );
}
