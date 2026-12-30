import { clamp } from "../shared/math";
import type { BirthdayFireworksConfig, FireworksMode, TreeSkeleton } from "../types";

export type FireworkEventReason = "new-year" | "birthday" | "always";
export type FireworkClimaxReason = "new-year" | "birthday" | "combined";
export type FireworkPhase = "inactive" | "ambient" | "countdown" | "finale";
export type FireworkBurstStyle = "peony" | "ring" | "willow" | "bicolor";

export interface FireworkColorScheme {
  name: string;
  darkCore: string;
  darkMid: string;
  darkTail: string;
  lightCore: string;
  lightMid: string;
  lightTail: string;
  lightOutline?: string;
}

export interface FireworksScheduleState {
  active: boolean;
  reasons: FireworkEventReason[];
  isCombinedEvent: boolean;
  phase: FireworkPhase;
  /** Integer 10..1 during the final 10 seconds before midnight / birthday time, else null */
  countdownSeconds: number | null;
  /** Milliseconds until the upcoming climax during countdown, else null */
  countdownRemainingMs: number | null;
  /** Progress 0..1 during grand finale, else 0 */
  finaleProgress: number;
  /** Elapsed seconds since climax during grand finale, else 0 */
  finaleElapsedSeconds: number;
  climaxReason: FireworkClimaxReason | null;
}

export interface FireworkRocket {
  x: number;
  y: number;
  vx: number;
  vy: number;
  targetY: number;
  scheme: FireworkColorScheme;
  secondaryScheme?: FireworkColorScheme;
  style: FireworkBurstStyle;
  isFinale: boolean;
  isFrenchFlag: boolean;
  trail: Array<{ x: number; y: number }>;
}

export interface FireworkSpark {
  x: number;
  y: number;
  vx: number;
  vy: number;
  life: number;
  maxLife: number;
  scheme: FireworkColorScheme;
  gravity: number;
  drag: number;
  twinklePhase: number;
  isFrenchFlag: boolean;
}

export const FIREWORK_COUNTDOWN_SECONDS = 10;
export const FIREWORK_FINALE_DURATION_SECONDS = 45;
export const FIREWORK_COMBINED_FINALE_DURATION_SECONDS = 60;
export const MAX_FIREWORK_ROCKETS = 18;
export const MAX_FIREWORK_SPARKS = 560;

export const FIREWORK_COLOR_SCHEMES: readonly FireworkColorScheme[] = [
  {
    name: "red",
    darkCore: "#fff1f2",
    darkMid: "#ff4757",
    darkTail: "#b91c1c",
    lightCore: "#ff4d5a",
    lightMid: "#dc2626",
    lightTail: "#991b1b",
  },
  {
    name: "orange",
    darkCore: "#fff7ed",
    darkMid: "#ff8c42",
    darkTail: "#c2410c",
    lightCore: "#fb923c",
    lightMid: "#ea580c",
    lightTail: "#9a3412",
  },
  {
    name: "gold",
    darkCore: "#fefce8",
    darkMid: "#ffd32a",
    darkTail: "#ca8a04",
    lightCore: "#f59e0b",
    lightMid: "#d97706",
    lightTail: "#92400e",
  },
  {
    name: "green",
    darkCore: "#f0fdf4",
    darkMid: "#2ed573",
    darkTail: "#15803d",
    lightCore: "#22c55e",
    lightMid: "#16a34a",
    lightTail: "#166534",
  },
  {
    name: "cyan",
    darkCore: "#ecfeff",
    darkMid: "#18dcff",
    darkTail: "#0284c7",
    lightCore: "#06b6d4",
    lightMid: "#0891b2",
    lightTail: "#155e75",
  },
  {
    name: "blue",
    darkCore: "#eff6ff",
    darkMid: "#4f8cff",
    darkTail: "#1d4ed8",
    lightCore: "#3b82f6",
    lightMid: "#2563eb",
    lightTail: "#1e40af",
  },
  {
    name: "purple",
    darkCore: "#faf5ff",
    darkMid: "#c084fc",
    darkTail: "#7e22ce",
    lightCore: "#a855f7",
    lightMid: "#7c3aed",
    lightTail: "#5b21b6",
  },
  {
    name: "magenta",
    darkCore: "#fdf2f8",
    darkMid: "#ff6b9d",
    darkTail: "#be185d",
    lightCore: "#ec4899",
    lightMid: "#db2777",
    lightTail: "#9d174d",
  },
  {
    name: "white",
    darkCore: "#ffffff",
    darkMid: "#e2e8f0",
    darkTail: "#94a3b8",
    lightCore: "#f8fafc",
    lightMid: "#cbd5e1",
    lightTail: "#64748b",
    lightOutline: "#475569",
  },
];

