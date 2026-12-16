import assert from "node:assert/strict";
import { setTimeout as delay } from "node:timers/promises";
import { writeFile } from "node:fs/promises";
import { checkMatchupStreaming } from "./matchup-streaming.mjs";
const id="9007199254740993";
const playerPath=`/player/${id}/SO`;
const path=`${playerPath}/2/0`;
const previewChart = 'section[aria-labelledby=recent-chart-title] svg[role=img]';
const previewReady = `!!document.querySelector(${JSON.stringify(previewChart)})`;

export async function checkLadderPlayerSsr({read,state,baseURL}) {
  for(const language of ["en","ko"]) {
    const cookie=`ggst-language=${language}; ggst-design=ladder`;
    const result=await read(path,"Sol",cookie);
    const {document}=result;
    assert.equal(result.response.status,200);
    assert.ok(document.querySelector('#recent-chart-title a[href$="?view=rating"]'));
    assert.ok(document.querySelector('#recent-matchups-title a[href$="?view=matchups"]'));
    assert.ok(document.querySelector('#player-history-title a[href$="?view=history#player-history"]'));
    assert.ok([...document.querySelectorAll('meter')].some(meter=>meter.value===1 && meter.max===2),'recent win-rate bars render on the server');
    assert.equal(document.querySelector("[data-site-design]").dataset.siteDesign,"ladder");
    assert.equal(document.querySelector("main h1").textContent,"Player <SSR>");
    assert.equal(document.querySelector('[data-player-history] summary a[href="/player/76561198000000001/KY"]').textContent,"Opponent <1>");
    assert.ok(document.querySelector("[data-player-history] summary").textContent.includes("Opponent tag"),"opponent tags are visible without expanding history");
    assert.ok(document.querySelector(`a[href="/player/${id}/KY"]`));
    assert.ok(document.querySelector('a[href="/player/76561198000000001/KY"]'));
    const matchBody=document.querySelector('[data-player-history] details > div');
    assert.ok(matchBody.querySelector("[data-history-matches] > li"));
    assert.ok(!matchBody.textContent.includes("Opponent <1>"));
    assert.ok(document.querySelector('nav a[aria-current="page"][href$="/SO"]'));
    assert.ok(!document.querySelector("main").textContent.includes("편차"));
    assert.ok(document.querySelector('img[src^="data:image/png;base64,"]'));
    assert.ok(document.querySelector('[data-player-history]').textContent.includes(language==="ko"?"경기 기록":"Match history"));
    assert.ok(document.querySelector('meta[name=description]').content.includes(language==="ko"?"플레이어":"player"));
    assert.equal((await read(`/player/${id}`,"Sol",cookie)).response.headers.get("location"),`/player/${id}/SO`);
    assert.equal((await read('/player/999/SO',"Sol",cookie)).response.status,404);
    const missing=await read(`/player/${id}/UNKNOWN`,"Sol",cookie);
    assert.ok(missing.document.querySelector('main').textContent.includes(language==="ko"?"이 캐릭터의 레이팅이 없습니다":"No ratings for this character"));
  }
  const cookie="ggst-language=ko; ggst-design=ladder";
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
  for(let i=0;i<100&&!state.historyResponses.length;i++) await delay(50);
  assert.ok(state.historyResponses.length,"core history request is held");
  await delay(150);
  assert.equal(await evaluate('document.querySelector("main")===window.__oldPlayerMain'),true,"keep rankings visible while core player history loads");
  state.historyResponses.splice(0).forEach(finish=>finish());
  await waitFor('!!document.querySelector("[data-player-history]")');
  assert.ok(state.pendingProfile>0,"optional profile requests must not block the player page");
 } finally {
  state.historyResponses.splice(0).forEach(finish=>finish()); delete state.historyResponses;
  state.profileResponses.splice(0).forEach(finish=>finish()); delete state.profileResponses;state.slowProfile=false;
 }
 for(const width of [1440,390,320]) {
  await call("Emulation.setDeviceMetricsOverride",{width,height:1100,deviceScaleFactor:1,mobile:width<600});
  state.slowProfile=true; state.profileResponses=[];
  try {
   await call("Page.navigate",{url:`${baseURL}${path}`});
   await waitFor(`${previewReady} && !!document.querySelector("[data-player-history]")`);
   await evaluate('document.fonts.ready.then(()=>true)');
   const measure=()=>evaluate(`(()=>{const selectors=['main h1','main [data-avatar-frame]'];return selectors.map(selector=>{const el=document.querySelector(selector);const r=el.getBoundingClientRect();return [r.x,r.y+scrollY,r.width,r.height]});})()`);
   const before=await measure();
   assert.ok(state.pendingProfile>0);
   state.profileResponses.splice(0).forEach(finish=>finish());
   await waitFor('document.querySelector("main").textContent.includes("Hello <comment>") && document.querySelector("main").textContent.includes("Old Alias") && !!document.querySelector("main [data-avatar-frame] img")');
   const aliases = await evaluate(`[...document.querySelectorAll('section[aria-label="이전 이름"] [data-expanded] > span')].map(element => element.textContent)`);
   assert.deepEqual(aliases, ["Zeta", "Old Alias", "Alpha"], "Ladder keeps newest-first alias order and hides the current name");
   assert.deepEqual(await measure(),before,`no profile shift at ${width}px`);
   assert.equal(await evaluate('document.documentElement.scrollWidth<=innerWidth'),true,`player overflow ${width}px`);
   await evaluate('scrollTo(0,0)');
   await writeFile(`/tmp/puddle-public-ladder-player-${width}.png`,Buffer.from((await call('Page.captureScreenshot',{format:'png'})).data,'base64'));
  } finally {state.profileResponses.splice(0).forEach(finish=>finish()); delete state.profileResponses;state.slowProfile=false;}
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
 assert.ok((await evaluate('document.querySelector("[data-player-history]").textContent')).includes('Opponent <1>'));
 await click(call,evaluate,'[data-player-history] summary > svg');
 assert.equal(await evaluate('document.querySelector("[data-player-history] details").open'),true);
 await click(call,evaluate,'#player-history-title a');
 await waitFor('location.search === "?view=history"');
 await click(call,evaluate,'[data-player-history] nav a[rel=next]');
 await waitFor('location.search === "?view=history&page=2"');
 await click(call,evaluate,`nav a[href="/player/${id}/KY?view=history"]`);
 await waitFor('location.pathname.endsWith("/KY") && location.search === "?view=history"');
 await choose(call,baseURL,"en","classic");
}
