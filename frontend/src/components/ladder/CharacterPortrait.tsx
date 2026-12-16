import { characterImages } from "../../lib/character-images";
import { getCharacterPortrait } from "../../lib/character-portraits";
import styles from "./character-portrait.module.css";

export function CharacterPortrait({
  short,
  className,
}: {
  short: string;
  className?: string;
}) {
  const portrait = getCharacterPortrait(short);
  if (!portrait) return null;

  return (
    <span
      className={`${styles.portrait}${className ? ` ${className}` : ""}`}
      aria-hidden="true"
    >
      {/* biome-ignore lint/performance/noImgElement: crops the existing transparent character art without an optimizer request. */}
      <img
        src={characterImages[portrait.art].src}
        width={1600}
        height={1600}
        alt=""
        loading="lazy"
        decoding="async"
        style={{
          width: `${(1600 / portrait.size) * 100}%`,
          left: `${(-portrait.x / portrait.size) * 100}%`,
          top: `${(-portrait.y / portrait.size) * 100}%`,
        }}
      />
    </span>
  );
}