export const FRENCH_FLAG_SCHEMES: readonly [
  FireworkColorScheme,
  FireworkColorScheme,
  FireworkColorScheme,
] = [
  {
    name: "french-blue",
    darkCore: "#dbeafe",
    darkMid: "#2563eb",
    darkTail: "#0055a4",
    lightCore: "#2563eb",
    lightMid: "#0055a4",
    lightTail: "#1e3a8a",
  },
  {
    name: "french-white",
    darkCore: "#ffffff",
    darkMid: "#f1f5f9",
    darkTail: "#cbd5e1",
    lightCore: "#ffffff",
    lightMid: "#e2e8f0",
    lightTail: "#94a3b8",
    lightOutline: "#475569",
  },
  {
    name: "french-red",
    darkCore: "#fee2e2",
    darkMid: "#ef4135",
    darkTail: "#b91c1c",
    lightCore: "#ef4135",
    lightMid: "#dc2626",
    lightTail: "#991b1b",
  },
];

// Crisp 4x5 pixel bitmap font for countdown digits 0-9 and "!"
const PIXEL_GLYPHS: Record<string, readonly string[]> = {
  "0": ["1111", "1001", "1001", "1001", "1111"],
  "1": ["0010", "0110", "0010", "0010", "0111"],
  "2": ["1111", "0001", "1111", "1000", "1111"],
  "3": ["1111", "0001", "0111", "0001", "1111"],
  "4": ["1001", "1001", "1111", "0001", "0001"],
  "5": ["1111", "1000", "1111", "0001", "1111"],
  "6": ["1111", "1000", "1111", "1001", "1111"],
  "7": ["1111", "0001", "0010", "0100", "0100"],
  "8": ["1111", "1001", "1111", "1001", "1111"],
  "9": ["1111", "1001", "1111", "0001", "1111"],
  "!": ["010", "010", "010", "000", "010"],
};

function isLeapYear(year: number): boolean {
  return (year % 4 === 0 && year % 100 !== 0) || year % 400 === 0;
}

function resolveBirthdayDayForYear(month: number, day: number, year: number): number {
  if (month === 2 && day === 29 && !isLeapYear(year)) {
    return 28;
  }
  const daysInMonth = new Date(year, month, 0).getDate();
  return Math.min(day, daysInMonth);
}

export function isNewYearsFireworksDate(date: Date): boolean {
  const m = date.getMonth();
  const d = date.getDate();
  return (m === 11 && d === 31) || (m === 0 && d === 1);
}

export function isBirthdayFireworksDate(
  date: Date,
  birthday: BirthdayFireworksConfig,
): boolean {
  if (!birthday.enabled) return false;
  const year = date.getFullYear();
  const effectiveDay = resolveBirthdayDayForYear(birthday.month, birthday.day, year);
  return date.getMonth() === birthday.month - 1 && date.getDate() === effectiveDay;
}

interface ClimaxCandidate {
  source: "new-year" | "birthday";
  climaxMs: number;
}

/**
 * Resolves the unified fireworks schedule for a given local date/time,
 * explicitly deduplicating and merging New Year's and Birthday events
 * when they occur on the same day or overlap in countdown/finale windows.
 */
