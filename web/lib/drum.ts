/** How many times the Index drum repeats the list: ~200 rows, odd so one copy sits in the middle; fewer than 3 runs don't revolve. */
export const copyCount = (runs: number) => (runs < 3 ? 1 : Math.max(25, Math.ceil(200 / runs)) | 1);

type Scroll = Pick<HTMLElement, "scrollTop" | "clientHeight" | "scrollHeight">;

/** Pixels to subtract from scrollTop to jump whole sets (invisible: the copies are identical), once the centre is more than `slack` copies from the middle one. */
export function wrapShift(el: Scroll, k: number, slack: number) {
  if (k === 1) return 0;
  const set = el.scrollHeight / k;
  const n = Math.floor((el.scrollTop + el.clientHeight / 2) / set) - Math.floor(k / 2);
  return Math.abs(n) > slack ? n * set : 0;
}
