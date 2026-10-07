import { expect, it } from "vitest";
import { teachingParts } from "./teachingParts";
const texts = (base: string) => teachingParts(base).map((p) => p.text);
it("shows underlying finals for y/w spelling without inventing initials", () => {
  for (const [base, final] of [["yu", "ü"], ["you", "iou"], ["wei", "uei"], ["wen", "uen"]]) {
    expect(teachingParts(base)).toEqual([{ text: final, role: "final" }]);
  }
});
it("distinguishes j/q/x umlaut omission from n/l written umlauts", () => {
  expect(texts("juan")).toEqual(["j", "üan"]);
  expect(texts("jun")).toEqual(["j", "ün"]);
  expect(texts("nü")).toEqual(["n", "ü"]);
});
it("keeps full iou/uei/uen distinct from keyboard abbreviations", () => {
  expect(texts("liu")).toEqual(["l", "iou"]);
  expect(texts("shui")).toEqual(["sh", "uei"]);
  expect(texts("chun")).toEqual(["ch", "uen"]);
  expect(texts("xiu")).toEqual(["x", "iou"]);
});
it("labels uncommon unsupported syllables as spelling instead of guessing roles", () => {
  expect(teachingParts("hm")).toEqual([{ text: "hm", role: "spelling" }]);
});
