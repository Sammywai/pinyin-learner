import { describe, expect, it } from "vitest";
import { INITIALS } from "./initials";
import { FINALS } from "./finals";
import { articulationFor } from "./articulation";

describe("articulation teaching sequences", () => {
  it("covers all 21 initials and the final families in their canonical spelling", () => {
    const initials = INITIALS.filter((initial) => initial.id);
    expect(initials).toHaveLength(21);
    for (const initial of initials) expect(articulationFor(initial.id, "initial"), initial.id).toBeDefined();
    for (const final of FINALS) {
      const full = final.id === "iu" ? "iou" : final.id === "ui" ? "uei" : final.id === "un" ? "uen" : final.id;
      expect(articulationFor(full, "final"), full).toBeDefined();
    }
    for (const medial of ["i", "u", "ü"]) expect(articulationFor(medial, "medial")).toBe(articulationFor(medial, "final"));
  });

  it("distinguishes nasal n, lateral l and bilabial m despite their similar closure", () => {
    const n = articulationFor("n", "initial")!.steps[0];
    const l = articulationFor("l", "initial")!.steps[0];
    const m = articulationFor("m", "initial")!.steps[0];
    expect(n.contact).toBe("alveolar");
    expect(n.tongue).toBe(l.tongue);
    expect(n.airflow).toBe("nasal");
    expect(l.airflow).toBe("lateral");
    expect(m.airflow).toBe("nasal");
    expect(m.contact).toBe("lips");
    expect(m.lips).toBe("closed");
  });

  it.each([["b", "p"], ["d", "t"], ["g", "k"], ["j", "q"], ["zh", "ch"], ["z", "c"]])("makes %s / %s release and aspiration visible", (weak, strong) => {
    const left = articulationFor(weak, "initial")!.steps;
    const right = articulationFor(strong, "initial")!.steps;
    expect(left).toHaveLength(2);
    expect(right).toHaveLength(2);
    expect(left[0].contact).toBe(right[0].contact);
    expect(left[0].airflow).toBe("none");
    expect(right[0].airflow).toBe("none");
    expect(left[1].airflow).toBe("burst");
    expect(right[1].airflow).toBe("aspirated");
  });

  it("keeps i / ü tongue position identical and separates high-back u", () => {
    const i = articulationFor("i", "final")!.steps[0];
    const ü = articulationFor("ü", "final")!.steps[0];
    const u = articulationFor("u", "final")!.steps[0];
    expect(i.tongue).toBe(ü.tongue);
    expect(i.lips).toBe("flat");
    expect(ü.lips).toBe("round");
    expect(u.tongue).not.toBe(i.tongue);
    expect(u.lips).toBe("round");
  });

  it("uses central nuclei in en / eng and front open nuclei in ian / üan", () => {
    const e = articulationFor("e", "final")!.steps[0];
    expect(articulationFor("en", "final")!.steps[0].tongue).not.toBe(e.tongue);
    expect(articulationFor("eng", "final")!.steps[0].tongue).toBe("central");
    expect(articulationFor("uen", "final")!.steps[1].tongue).toBe("central");
    expect(articulationFor("ueng", "final")!.steps[1].tongue).toBe("central");
    for (const final of ["ian", "üan"]) {
      const steps = articulationFor(final, "final")!.steps;
      expect(steps).toHaveLength(3);
      expect(steps[1].tongue).toBe("front-open");
      expect(steps[2].contact).toBe("alveolar");
      expect(steps[2].airflow).toBe("nasal");
    }
  });

  it("shows front versus back nasal closure and relaxed compound vowel endpoints", () => {
    expect(articulationFor("an", "final")!.steps.at(-1)?.tongue).toBe("alveolar");
    expect(articulationFor("ang", "final")!.steps.at(-1)?.tongue).toBe("velar");
    expect(articulationFor("ai", "final")!.steps.at(-1)?.tongue).toBe("near-front");
    expect(articulationFor("ao", "final")!.steps.at(-1)?.tongue).toBe("near-back");
    const ong = articulationFor("ong", "final")!.steps;
    expect(ong[0].tongue).toBe("near-back");
    expect(ong[0].lips).toBe("round");
    expect(ong[1].airflow).toBe("nasal");
    const iong = articulationFor("iong", "final")!.steps;
    expect(iong).toHaveLength(3);
    expect(iong[0].tongue).toBe("high-front");
    expect(iong[1].tongue).toBe("near-back");
    expect(iong[2].contact).toBe("velar");
  });

  it("keeps contextual i distinct from the ordinary high-front vowel", () => {
    for (const initial of ["zh", "ch", "sh", "r", "z", "c", "s"]) {
      const sequence = articulationFor("i", "final", initial)!;
      expect(sequence.id).toBe(`apical:${initial}`);
      expect(sequence.steps[0].tongue).not.toBe("high-front");
      expect(sequence.steps[0].instruction).toContain("不是「衣」");
    }
    expect(articulationFor("i", "final", "n")).toBe(articulationFor("i", "final"));
  });

  it("allows voiced approximant airflow for r without requiring friction", () => {
    const r = articulationFor("r", "initial")!.steps[0];
    expect(r.airflow).toBe("oral");
    expect(r.voiced).toBe(true);
    expect(r.instruction).toContain("保留空隙");
    expect(r.instruction).toContain("氣流柔和");
  });

  it("does not invent mouth diagrams for spelling markers or unknown text", () => {
    for (const text of ["y", "w", "a", "constructor", "__proto__", "unknown"]) expect(articulationFor(text, "spelling")).toBeUndefined();
    for (const text of ["y", "w", "constructor", "__proto__", "unknown"]) expect(articulationFor(text, "initial")).toBeUndefined();
  });
});
