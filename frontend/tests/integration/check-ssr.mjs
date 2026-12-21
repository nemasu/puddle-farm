// Run after npm run build. These assertions inspect HTML without browser scripts.
import {checkJapaneseSsr} from "./lib/japanese.mjs";
import {checkReviewFixes} from "./lib/review-fixes.mjs";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { JSDOM } from "jsdom";
import { withNextFixture } from "./lib/fixture.mjs";
import { checkPublicSsr } from "./lib/public-ssr.mjs";
import { checkLadderAboutSsr } from "./lib/ladder-about.mjs";
import { checkLadderDistributionSsr } from "./lib/ladder-distribution.mjs";
import { checkLadderMatchupsSsr } from "./lib/ladder-matchups.mjs";
import { checkLadderPopularitySsr } from "./lib/ladder-popularity.mjs";
import { checkLadderStatsSsr } from "./lib/ladder-stats.mjs";
import { checkLadderPlayerSsr } from "./lib/ladder-player.mjs";
import { checkLadderRankingsSsr } from "./lib/ladder-rankings.mjs";
import { checkLadderSsr } from "./lib/ladder.mjs";
import { checkSitePreferencesSsr } from "./lib/site-preferences.mjs";
import { checkMatchupStreaming } from "./lib/matchup-streaming.mjs";

