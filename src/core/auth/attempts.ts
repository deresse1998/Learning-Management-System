/**
 * Slows down password guessing: after MAX_FAILURES wrong passwords for one
 * email within WINDOW_MS, that email cannot sign in until the window passes.
 * Kept in memory, so it resets when the server restarts. That is enough for
 * one classroom server; a shared store can replace it if the LMS grows.
 */
const MAX_FAILURES = 5;
const WINDOW_MS = 15 * 60 * 1000;

const failures = new Map<string, number[]>();

function recent(key: string, now: number): number[] {
  const kept = (failures.get(key) ?? []).filter((t) => now - t < WINDOW_MS);
  if (kept.length) failures.set(key, kept);
  else failures.delete(key);
  return kept;
}

export function isLockedOut(email: string, now = Date.now()): boolean {
  return recent(email.trim().toLowerCase(), now).length >= MAX_FAILURES;
}

export function recordFailure(email: string, now = Date.now()): void {
  const key = email.trim().toLowerCase();
  failures.set(key, [...recent(key, now), now]);
}

export function clearFailures(email: string): void {
  failures.delete(email.trim().toLowerCase());
}