export function resolveFireworksSchedule(
  date: Date,
  fireworksMode: FireworksMode,
  birthday: BirthdayFireworksConfig,
): FireworksScheduleState {
  const nowMs = date.getTime();
  const year = date.getFullYear();

  const newYearEnabled = fireworksMode !== "disabled";
  const newYearDayActive = newYearEnabled && isNewYearsFireworksDate(date);
  const birthdayDayActive = isBirthdayFireworksDate(date, birthday);

  const candidates: ClimaxCandidate[] = [];

  if (newYearEnabled) {
    // Check both Jan 1 of current year (for Jan 1) and Jan 1 of next year (for Dec 31)
    const jan1ThisYear = new Date(year, 0, 1, 0, 0, 0, 0).getTime();
    const jan1NextYear = new Date(year + 1, 0, 1, 0, 0, 0, 0).getTime();
    candidates.push({ source: "new-year", climaxMs: jan1ThisYear });
    candidates.push({ source: "new-year", climaxMs: jan1NextYear });
  }

  if (birthday.enabled) {
    // Check previous, current, and next year to handle midnight Dec 31 / Jan 1 boundaries cleanly
    for (const y of [year - 1, year, year + 1]) {
      const effectiveDay = resolveBirthdayDayForYear(birthday.month, birthday.day, y);
      const bMs = new Date(
        y,
        birthday.month - 1,
        effectiveDay,
        birthday.hour,
        birthday.minute,
        0,
        0,
      ).getTime();
      candidates.push({ source: "birthday", climaxMs: bMs });
    }
  }

  const countdownWindowMs = FIREWORK_COUNTDOWN_SECONDS * 1000;
  const standardFinaleMs = FIREWORK_FINALE_DURATION_SECONDS * 1000;
  const combinedFinaleMs = FIREWORK_COMBINED_FINALE_DURATION_SECONDS * 1000;

  // 1. Check countdown candidates (0 < diff <= 10_000 ms)
  const countdownMatches = candidates.filter((c) => {
    const diff = c.climaxMs - nowMs;
    return diff > 0 && diff <= countdownWindowMs;
  });

  // 2. Check finale candidates (0 <= elapsed < duration)
  // First check if a new-year and birthday climax share the exact same timestamp (collision)
  const collidedClimaxTimestamps = new Set<number>();
  for (let i = 0; i < candidates.length; i++) {
    for (let j = i + 1; j < candidates.length; j++) {
      if (
        candidates[i].source !== candidates[j].source &&
        candidates[i].climaxMs === candidates[j].climaxMs
      ) {
        collidedClimaxTimestamps.add(candidates[i].climaxMs);
      }
    }
  }

  const finaleMatches = candidates
    .map((c) => {
      const isExactCollision = collidedClimaxTimestamps.has(c.climaxMs);
      const durationMs = isExactCollision ? combinedFinaleMs : standardFinaleMs;
      const elapsedMs = nowMs - c.climaxMs;
      return {
        ...c,
        elapsedMs,
        durationMs,
        endMs: c.climaxMs + durationMs,
        isExactCollision,
      };
    })
    .filter((c) => c.elapsedMs >= 0 && c.elapsedMs < c.durationMs);

  const reasons: FireworkEventReason[] = [];
  if (newYearDayActive) reasons.push("new-year");
  if (birthdayDayActive) reasons.push("birthday");
  if (fireworksMode === "enabled") reasons.push("always");

  // Also ensure countdown/finale sources are reflected in reasons even across midnight boundary
  for (const m of countdownMatches) {
    if (!reasons.includes(m.source)) reasons.push(m.source);
  }
  for (const m of finaleMatches) {
    if (!reasons.includes(m.source)) reasons.push(m.source);
  }

  const hasNewYear = reasons.includes("new-year");
  const hasBirthday = reasons.includes("birthday");
  const isCombinedEvent = hasNewYear && hasBirthday;

  // Priority: active countdown > active finale > ambient > inactive
  // (If an earlier finale is winding down and another event enters its 10s countdown,
  // the new countdown takes precedence cleanly without overlapping visuals.)
  if (countdownMatches.length > 0) {
    countdownMatches.sort((a, b) => a.climaxMs - b.climaxMs);
    const nearestMs = countdownMatches[0].climaxMs;
    const simultaneous = countdownMatches.filter((c) => c.climaxMs === nearestMs);
    const hasNY = simultaneous.some((c) => c.source === "new-year");
    const hasBD = simultaneous.some((c) => c.source === "birthday");
    const climaxReason: FireworkClimaxReason =
      hasNY && hasBD ? "combined" : simultaneous[0].source;
    const remainingMs = Math.max(1, nearestMs - nowMs);
    const countdownSeconds = clamp(
      Math.ceil(remainingMs / 1000),
      1,
      FIREWORK_COUNTDOWN_SECONDS,
    );

    return {
      active: true,
      reasons,
      isCombinedEvent: isCombinedEvent || climaxReason === "combined",
      phase: "countdown",
      countdownSeconds,
      countdownRemainingMs: remainingMs,
      finaleProgress: 0,
      finaleElapsedSeconds: 0,
      climaxReason,
    };
  }

  if (finaleMatches.length > 0) {
    const hasNY = finaleMatches.some((c) => c.source === "new-year");
    const hasBD = finaleMatches.some((c) => c.source === "birthday");
    const climaxReason: FireworkClimaxReason =
      hasNY && hasBD ? "combined" : finaleMatches[0].source;

    // Merge overlapping finale windows into a single unified progress bar
    let earliestStart = finaleMatches[0].climaxMs;
    let latestEnd = finaleMatches[0].endMs;
    for (const m of finaleMatches) {
      if (m.climaxMs < earliestStart) earliestStart = m.climaxMs;
      if (m.endMs > latestEnd) latestEnd = m.endMs;
    }
    const totalSpanMs = Math.max(1000, latestEnd - earliestStart);
    const elapsedMs = Math.max(0, nowMs - earliestStart);

    return {
      active: true,
      reasons,
      isCombinedEvent: isCombinedEvent || climaxReason === "combined",
      phase: "finale",
      countdownSeconds: null,
      countdownRemainingMs: null,
      finaleProgress: clamp(elapsedMs / totalSpanMs, 0, 1),
      finaleElapsedSeconds: elapsedMs / 1000,
      climaxReason,
    };
  }

  if (reasons.length > 0) {
    return {
      active: true,
      reasons,
      isCombinedEvent,
      phase: "ambient",
      countdownSeconds: null,
      countdownRemainingMs: null,
      finaleProgress: 0,
      finaleElapsedSeconds: 0,
      climaxReason: null,
    };
  }

  return {
    active: false,
    reasons: [],
    isCombinedEvent: false,
    phase: "inactive",
    countdownSeconds: null,
    countdownRemainingMs: null,
    finaleProgress: 0,
    finaleElapsedSeconds: 0,
    climaxReason: null,
  };
}

function pointToSegmentDist(
  px: number,
  py: number,
  x1: number,
  y1: number,
  x2: number,
  y2: number,
): number {
  const dx = x2 - x1;
  const dy = y2 - y1;
  const lenSq = dx * dx + dy * dy;
  if (lenSq <= 1e-6) return Math.hypot(px - x1, py - y1);
  const t = clamp(((px - x1) * dx + (py - y1) * dy) / lenSq, 0, 1);
  return Math.hypot(px - (x1 + t * dx), py - (y1 + t * dy));
}

