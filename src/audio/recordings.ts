import recordings from "./recordings.json";

/** Authored, tone-specific course recordings; unknown readings use optional speech. */
export function recordingFor(reading: string): string | undefined {
  if (!Object.prototype.hasOwnProperty.call(recordings, reading)) return undefined;
  const key = (recordings as Record<string, string>)[reading];
  return key ? `${import.meta.env.BASE_URL}audio/mandarin/${key}.mp3` : undefined;
}
