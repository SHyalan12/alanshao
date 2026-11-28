// The rules of the shootout, with nothing about how it looks: who kicks when, when it is over,
// how the computer chooses, and the all-time record.

// The six things a striker or a keeper can pick. "chip" and "low" are both down the middle.
export type Choice = "tl" | "tr" | "bl" | "br" | "chip" | "low";
export type Side = "you" | "cpu";
export type Kick = { side: Side; shot: Choice; keeper: Choice; scored: boolean };

// In the order the buttons are read: top row, then bottom row
export const CHOICES: Choice[] = ["tl", "chip", "tr", "bl", "low", "br"];
export const ROUNDS = 3;

// The visitor always kicks first in a round, then goes in goal
export function kickerAt(index: number): Side {
  return index % 2 === 0 ? "you" : "cpu";
}

export function tally(kicks: Kick[]) {
  const count = (side: Side) => {
    const own = kicks.filter((kick) => kick.side === side);
    return { taken: own.length, goals: own.filter((kick) => kick.scored).length };
  };
  return { you: count("you"), cpu: count("cpu") };
}

// Who has won, or null while the match is still open.
export function verdict(kicks: Kick[]): Side | null {
  const { you, cpu } = tally(kicks);
  if (you.taken <= ROUNDS && cpu.taken <= ROUNDS) {
    // The first three rounds stop as soon as the side behind can no longer catch up
    if (you.goals > cpu.goals + (ROUNDS - cpu.taken)) return "you";
    if (cpu.goals > you.goals + (ROUNDS - you.taken)) return "cpu";
    return null;
  }
  // Sudden death: one round at a time, decided only once both sides have kicked
  if (you.taken === cpu.taken && you.goals !== cpu.goals) return you.goals > cpu.goals ? "you" : "cpu";
  return null;
}

function weightedPick(weights: [Choice, number][]): Choice {
  let roll = Math.random() * weights.reduce((sum, [, weight]) => sum + weight, 0);
  for (const [choice, weight] of weights) {
    roll -= weight;
    if (roll <= 0) return choice;
  }
  return weights[weights.length - 1][0];
}

// How much more likely the computer's keeper is to guard a spot for each time the visitor has used it this match
const LEAN = 0.5;

// The computer's keeper only ever sees the visitor's earlier shots, never the one being taken
export function pickCpuDive(earlierShots: Choice[]): Choice {
  return weightedPick(CHOICES.map((choice) => [choice, 1 + LEAN * earlierShots.filter((shot) => shot === choice).length]));
}

// The computer's striker likes the corners, with the occasional low one or chip down the middle
const SHOT_WEIGHTS: Record<Choice, number> = { tl: 2, tr: 2, bl: 2, br: 2, low: 1, chip: 1 };
// It is also a creature of habit: every spot it has already used this match becomes more likely again,
// so a visitor who watches where it shoots has something to go on in goal
const HABIT = 2;

export function pickCpuShot(earlierShots: Choice[]): Choice {
  return weightedPick(CHOICES.map((choice) => [choice, SHOT_WEIGHTS[choice] + HABIT * earlierShots.filter((shot) => shot === choice).length]));
}

// How the match went, which decides the line shown at full time
export type Ending = "perfect" | "flawless" | "win" | "winSudden" | "loseSudden" | "lose" | "blank";

export function endingOf(kicks: Kick[], winner: Side): Ending {
  const { you, cpu } = tally(kicks);
  const suddenDeath = kicks.length > ROUNDS * 2;
  if (winner === "cpu") {
    if (you.goals === 0) return "blank";
    return suddenDeath ? "loseSudden" : "lose";
  }
  const neverMissed = you.goals === you.taken;
  if (neverMissed && cpu.goals === 0) return "perfect";
  if (suddenDeath) return "winSudden";
  return neverMissed ? "flawless" : "win";
}

// ── All-time record ────────────────────────────────────────────────────────────────────

export type MatchRecord = { wins: number; losses: number };

const RECORD_KEY = "penalty-shootout-record";

const wholeNumber = (value: unknown) =>
  typeof value === "number" && Number.isFinite(value) && value > 0 ? Math.floor(value) : 0;

export function readRecord(): MatchRecord {
  try {
    const saved: unknown = JSON.parse(localStorage.getItem(RECORD_KEY) ?? "null");
    if (saved && typeof saved === "object") {
      const { wins, losses } = saved as { wins?: unknown; losses?: unknown };
      return { wins: wholeNumber(wins), losses: wholeNumber(losses) };
    }
  } catch {
    // Nothing saved yet, storage blocked, or something unreadable: start from zero
  }
  return { wins: 0, losses: 0 };
}

export function writeRecord(record: MatchRecord) {
  try {
    localStorage.setItem(RECORD_KEY, JSON.stringify(record));
  } catch {
    // Private mode or blocked storage: the record just lasts for this visit
  }
}
