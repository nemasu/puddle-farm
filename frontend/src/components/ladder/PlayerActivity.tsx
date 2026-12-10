"use client";

import { SvgLineChart } from "@puddle-farm/svg-chart";
import {
  type ReactNode,
  startTransition,
  useActionState,
  useEffect,
  useRef,
} from "react";
import { loadPlayerActivity } from "../../app/actions/player-activity";
import { getMessages } from "../../lib/i18n";
import { characterLabel } from "../../lib/ladder-characters";
import type { Pagination } from "../../lib/pagination";
import {
  appendActivity,
  type PlayerActivity,
  summarizeMatches,
} from "../../lib/player";
import type { Language } from "../../lib/site-preferences";
import { Utils } from "../../utils/Utils";
import { AppLink as Link } from "../AppLink";
import { CharacterPortrait } from "./CharacterPortrait";
import { LadderPlayerHistory } from "./PlayerHistory";
import playerStyles from "./player.module.css";
import styles from "./player-activity.module.css";

// Keep the bottom of a tall sidebar reachable while scrolling the history.
function pinSummary(summary: HTMLElement | null) {
  if (!summary) return;
  const header = document.querySelector('[data-site-design="ladder"] > header');
  const observer = new ResizeObserver(() => {
    const headerHeight = header?.getBoundingClientRect().height ?? 0;
    summary.style.top = `min(${headerHeight + 16}px, calc(100dvh - ${summary.offsetHeight + 16}px))`;
  });
  observer.observe(summary);
  if (header) observer.observe(header);
  return () => observer.disconnect();
}

export function PlayerActivityContent({
  id,
  character,
  pagination,
  initialData,
  language,
  characters,
  characterSummary,
}: {
  id: bigint;
  character: string;
  pagination: Pagination;
  initialData: PlayerActivity | null;
  language: Language;
  characters: ReactNode;
  characterSummary: ReactNode;
}) {
  const messages = getMessages(language).player;
  const [{ data, retry }, load, pending] = useActionState(
    async (
      state: { data: PlayerActivity | null; retry: Pagination | null },
      action: "more" | "refresh",
    ) => {
      const current = state.data;
      let page: Pagination;
      if (action === "refresh") {
        // The server already refreshed the first page. Keep any additional games in view.
        const loaded = current?.matches.length ?? 0;
        if (loaded <= pagination.count) {
          return {
            data: initialData ?? current,
            retry: initialData ? null : pagination,
          };
        }
        page = { count: loaded, offset: pagination.offset };
      } else {
        page = state.retry ?? {
          count: pagination.count,
          offset: current?.nextOffset ?? pagination.offset,
        };
      }

      const next = await loadPlayerActivity(id, character, page).catch(
        () => null,
      );
      if (!next) return { data: current, retry: page };
      const append = current && page.offset > pagination.offset;
      return {
        data: append ? appendActivity(current, next) : next,
        retry: null,
      };
    },
    { data: initialData, retry: null },
  );

  const previous = useRef(initialData);
  useEffect(() => {
    if (previous.current === initialData) return;
    previous.current = initialData;
    startTransition(() => load("refresh"));
  }, [initialData, load]);

  const loadLabel = retry || !data ? messages.retry : messages.loadMore;
  const matches = data?.matches ?? [];
  const wins = matches.filter((match) => match.result_win).length;
  const matchups = summarizeMatches(matches).slice(0, 5);
  const ratings = matches.map((match) => match.own_rating_value).reverse();
  const newest = matches[0];
  if (newest && newest.ratingChange !== null)
    ratings.push(newest.own_rating_value + newest.ratingChange);
  const points = ratings.flatMap((rating, index) =>
    rating ? [{ x: index + 1, y: Utils.convertRating(rating) }] : [],
  );
  const base = `/player/${id}/${encodeURIComponent(character)}`;
  const number = (value: number) =>
    value.toLocaleString(language, { maximumFractionDigits: 1 });

  return (
    <div className={playerStyles.workspace} aria-busy={pending}>
      <aside ref={pinSummary} className={styles.summary}>
        {characters}
        <section
          className={`${playerStyles.panel} ${styles.summaryPanel}`}
          aria-labelledby="recent-matchups-title"
        >
          <h2 id="recent-matchups-title">{messages.matchups}</h2>
          {matches.length > 0 && (
            <div className={styles.record}>
              <b>
                {number((wins / matches.length) * 100)}
                <small>%</small>
              </b>
              <span>
                {messages.winRate}
                <br />
                {wins} {messages.win} · {matches.length - wins} {messages.loss}
              </span>
            </div>
          )}
          <ul className={styles.matchups}>
            {matchups.map((row) => {
              const name = characterLabel(row.short, row.character, language);
              const winRate = (row.wins / row.games) * 100;
              return (
                <li key={row.short}>
                  <CharacterPortrait
                    short={row.short}
                    className={styles.portrait}
                  />
                  <Link
                    className={styles.characterName}
                    href={`/top/${encodeURIComponent(row.short)}`}
                  >
                    {name}
                  </Link>
                  <span className={styles.matchupScore}>
                    <b>{number(winRate)}%</b>
                    <small>
                      {row.wins} / {row.games}
                    </small>
                  </span>
                  <meter
                    style={{
                      color:
                        winRate < 50
                          ? "var(--ladder-rating-loss)"
                          : "var(--ladder-rating-gain)",
                    }}
                    min={0}
                    max={row.games}
                    value={row.wins}
                    aria-label={`${name}: ${row.wins}/${row.games}`}
                  />
                </li>
              );
            })}
          </ul>
          <Link
            className={styles.expand}
            href={`${base}?view=matchups`}
            scroll={false}
          >
            {messages.fullMatchups}
            <span aria-hidden="true">↗</span>
          </Link>
        </section>
        <section
          className={`${playerStyles.panel} ${styles.summaryPanel}`}
          aria-labelledby="recent-chart-title"
        >
          <h2 id="recent-chart-title">{messages.chart}</h2>
          {points.length ? (
            <SvgLineChart
              className={styles.chart}
              points={points}
              label={messages.chart}
              padding={{ left: 50, right: 1, bottom: 8 }}
              formatY={number}
              tooltip={({ x, y }) =>
                `${number(y)} ${ratings[x - 1] > 10000000 ? "DR" : "RP"}`
              }
            />
          ) : (
            <p>{messages.noChart}</p>
          )}
          <Link
            className={styles.expand}
            href={`${base}?view=rating`}
            scroll={false}
          >
            {messages.fullChart}
            <span aria-hidden="true">↗</span>
          </Link>
        </section>
      </aside>
      <div className={playerStyles.characterColumn}>
        {characterSummary}
        <LadderPlayerHistory data={data} language={language} id={id}>
          {retry && data && <p role="alert">{messages.historyError}</p>}
          {!data || data.hasMore || retry ? (
            <button
              className={styles.loadMore}
              type="button"
              disabled={pending}
              onClick={() => startTransition(() => load("more"))}
            >
              {pending ? messages.loading : loadLabel}
            </button>
          ) : (
            <p className={styles.end}>{messages.endHistory}</p>
          )}
        </LadderPlayerHistory>
      </div>
    </div>
  );
}
