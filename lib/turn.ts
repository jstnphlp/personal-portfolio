import type { CSSProperties } from 'react';

/** The place of a `rise` element in the order its group appears in, from 0. */
export const turn = (order: number) => ({ '--turn': order }) as CSSProperties;
