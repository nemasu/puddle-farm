"use client";

import {
  type CSSProperties,
  useId,
  useState,
  useSyncExternalStore,
} from "react";
import { getMessages } from "../../lib/i18n";
import type { Language } from "../../lib/site-preferences";
import styles from "./profile-list.module.css";

type ProfileItem = { id: string; label: string; style?: CSSProperties };

// The server HTML can paint before React hydrates. Waiting for useLayoutEffect
// would briefly show clipped badges and names without the +N counter.
// Run the same observer from the inline script before paint and from React on navigation.
function observeProfileList(
  row: (HTMLDivElement & { profileObserver?: ResizeObserver }) | null,
) {
  if (!row) return;
  const button = row.querySelector("button");
  const counter = button?.querySelector("span");
  if (!button || !counter) return;

  // Take over from the inline script when React attaches the ref.
  row.profileObserver?.disconnect();
  const observer = new ResizeObserver(() => {
    const width = row.getBoundingClientRect().width;
    if (!width) return;

    const items = row.querySelectorAll<HTMLElement>(":scope > span");
    const gap = Number.parseFloat(getComputedStyle(row).columnGap);
    // Reserve enough digits even when resizing from a wider layout.
    counter.textContent = `+${items.length.toLocaleString(row.lang)}`;
    const limit = width - button.getBoundingClientRect().width - gap;
    let used = 0;
    let visible = 0;
    for (const item of items) {
      used += item.getBoundingClientRect().width + (used ? gap : 0);
      if (used <= limit) visible++;
    }
    if (used <= width) visible = items.length;
    items.forEach((item, index) => {
      item.toggleAttribute("data-visible", index < visible);
    });
    const hidden = items.length - visible;
    button.toggleAttribute("data-visible", hidden > 0);
    counter.textContent = `+${hidden.toLocaleString(row.lang)}`;
  });
  row.profileObserver = observer;
  observer.observe(row);
  return () => observer.disconnect();
}

const subscribe = () => () => undefined;

function ProfileListScript() {
  // Match the server HTML during hydration. Client navigation uses the row ref
  // directly, so React never needs to create a script element in the browser.
  const serverRender = useSyncExternalStore(
    subscribe,
    () => false,
    () => true,
  );
  if (!serverRender) return null;

  return (
    <script suppressHydrationWarning>
      {`(${observeProfileList.toString()})(document.currentScript.previousElementSibling)`}
    </script>
  );
}

export function ProfileList({
  items,
  variant,
  language,
}: {
  items: ProfileItem[];
  variant: "badges" | "names";
  language: Language;
}) {
  const counterId = useId();
  const [expanded, setExpanded] = useState(false);
  const messages = getMessages(language).player;
  const label = variant === "badges" ? messages.badges : messages.previousNames;

  if (!items.length) return null;
  const action = expanded ? messages.collapseList : messages.expandList;

  return (
    <section className={styles.row} aria-label={label}>
      <h2>{label}</h2>
      <div
        ref={expanded ? null : (row) => observeProfileList(row)}
        lang={language}
        className={styles[variant]}
        data-expanded={expanded}
      >
        {items.map((item) => (
          <span key={item.id} style={item.style} suppressHydrationWarning>
            {item.label}
          </span>
        ))}
        <button
          type="button"
          className={styles.toggle}
          aria-label={`${action}: ${label}`}
          aria-expanded={expanded}
          aria-describedby={expanded ? undefined : counterId}
          suppressHydrationWarning
          onClick={() => setExpanded(!expanded)}
        >
          <span id={counterId} suppressHydrationWarning>
            {expanded
              ? messages.collapseList
              : `+${items.length.toLocaleString(language)}`}
          </span>
          <svg
            width="12"
            height="12"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.5"
            aria-hidden="true"
          >
            <path d="m6 9 6 6 6-6" />
          </svg>
        </button>
      </div>
      <ProfileListScript />
    </section>
  );
}