/**
 * Computes signed clearance (in CSS px) from a candidate burst point `(x, y)`
 * to the nearest foliage tuft or main branch/trunk of `skeleton`.
 * Positive values mean open sky (above the crown or in a gap between tufts).
 */
export function computeTreeClearance(
  x: number,
  y: number,
  skeleton: TreeSkeleton,
): number {
  let minClearance = Infinity;
  for (const b of skeleton.branches) {
    if (b.hasFoliage && b.foliageRadius > 0) {
      const c = Math.hypot(x - b.x2, y - b.y2) - (b.foliageRadius + 2);
      if (c < minClearance) minClearance = c;
    }
    if (b.isTrunk || b.thicknessStart >= 4) {
      const c =
        pointToSegmentDist(x, y, b.x1, b.y1, b.x2, b.y2) -
        (b.thicknessStart * 0.6 + 2);
      if (c < minClearance) minClearance = c;
    }
  }
  return minClearance;
}

export class TreeFireworks {
  private rockets: FireworkRocket[] = [];
  private sparks: FireworkSpark[] = [];
  private launchCooldown = 0.6;
  private animTime = 0;
  private totalLaunches = 0;
  private frenchFlagCount = 0;
  private nextFrenchFlagIn: number;
  private lastSchedule: FireworksScheduleState = {
    active: false,
    reasons: [],
    isCombinedEvent: false,
    phase: "inactive",
    countdownSeconds: null,
    countdownRemainingMs: null,
    finaleProgress: 0,
    finaleElapsedSeconds: 0,
    climaxReason: null,
  };
  private finaleOpeningTriggered = false;
  private lastCountdownSecond: number | null = null;
  private rng: () => number;

  constructor(rng: () => number = Math.random) {
    this.rng = rng;
    this.nextFrenchFlagIn = this.rollNextFrenchFlagInterval();
  }

  private rollNextFrenchFlagInterval(): number {
    // Centered at 100 fireworks with slight organic variance [85..115]
    return 85 + Math.floor(this.rng() * 31);
  }

  getRocketCount(): number {
    return this.rockets.length;
  }

  getSparkCount(): number {
    return this.sparks.length;
  }

  getRockets(): readonly FireworkRocket[] {
    return this.rockets;
  }

  getSparks(): readonly FireworkSpark[] {
    return this.sparks;
  }

  getTotalLaunches(): number {
    return this.totalLaunches;
  }

  getFrenchFlagCount(): number {
    return this.frenchFlagCount;
  }

  getScheduleState(): FireworksScheduleState {
    return this.lastSchedule;
  }

  reset(): void {
    this.rockets = [];
    this.sparks = [];
    this.launchCooldown = 0.6;
    this.finaleOpeningTriggered = false;
    this.lastCountdownSecond = null;
  }

  private pickRandomScheme(exclude?: FireworkColorScheme): FireworkColorScheme {
    const pool = FIREWORK_COLOR_SCHEMES;
    for (let attempt = 0; attempt < 4; attempt++) {
      const candidate = pool[Math.floor(this.rng() * pool.length)];
      if (!exclude || candidate.name !== exclude.name) {
        return candidate;
      }
    }
    return pool[0];
  }

  private pickBurstStyle(isFinale: boolean): FireworkBurstStyle {
    const r = this.rng();
    if (isFinale) {
      if (r < 0.34) return "peony";
      if (r < 0.6) return "bicolor";
      if (r < 0.82) return "ring";
      return "willow";
    }
    if (r < 0.45) return "peony";
    if (r < 0.7) return "ring";
    if (r < 0.88) return "bicolor";
    return "willow";
  }

