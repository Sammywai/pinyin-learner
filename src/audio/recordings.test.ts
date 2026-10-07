import { createHash } from "node:crypto";
import { readFileSync, readdirSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { LESSONS } from "../data/lessons";
import { recordingFor } from "./recordings";
import recordings from "./recordings.json";
import sources from "../../public/audio/mandarin/SOURCES.json";

const audioDirectory = new URL("../../public/audio/mandarin/", import.meta.url);
const examples = LESSONS.flatMap((lesson) => lesson.steps.flatMap((step) => step.kind === "visual" ? step.examples : []));

describe("bundled course pronunciations", () => {
  it("every visual example resolves to a nonempty local, tone-specific recording", () => {
    expect(examples.length).toBeGreaterThan(0);
    for (const example of examples) {
      const path = recordingFor(example.reading);
      expect(path, `${example.char}: ${example.reading}`).toMatch(/^\/audio\/mandarin\/(?:[a-z]+[1-5])+\.mp3$/);
      const filename = path!.split("/").at(-1)!;
      expect(readFileSync(new URL(filename, audioDirectory)).length, example.reading).toBeGreaterThan(0);
    }
  });

  it("registers each mapped and bundled MP3 exactly once in the source manifest", () => {
    const keys = sources.files.map((file) => file.key);
    expect(new Set(keys).size).toBe(keys.length);
    expect([...new Set(Object.values(recordings))].sort()).toEqual([...keys].sort());
    expect(readdirSync(audioDirectory).filter((name) => name.endsWith(".mp3")).sort()).toEqual(keys.map((key) => `${key}.mp3`).sort());
  });

  it("keeps downloaded audio intact, with MP3 bytes and pinned source metadata", () => {
    expect(sources.revision).toMatch(/^[a-f0-9]{40}$/);
    expect(sources.license).toBe("CC0-1.0");
    for (const file of sources.files) {
      const bytes = readFileSync(new URL(`${file.key}.mp3`, audioDirectory));
      expect(bytes.length, file.key).toBe(file.bytes);
      expect(bytes.length, file.key).toBeGreaterThan(0);
      expect(createHash("sha256").update(bytes).digest("hex"), file.key).toBe(file.sha256);
      const hasId3 = bytes.subarray(0, 3).toString("ascii") === "ID3";
      const hasFrameSync = bytes[0] === 0xff && (bytes[1] & 0xe0) === 0xe0;
      expect(hasId3 || hasFrameSync, `${file.key}: invalid MP3 header`).toBe(true);
      expect(file.url, file.key).toBe(`https://raw.githubusercontent.com/cjhoward/cedict-tts/${sources.revision}/female/${file.key}.mp3`);
      expect(file.duration, file.key).toBeGreaterThan(0);
    }
  });

  it.each([
    ["nǐ", "ni3"], ["lǜ", "lv4"], ["nǚ", "nv3"], ["mō", "mo1"],
    ["mā", "ma1"], ["má", "ma2"], ["mǎ", "ma3"], ["mà", "ma4"], ["ma", "ma5"],
    ["xī ān", "xi1an1"], ["xiān", "xian1"],
  ])("preserves the taught reading %s as %s", (reading, key) => {
    expect(recordingFor(reading)).toBe(`/audio/mandarin/${key}.mp3`);
  });

  it("does not invent recordings for unknown or untoned readings", () => {
    for (const reading of ["", "ni", "mó", "unknown", "__proto__", "constructor"]) {
      expect(recordingFor(reading), reading).toBeUndefined();
    }
  });
});
