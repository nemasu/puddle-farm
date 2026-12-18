import Image from "next/image";
import { characterPortraits } from "../../lib/character-portraits";
import { getCharacter } from "../../lib/ladder-characters";
import styles from "./character-portrait.module.css";

export function CharacterPortrait({
  short,
  className,
}: {
  short: string;
  className?: string;
}) {
  const character = getCharacter(short);
  if (!character) return null;

  return (
    <Image
      className={`${styles.portrait}${className ? ` ${className}` : ""}`}
      src={characterPortraits[character.art]}
      alt=""
      unoptimized
    />
  );
}