  private pickBurstTarget(
    safeW: number,
    safeH: number,
    isFinale: boolean,
    skeletonOrTopY?: TreeSkeleton | number,
  ): { x: number; y: number } {
    const marginX = Math.max(12, safeW * 0.12);
    const spanX = Math.max(1, safeW - marginX * 2);
    const minY = Math.max(16, safeH * 0.06);

    if (skeletonOrTopY && typeof skeletonOrTopY === "object") {
      const skeleton = skeletonOrTopY;
      const treeTopY = skeleton.boundingBox.minY;
      const aboveBandBottom = clamp(treeTopY - 4, minY + 6, safeH * 0.45);
      const gapBandBottom = clamp(
        skeleton.groundY - safeH * 0.28,
        aboveBandBottom + 24,
        safeH * 0.66,
      );

      const candidates: Array<{ x: number; y: number; clearance: number }> = [];
      const aboveCount = isFinale ? 12 : 10;
      const gapCount = isFinale ? 12 : 12;

      for (let i = 0; i < aboveCount; i++) {
        const x = marginX + this.rng() * spanX;
        const y = minY + this.rng() * Math.max(4, aboveBandBottom - minY);
        candidates.push({ x, y, clearance: computeTreeClearance(x, y, skeleton) });
      }
      for (let i = 0; i < gapCount; i++) {
        const x = marginX + this.rng() * spanX;
        const y = minY + this.rng() * Math.max(8, gapBandBottom - minY);
        candidates.push({ x, y, clearance: computeTreeClearance(x, y, skeleton) });
      }

      // Strongly prefer spots cleanly outside all foliage tufts (either above crown or in gaps between tufts)
      const spacious = candidates.filter((c) => c.clearance >= 10);
      if (spacious.length > 0) {
        const chosen = spacious[Math.floor(this.rng() * spacious.length)];
        return { x: chosen.x, y: chosen.y };
      }

      const clear = candidates.filter((c) => c.clearance >= 4);
      if (clear.length > 0) {
        const chosen = clear[Math.floor(this.rng() * clear.length)];
        return { x: chosen.x, y: chosen.y };
      }

      // Fallback: pick the single most open spot sampled (guaranteed above/outside densest canopy)
      candidates.sort((a, b) => b.clearance - a.clearance);
      return { x: candidates[0].x, y: candidates[0].y };
    }

    const x = marginX + this.rng() * spanX;
    if (typeof skeletonOrTopY === "number" && Number.isFinite(skeletonOrTopY)) {
      const upperBound = clamp(skeletonOrTopY - safeH * 0.08, minY, safeH * 0.34);
      const lowerBound = clamp(
        skeletonOrTopY - 2,
        upperBound + safeH * 0.08,
        safeH * 0.56,
      );
      return {
        x,
        y: upperBound + this.rng() * Math.max(6, lowerBound - upperBound),
      };
    }
    return {
      x,
      y: safeH * (0.07 + this.rng() * (isFinale ? 0.24 : 0.26)),
    };
  }

  private resolveFrenchFlagTargetY(
    safeW: number,
    safeH: number,
    skeletonOrTopY?: TreeSkeleton | number,
  ): number {
    const minY = Math.max(20, safeH * 0.09);
    if (skeletonOrTopY && typeof skeletonOrTopY === "object") {
      const skeleton = skeletonOrTopY;
      // Place all 3 flag bursts cleanly above the tree crown so none are hidden behind foliage
      const treeTopY = skeleton.boundingBox.minY;
      const preferred = clamp(treeTopY - 10, minY, safeH * 0.4);
      // Verify clearance across the 3 horizontal slots; nudge slightly upward if needed
      const slots = [safeW * 0.2, safeW * 0.5, safeW * 0.8];
      let y = preferred;
      for (let step = 0; step < 5; step++) {
        const worst = Math.min(
          ...slots.map((sx) => computeTreeClearance(sx, y, skeleton)),
        );
        if (worst >= 6 || y <= minY) break;
        y = Math.max(minY, y - 6);
      }
      return y;
    }
    if (typeof skeletonOrTopY === "number" && Number.isFinite(skeletonOrTopY)) {
      const ideal = clamp(skeletonOrTopY - 10, minY, safeH * 0.42);
      return clamp(ideal + (this.rng() - 0.5) * safeH * 0.04, minY, safeH * 0.45);
    }
    return safeH * (0.1 + this.rng() * 0.08);
  }

  launchRandomFirework(
    width: number,
    height: number,
    isFinale = false,
    skeletonOrTopY?: TreeSkeleton | number,
  ): void {
    if (this.rockets.length >= MAX_FIREWORK_ROCKETS) return;
    const safeW = Math.max(40, width);
    const safeH = Math.max(80, height);

    this.totalLaunches++;
    this.nextFrenchFlagIn--;

    if (this.nextFrenchFlagIn <= 0) {
      this.nextFrenchFlagIn = this.rollNextFrenchFlagInterval();
      this.launchFrenchFlagSalvo(safeW, safeH, isFinale, skeletonOrTopY);
      return;
    }

    const scheme = this.pickRandomScheme();
    const style = this.pickBurstStyle(isFinale);
    const secondaryScheme = style === "bicolor" ? this.pickRandomScheme(scheme) : undefined;

    const marginX = Math.max(12, safeW * 0.12);
    const target = this.pickBurstTarget(safeW, safeH, isFinale, skeletonOrTopY);
    const travelDist = Math.max(40, safeH - target.y);
    const speed = (isFinale ? 265 : 230) + this.rng() * 75;
    const flightTime = travelDist / speed;
    const startX = clamp(
      target.x + (this.rng() - 0.5) * Math.min(28, safeW * 0.18),
      marginX,
      safeW - marginX,
    );

    this.rockets.push({
      x: startX,
      y: safeH + 4,
      vx: (target.x - startX) / Math.max(0.35, flightTime),
      vy: -speed,
      targetY: target.y,
      scheme,
      secondaryScheme,
      style,
      isFinale,
      isFrenchFlag: false,
      trail: [],
    });
  }

