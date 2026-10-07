import { createHash } from "node:crypto";
import { readFileSync, readdirSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { FINALS } from "../data/finals";
import { INITIALS } from "../data/initials";
import { LESSONS, ex } from "../data/lessons";
import type { PinyinExample, PinyinPart } from "../types";
import { partPronunciation } from "./parts";
import sources from "../../public/audio/parts/SOURCES.json";

const part = (text: string, role: PinyinPart["role"] = "final"): PinyinPart => ({ text, role });
const visualSteps = LESSONS.flatMap((lesson) => lesson.steps.filter((step) => step.kind === "visual"));

describe("teaching component pronunciation", () => {
  it("covers every taught sound tile and visual example part", () => {
    for (const step of visualSteps) {
      for (const tile of step.tiles ?? []) {
        if (tile.role === "spelling") continue;
        const sound = partPronunciation(tile);
        expect(sound, `${step.id}: ${tile.role}:${tile.text}`).toBeDefined();
        expect(sound?.cue, tile.text).toBeTruthy();
        expect(sound?.articulation?.steps.length, `${step.id}: diagram ${tile.text}`).toBeGreaterThan(0);
      }
      for (const example of step.examples) for (const tile of example.parts) {
        if (tile.role === "spelling") continue;
        const sound = partPronunciation(tile, example);
        expect(sound, `${example.char}: ${tile.role}:${tile.text}`).toBeDefined();
        expect(sound?.articulation?.steps.length, `${example.char}: diagram ${tile.text}`).toBeGreaterThan(0);
      }
    }
  });

  it("bundles every component and contextual sample in its registered local audio set", () => {
    const sounds = [
      ...INITIALS.filter((initial) => initial.id).map((initial) => partPronunciation(part(initial.id, "initial"))),
      ...FINALS.map((final) => partPronunciation(part(final.id))),
      ...["ê", "iou", "uei", "uen"].map((text) => partPronunciation(part(text))),
      ...["zh", "ch", "sh", "r", "z", "c", "s"].map((initial) => {
        const context = ex(`${initial}i`, "字", 1);
        return partPronunciation(context.parts[1], context);
      }),
    ];
    const filenames = [...new Set(sounds.map((sound) => sound!.recording.split("/").at(-1)!))].sort();
    const registered = sources.files.map((file) => file.filename).sort();
    expect(new Set(registered).size).toBe(registered.length);
    expect(filenames).toEqual(registered);
    const directory = new URL("../../public/audio/parts/", import.meta.url);
    expect(readdirSync(directory).filter((name) => name.endsWith(".mp3")).sort()).toEqual(registered);
  });

  it("preserves component audio bytes, MP3 headers and individual source licenses", () => {
    for (const file of sources.files) {
      const bytes = readFileSync(new URL(`../../public/audio/parts/${file.filename}`, import.meta.url));
      expect(bytes.length, file.key).toBe(file.bytes);
      expect(bytes.length, file.key).toBeGreaterThan(0);
      expect(createHash("sha256").update(bytes).digest("hex"), file.key).toBe(file.sha256);
      expect(bytes.subarray(0, 3).toString("ascii") === "ID3" || (bytes[0] === 0xff && (bytes[1] & 0xe0) === 0xe0), file.key).toBe(true);
      expect(file.duration, file.key).toBeGreaterThan(0);
      expect(file.license, file.key).toBe(file.key.startsWith("F") ? "CC-BY-4.0" : "CC0-1.0");
      expect(file.licenseSource, file.key).toMatch(/^https:\/\//);
    }
  });

  it("uses all 21 official initial clips in the verified chart order", () => {
    const initials = INITIALS.filter((initial) => initial.id);
    expect(initials).toHaveLength(21);
    initials.forEach((initial, index) => {
      const sound = partPronunciation(part(initial.id, "initial"));
      expect(sound?.recording, initial.id).toBe(`/audio/parts/F${index + 1}.mp3`);
      expect(sound?.label).toBe("聲母呼讀音");
      expect(sound?.detail).toContain("不用多打一個字母");
      expect(sound?.detail).toContain("括號音不加入組合");
    });
    expect(partPronunciation(part("b", "initial"))?.reading).toBe("b(o)");
    expect(partPronunciation(part("d", "initial"))?.reading).toBe("d(e)");
    expect(partPronunciation(part("j", "initial"))?.reading).toBe("j(i)");
    expect(partPronunciation(part("zh", "initial"))?.reading).toBe("zh(i)");
    expect(partPronunciation(part("zh", "initial"))?.detail).toContain("與「衣」不同");
  });

  it("covers the supported final families and preserves independent official vowel sounds", () => {
    for (const final of FINALS) expect(partPronunciation(part(final.id)), final.id).toBeDefined();
    const vowels = [["a", 22], ["o", 23], ["e", 24], ["ê", 25], ["i", 35], ["u", 36], ["ü", 37]] as const;
    for (const [text, clip] of vowels) {
      expect(partPronunciation(part(text))?.recording, text).toBe(`/audio/parts/F${clip}.mp3`);
      if (["i", "u", "ü"].includes(text)) {
        expect(partPronunciation(part(text, "medial"))?.recording).toBe(`/audio/parts/F${clip}.mp3`);
        expect(partPronunciation(part(text, "medial"))?.label).toBe("介音讀音");
      }
    }
    expect(partPronunciation(part("ie"))?.cue).toContain("ê");
    expect(partPronunciation(part("üe"))?.cue).toContain("ê");
  });

  it.each([["iu", "iou", "you1"], ["ui", "uei", "wei1"], ["un", "uen", "wen1"]])("teaches %s through full form %s", (short, full, key) => {
    const sound = partPronunciation(part(short));
    expect(sound?.recording).toBe(`/audio/parts/${key}.mp3`);
    expect(sound?.recording).toBe(partPronunciation(part(full))?.recording);
    expect(sound?.reading).toBe(full);
    expect(sound?.detail).toContain(`${short} 是 ${full}`);
    expect(sound?.articulation?.id).toBe(partPronunciation(part(full))?.articulation?.id);
  });

  it.each(["zh", "ch", "sh", "r", "z", "c", "s"])("uses the contextual i sound after %s, not ordinary yi", (initial) => {
    const context = ex(`${initial}i`, "字", 1);
    const sound = partPronunciation(context.parts[1], context);
    expect(sound?.recording).toBe(`/audio/parts/${initial === "r" ? "ri4" : `${initial}i1`}.mp3`);
    expect(sound?.label).toContain("整體認讀音節");
    expect(sound?.detail).toContain("不是「衣」的 i");
    expect(sound?.cue).toContain("舌尖");
    expect(sound?.articulation).toBeDefined();
    expect(sound?.articulation?.id).not.toBe(partPronunciation(part("i"))?.articulation?.id);
    if (initial === "r") {
      expect(sound?.reading).toBe("rì");
      expect(sound?.detail).toContain("用「日」rì 示範");
    }
    expect(partPronunciation(part("i"), context)?.recording).toBe(sound?.recording);
  });

  it("uses actual part positions to distinguish two i sounds within one word example", () => {
    const context: PinyinExample = {
      char: "你是", syllables: ["ni", "shi"], reading: "nǐ shì", code: "nishi",
      parts: [part("n", "initial"), part("i"), part("sh", "initial"), part("i")],
    };
    expect(partPronunciation(context.parts[1], context)?.recording).toBe("/audio/parts/F35.mp3");
    expect(partPronunciation(context.parts[3], context)?.recording).toBe("/audio/parts/shi1.mp3");
    expect(partPronunciation(part("i"), context)).toBeUndefined();
  });

  it.each(["j", "q", "x", "y"])("preserves ü and ün when their dots are omitted after %s", (prefix) => {
    const uContext = ex(`${prefix}u`, "字", 1);
    const unContext = ex(`${prefix}un`, "字", 1);
    expect(partPronunciation(part("u"), uContext)?.recording).toBe("/audio/parts/F37.mp3");
    expect(partPronunciation(part("un"), unContext)?.recording).toBe("/audio/parts/yun1.mp3");
    expect(partPronunciation(part("un"), unContext)?.reading).toBe("ün");
    expect(partPronunciation(part("u"), uContext)?.articulation?.id).toBe(partPronunciation(part("ü"))?.articulation?.id);
    expect(partPronunciation(part("un"), unContext)?.articulation?.id).toBe(partPronunciation(part("ün"))?.articulation?.id);
    expect(partPronunciation(part("un"))?.reading).toBe("uen");
  });

  it("explains helper sounds and zero-initial spelling for ong and iong", () => {
    const ong = partPronunciation(part("ong"));
    expect(ong?.recording).toBe("/audio/parts/hong1.mp3");
    expect(ong?.label).toBe("示範音節");
    expect(ong?.reading).toBe("h + ong");
    expect(ong?.detail).toContain("後面的 ong");
    const iong = partPronunciation(part("iong"));
    expect(iong?.recording).toBe("/audio/parts/yong1.mp3");
    expect(iong?.reading).toBe("iong");
    expect(iong?.detail).toContain("拼寫為 yong");
    expect(iong?.detail).toContain("並非另一個聲母");
  });

  it("does not turn spelling letters or unknown parts into invented sound clips", () => {
    for (const text of ["y", "w"]) {
      expect(partPronunciation(part(text, "spelling"))).toBeUndefined();
      expect(partPronunciation(part(text, "initial"))).toBeUndefined();
    }
    for (const text of ["", "unknown", "__proto__", "constructor"]) {
      expect(partPronunciation(part(text))).toBeUndefined();
      expect(partPronunciation(part(text, "initial"))).toBeUndefined();
    }
  });
});
