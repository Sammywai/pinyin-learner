/** Derive remaining time from a deadline, so delayed callbacks do not extend a round. */
export function remainingRoundSeconds(deadline: number, now: number): number {
  return Math.max(0, Math.ceil((deadline - now) / 1000));
}
