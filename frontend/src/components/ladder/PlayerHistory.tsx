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
  const messages = getMessages(language).player;
  const navigationMessages = getMessages(language).ladder;
  const matches = data?.groups.flatMap((group) => group.matches) ?? [];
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
              {matches.length
                ? `${(pagination.offset + 1).toLocaleString(language)}–${(pagination.offset + matches.length).toLocaleString(language)}`
                : "0"}{" "}
              · {messages.games}
            </p>
          )}
        </div>
        {data && (pagination.offset > 0 || data.showNext) && (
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
            {data.showNext &&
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
      ) : !matches.length ? (
        <p>{messages.emptyHistory}</p>
      ) : (
        <div
          className={styles.viewport}
          key={`${player.id}-${character}-${pagination.count}-${pagination.offset}`}
        >
          <ol className={styles.matches}>
            {matches.map((match) => {
              const name = characterLabel(
                match.opponent_character_short,
                match.opponent_character,
                language,
              );
              const change =
                match.ratingChange === undefined
                  ? null
                  : Number(match.ratingChange);
              return (
                <li key={`${match.timestamp}-${match.opponent_id}`}>
                  <details
                    className={styles.match}
                    data-result={match.result_win ? "win" : "loss"}
                  >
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
                              <span className={styles.characterFull}>
                                {name}
                              </span>
                              <span className={styles.characterShort}>
                                {match.opponent_character_short}
                              </span>
                            </Link>
                            <HistoryTime
                              value={match.timestamp}
                              language={language}
                              now={now}
                            />
                          </span>
                        </span>
                      </span>
                      <span className={styles.rating}>
                        <small>{messages.opponentRating}</small>
                        {Utils.displayRating(match.opponent_rating_value)}
                      </span>
                      <span className={styles.result}>
                        <span className={styles.outcome}>
                          {match.result_win ? messages.win : messages.loss}
                        </span>
                        <b className={styles.change} data-rating-change>
                          {change === null ? (
                            "—"
                          ) : change === 0 ? (
                            <span className={styles.zeroChange}>0</span>
                          ) : (
                            <PlayerRatingChange change={change} ladder />
                          )}
                        </b>
                      </span>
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
                      <dl className={styles.ratings}>
                        <div>
                          <dt>{messages.rating}</dt>
                          <dd>
                            {Utils.displayRating(match.own_rating_value)}
                            {change !== null &&
                              change !== 0 &&
                              match.own_rating_value !== 0 && (
                                <>
                                  <span className={styles.ratingArrow}>→</span>
                                  {Utils.displayRating(
                                    match.own_rating_value + change,
                                  )}
                                </>
                              )}
                          </dd>
                        </div>
                        <div>
                          <dt>{messages.opponentRating}</dt>
                          <dd>
                            {Utils.displayRating(match.opponent_rating_value)}
                          </dd>
                        </div>
                      </dl>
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
