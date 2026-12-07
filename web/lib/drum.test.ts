import { describe, expect, it } from "vitest";
import { copyCount, wrapShift } from "./drum";

// 8 runs of 112px, 25 copies: one set is 896px, the middle copy (12) starts at 10752; a 600px view centres at top + 300
const at = (scrollTop: number) => ({ scrollTop, clientHeight: 600, scrollHeight: 22400 });

describe("wrapShift", () => {
  it("stays put on the middle copy", () => {
    expect(wrapShift(at(10752), 25, 0)).toBe(0);
  });
  it("recentres once the centre crosses into the next copy, not before", () => {
    expect(wrapShift(at(11347), 25, 0)).toBe(0); // centre at 11647, last pixel of copy 12
    expect(wrapShift(at(11348), 25, 0)).toBe(896); // centre at 11648, first pixel of copy 13
  });
  it("jumps back whole sets when still", () => {
    expect(wrapShift(at(17920), 25, 0)).toBe(7168); // copy 20, 8 sets down
  });
  it("leaves the backstop alone until the outermost copy", () => {
    expect(wrapShift(at(17920), 25, 11)).toBe(0);
    expect(wrapShift(at(0), 25, 11)).toBe(-10752); // copy 0, 12 sets up
  });
  it("never shifts a drum that doesn't revolve", () => {
    expect(wrapShift(at(5000), 1, 0)).toBe(0);
  });
});

describe("copyCount", () => {
  it("doesn't revolve fewer than 3 runs", () => {
    expect(copyCount(1)).toBe(1);
    expect(copyCount(2)).toBe(1);
  });
  it("repeats the list to about 200 rows, at least 25 copies, always odd", () => {
    expect(copyCount(3)).toBe(67); // 201 rows
    expect(copyCount(6)).toBe(35); // 34 rounds up to odd
    expect(copyCount(8)).toBe(25);
    expect(copyCount(100)).toBe(25);
  });
});
