import { characterLabel } from "../../lib/ladder-characters";
import {
  CLASSIC_NAVIGATION,
  classicNavigationLabel,
  STATISTICS_PAGES,
} from "../../lib/navigation";
import { getCharacters } from "../../lib/server/characters";
import { getIngestionStatus } from "../../lib/server/ingestion";
import { getRequestPresentation } from "../../lib/server/site-preferences";
import NavigationControls from "./NavigationControls";

const fallbackLinkStyle = {
  color: "inherit",
  display: "inline-block",
  margin: "4px 8px",
};

export async function Navigation() {
  const { language, messages } = await getRequestPresentation();
  const [rawCharacters, initialMessage] = await Promise.all([
    loadCharacters(),
    getIngestionStatus(messages.common.ingestionError),
  ]);
  const characterNames = Object.fromEntries(
    Object.entries(rawCharacters).map(([short, name]) => [
      short,
      language === "ja" ? characterLabel(short, name, language) : name,
    ]),
  );
  return (
    <>
      <NavigationControls
        language={language}
        characterNames={characterNames}
        initialIngestionMessage={initialMessage}
      />
      <noscript>
        <nav
          aria-label={messages.common.noScriptNavigation}
          style={{ padding: "12px" }}
        >
          {CLASSIC_NAVIGATION.map(({ key, link }) => {
            const label = classicNavigationLabel(messages, key);
            if (key === "characters") {
              return (
                <details key={key}>
                  <summary>{label}</summary>
                  {Object.entries(characterNames).map(([short, name]) => (
                    <a
                      key={short}
                      href={`/top/${encodeURIComponent(short)}`}
                      style={fallbackLinkStyle}
                    >
                      {name}
                    </a>
                  ))}
                </details>
              );
            }
            if (key === "stats") {
              return (
                <details key={key}>
                  <summary>{label}</summary>
                  {STATISTICS_PAGES.map((page) => (
                    <a key={page} href={`/${page}`} style={fallbackLinkStyle}>
                      {messages.stats[page]}
                    </a>
                  ))}
                </details>
              );
            }
            return (
              <a key={key} href={`${link}`} style={fallbackLinkStyle}>
                {label}
              </a>
            );
          })}
          <form action="/search" method="get">
            <label>
              {messages.common.searchPlayers} <input name="q" type="search" />
            </label>
            <button type="submit">{messages.common.search}</button>
          </form>
        </nav>
      </noscript>
    </>
  );
}

async function loadCharacters(): Promise<Record<string, string>> {
  try {
    return await getCharacters();
  } catch (error) {
    console.error("Could not load the character menu:", error);
  }
  return {};
}
