import type { CSSProperties } from "react";

export const ui = {
  vanilla: "#FFF9ED",
  parchment: "#F6E5C5",
  sand: "#E5C99A",
  honey: "#F4BC58",
  caramel: "#A66B32",
  umber: "#79502B",
  teal: "#22695E",
  marine: "#184F4B",
  mint: "#B9E4CB",
  ink: "#29434A",
  slate: "#4F6067",
  danger: "#A63B32",
  rim: "#C69758",
  dusk: "#203C41",
};

export const world = {
  sky: "#C5EEE4",
  lagoon: "#65BFC3",
  deepWater: "#398D99",
  water: "#50C9CC",
  foam: "#B6EFE1",
  meadow: "#A8CF79",
  spring: "#BDD987",
  sage: "#94BD79",
  moss: "#A0C574",
  pine: "#397B60",
  spruce: "#285E51",
  leaf: "#67AA68",
  clay: "#BD8964",
  wood: "#905D40",
  stone: "#989BA5",
  bedrock: "#626D7B",
  mist: "#91AFC2",
  mistLight: "#9BBACC",
  mistDark: "#86A7BB",
  mistEdge: "#68879A",
  cloud: "#DFEAF0",
  cloudShade: "#C2D8DF",
  shade: "#738E80",
  shadow: "#668B63",
  crystal: "#84DED9",
  blossom: "#EF87A0",
  brass: "#B76F37",
  ivory: "#FFF0CE",
  jade: "#308786",
};

// Same order as the game IDs in data.ts.
export const factions = [
  { ui: "#25628B", model: "#499DD4" },
  { ui: "#954718", model: "#EF9148" },
  { ui: "#276843", model: "#39AC79" },
  { ui: "#774690", model: "#AE78D6" },
  { ui: "#A43950", model: "#E6677B" },
  { ui: "#34386C", model: "#53599F" },
];

export const actions = {
  selected: "#FFD66B",
  move: "#237D79",
  attack: "#B7443E",
  heal: "#287B55",
  loss: "#AF393D",
  available: "#F8DB93",
  completed: "#C8E6BE",
  disabled: "#DDDCD2",
};

export const lighting = {
  sun: "#FFF0D5",
  intensity: 2,
  sky: "#FFF9EE",
  ground: "#C4D4D0",
  ambient: 1.7,
};

export const themeStyle = Object.fromEntries(
  Object.entries({ ...ui, ...actions, ...world }).map(([name, value]) => [
    "--" + name, value,
  ]),
) as CSSProperties;
