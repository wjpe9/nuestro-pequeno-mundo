import type {
  DateRouletteOption,
  GameQuestion,
  ImportantDate,
  LoveLetter,
} from '../types/world';

export interface TimeTogetherBreakdown {
  years: number;
  months: number;
  days: number;
  hours: number;
  minutes: number;
  seconds: number;
  totalDays: number;
}

export interface EvaluatedImportantDate {
  item: ImportantDate;
  nextOccurrenceIso: string;
  daysUntil: number;
  isToday: boolean;
  yearsCount: number;
}

export interface ImportantDatesPartition {
  upcoming: EvaluatedImportantDate[];
  past: ImportantDate[];
}

export function parseLocalDate(isoDate: string): Date {
  const parts = isoDate.split('-').map((n) => Number.parseInt(n, 10));
  if (parts.length !== 3 || parts.some((n) => Number.isNaN(n))) {
    return new Date(isoDate);
  }
  const [year, month, day] = parts;
  return new Date(year, month - 1, day, 0, 0, 0, 0);
}

export function formatSpanishDate(isoDate: string): string {
  const date = parseLocalDate(isoDate);
  if (Number.isNaN(date.getTime())) return isoDate;
  return new Intl.DateTimeFormat('es-ES', {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  }).format(date);
}

export function calculateTimeTogether(
  startDateIso: string,
  now: Date = new Date()
): TimeTogetherBreakdown {
  const start = parseLocalDate(startDateIso);
  if (Number.isNaN(start.getTime()) || now.getTime() <= start.getTime()) {
    return {
      years: 0,
      months: 0,
      days: 0,
      hours: 0,
      minutes: 0,
      seconds: 0,
      totalDays: 0,
    };
  }

  let years = now.getFullYear() - start.getFullYear();
  let months = now.getMonth() - start.getMonth();
  let days = now.getDate() - start.getDate();

  if (days < 0) {
    months -= 1;
    const prevMonthLastDay = new Date(now.getFullYear(), now.getMonth(), 0).getDate();
    days += prevMonthLastDay;
  }

  if (months < 0) {
    years -= 1;
    months += 12;
  }

  const totalMs = now.getTime() - start.getTime();
  const totalDays = Math.floor(totalMs / (1000 * 60 * 60 * 24));
  const hours = now.getHours();
  const minutes = now.getMinutes();
  const seconds = now.getSeconds();

  return {
    years: Math.max(0, years),
    months: Math.max(0, months),
    days: Math.max(0, days),
    hours,
    minutes,
    seconds,
    totalDays,
  };
}

function toIsoDate(date: Date): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function partitionImportantDates(
  dates: ImportantDate[],
  now: Date = new Date()
): ImportantDatesPartition {
  const todayStart = new Date(now.getFullYear(), now.getMonth(), now.getDate(), 0, 0, 0, 0);
  const msPerDay = 1000 * 60 * 60 * 24;

  const upcoming: EvaluatedImportantDate[] = [];
  const past: ImportantDate[] = [];

  for (const item of dates) {
    const base = parseLocalDate(item.date);
    if (Number.isNaN(base.getTime())) continue;

    if (item.recurring) {
      let candidate = new Date(
        todayStart.getFullYear(),
        base.getMonth(),
        base.getDate(),
        0,
        0,
        0,
        0
      );
      if (candidate.getTime() < todayStart.getTime()) {
        candidate = new Date(
          todayStart.getFullYear() + 1,
          base.getMonth(),
          base.getDate(),
          0,
          0,
          0,
          0
        );
      }
      const diffDays = Math.round((candidate.getTime() - todayStart.getTime()) / msPerDay);
      const yearsCount = Math.max(0, candidate.getFullYear() - base.getFullYear());
      upcoming.push({
        item,
        nextOccurrenceIso: toIsoDate(candidate),
        daysUntil: diffDays,
        isToday: diffDays === 0,
        yearsCount,
      });

      if (base.getTime() < todayStart.getTime()) {
        past.push(item);
      }
    } else {
      const diffDays = Math.round((base.getTime() - todayStart.getTime()) / msPerDay);
      if (diffDays >= 0) {
        upcoming.push({
          item,
          nextOccurrenceIso: item.date,
          daysUntil: diffDays,
          isToday: diffDays === 0,
          yearsCount: 0,
        });
      } else {
        past.push(item);
      }
    }
  }

  upcoming.sort((a, b) => a.daysUntil - b.daysUntil);
  past.sort((a, b) => parseLocalDate(b.date).getTime() - parseLocalDate(a.date).getTime());

  return { upcoming, past };
}

export function isLetterUnlocked(letter: LoveLetter, now: Date = new Date()): boolean {
  if (!letter.isLocked) {
    return true;
  }
  if (!letter.unlockDate) {
    return false;
  }
  const todayStart = new Date(now.getFullYear(), now.getMonth(), now.getDate(), 0, 0, 0, 0);
  const unlock = parseLocalDate(letter.unlockDate);
  if (Number.isNaN(unlock.getTime())) {
    return false;
  }
  return todayStart.getTime() >= unlock.getTime();
}

export function daysUntilUnlock(unlockDateIso: string | undefined, now: Date = new Date()): number | null {
  if (!unlockDateIso) return null;
  const todayStart = new Date(now.getFullYear(), now.getMonth(), now.getDate(), 0, 0, 0, 0);
  const unlock = parseLocalDate(unlockDateIso);
  if (Number.isNaN(unlock.getTime())) return null;
  const diff = Math.round((unlock.getTime() - todayStart.getTime()) / (1000 * 60 * 60 * 24));
  return Math.max(0, diff);
}

export function evaluateGameAnswer(
  question: GameQuestion,
  selectedIndex: number
): { isCorrect: boolean; feedback: string } {
  const isCorrect = selectedIndex === question.correctIndex;
  if (isCorrect) {
    return {
      isCorrect: true,
      feedback: question.revealedMessage,
    };
  }
  return {
    isCorrect: false,
    feedback: question.hint || 'Casi... piensa en ese momento nuestro e inténtalo de nuevo.',
  };
}

export function pickRouletteWinner(
  options: DateRouletteOption[],
  randomValue: number = Math.random()
): { winner: DateRouletteOption | null; winnerIndex: number; targetRotationDeg: number } {
  const active = options.filter((o) => o.active);
  if (active.length === 0) {
    return { winner: null, winnerIndex: -1, targetRotationDeg: 0 };
  }
  const clamped = Math.min(0.999999, Math.max(0, randomValue));
  const winnerIndex = Math.floor(clamped * active.length);
  const sliceDeg = 360 / active.length;
  // Center of slice pointing to top pointer (0 deg)
  const sliceCenter = winnerIndex * sliceDeg + sliceDeg / 2;
  const fullSpins = 5 * 360;
  const targetRotationDeg = fullSpins + (360 - sliceCenter);

  return {
    winner: active[winnerIndex],
    winnerIndex,
    targetRotationDeg,
  };
}

export function resolveAssetUrl(src: string | undefined, baseUrl: string = '/'): string | undefined {
  if (!src) return src;
  if (/^(https?:|data:|blob:)/i.test(src)) return src;
  const normalizedBase = baseUrl.endsWith('/') ? baseUrl : `${baseUrl}/`;
  if (normalizedBase !== '/' && src.startsWith('/src/assets/')) {
    return `${normalizedBase}${src.slice(1)}`;
  }
  return src;
}