  /**
   * Launches three synchronized fireworks (Blue, White, Red) side-by-side
   * forming the French flag (Tricolore).
   */
  launchFrenchFlagSalvo(
    width: number,
    height: number,
    isFinale = false,
    skeletonOrTopY?: TreeSkeleton | number,
  ): void {
    const safeW = Math.max(40, width);
    const safeH = Math.max(80, height);
    this.frenchFlagCount++;

    const targetY = this.resolveFrenchFlagTargetY(safeW, safeH, skeletonOrTopY);
    const positions = [safeW * 0.2, safeW * 0.5, safeW * 0.8];
    const baseSpeed = isFinale ? 290 : 260;

    for (let i = 0; i < 3; i++) {
      if (this.rockets.length >= MAX_FIREWORK_ROCKETS) {
        this.rockets.shift();
      }
      this.rockets.push({
        x: positions[i],
        y: safeH + 4 + i * 2,
        vx: (this.rng() - 0.5) * 3,
        vy: -baseSpeed,
        targetY,
        scheme: FRENCH_FLAG_SCHEMES[i],
        style: "peony",
        isFinale,
        isFrenchFlag: true,
        trail: [],
      });
    }
  }

  private detonateRocket(rocket: FireworkRocket): void {
    const baseCount = rocket.isFrenchFlag
      ? 38
      : rocket.isFinale
        ? 46 + Math.floor(this.rng() * 16)
        : 34 + Math.floor(this.rng() * 14);

    const isWillow = rocket.style === "willow";
    const isRing = rocket.style === "ring";
    const isBicolor = rocket.style === "bicolor" && Boolean(rocket.secondaryScheme);

    for (let i = 0; i < baseCount; i++) {
      if (this.sparks.length >= MAX_FIREWORK_SPARKS) {
        this.sparks.shift();
      }
      const angle =
        (i / baseCount) * Math.PI * 2 + (this.rng() - 0.5) * (isRing ? 0.08 : 0.22);
      let speed: number;
      let scheme = rocket.scheme;

      if (rocket.isFrenchFlag) {
        // Bold, fuller circular burst while keeping Blue | White | Red distinct side-by-side
        speed = 34 + this.rng() * 48;
      } else if (isRing) {
        speed = (rocket.isFinale ? 96 : 78) + (this.rng() - 0.5) * 14;
      } else if (isBicolor && i % 2 === 1 && rocket.secondaryScheme) {
        scheme = rocket.secondaryScheme;
        speed = (rocket.isFinale ? 38 : 30) + this.rng() * 28;
      } else if (isWillow) {
        speed = (rocket.isFinale ? 50 : 40) + this.rng() * 64;
      } else {
        speed = (rocket.isFinale ? 46 : 36) + this.rng() * (rocket.isFinale ? 88 : 72);
      }

      const maxLife = isWillow
        ? 1.35 + this.rng() * 0.6
        : rocket.isFinale
          ? 1.05 + this.rng() * 0.5
          : 0.92 + this.rng() * 0.48;

      this.sparks.push({
        x: rocket.x,
        y: rocket.y,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed - (isWillow ? 12 : 4),
        life: 0,
        maxLife,
        scheme,
        gravity: isWillow ? 64 : 38,
        drag: isWillow ? 0.968 : 0.955,
        twinklePhase: this.rng() * Math.PI * 2,
        isFrenchFlag: rocket.isFrenchFlag,
      });
    }
  }

  step(
    dtSeconds: number,
    width: number,
    height: number,
    date: Date,
    fireworksMode: FireworksMode,
    birthday: BirthdayFireworksConfig,
    skeletonOrTopY?: TreeSkeleton | number,
  ): FireworksScheduleState {
    const dt = clamp(dtSeconds, 0.001, 0.1);
    this.animTime += dt;

    const schedule = resolveFireworksSchedule(date, fireworksMode, birthday);
    const prevPhase = this.lastSchedule.phase;
    this.lastSchedule = schedule;

    if (!schedule.active) {
      this.finaleOpeningTriggered = false;
      this.lastCountdownSecond = null;
      // Let any existing sparks/rockets finish gracefully
      this.stepPhysics(dt, height);
      return schedule;
    }

    // Countdown tick feedback: launch a crisp accent firework on countdown seconds 3, 2, 1
    if (schedule.phase === "countdown") {
      this.finaleOpeningTriggered = false;
      if (
        schedule.countdownSeconds !== null &&
        schedule.countdownSeconds !== this.lastCountdownSecond
      ) {
        this.lastCountdownSecond = schedule.countdownSeconds;
        if (schedule.countdownSeconds <= 3) {
          this.launchRandomFirework(width, height, false, skeletonOrTopY);
        }
      }
      // Keep gentle anticipation launches during 10..4
      this.launchCooldown -= dt;
      if (this.launchCooldown <= 0) {
        this.launchRandomFirework(width, height, false, skeletonOrTopY);
        this.launchCooldown = 1.4 + this.rng() * 1.1;
      }
    } else if (schedule.phase === "finale") {
      this.lastCountdownSecond = null;
      // Trigger opening grand salvo when entering finale
      if (!this.finaleOpeningTriggered || prevPhase !== "finale") {
        this.finaleOpeningTriggered = true;
        const openingCount = schedule.climaxReason === "combined" ? 5 : 4;
        for (let i = 0; i < openingCount; i++) {
          this.launchRandomFirework(width, height, true, skeletonOrTopY);
        }
        this.launchCooldown = 0.35;
      }

      this.launchCooldown -= dt;
      if (this.launchCooldown <= 0) {
        // Rapid-fire finale salvoes with slight randomness
        const burstCount =
          schedule.finaleProgress > 0.78
            ? 2 + (this.rng() < 0.55 ? 1 : 0) // Final crescendo!
            : 1 + (this.rng() < 0.35 ? 1 : 0);
        for (let i = 0; i < burstCount; i++) {
          this.launchRandomFirework(width, height, true, skeletonOrTopY);
        }
        const baseInterval = schedule.climaxReason === "combined" ? 0.28 : 0.34;
        this.launchCooldown = baseInterval + this.rng() * 0.38;
      }
    } else {
      // Ambient festive fireworks
      this.finaleOpeningTriggered = false;
      this.lastCountdownSecond = null;
      this.launchCooldown -= dt;
      if (this.launchCooldown <= 0) {
        this.launchRandomFirework(width, height, false, skeletonOrTopY);
        // Slight randomness between 1.6s and 4.0s
        this.launchCooldown = 1.6 + this.rng() * 2.4;
      }
    }

    this.stepPhysics(dt, height);
    return schedule;
  }

