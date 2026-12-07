import test from 'node:test';
import assert from 'node:assert/strict';
import {
  calculateTimeTogether,
  daysUntilUnlock,
  evaluateGameAnswer,
  isLetterUnlocked,
  partitionImportantDates,
  pickRouletteWinner,
  resolveAssetUrl,
} from './worldLogic';
import type { DateRouletteOption, GameQuestion, ImportantDate, LoveLetter } from '../types/world';

test('calculateTimeTogether computes exact years, months, and days', () => {
  const now = new Date(2026, 11, 7, 14, 30, 15); // Dec 7, 2026 14:30:15
  const result = calculateTimeTogether('2024-12-07', now);

  assert.equal(result.years, 2);
  assert.equal(result.months, 0);
  assert.equal(result.days, 0);
  assert.equal(result.hours, 14);
  assert.equal(result.minutes, 30);
  assert.equal(result.seconds, 15);
  assert.equal(result.totalDays, 730);
});

test('partitionImportantDates handles recurring annual events and past milestones', () => {
  const dates: ImportantDate[] = [
    {
      id: '1',
      title: 'Nuestro aniversario',
      date: '2024-12-07',
      category: 'aniversario',
      recurring: true,
      note: 'El inicio de todo',
    },
    {
      id: '2',
      title: 'Navidad juntos',
      date: '2026-12-25',
      category: 'especial',
      recurring: false,
      note: 'Primera gran fiesta',
    },
    {
      id: '3',
      title: 'Primer viaje',
      date: '2025-06-15',
      category: 'hito',
      recurring: false,
      note: 'Inolvidable',
    },
  ];

  const now = new Date(2026, 11, 7, 9, 0, 0);
  const { upcoming, past } = partitionImportantDates(dates, now);

  assert.equal(upcoming.length, 2);
  assert.equal(upcoming[0].item.id, '1');
  assert.equal(upcoming[0].isToday, true);
  assert.equal(upcoming[0].yearsCount, 2);
  assert.equal(upcoming[1].item.id, '2');
  assert.equal(upcoming[1].daysUntil, 18);

  // Recurring date in the past also appears in past milestones, plus the 2025 trip
  assert.equal(past.length, 2);
  assert.equal(past[0].id, '3');
});

test('isLetterUnlocked enforces lock flag and future unlockDate', () => {
  const now = new Date(2026, 11, 7, 10, 0, 0);

  const openLetter: LoveLetter = {
    id: 'l1',
    title: 'Abierta',
    sender: 'Yo',
    occasion: 'Hoy',
    preview: 'Hola',
    body: 'Cuerpo',
    writtenDate: '2026-12-01',
    isLocked: false,
  };
  assert.equal(isLetterUnlocked(openLetter, now), true);

  const futureLetter: LoveLetter = {
    ...openLetter,
    id: 'l2',
    isLocked: true,
    unlockDate: '2026-12-24',
  };
  assert.equal(isLetterUnlocked(futureLetter, now), false);
  assert.equal(daysUntilUnlock(futureLetter.unlockDate, now), 17);

  const pastDueLetter: LoveLetter = {
    ...openLetter,
    id: 'l3',
    isLocked: true,
    unlockDate: '2026-12-07',
  };
  assert.equal(isLetterUnlocked(pastDueLetter, now), true);
});

test('evaluateGameAnswer distinguishes correct choices and returns hint on wrong guess', () => {
  const q: GameQuestion = {
    id: 'q1',
    prompt: '¿Dónde fue nuestra primera cita?',
    options: ['En un café', 'En el cine', 'En el parque'],
    correctIndex: 0,
    hint: 'Hacía frío y pedimos algo caliente.',
    revealedTitle: 'Nuestro primer café',
    revealedMessage: 'Ese día hablamos por horas.',
  };

  const wrong = evaluateGameAnswer(q, 1);
  assert.equal(wrong.isCorrect, false);
  assert.equal(wrong.feedback, 'Hacía frío y pedimos algo caliente.');

  const right = evaluateGameAnswer(q, 0);
  assert.equal(right.isCorrect, true);
  assert.equal(right.feedback, 'Ese día hablamos por horas.');
});

test('pickRouletteWinner ignores inactive options and computes deterministic rotation', () => {
  const options: DateRouletteOption[] = [
    { id: '1', title: 'Película', description: 'En casa', duration: '2h', category: 'Casa', active: true },
    { id: '2', title: 'Inactiva', description: 'No', duration: '1h', category: 'Otro', active: false },
    { id: '3', title: 'Caminar', description: 'Parque', duration: '1h', category: 'Aire libre', active: true },
  ];

  const first = pickRouletteWinner(options, 0.1);
  assert.equal(first.winner?.id, '1');
  assert.equal(first.winnerIndex, 0);
  assert.ok(first.targetRotationDeg >= 1800);

  const second = pickRouletteWinner(options, 0.8);
  assert.equal(second.winner?.id, '3');
  assert.equal(second.winnerIndex, 1);
});

test('resolveAssetUrl adapts local /src/assets/ paths for GitHub Pages subpaths', () => {
  assert.equal(
    resolveAssetUrl('/src/assets/images/hero.jpg', '/'),
    '/src/assets/images/hero.jpg'
  );
  assert.equal(
    resolveAssetUrl('/src/assets/images/hero.jpg', '/mi-regalo/'),
    '/mi-regalo/src/assets/images/hero.jpg'
  );
  assert.equal(
    resolveAssetUrl('/src/assets/images/hero.jpg', '/mi-regalo'),
    '/mi-regalo/src/assets/images/hero.jpg'
  );
  assert.equal(
    resolveAssetUrl('https://example.com/foto.jpg', '/mi-regalo/'),
    'https://example.com/foto.jpg'
  );
  assert.equal(
    resolveAssetUrl('data:image/jpeg;base64,abc', '/mi-regalo/'),
    'data:image/jpeg;base64,abc'
  );
});
