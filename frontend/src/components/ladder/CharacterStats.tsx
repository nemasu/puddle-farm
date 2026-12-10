import type { PlayerResponsePlayer } from "../../interfaces/API";
import { getMessages } from "../../lib/i18n";
import { characterLabel } from "../../lib/ladder-characters";
import type { Language } from "../../lib/site-preferences";
import { Utils } from "../../utils/Utils";
import { AppLink as Link } from "../AppLink";
import { PlayerDateTime } from "../classic/PlayerFormatting";
import { CharacterPortrait } from "./CharacterPortrait";
import styles from "./character-stats.module.css";
import { LinkArrow } from "./LinkArrow";

function Rating({ value, legend }: { value: number; legend?: boolean }) {
  return (
    <div className={styles.value}>
      {Utils.displayRankIcon(value, "24px", legend)}
      <span>
        {Utils.convertRating(value)}{" "}
        <small>{value > 10000000 ? "DR" : "RP"}</small>
      </span>
    </div>
  );
}

export function CharacterStats({
  character,
  language,
}: {
  character: PlayerResponsePlayer;
  language: Language;
}) {
  const messages = getMessages(language).player;
  const { top_rating: peak, top_defeated: opponent } = character;

  const name =
    language === "en"
      ? character.character
      : characterLabel(character.char_short, character.character, language);

  return (
    <div className={styles.stats}>
      <section className={styles.ratings}>
        <header>
          <h2>{messages.rating}</h2>
          {character.top_char > 0 && (
            <Link
              className={styles.rank}
              href={`/top/${encodeURIComponent(character.char_short)}`}
              title={messages.characterRank}
            >
              <span>
                #{character.top_char.toLocaleString(language)} {name}
              </span>
              <LinkArrow />
            </Link>
          )}
        </header>
        <b>{messages.currentRating}</b>
        <Rating value={character.rating} legend={character.is_legend} />
        {peak.value > 0 && (
          <>
            <b>{messages.peakRating}</b>
            <Rating value={peak.value} />
            <PlayerDateTime value={peak.timestamp} dateOnly />
          </>
        )}
      </section>
      {opponent.value > 0 && (
        <section className={styles.bestWin}>
          <header>
            <h2>{messages.bestWinTitle}</h2>
            <PlayerDateTime value={opponent.timestamp} dateOnly />
          </header>
          <div className={styles.opponent}>
            <CharacterPortrait
              short={opponent.char_short}
              className={styles.portrait}
            />
            <div className={styles.identity}>
              <Link
                className={styles.playerName}
                href={`/player/${opponent.id}/${encodeURIComponent(opponent.char_short)}`}
                title={opponent.name}
              >
                {opponent.name}
              </Link>
              <Link
                className={styles.characterName}
                href={`/top/${encodeURIComponent(opponent.char_short)}`}
              >
                {characterLabel(
                  opponent.char_short,
                  opponent.char_short,
                  language,
                )}
              </Link>
            </div>
            <Rating value={opponent.value} />
          </div>
        </section>
      )}
    </div>
  );
}
