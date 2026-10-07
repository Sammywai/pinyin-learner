import { describe, expect, it } from "vitest";
import { remainingRoundSeconds } from "./masteryTimer";

describe("timed typing round deadline", () => {
  it("starts at sixty seconds and counts down partial seconds without ending early", () => {
    const start = 1000;
    const deadline = start + 60000;
    expect(remainingRoundSeconds(deadline, start)).toBe(60);
    expect(remainingRoundSeconds(deadline, start + 999)).toBe(60);
    expect(remainingRoundSeconds(deadline, start + 1000)).toBe(59);
    expect(remainingRoundSeconds(deadline, deadline - 1)).toBe(1);
  });
  it("uses elapsed time after a background-delayed timer callback", () => {
    expect(remainingRoundSeconds(61000, 55000)).toBe(6);
    expect(remainingRoundSeconds(61000, 70000)).toBe(0);
  });
  it("ends exactly at deadline and never returns negative remaining time", () => {
    expect(remainingRoundSeconds(61000, 61000)).toBe(0);
    expect(remainingRoundSeconds(61000, 61001)).toBe(0);
  });
});
