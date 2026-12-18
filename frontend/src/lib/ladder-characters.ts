import type { characterImages } from "./character-images";
import type { Language } from "./site-preferences";

type ArtworkPosition = { x: number; y: number; scale: number };

type Character = {
  en: string;
  ko: string;
  ja: string;
  art: keyof typeof characterImages;
  ranking: ArtworkPosition;
  profile: ArtworkPosition;
};

// Korean display names: https://www.guiltygear.com/ggst/kr/character/
// Japanese display names: https://www.guiltygear.com/ggst/jp/character/
const characters: Record<string, Character> = {
  SO: {
    en: "Sol Badguy",
    ko: "솔",
    ja: "ソル",
    art: "sol",
    ranking: { x: 818, y: 249, scale: 1 },
    profile: { x: -3.4, y: -27.2, scale: 1.45 },
  },
  KY: {
    en: "Ky Kiske",
    ko: "카이",
    ja: "カイ",
    art: "ky",
    ranking: { x: 870, y: 228, scale: 1 },
    profile: { x: -12.3, y: -27.7, scale: 1.5 },
  },
  MA: {
    en: "May",
    ko: "메이",
    ja: "メイ",
    art: "may",
    ranking: { x: 747, y: 462, scale: 1 },
    profile: { x: -2.8, y: -42.4, scale: 1.4 },
  },
  AX: {
    en: "Axl Low",
    ko: "액슬",
    ja: "アクセル",
    art: "axl",
    ranking: { x: 910, y: 245, scale: 1 },
    profile: { x: -11.2, y: -29.9, scale: 1.45 },
  },
  CH: {
    en: "Chipp Zanuff",
    ko: "치프",
    ja: "チップ",
    art: "chipp",
    ranking: { x: 840, y: 225, scale: 1 },
    profile: { x: 0.9, y: -28.9, scale: 1.7 },
  },
  PO: {
    en: "Potemkin",
    ko: "포템킨",
    ja: "ポチョムキン",
    art: "potemkin",
    ranking: { x: 932, y: 304, scale: 1 },
    profile: { x: -17, y: -29.7, scale: 1.45 },
  },
  FA: {
    en: "Faust",
    ko: "파우스트",
    ja: "ファウスト",
    art: "faust",
    ranking: { x: 927, y: 262, scale: 1 },
    profile: { x: -6.9, y: -23, scale: 1.2 },
  },
  MI: {
    en: "Millia Rage",
    ko: "밀리아",
    ja: "ミリア",
    art: "millia",
    ranking: { x: 793, y: 212, scale: 1 },
    profile: { x: -2.8, y: -23.8, scale: 1.3 },
  },
  ZA: {
    en: "Zato-1",
    ko: "자토",
    ja: "ザトー",
    art: "zato1",
    ranking: { x: 772, y: 335, scale: 1 },
    profile: { x: -3.7, y: -33.8, scale: 1.45 },
  },
  RA: {
    en: "Ramlethal Valentine",
    ko: "램리썰",
    ja: "ラムレザル",
    art: "ramlethal",
    ranking: { x: 771, y: 371, scale: 1 },
    profile: { x: 0.2, y: -36.9, scale: 1.35 },
  },
  LE: {
    en: "Leo Whitefang",
    ko: "레오",
    ja: "レオ",
    art: "leo",
    ranking: { x: 882, y: 444, scale: 1 },
    profile: { x: -5.5, y: -48.7, scale: 1.58 },
  },
  NA: {
    en: "Nagoriyuki",
    ko: "나고리유키",
    ja: "名残雪",
    art: "nagoriyuki",
    ranking: { x: 871, y: 462, scale: 1 },
    profile: { x: -6.3, y: -40.4, scale: 1.4 },
  },
  GI: {
    en: "Giovanna",
    ko: "지오바나",
    ja: "ジオヴァーナ",
    art: "giovanna",
    ranking: { x: 825, y: 400, scale: 1 },
    profile: { x: -1.6, y: -33.6, scale: 1.35 },
  },
  AN: {
    en: "Anji Mito",
    ko: "안지",
    ja: "闇慈",
    art: "anji",
    ranking: { x: 770, y: 265, scale: 1 },
    profile: { x: 0.6, y: -22.5, scale: 1.35 },
  },
  IN: {
    en: "I-No",
    ko: "이노",
    ja: "イノ",
    art: "ino",
    ranking: { x: 764, y: 340, scale: 1 },
    profile: { x: 0.8, y: -35.5, scale: 1.65 },
  },
  GO: {
    en: "Goldlewis Dickinson",
    ko: "골드루이스",
    ja: "ゴールドルイス",
    art: "goldlewis",
    ranking: { x: 853, y: 170, scale: 1 },
    profile: { x: -6.3, y: -17.7, scale: 1.25 },
  },
  JC: {
    en: "Jack-O",
    ko: "잭 오",
    ja: "ジャック・オー",
    art: "jacko",
    ranking: { x: 779, y: 352, scale: 1 },
    profile: { x: -0.3, y: -32.8, scale: 1.48 },
  },
  HA: {
    en: "Happy Chaos",
    ko: "해피 케이오스",
    ja: "ハッピーケイオス",
    art: "happychaos",
    ranking: { x: 715, y: 372, scale: 1 },
    profile: { x: 1.9, y: -31.3, scale: 1.35 },
  },
  BA: {
    en: "Baiken",
    ko: "바이켄",
    ja: "梅喧",
    art: "baiken",
    ranking: { x: 818, y: 525, scale: 1 },
    profile: { x: 0, y: -41.8, scale: 1.25 },
  },
  TE: {
    en: "Testament",
    ko: "테스타먼트",
    ja: "テスタメント",
    art: "testament",
    ranking: { x: 990, y: 290, scale: 1 },
    profile: { x: -17.9, y: -25.5, scale: 1.15 },
  },
  BI: {
    en: "Bridget",
    ko: "브리짓",
    ja: "ブリジット",
    art: "bridget",
    ranking: { x: 823, y: 318, scale: 1 },
    profile: { x: -8.2, y: -24.8, scale: 1.1 },
  },
  SI: {
    en: "Sin Kiske",
    ko: "신",
    ja: "シン",
    art: "sin",
    ranking: { x: 848, y: 304, scale: 1 },
    profile: { x: -7.2, y: -26.6, scale: 1.15 },
  },
  BE: {
    en: "Bedman?",
    ko: "베드맨?",
    ja: "ベッドマン？",
    art: "bedman",
    ranking: { x: 462, y: 729, scale: 1 },
    profile: { x: 3.8, y: -59.2, scale: 1.3 },
  },
  AS: {
    en: "Asuka R#",
    ko: "아스카 R♯",
    ja: "飛鳥＝R♯",
    art: "asuka",
    ranking: { x: 889, y: 355, scale: 1 },
    profile: { x: -11.8, y: -35.7, scale: 1.3 },
  },
  JN: {
    en: "Johnny",
    ko: "죠니",
    ja: "ジョニー",
    art: "johnny",
    ranking: { x: 749, y: 291, scale: 1 },
    profile: { x: -7.6, y: -31.5, scale: 1.4 },
  },
  EL: {
    en: "Elphelt Valentine",
    ko: "엘페르트",
    ja: "エルフェルト",
    art: "elphelt",
    ranking: { x: 733, y: 255, scale: 1 },
    profile: { x: -0.9, y: -21.7, scale: 1.22 },
  },
  AB: {
    en: "A.B.A",
    ko: "아바",
    ja: "アバ",
    art: "aba",
    ranking: { x: 795, y: 485, scale: 1.4 },
    profile: { x: -1.7, y: -35.8, scale: 1.1 },
  },
  SL: {
    en: "Slayer",
    ko: "슬레이어",
    ja: "スレイヤー",
    art: "slayer",
    ranking: { x: 740, y: 310, scale: 1 },
    profile: { x: 0.5, y: -27.8, scale: 1.2 },
  },
  DI: {
    en: "Queen Dizzy",
    ko: "퀸 디지",
    ja: "ディズィー",
    art: "dizzy",
    ranking: { x: 860, y: 510, scale: 1 },
    profile: { x: -8.5, y: -42.3, scale: 1.2 },
  },
  VE: {
    en: "Venom",
    ko: "베놈",
    ja: "ヴェノム",
    art: "venom",
    ranking: { x: 615, y: 495, scale: 1 },
    profile: { x: -1.8, y: -50.2, scale: 1.5 },
  },
  UN: {
    en: "Unika",
    ko: "유니카",
    ja: "ユニカ",
    art: "unika",
    ranking: { x: 556, y: 255, scale: 1 },
    profile: { x: 14.3, y: -23.2, scale: 1.2 },
  },
  LU: {
    en: "Lucy",
    ko: "루시",
    ja: "ルーシー",
    art: "lucy",
    ranking: { x: 455, y: 675, scale: 1 },
    profile: { x: 6.6, y: -42.8, scale: 1.12 },
  },
  JA: {
    en: "Jam Kuradoberi",
    ko: "잼",
    ja: "紗夢",
    art: "jam",
    ranking: { x: 693, y: 515, scale: 1 },
    profile: { x: 1.7, y: -38, scale: 1.1 },
  },
  RK: {
    en: "Robo-Ky",
    ko: "로보카이",
    ja: "ロボカイ",
    art: "roboky",
    ranking: { x: 782, y: 533, scale: 1 },
    profile: { x: 0.9, y: -44.4, scale: 1.2 },
  },
  RG: {
    en: "Ragna the Bloodedge",
    ko: "라그나",
    ja: "ラグナ",
    art: "ragna",
    ranking: { x: 762, y: 214, scale: 1 },
    profile: { x: -2.5, y: -31.5, scale: 2.1 },
  },
};

export function getCharacter(short: string): Character | undefined {
  return Object.hasOwn(characters, short) ? characters[short] : undefined;
}

export function characterLabel(
  short: string,
  name: string,
  language: Language,
): string {
  const character = getCharacter(short);
  return character ? character[language] : name || short;
}
