import { afterEach, describe, expect, it, vi } from "vitest";
import { loadFullDict, resetFullDictCache } from "./fullDict";

afterEach(() => {
  resetFullDictCache();
  vi.unstubAllGlobals();
  vi.unstubAllEnvs();
});

describe("dictionary deployment", () => {
  it("loads the dictionary under a GitHub Pages project path", async () => {
    vi.stubEnv("BASE_URL", "/pinyin-learner/");
    const data = { v: 1, chars: {}, words: {} };
    const request = vi.fn().mockResolvedValue({ ok: true, json: async () => data });
    vi.stubGlobal("fetch", request);
    expect(await loadFullDict()).toEqual(data);
    expect(request).toHaveBeenCalledWith("/pinyin-learner/fullDict.json");
    await loadFullDict();
    expect(request).toHaveBeenCalledTimes(1);
  });

  it("retries after a failed static-file request", async () => {
    const data = { v: 1, chars: {}, words: {} };
    vi.stubGlobal("fetch", vi.fn()
      .mockResolvedValueOnce({ ok: false, status: 404 })
      .mockResolvedValueOnce({ ok: true, json: async () => data }));
    await expect(loadFullDict()).rejects.toThrow("fullDict.json HTTP 404");
    expect(await loadFullDict()).toEqual(data);
  });
});