  private stepPhysics(dt: number, height: number): void {
    // Update rising rockets
    for (let i = this.rockets.length - 1; i >= 0; i--) {
      const r = this.rockets[i];
      r.trail.push({ x: r.x, y: r.y });
      if (r.trail.length > 5) {
        r.trail.shift();
      }
      r.x += r.vx * dt;
      r.y += r.vy * dt;
      r.vy += 38 * dt; // Slight gravity deceleration on ascent

      if (r.y <= r.targetY || r.vy >= -12) {
        this.detonateRocket(r);
        this.rockets.splice(i, 1);
      }
    }

    // Update burst sparks
    for (let i = this.sparks.length - 1; i >= 0; i--) {
      const s = this.sparks[i];
      s.life += dt;
      if (s.life >= s.maxLife || s.y > height + 8) {
        this.sparks.splice(i, 1);
        continue;
      }
      const dragFactor = Math.pow(s.drag, dt * 20);
      s.vx *= dragFactor;
      s.vy = s.vy * dragFactor + s.gravity * dt;
      s.x += s.vx * dt;
      s.y += s.vy * dt;
    }
  }

  render(
    pctx: CanvasRenderingContext2D,
    pw: number,
    ph: number,
    pixelScale: number,
    isLight: boolean,
  ): void {
    if (
      this.rockets.length === 0 &&
      this.sparks.length === 0 &&
      this.lastSchedule.phase !== "countdown" &&
      !(this.lastSchedule.phase === "finale" && this.lastSchedule.finaleElapsedSeconds < 2.2)
    ) {
      return;
    }

    let lastColor = "";
    const setFill = (color: string) => {
      if (color !== lastColor) {
        pctx.fillStyle = color;
        lastColor = color;
      }
    };

    // 1. Render rising rockets & pixel trails
    for (const r of this.rockets) {
      const tailColor = isLight ? r.scheme.lightTail : r.scheme.darkTail;
      const midColor = isLight ? r.scheme.lightMid : r.scheme.darkMid;
      const coreColor = isLight ? r.scheme.lightCore : r.scheme.darkCore;

      for (let i = 0; i < r.trail.length; i++) {
        const pt = r.trail[i];
        const tx = Math.round(pt.x / pixelScale);
        const ty = Math.round(pt.y / pixelScale);
        if (tx < 0 || tx >= pw || ty < 0 || ty >= ph) continue;
        setFill(i < 2 ? tailColor : midColor);
        pctx.fillRect(tx, ty, 1, 1);
      }

      const rx = Math.round(r.x / pixelScale);
      const ry = Math.round(r.y / pixelScale);
      if (rx >= 0 && rx < pw && ry >= 0 && ry < ph) {
        if (isLight && r.scheme.lightOutline) {
          setFill(r.scheme.lightOutline);
          pctx.fillRect(rx, ry + 1, 1, 1);
        }
        setFill(coreColor);
        pctx.fillRect(rx, ry, 1, 1);
      }
    }

    // 2. Render burst sparks
    for (const s of this.sparks) {
      const ratio = s.life / s.maxLife;
      // Pixel twinkle in the last third of spark lifetime
      if (ratio > 0.65 && Math.sin(this.animTime * 28 + s.twinklePhase) < -0.15) {
        continue;
      }

      const px = Math.round(s.x / pixelScale);
      const py = Math.round(s.y / pixelScale);
      if (px < 0 || px >= pw || py < 0 || py >= ph) continue;

      let color: string;
      if (ratio < 0.22) {
        color = isLight ? s.scheme.lightCore : s.scheme.darkCore;
      } else if (ratio < 0.68) {
        color = isLight ? s.scheme.lightMid : s.scheme.darkMid;
      } else {
        color = isLight ? s.scheme.lightTail : s.scheme.darkTail;
      }

      // On light theme, give white sparks a crisp 1px contrast accent so they stay legible
      if (isLight && s.scheme.lightOutline && ratio < 0.72) {
        setFill(s.scheme.lightOutline);
        if (px + 1 < pw) pctx.fillRect(px + 1, py, 1, 1);
        if (py + 1 < ph) pctx.fillRect(px, py + 1, 1, 1);
      }

      // Crisp 2-step pixel streak trail behind fast-moving sparks for bold pixel-art bursts
      if (ratio < 0.65) {
        const tx1 = Math.round((s.x - s.vx * 0.04) / pixelScale);
        const ty1 = Math.round((s.y - s.vy * 0.04) / pixelScale);
        if ((tx1 !== px || ty1 !== py) && tx1 >= 0 && tx1 < pw && ty1 >= 0 && ty1 < ph) {
          setFill(isLight ? s.scheme.lightMid : s.scheme.darkMid);
          pctx.fillRect(tx1, ty1, 1, 1);
        }
        const tx2 = Math.round((s.x - s.vx * 0.085) / pixelScale);
        const ty2 = Math.round((s.y - s.vy * 0.085) / pixelScale);
        if ((tx2 !== px || ty2 !== py) && tx2 >= 0 && tx2 < pw && ty2 >= 0 && ty2 < ph) {
          setFill(isLight ? s.scheme.lightTail : s.scheme.darkTail);
          pctx.fillRect(tx2, ty2, 1, 1);
        }
      }

      setFill(color);
      pctx.fillRect(px, py, 1, 1);
    }

    // 3. Render pixel-art countdown (10..1) or brief celebratory "0!" flash right at midnight / birthday time
    if (this.lastSchedule.phase === "countdown" && this.lastSchedule.countdownSeconds !== null) {
      this.renderPixelBanner(
        pctx,
        String(this.lastSchedule.countdownSeconds),
        pw,
        ph,
        isLight,
        this.lastSchedule.countdownSeconds <= 3,
      );
    } else if (
      this.lastSchedule.phase === "finale" &&
      this.lastSchedule.finaleElapsedSeconds < 2.2
    ) {
      this.renderPixelBanner(pctx, "0!", pw, ph, isLight, true);
    }
  }