await withNextFixture(async ({ state, baseURL }) => {
  for (const [acceptLanguage,cookie,expected] of [["ko-KR,en;q=.8","","ko"],["ja-JP,en;q=.8","","ja"],["fr-FR","","en"],["ko-KR","ggst-language=en","en"]]) {
    const response = await fetch(`${baseURL}/settings`, {headers:{"Accept-Language":acceptLanguage,Cookie:cookie}});
    assert.match(await response.text(),new RegExp(`<html[^>]*lang="${expected}"`));
  }
  const healthStart = state.requests.length;
  const health = await fetch(`${baseURL}/health`);
  assert.equal(health.status, 200);
  assert.equal(await health.text(), "healthy\n");
  assert.equal(health.headers.get("cache-control"), "no-store");
  assert.equal(state.requests.length, healthStart, "health probes must never call Rust");
  const robots = await fetch(`${baseURL}/robots.txt`);
  assert.equal(robots.status, 200);
  assert.equal(await robots.text(), await readFile(new URL("../../public/robots.txt", import.meta.url), "utf8"));
  assert.equal(health.headers.get("x-frame-options"), "SAMEORIGIN");
  assert.equal(health.headers.get("x-content-type-options"), "nosniff");
  assert.equal(health.headers.get("x-accel-buffering"), "no");
  let defaultDesignCookie = "";
  async function read(path, theme = "Sol", extraCookies = "") {
    const response = await fetch(`${baseURL}${path}`, {
      headers: { Cookie: `ggst-theme=${theme}; ${extraCookies}; ${defaultDesignCookie}` }, redirect: "manual",
      signal: AbortSignal.timeout(15_000),
    });
    const html = await response.text();
    const document = new JSDOM(html).window.document;
    if (response.status === 200 && document.querySelector("title")) {
      assert.ok(document.title.endsWith(" · GGST · Puddle Farm"), path);
      assert.equal(document.querySelector('meta[property="og:title"]').content, document.title, path);
      assert.equal(document.querySelector('meta[name="twitter:title"]').content, document.title, path);
      assert.equal(document.querySelector('meta[property="og:description"]').content, document.querySelector('meta[name="description"]').content, path);
      assert.equal(document.querySelector('meta[name="twitter:description"]').content, document.querySelector('meta[name="description"]').content, path);
    }
    return { response, html, document };
  }
  async function page(path, theme) {
    const result = await read(path, theme);
    assert.equal(result.response.status, 200, path);
    return result.document;
  }
  async function redirects(path, location) {
    const { response } = await read(path);
    assert.equal(response.status, 307, `redirect status for ${path}`);
    assert.equal(response.headers.get("Location"), location, path);
  }

  await checkReviewFixes({read,state,baseURL});
  await checkSitePreferencesSsr({ read });
  await checkJapaneseSsr({read,state});
  await checkLadderSsr({ read, state, baseURL });
  await checkLadderRankingsSsr({ read, state });
  await checkLadderPlayerSsr({ read, state, baseURL });
  await checkLadderStatsSsr({read,state,baseURL});
  await checkLadderPopularitySsr({read,state});
  await checkLadderMatchupsSsr({read,state,baseURL});
  await checkLadderDistributionSsr({read,state});
  await checkLadderAboutSsr({read,state});

  for (const design of ["ladder", "classic"]) {
    const cookie = `ggst-language=en; ggst-design=${design}`;
    const { document } = await read("/controls", "Sol", cookie);
    assert.equal(document.querySelector("main h1").textContent, "Controls");
    assert.deepEqual(
      Array.from(document.querySelectorAll("#control-games-title + div td"), (cell) => cell.textContent),
      ["200", "10", "5"],
    );
    assert.match(document.querySelector("#control-win-rates-title").parentElement.textContent, /Overall80\.0% \(8\/10\)20\.0% \(2\/10\)/);
    assert.match(document.querySelector("#control-win-rates-title").parentElement.textContent, /Sol Badguy80\.0% \(8\/10\)—/);
    if (design === "ladder") {
      assert.equal(document.querySelector('main nav [aria-current="page"]').getAttribute("href"), "/controls");
      assert.equal(document.querySelector('header nav a[href="/popularity"]').textContent, "Stats");
    } else {
      const menu = new JSDOM(document.querySelector("noscript nav")?.outerHTML ?? document.querySelector("noscript").textContent).window.document;
      const stats = Array.from(menu.querySelectorAll("details")).find((element) => element.querySelector("summary").textContent === "Stats");
      assert.deepEqual(Array.from(stats.querySelectorAll("a"), (link) => link.getAttribute("href")), ["/popularity", "/matchup", "/distribution", "/controls"]);
      assert.equal(menu.querySelector('a[href="/stats"]').textContent, "Activity");
    }
  }
  try {
    state.mode = "empty";
    assert.match((await read("/controls")).document.querySelector("main").textContent, /No games with recorded control types/);
    state.mode = "failure";
    assert.match((await read("/controls")).document.querySelector("main [role=alert]").textContent, /Could not load control statistics/);
  } finally {
    state.mode = "success";
  }

  // The following assertions exercise the Classic layout explicitly.
  defaultDesignCookie = "ggst-design=classic;";
  const document = await page("");
  assert.match(document.querySelector("main table").textContent, /SSR <Player>/);
  assert.ok(document.querySelector('main a[href="/player/76561198000000001/SO"]'));
  assert.match(document.querySelector("main").textContent, /Supporter/);
  assert.match(document.title, /Legend Leaderboard/);
  assert.equal(document.querySelector('link[rel="icon"]').getAttribute("href"), "/favicon.ico");
  assert.match(document.querySelector("footer").textContent, /Terms & Privacy/);
  assert.match((await page("/")).querySelector("main").textContent, /SSR <Player>/);
  assert.match((await page("/does/not/exist")).querySelector("main").textContent, /SSR <Player>/);
  const alias = await page("/legend", "Ky");
  const styles = (doc) => Array.from(doc.querySelectorAll("style"), (style) => style.textContent).join("");
  assert.notEqual(styles(document), styles(alias), "theme cookie must affect SSR styles");
  for (const path of ["/api/not-a-route", "/missing.js"]) {
    assert.equal((await read(path)).response.status, 404, `missing API/asset: ${path}`);
  }

  const first = await page("/top_global/2/0");
  assert.equal(first.querySelectorAll("main tbody tr").length, 2);
  assert.ok(first.querySelector('main a[href="/player/9007199254740993/SO"]'));
  assert.match(first.title, /Global Leaderboard/);
  assert.match(first.querySelector("main").textContent, /Next update in: \d+:\d{2}:\d{2}/);
  assert.equal(first.querySelector('main nav a[href="/top_global/2/2"]').textContent, "Next");
  assert.equal(first.querySelector('main input[name="page"]').getAttribute("value"), "1");
  const last = await page("/top_global/2/4");
  assert.equal(last.querySelectorAll("main tbody tr").length, 1);
  assert.ok(last.querySelector('main a[href="/top_global/2/2"]'));
  assert.ok(!Array.from(last.querySelectorAll("main nav a")).some((link) => link.textContent === "Next"));
  assert.equal(last.querySelector('main input[name="page"]').getAttribute("value"), "3");
  assert.match((await page("/top_global")).querySelector("main table").textContent, /Ranked <Player> 1/);
  assert.match((await page("/top_global/2")).querySelector("main table").textContent, /Ranked <Player> 1/);

  const beforeCharacter = state.requests.length;
  const character = await page("/top/KY/2/2");
  assert.match(character.querySelector("main h1").textContent, /Ky Kiske Leaderboard/);
  assert.match(character.title, /Ky Kiske Leaderboard/);
  assert.match(character.querySelector("main table").textContent, /Ranked <Player> 3/);
  assert.ok(character.querySelector('main a[href="/top/KY/2/4"]'));
  assert.equal(state.requests.slice(beforeCharacter).filter((url) => url === "/api/characters").length, 1, "metadata and navigation share the character request");
  await redirects("/top_global/2/0?page=3", "/top_global/2/4");
  await redirects("/top/KY/2/2?page=1", "/top/KY/2/0");
  await redirects("/top_global/2/2?page=bad", "/top_global/2/2");
  for (const path of ["/top_global/0/0", "/top_global/2/-1", "/top_global/2x/0", "/top_global/9007199254740993/0"]) {
    const before = state.requests.length;
    await redirects(path, "/");
    assert.ok(!state.requests.slice(before).some((url) => url.startsWith("/api/top?")), "invalid pagination must not reach Rust");
  }
  await redirects("/top/UNKNOWN", "/");

  const query = "ソル & a/b?";
  const searchPath = `/search?${new URLSearchParams({ q: query, exact: "true" })}`;
  const beforeSearch = state.requests.length;
  const search = await page(searchPath);
  assert.match(search.title, /Player Search/);
  assert.equal(search.querySelector("main tbody a").textContent, `Search <Player>: ${query}`);
  assert.equal(search.querySelector("main tbody a").getAttribute("href"), "/player/9007199254740993/SO");
  assert.equal(search.querySelector('main input[name="q"]').value, query);
  assert.equal(search.querySelector('main input[name="exact"]').checked, true);
  assert.ok(state.requests.slice(beforeSearch).includes(`/api/player/search?${new URLSearchParams({ search_string: query, exact: "true" })}`));
  const beforeBlank = state.requests.length;
  assert.match((await page("/search")).querySelector("main").textContent, /No results found/);
  assert.ok(!state.requests.slice(beforeBlank).some((url) => url.startsWith("/api/player/search")), "empty search must not fetch");
  await page("/search?q=first&q=second&exact=false&exact=true");
  assert.ok(state.requests.includes("/api/player/search?search_string=first&exact=false"));

  const playerId = "9007199254740993";
  const previewPath = `/player-preview/${playerId}?character=SO`;
  for (const agent of ["Discordbot", "Twitterbot", "facebookexternalhit"]) {
    const response = await fetch(`${baseURL}/player/${playerId}/SO`, { headers: { "User-Agent": agent } });
    const html = await response.text();
    const head = new JSDOM(html).window.document.head;
    assert.ok(head.querySelector('meta[property="og:title"]').content.includes("Puddle Farm"));
    assert.equal(head.querySelector('meta[property="og:url"]').content, `https://puddle.farm/player/${playerId}/SO`);
    assert.equal(head.querySelector('meta[property="og:image"]').content, `https://puddle.farm${previewPath}`);
    assert.equal(head.querySelector('meta[name="twitter:image"]').content, `https://puddle.farm${previewPath}`);
    assert.equal(head.querySelector('meta[name="twitter:card"]').content, "summary");
    assert.match(head.querySelector('meta[property="og:description"]').content, /Matches:/);
  }
  const preview = await fetch(`${baseURL}${previewPath}`);
  assert.equal(preview.status, 200);
  assert.equal(preview.headers.get("content-type"), "image/png");
  assert.equal(preview.headers.get("cache-control"), "no-store");
  const savedAvatar = await fetch(`${baseURL}/api/avatar/${playerId}`);
  assert.deepEqual(await preview.arrayBuffer(), await savedAvatar.arrayBuffer());

  await redirects(`/player/${playerId}`, `/player/${playerId}/SO`);
  const beforePlayer = state.requests.length;
  const player = await page(`/player/${playerId}/SO/2/0`);
  assert.equal(player.querySelector("main h1").textContent, "Player <SSR>");
  assert.match(player.title, /Player <SSR> · Sol Badguy · Vanquisher III Vindex · 1,800 DR · GGST · Puddle Farm/);
  const history = player.querySelector('section[aria-label="Match history"]');
  assert.match(history.textContent, /Opponent <1>/);
  assert.match(history.textContent, /Opponent tag/);
  const matchRow = history.querySelector('table[aria-label="Individual matches"] tbody tr');
  const summaryIcons = Array.from(history.querySelectorAll('table[aria-label="Match history"] > tbody > tr:first-child img[alt="Nexus"]'));
  assert.equal(summaryIcons.length, 1);
  const detailIcons = Array.from(matchRow.querySelectorAll("img"));
  assert.deepEqual(detailIcons.map((img) => img.alt), ["Classic"]);
  const controlIcons = [...detailIcons, ...summaryIcons];
  for (const img of controlIcons) {
    const icon = await fetch(new URL(img.getAttribute("src"), baseURL));
    assert.equal(icon.status, 200);
    assert.equal(icon.headers.get("Content-Type"), "image/png");
    assert.ok((await icon.arrayBuffer()).byteLength < 6 * 1024);
  }
  assert.ok(history.querySelector('a[href="/player/76561198000000001/KY"]'));
  assert.ok(history.querySelector(`a[href="/player/${playerId}/SO/2/2"]`));
  const playerRequests = state.requests.slice(beforePlayer);
  assert.equal(playerRequests.filter((url) => url === `/api/player/${playerId}`).length, 1, "metadata and page share the player read");
  assert.ok(playerRequests.includes(`/api/player/${playerId}/SO/history?count=2&offset=0`));
  assert.ok(playerRequests.includes(`/api/ratings/${playerId}/SO/100`));
  assert.match(player.body.textContent, /Global WR/, "completed SSR includes the streamed matchup table");
  assert.match(player.querySelector('img[alt="Player Avatar"]').getAttribute("src"), /^data:image\/png;base64,/);
  assert.equal(playerRequests.filter((url) => url === `/api/avatar/${playerId}`).length, 1);
  assert.match(player.body.textContent, /Hello <comment>/);
  state.avatarFailure = true;
  try {
    const unavailableAvatar = await page(`/player/${playerId}/SO/2/0`);
    assert.ok(unavailableAvatar.querySelector("[data-avatar-frame]"));
    assert.equal(unavailableAvatar.querySelector('img[alt="Player Avatar"]'), null);
    assert.match(unavailableAvatar.body.textContent, /Hello <comment>/);
  } finally {
    state.avatarFailure = false;
  }
  state.profileMissing = true;
  try {
    const logo = await readFile(new URL("../../public/logo192.png", import.meta.url));
    const portraits = [];
    for (const character of ["SO", "KY", "RG"]) {
      const response = await fetch(`${baseURL}/player-preview/${playerId}?character=${character}`);
      assert.equal(response.status, 200);
      assert.equal(response.headers.get("content-type"), "image/png");
      const png = Buffer.from(await response.arrayBuffer());
      assert.equal(png.readUInt32BE(16), 192);
      assert.equal(png.readUInt32BE(20), 192);
      assert.notDeepEqual(png, logo);
      portraits.push(png);
    }
    assert.equal(new Set(portraits.map((png) => png.toString("base64"))).size, portraits.length);
    const fallback = await fetch(`${baseURL}/player-preview/${playerId}`);
    assert.equal(fallback.status, 200);
    assert.deepEqual(Buffer.from(await fallback.arrayBuffer()), logo);
    const missingProfile = await page(`/player/${playerId}/SO/2/0`);
    assert.equal(missingProfile.querySelector('img[alt="Player Avatar"]'), null);
    assert.ok(!missingProfile.body.textContent.includes("Hello <comment>"));
    assert.ok([...missingProfile.querySelectorAll("button")].some(
      (button) => button.textContent.trim() === "Refresh avatar and comment",
    ));
    assert.match(missingProfile.querySelector('section[aria-label="Match history"]').textContent, /Opponent <1>/);
  } finally {
    state.profileMissing = false;
  }
  const older = await page(`/player/${playerId}/SO/2/2`);
  assert.match(older.querySelector('section[aria-label="Match history"]').textContent, /Opponent <2>/);
  assert.deepEqual(
    Array.from(older.querySelectorAll('table[aria-label="Match history"] > tbody > tr:first-child img:is([alt="Classic"], [alt="Nexus"])'), (img) => img.alt),
    ["Classic", "Nexus"],
  );
  assert.equal(older.querySelectorAll('table[aria-label="Individual matches"] img').length, 0);
  assert.ok(state.requests.includes(`/api/player/${playerId}/SO/history?count=3&offset=1`));
  const finalHistory = (await page(`/player/${playerId}/SO/2/4`)).querySelector('section[aria-label="Match history"]');
  assert.match(finalHistory.textContent, /Opponent <3>/);
  assert.ok(!Array.from(finalHistory.querySelectorAll("a")).some((link) => link.textContent === "Next"));
  const emptyHistory = await page(`/player/${playerId}/SO/2/50`);
  assert.match(emptyHistory.querySelector("main").textContent, /No matches found/);
  assert.match((await page(`/player/${playerId}/KY`)).querySelector("main").textContent, /Ky Kiske Rating/);
  assert.match((await page("/player/1a2b/SO")).querySelector("main h1").textContent, /Player <SSR>/);
  const beforeInvalidCharacter = state.requests.length;
  assert.match((await page(`/player/${playerId}/UNKNOWN`)).querySelector("main").textContent, /No ratings for this character/);
  assert.ok(!state.requests.slice(beforeInvalidCharacter).some((url) => url.includes("/history?")));
  for (const id of ["bad-id", "-1", "9223372036854775808", "999"]) {
    assert.equal((await read(`/player/${id}/SO`)).response.status, 404);
  }
  const beforeInvalidPagination = state.requests.length;
  assert.equal((await read(`/player/${playerId}/SO/0/0`)).response.status, 404);
  assert.ok(!state.requests.slice(beforeInvalidPagination).includes(`/api/player/${playerId}`), "invalid pagination must not trigger metadata reads either");
  state.playerEmpty = true;
  const beforePrivate = state.requests.length;
  assert.equal((await read(`/player/${playerId}/SO`)).response.status, 404);
  assert.ok(!state.requests.slice(beforePrivate).some((url) => /\/(history|alias|comment|avatar|ratings|matchups)/.test(url)), "empty player must not load dependent data");
  state.playerEmpty = false;
  state.historyFailure = true;
  const historyFailure = await page(`/player/${playerId}/SO`);
  assert.match(historyFailure.querySelector("main h1").textContent, /Player <SSR>/);
  assert.match(historyFailure.querySelector('main [role="alert"]').textContent, /Could not load match history/);
  state.historyFailure = false;
  state.slowProfile = true;
  const streaming = await fetch(`${baseURL}/player/${playerId}/SO/2/0`, { headers: { Cookie: "ggst-theme=Sol; ggst-design=classic" } });
  const reader = streaming.body.getReader();
  const decoder = new TextDecoder();
  let initial = "";
  while (!initial.includes("Opponent &lt;1&gt;")) {
    const chunk = await reader.read();
    assert.ok(!chunk.done, "core history must be rendered");
    initial += decoder.decode(chunk.value);
  }
  assert.ok(state.pendingProfile > 0, "optional profile calls must not delay core history");
  while (!(await reader.read()).done) { /* consume the remaining optional sections */ }
  state.slowProfile = false;
  await checkMatchupStreaming({ baseURL, state }, `/player/${playerId}/SO/2/0`, { cookie: "ggst-design=classic" });

  await checkPublicSsr({ page, read, baseURL, state });
  state.mode = "empty";
  assert.match((await page("")).querySelector("main").textContent, /No Legend players found/);
  assert.match((await page("/top_global")).querySelector("main").textContent, /No players found/);
  assert.match((await page("/search?q=nobody")).querySelector("main").textContent, /No results found/);
  state.mode = "failure";
  for (const path of ["", "/top_global", "/top/SO", "/search?q=test", `/player/${playerId}/SO`]) {
    const failed = await page(path);
    assert.match(failed.querySelector('main [role="alert"]').textContent, /Could not load/);
    assert.doesNotMatch(failed.querySelector("main").textContent, /No results found/);
  }
  state.mode = "success";
  state.healthWarning = "Ingestion stalled";
  assert.match((await page("")).querySelector('[role="alert"]').textContent, /Ingestion stalled/);
  console.log("SSR checks passed: all public pages, player history, saved preferences/time zones, CSV exports, exact IDs, metadata, redirects, optional streaming, and empty/failure states.");
});
