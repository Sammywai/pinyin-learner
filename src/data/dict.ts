import type { Dict } from "../types";
import { buildDict } from "../engine/dict";
import { CHAR_ENTRIES } from "./distractors";
import { VOCAB } from "./vocab";

/** The app-wide candidate dictionary: curriculum chars + homophones + words. */
export const DICT: Dict = buildDict(CHAR_ENTRIES, VOCAB);
