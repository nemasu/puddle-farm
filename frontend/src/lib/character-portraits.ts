import { getCharacter } from "./ladder-characters";

// Square crops matching the official Fan Kit previews, in the 1600px source art.
// https://www.guiltygear.com/ggst/en/fankit/
const portraitCrops: Record<string, readonly [number, number, number]> = {
  SO: [703, 162, 190],
  KY: [793, 153, 182],
  MA: [697, 366, 188],
  AX: [793, 156, 182],
  CH: [751, 140, 182],
  PO: [877, 243, 142],
  FA: [815, 130, 272],
  MI: [690, 143, 202],
  ZA: [709, 276, 186],
  RA: [702, 276, 182],
  LE: [740, 392, 160],
  NA: [751, 378, 160],
  GI: [777, 300, 188],
  AN: [682, 183, 180],
  IN: [689, 259, 182],
  GO: [749, 90, 172],
  JC: [703, 252, 216],
  HA: [596, 253, 234],
  BA: [673, 432, 206],
  TE: [918, 230, 164],
  BI: [764, 227, 206],
  SI: [757, 235, 186],
  BE: [146, 555, 396],
  AS: [819, 309, 164],
  JN: [724, 234, 142],
  EL: [641, 133, 248],
  AB: [682, 398, 182],
  SL: [662, 246, 168],
  DI: [779, 449, 174],
  VE: [534, 436, 174],
  UN: [451, 146, 222],
  LU: [322, 494, 266],
  JA: [623, 421, 200],
  RK: [621, 444, 238],
  RG: [675, 124.5, 173],
};

export function getCharacterPortrait(short: string) {
  const character = getCharacter(short);
  if (!character || !Object.hasOwn(portraitCrops, short)) return undefined;
  const [x, y, size] = portraitCrops[short];
  return { art: character.art, x, y, size };
}
