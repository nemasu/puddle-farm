import Form from "next/form";
import type { PlayerResponsePlayer } from "../../interfaces/API";
import { getMessages } from "../../lib/i18n";
import { pageOffset } from "../../lib/pagination";
import { ladderPlayerHref } from "../../lib/player";
import { getPlayerActivity } from "../../lib/server/player";
import type { Language } from "../../lib/site-preferences";
import { AppLink as Link } from "../AppLink";
import { LadderPlayerHistory } from "./PlayerHistory";
import styles from "./player-history.module.css";

const pageSize = 45;

function pageNumbers(page: number, pages: number) {
  if (pages <= 7) return Array.from({ length: pages }, (_, i) => i + 1);
  if (page <= 4) return [1, 2, 3, 4, 5, null, pages];
  if (page >= pages - 3)
    return [1, null, pages - 4, pages - 3, pages - 2, pages - 1, pages];
  return [1, null, page - 1, page, page + 1, null, pages];
}

export async function FullHistory({
  id,
  selected,
  language,
  requestedPage = "1",
  fullProfile = false,
}: {
  id: bigint;
  selected: PlayerResponsePlayer;
  language: Language;
  requestedPage?: string;
  fullProfile?: boolean;
}) {
  const { ladder, player } = getMessages(language);
  const base = `/player/${id}/${encodeURIComponent(selected.char_short)}`;
  const pages = Math.max(1, Math.ceil(selected.match_count / pageSize));
  const offset = Math.min(
    pageOffset(requestedPage, pageSize) ?? 0,
    (pages - 1) * pageSize,
  );
  const page = offset / pageSize + 1;
  const data = await getPlayerActivity(id, selected, {
    count: pageSize,
    offset,
  });
  const action = `${base}#player-history`;
  const pageHref = (number: number) =>
    `${ladderPlayerHref(id, selected.char_short, { view: "history", page: number, fullProfile })}#player-history`;

  const numbers = pageNumbers(page, pages);
  function pagination(label: string) {
    if (pages === 1) return null;
    return (
      <nav className={styles.pagination} aria-label={label}>
        <div className={styles.pages}>
          {page > 1 ? (
            <Link
              href={pageHref(page - 1)}
              rel="prev"
              aria-label={ladder.prev}
              title={ladder.prev}
            >
              ‹
            </Link>
          ) : (
            <span aria-disabled="true">‹</span>
          )}
          {numbers.map((number, index) => {
            if (number === null)
              return (
                <span key={`gap-${numbers[index - 1]}`} aria-hidden="true">
                  …
                </span>
              );
            if (number === page)
              return (
                <span key={number} aria-current="page">
                  {number}
                </span>
              );
            return (
              <Link
                key={number}
                href={pageHref(number)}
                aria-label={`${ladder.page} ${number}`}
              >
                {number}
              </Link>
            );
          })}
          {page < pages ? (
            <Link
              href={pageHref(page + 1)}
              rel="next"
              aria-label={ladder.next}
              title={ladder.next}
            >
              ›
            </Link>
          ) : (
            <span aria-disabled="true">›</span>
          )}
        </div>
        <Form action={action} prefetch={false}>
          <input type="hidden" name="view" value="history" />
          {fullProfile && <input type="hidden" name="profile" value="full" />}
          <label>
            {ladder.page}
            <input
              key={page}
              name="page"
              type="number"
              inputMode="numeric"
              min={1}
              max={pages}
              placeholder={String(page)}
              required
            />
            / {pages.toLocaleString(language)}
          </label>
          <button type="submit">{ladder.go}</button>
        </Form>
      </nav>
    );
  }

  return (
    <LadderPlayerHistory
      title={player.history}
      headingAside={
        data &&
        data.matches.length > 0 && (
          <span className={styles.gameRange}>
            {(offset + 1).toLocaleString(language)}–
            {(offset + data.matches.length).toLocaleString(language)} /{" "}
            {selected.match_count.toLocaleString(language)} {player.games}
          </span>
        )
      }
      data={data}
      language={language}
      backHref={ladderPlayerHref(id, selected.char_short, { fullProfile })}
      controls={pagination(ladder.topPagination)}
    >
      {pagination(ladder.bottomPagination)}
    </LadderPlayerHistory>
  );
}
