"use client";

import { useEffect, useRef, useState } from "react";
import styles from "./player.module.css";

export function CommentDisclosure({
  text,
  moreLabel,
}: {
  text: string;
  moreLabel: string;
}) {
  const rowRef = useRef<HTMLDivElement>(null);
  const textRef = useRef<HTMLParagraphElement>(null);
  const [truncated, setTruncated] = useState(false);
  const [expanded, setExpanded] = useState(false);

  useEffect(() => {
    const row = rowRef.current;
    const message = textRef.current;
    if (!row || !message || expanded) return;

    const checkOverflow = () => {
      // Compare against the whole row so the button can't cause its own overflow.
      setTruncated(message.scrollWidth > row.clientWidth);
    };

    const observer = new ResizeObserver(checkOverflow);
    observer.observe(row);
    document.fonts.addEventListener("loadingdone", checkOverflow);
    checkOverflow();
    return () => {
      observer.disconnect();
      document.fonts.removeEventListener("loadingdone", checkOverflow);
    };
  }, [expanded]);

  return (
    <div
      ref={rowRef}
      className={styles.comment}
      data-profile-comment=""
      data-expanded={expanded}
    >
      <p ref={textRef} tabIndex={-1}>
        {text}
      </p>
      {truncated && !expanded && (
        <button
          type="button"
          className={styles.commentToggle}
          onClick={() => {
            setExpanded(true);
            textRef.current?.focus();
          }}
        >
          {moreLabel}
        </button>
      )}
    </div>
  );
}