  private renderPixelBanner(
    pctx: CanvasRenderingContext2D,
    text: string,
    pw: number,
    ph: number,
    isLight: boolean,
    highlight: boolean,
  ): void {
    const glyphs = text.split("").map((ch) => PIXEL_GLYPHS[ch] ?? PIXEL_GLYPHS["0"]);
    const scale = pw >= 54 ? 2 : 1;
    const gap = scale;
    let totalW = 0;
    for (let i = 0; i < glyphs.length; i++) {
      totalW += glyphs[i][0].length * scale;
      if (i < glyphs.length - 1) totalW += gap;
    }
    const totalH = 5 * scale;
    const startX = Math.max(2, Math.floor((pw - totalW) / 2));
    const startY = Math.max(3, Math.floor(ph * 0.04));

    const outlineColor = isLight ? "#1e293b" : "#0f172a";
    const fillColor = highlight
      ? isLight
        ? "#e11d48"
        : "#ffd32a"
      : isLight
        ? "#d97706"
        : "#fff4b8";
    const accentColor = isLight ? "#f59e0b" : "#ffffff";

    // Draw 1-pixel contrast outline around every glyph pixel for crisp legibility on light & dark themes
    pctx.fillStyle = outlineColor;
    let cursorX = startX;
    for (const glyph of glyphs) {
      for (let row = 0; row < glyph.length; row++) {
        for (let col = 0; col < glyph[row].length; col++) {
          if (glyph[row][col] !== "1") continue;
          const gx = cursorX + col * scale;
          const gy = startY + row * scale;
          pctx.fillRect(gx - 1, gy, scale + 2, scale);
          pctx.fillRect(gx, gy - 1, scale, scale + 2);
        }
      }
      cursorX += glyph[0].length * scale + gap;
    }

    // Draw pixel glyph body
    pctx.fillStyle = fillColor;
    cursorX = startX;
    for (const glyph of glyphs) {
      for (let row = 0; row < glyph.length; row++) {
        for (let col = 0; col < glyph[row].length; col++) {
          if (glyph[row][col] !== "1") continue;
          const gx = cursorX + col * scale;
          const gy = startY + row * scale;
          pctx.fillRect(gx, gy, scale, scale);
        }
      }
      cursorX += glyph[0].length * scale + gap;
    }

    // Twinkling corner pixel sparkles around the countdown banner
    const sparklePhase = Math.floor(this.animTime * 8) % 2;
    pctx.fillStyle = accentColor;
    const sparkOffsets =
      sparklePhase === 0
        ? [
            [startX - 3, startY - 2],
            [startX + totalW + 2, startY + totalH + 1],
          ]
        : [
            [startX + totalW + 2, startY - 2],
            [startX - 3, startY + totalH + 1],
          ];
    for (const [sx, sy] of sparkOffsets) {
      if (sx >= 0 && sx < pw && sy >= 0 && sy < ph) {
        pctx.fillRect(sx, sy, 1, 1);
      }
    }
  }
}
