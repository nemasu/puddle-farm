import assert from "node:assert/strict";
import { setTimeout as delay } from "node:timers/promises";
import { writeFile } from "node:fs/promises";
import { checkMatchupStreaming } from "./matchup-streaming.mjs";
const id="9007199254740993";
const playerPath=`/player/${id}/SO`;
const path=`${playerPath}/2/0`;
const previewChart = 'section[aria-labelledby=recent-chart-title] svg[role=img]';
const previewReady = `!!document.querySelector(${JSON.stringify(previewChart)})`;

const profileReady = `!!document.querySelector("main [data-avatar-frame] img")
  && document.querySelector("main [data-profile-comment] p")?.textContent.startsWith("Hello <comment>")
  && document.querySelector("main header").textContent.includes("Old Alias")`;

export async function checkLadderPlayerSsr({read,state,baseURL}) {
  for(const language of ["en","ko"]) {
    const cookie=`ggst-language=${language}; ggst-design=ladder`;
    const start = state.requests.length;
    const result=await read(`${path}?profile=full`,"Sol",cookie);
    const reads = state.requests.slice(start);
    for (const resource of ["player", "alias", "avatar", "comment"]) {
      assert.equal(reads.filter(url => url === `/api/${resource}/${id}`).length, 1, `one ${resource} request`);
    }
    const {document}=result;
    assert.equal(result.response.status,200);
    assert.ok(document.querySelector('#recent-chart-title a[href$="?view=rating&profile=full"]'));
    assert.ok(document.querySelector('#recent-matchups-title a[href$="?view=matchups&profile=full"]'));
    assert.ok(document.querySelector('#player-history-title a[href$="?view=history&profile=full#player-history"]'));
    assert.ok([...document.querySelectorAll('meter')].some(meter=>meter.value===1 && meter.max===2),'recent win-rate bars render on the server');
    assert.equal(document.querySelector("[data-site-design]").dataset.siteDesign,"ladder");
    assert.equal(document.querySelector("main h1").textContent,"Player <SSR>");
    assert.equal(document.querySelector('[data-player-history] summary a[href="/player/76561198000000001/KY"]').textContent,"Opponent <1>");
    assert.ok(document.querySelector("[data-player-history] summary").textContent.includes("Opponent tag"),"opponent tags are visible without expanding history");
    assert.ok(document.querySelector(`a[href="/player/${id}/KY?profile=full"]`));
    assert.ok(document.querySelector('a[href="/player/76561198000000001/KY"]'));
    const matchBody=document.querySelector('[data-player-history] details > div');
    assert.ok(matchBody.querySelector("[data-history-matches] > li"));
    assert.deepEqual(
      Array.from(document.querySelectorAll('[data-player-history] details summary img[title$=" · Nexus"]'), (img) => img.alt),
      [language === "ko" ? "상대 조작 방식 · Nexus" : "Opponent controls · Nexus"],
    );
    assert.deepEqual(
      Array.from(matchBody.querySelector("[data-history-matches] > li").querySelectorAll("img"), (img) => img.alt),
      ["Classic"],
    );
    assert.ok(!matchBody.textContent.includes("Opponent <1>"));
    assert.ok(document.querySelector('nav a[aria-current="page"][href$="/SO?profile=full"]'));
    assert.ok(!document.querySelector("main").textContent.includes("편차"));
    const header = document.querySelector("main header");
    assert.ok(header.querySelector('[data-avatar-frame] img[src^="data:image/png;base64,"]'));
    assert.equal(header.querySelector("[data-avatar-frame] svg"), null);
    assert.equal(header.querySelector("p").textContent, "Hello <comment>");
    assert.ok(header.textContent.includes("Old Alias"));
    assert.ok(header.textContent.includes("Player tag"));
    assert.ok(document.querySelector('[data-player-history]').textContent.includes(language==="ko"?"경기 기록":"Match history"));
    assert.ok(document.querySelector('meta[name=description]').content.includes(language==="ko"?"플레이어":"player"));
    assert.equal((await read(`/player/${id}`,"Sol",cookie)).response.headers.get("location"),`/player/${id}/SO`);
    assert.equal((await read('/player/999/SO',"Sol",cookie)).response.status,404);
    const missing=await read(`/player/${id}/UNKNOWN`,"Sol",cookie);
    assert.ok(missing.document.querySelector('main').textContent.includes(language==="ko"?"이 캐릭터의 레이팅이 없습니다":"No ratings for this character"));
  }
  const cookie="ggst-language=ko; ggst-design=ladder";
  const fullHistory = (await read(`${playerPath}?view=history`, "Sol", "ggst-language=en; ggst-design=ladder")).document;
  const sets = fullHistory.querySelectorAll("[data-player-history] details");
  assert.deepEqual(
    Array.from(sets[1].querySelectorAll('summary img[title*=" · "]'), (img) => img.alt),
    ["Your controls · Classic", "Opponent controls · Nexus"],
  );
  assert.equal(sets[1].querySelectorAll("[data-history-matches] img").length, 0);
  assert.equal(sets[2].querySelectorAll('img[title*=" · "], [data-history-matches] img').length, 0);
  state.profileMissing = true;
  try {
    const header = (await read(`${path}?profile=full`, "Sol", cookie)).document.querySelector("main header");
    assert.equal(header.querySelector("[data-avatar-frame] img, p"), null);
    assert.ok(header.querySelector("[data-avatar-frame] svg"), "missing avatar keeps its placeholder");
    assert.ok(header.querySelector("button[aria-label]"), "profile refresh is still available");
  } finally { state.profileMissing = false; }
  state.historyFailure=true;
  try {
    assert.ok((await read(path,"Sol",cookie)).document.querySelector('[data-player-history] [role=alert]'));
    const later = (await read(`${playerPath}?view=history&page=2`,"Sol",cookie)).document;
    assert.ok(later.querySelector('[data-player-history] nav a[rel=prev][href*="page=1"]'), "history errors keep previous-page navigation");
  }
  finally {state.historyFailure=false;}
  state.mode="empty";
  try { assert.ok((await read(path,"Sol",cookie)).document.querySelector('[data-player-history]').textContent.includes('경기 기록이 없습니다')); }
  finally {state.mode="success";}
  state.mode="failure";
  try { assert.ok((await read(path,"Sol",cookie)).document.querySelector('main [role=alert]').textContent.includes('플레이어 정보를')); }
  finally {state.mode="success";}
  await checkMatchupStreaming({baseURL,state},`${playerPath}?view=matchups`,{cookie:"ggst-language=en; ggst-design=ladder",fallback:"Loading matchup statistics…",complete:"Global WR",ready:"Player &lt;SSR&gt;"});
}
async function choose(call,baseURL,language="ko",design="ladder") {
 for(const [name,value] of [["ggst-language",language],["ggst-design",design]]) await call("Network.setCookie",{name,value,url:`${baseURL}/`,path:""});
}
async function click(call,evaluate,selector) {
 const point=await evaluate(`(()=>{const el=document.querySelector(${JSON.stringify(selector)}); el.scrollIntoView({block:'center'}); const r=el.getBoundingClientRect();return {x:r.x+r.width/2,y:r.y+r.height/2};})()`);
 await call("Input.dispatchMouseEvent",{type:"mousePressed",...point,button:"left",clickCount:1});
 await call("Input.dispatchMouseEvent",{type:"mouseReleased",...point,button:"left",clickCount:1});
}
export async function checkLadderPlayerBrowser({call,evaluate,waitFor,navigate,requests},{baseURL,state}) {
 await choose(call,baseURL);
 await navigate(`${baseURL}/top_global/2/0`);
 await evaluate('window.__oldPlayerMain=document.querySelector("main"); true');
 state.historyResponses=[];
 state.slowProfile=true; state.profileResponses=[];
 try {
  await click(call,evaluate,`main a[href="/player/${id}/SO"]`);
  for(let i=0;i<100 && (!state.historyResponses.length || state.pendingProfile<3);i++) await delay(50);
  assert.equal(state.pendingProfile, 3, "public profile reads run in parallel with history");
  assert.ok(state.historyResponses.length,"core history request is held");
  await delay(150);
  assert.equal(await evaluate('document.querySelector("main")===window.__oldPlayerMain'),true,"keep rankings visible while core player history loads");
  state.historyResponses.splice(0).forEach(finish=>finish());
  await waitFor('!!document.querySelector("[data-player-history] summary a")');
  assert.equal(state.pendingProfile, 3, "history is usable before optional profile data");
  state.profileResponses.splice(0).forEach(finish=>finish());
  await waitFor(profileReady);
  assert.equal(await evaluate('document.querySelector("[data-profile-comment] button") === null'), true, "short comments have no toggle");
 } finally {
  state.historyResponses.splice(0).forEach(finish=>finish()); delete state.historyResponses;
  state.profileResponses.splice(0).forEach(finish=>finish()); delete state.profileResponses;state.slowProfile=false;
 }
 state.profileComment = "Hello <comment> A status message that fits on a wide screen.";
 await call("Emulation.setDeviceMetricsOverride", {width:320,height:900,deviceScaleFactor:1,mobile:true});
 await navigate(`${baseURL}${path}`);
 await waitFor('!!document.querySelector("[data-profile-comment] button")');
 await call("Emulation.setDeviceMetricsOverride", {width:1440,height:900,deviceScaleFactor:1,mobile:false});
 await waitFor('!document.querySelector("[data-profile-comment] button")');

 state.profileComment = `Hello <comment> ${"Long profile comment. ".repeat(14)}`;
 for(const width of [1440,390,320]) {
  await call("Emulation.setDeviceMetricsOverride",{width,height:1100,deviceScaleFactor:1,mobile:width<600});
  state.slowProfile = true;
  state.profileResponses = [];
  try {
    await call("Page.navigate", {url: `${baseURL}${path}`});
    await waitFor(`location.pathname === "${path}" && !!document.querySelector("[data-player-history] summary a")`);
    await evaluate("document.fonts.ready.then(()=>true)");
    assert.equal(state.pendingProfile, 3, "profile still pending");
    const measure = () => evaluate(`["main [data-avatar-frame]", "[data-player-history]"].map(selector => {
      const rect = document.querySelector(selector).getBoundingClientRect();
      return [rect.width, rect.top + scrollY];
    })`);
    const initialLayout = await measure();
    state.profileResponses.splice(0).forEach(finish=>finish());
    await waitFor(profileReady);
    await waitFor('!!document.querySelector("[data-profile-comment] button")');
    assert.deepEqual(await measure(), initialLayout, `profile arrival keeps the history in place at ${width}px`);
  } finally {
    state.profileResponses.splice(0).forEach(finish=>finish());
    delete state.profileResponses;
    state.slowProfile = false;
  }
  assert.ok(await evaluate(`(() => {
    const row = document.querySelector("[data-profile-comment]");
    const [preview, toggle] = row.children;
    const style = getComputedStyle(preview);
    return preview.scrollWidth > preview.clientWidth
      && style.textOverflow === "ellipsis"
      && row.clientHeight === preview.clientHeight
      && toggle.getBoundingClientRect().right <= row.getBoundingClientRect().right;
  })()`), `long comments truncate on one line alongside the toggle at ${width}px`);
  await waitFor(previewReady);
  const aliases = await evaluate(`[...document.querySelectorAll('section[aria-label="이전 이름"] [data-expanded] > span')].map(element => element.textContent)`);
  assert.deepEqual(aliases, ["Zeta", "Old Alias", "Alpha"], "Ladder keeps newest-first alias order and hides the current name");
  assert.equal(await evaluate('document.documentElement.scrollWidth<=innerWidth'),true,`player overflow ${width}px`);
  await evaluate('scrollTo(0,0)');
  await writeFile(`/tmp/puddle-public-ladder-player-${width}.png`,Buffer.from((await call('Page.captureScreenshot',{format:'png'})).data,'base64'));
 }
 await click(call, evaluate, "[data-profile-comment] button");
 await waitFor('!!document.querySelector("[data-profile-comment][data-expanded=true]")');
 assert.equal(await evaluate('document.querySelector("[data-profile-comment] > p").textContent'), state.profileComment);
 assert.equal(await evaluate('getComputedStyle(document.querySelector("[data-profile-comment] > p")).whiteSpace'), "normal");
 assert.equal(await evaluate('document.querySelector("[data-profile-comment] button") === null'), true, "expanded comments have no toggle");
 delete state.profileComment;
 await evaluate("window.__playerNavigation = true");
 for (const character of ["KY", "SO"]) {
  const href = `/player/${id}/${character}`;
  await click(call, evaluate, `#player-character-cards a[href="${href}"]`);
  await waitFor(`location.pathname === "${href}" && !!document.querySelector('#player-character-cards a[href="${href}"][aria-current="page"]')`);
  assert.equal(await evaluate("window.__playerNavigation"), true, "switch characters via client navigation");
  assert.equal(await evaluate('document.querySelectorAll("main header [data-expanded] + script").length'), 0, "client navigation must not insert profile scripts");
  await waitFor('document.querySelectorAll("main header [data-expanded=false]:has(> [data-visible])").length === 2');
 }
 await click(call,evaluate,'#recent-matchups-title a');
 await waitFor('!!document.querySelector("[data-matchup-sort=winrate]")');
 await click(call,evaluate,'[data-matchup-sort=winrate]');
 await waitFor('document.querySelector("meter").value===60 && document.querySelector("[data-matchup-sort=winrate]").getAttribute("aria-pressed")==="true"');
 await click(call,evaluate,'[data-matchup-sort=winrate]');
 await waitFor('document.querySelector("meter").value===80');
 await click(call,evaluate,'[data-matchup-sort=total]');
 await waitFor('document.querySelector("[data-matchup-sort=total]").getAttribute("aria-pressed")==="true"');
 for (const width of [1440, 320]) {
  await call("Emulation.setDeviceMetricsOverride", {width, height: 900, deviceScaleFactor: 1, mobile: width < 600});
  await evaluate('document.querySelector("#player-matchups-title").scrollIntoView({block:"center"})');
  await waitFor('document.querySelector("[data-matchup-view=bars] img")?.naturalWidth > 0');
  assert.match(await evaluate('document.querySelector("[data-matchup-view=bars] img").getAttribute("src")'), /^\/_next\/static\/media\//);
  for (const view of ["bars", "table"]) {
   await click(call,evaluate,`[data-matchup-view-control=${view}]`);
   await waitFor(`!!document.querySelector("[data-matchup-view=${view}]:not([hidden])")`);
   assert.equal(await evaluate('document.documentElement.scrollWidth <= innerWidth'), true, `matchup ${view} overflow at ${width}px`);
   await evaluate('document.querySelector("#player-matchups-title").closest("section").scrollIntoView({block:"center"})');
   await writeFile(`/tmp/puddle-public-player-matchups-${view}-${width}.png`,Buffer.from((await call("Page.captureScreenshot",{format:"png"})).data,"base64"));
  }
  await click(call,evaluate,'[data-matchup-view-control=bars]');
 }
 const start=requests.length;
 await navigate(`${baseURL}${path}`);
 await waitFor(previewReady);
 assert.ok(!requests.slice(start).some(url=>/\/api\/(player|ratings|matchups|alias|comment|avatar)\//.test(url)),"no initial browser dataset refetch");
 await click(call,evaluate,'#recent-matchups-title a');
 await waitFor('!!document.querySelector("#player-matchups-title select") || !!document.querySelector("[data-matchup-view-control=table]")');
 const beforePeriod = state.requests.length;
 await evaluate('const period = document.querySelector("#player-matchups-title").closest("section").querySelector("select"); period.value = "4"; period.dispatchEvent(new Event("change", {bubbles:true}));');
 await waitFor(`performance.getEntriesByType("resource").some(entry => entry.name.endsWith("/api/matchups/${id}/SO/4"))`);
 await waitFor('!!document.querySelector("[data-matchup-view=bars]:not([hidden]) meter")');
 assert.ok(state.requests.slice(beforePeriod).includes(`/api/matchups/${id}/SO/4`), "overview uses the shared period selector");
 await click(call,evaluate,'[data-matchup-view-control=table]');
 await waitFor('!!document.querySelector("[data-matchup-view=table]:not([hidden]) [data-character]")');
 assert.equal(await evaluate('document.querySelector("#player-matchups-title").closest("section").querySelector("select").value'), "4");
 await click(call,evaluate,'[data-matchup-view-control=tierlist]');
 await waitFor('document.querySelector("[data-matchup-view=tierlist]:not([hidden])")?.textContent.includes("개인 승률 기준")');

 await navigate(`${baseURL}${path}`);
 await click(call,evaluate,'[data-player-history] details summary > svg');
 assert.equal(await evaluate('document.querySelector("[data-player-history] details").open'),true);
 await waitFor(`Array.from(document.querySelectorAll('[data-history-matches] > li:first-child img')).filter(img => img.complete && img.naturalWidth === 48).length === 1`);
 const gameCount = 'document.querySelectorAll("[data-history-matches] > li").length';
 assert.equal(await evaluate(gameCount), 2);
 await click(call,evaluate,'[data-player-history] button[class*="loadMore"]');
 await waitFor(`${gameCount} === 4`);
 await click(call,evaluate,'#player-history-title a');
 await waitFor('location.search === "?view=history"');
 await evaluate('const page = document.querySelector("#player-history input[name=page]"); page.value = "2"; page.form.requestSubmit()');
 await waitFor('location.pathname.endsWith("/SO") && location.search === "?view=history&page=2"');
 await waitFor('document.querySelector("#player-history [aria-current=page]")?.textContent.trim() === "2"');
 assert.ok(state.requests.includes(`/api${playerPath}/history?count=47&offset=44`));

 await navigate(`${baseURL}${path}`);
 await click(call,evaluate,'#recent-chart-title a');
 await waitFor('!!document.querySelector("main .player-rating-plot svg")');
 await evaluate('Array.from(document.querySelectorAll("main button")).find(b=>b.textContent.trim()==="뱅퀴셔 이전 기록 보기").click()');
 await waitFor('Array.from(document.querySelectorAll("main button")).some(b=>b.textContent.trim()==="뱅퀴셔 기록 보기") && !!document.querySelector("main .player-rating-plot svg")');
 assert.ok(state.requests.includes(`/api/ratings/${id}/SO/200?pre_vanquisher=true`));
 await navigate(`${baseURL}${path}`);
 const oldSync=state.playerSyncs;
 await evaluate('document.querySelector(\'button[aria-label="게임에서 레이팅 동기화"]\').click()');
 await waitFor(`document.querySelector("main").textContent.includes(${JSON.stringify(String(1800+(oldSync+1)*10))})`);
 await choose(call,baseURL,"en","ladder");
 await navigate(`${baseURL}${path}`);
 assert.equal(await evaluate('document.querySelector("[data-site-design]").dataset.siteDesign'),"ladder");
 assert.equal(await evaluate('document.querySelector("#player-history-title").textContent'),"Match history");
 assert.equal(await evaluate('document.querySelector("[data-player-history] details").open'),false);
 await click(call,evaluate,'[data-player-history] summary a[href="/player/76561198000000001/KY"]');
 await waitFor(`location.pathname === "/player/76561198000000001/KY" && ${previewReady}`);
 await choose(call,baseURL,"ko","classic");
 await navigate(`${baseURL}${path}`);
 assert.equal(await evaluate('document.querySelector("[data-site-design]").dataset.siteDesign'),"classic");
 await waitFor('Array.from(document.querySelectorAll(".player-rating-plot svg text")).some(label => label.textContent === "11월 13일")');
 assert.equal(await evaluate('Array.from(document.querySelectorAll(".player-rating-plot svg text")).filter(label => label.textContent === "11월 13일").length'), 1, "same-day games share one localized date label");
 await choose(call,baseURL,"en","classic");
}
export async function checkLadderPlayerWithoutScripts({call,evaluate,waitFor,navigate},{baseURL}) {
 await choose(call,baseURL);
 await navigate(`${baseURL}${path}`);
 await click(call,evaluate,'main header noscript a[href="?profile=full"]');
 await waitFor('location.search === "?profile=full" && document.readyState === "complete"');
 assert.ok(await evaluate('document.querySelector("main [data-avatar-frame] img")?.naturalWidth > 0'));
 assert.equal(await evaluate('document.querySelector("main [data-profile-comment] p")?.textContent'), "Hello <comment>");
 assert.ok((await evaluate('document.querySelector("[data-player-history]").textContent')).includes('Opponent <1>'));
 await click(call,evaluate,'[data-player-history] summary > svg');
 assert.equal(await evaluate('document.querySelector("[data-player-history] details").open'),true);
 await click(call,evaluate,'#player-history-title a');
 await waitFor('location.search === "?view=history&profile=full" && document.readyState === "complete"');
 await evaluate('document.fonts.ready.then(()=>true)');
 const firstPageForm = '[data-player-history] nav form';
 assert.equal(await evaluate(`document.querySelector('${firstPageForm} input[name="profile"]').value`), "full");
 await click(call,evaluate,'[data-player-history] nav a[rel=next]');
 await waitFor('location.search === "?view=history&page=2&profile=full" && document.readyState === "complete"');
 await click(call,evaluate,`nav a[href="/player/${id}/KY?view=history&profile=full"]`);
 await waitFor('location.pathname.endsWith("/KY") && location.search === "?view=history&profile=full"');
 assert.ok(await evaluate('document.querySelector("main [data-avatar-frame] img")?.naturalWidth > 0'));
 assert.equal(await evaluate('document.querySelector("main [data-profile-comment] p")?.textContent'), "Hello <comment>");
 await choose(call,baseURL,"en","classic");
}
