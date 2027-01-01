type Colour = [red: number, green: number, blue: number];

/** Dot colours, from 0 to 1: `lit` at the faint edges and `deep` everywhere else. The matching text colours are in globals.css. */
export const tints = {
  blue: { lit: [0.16, 0.32, 1], deep: [0.05, 0.12, 0.94] },
  teal: { lit: [0.36, 0.56, 0.6], deep: [0.18, 0.357, 0.392] },
  red: { lit: [1, 0.4, 0.2], deep: [0.88, 0.09, 0.05] },
} satisfies Record<string, { lit: Colour; deep: Colour }>;

export type Tint = keyof typeof tints;
