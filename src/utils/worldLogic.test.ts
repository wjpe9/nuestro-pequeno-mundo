import test from 'node:test';
import assert from 'node:assert/strict';
import {
  buildCalendarMonthGrid,
  calculateTimeTogether,
  daysUntilUnlock,
  evaluateCalendarPermissionAccess,
  evaluateGameAnswer,
  formatSpanishMonthYear,
  isLetterUnlocked,
  partitionImportantDates,
  pickRouletteWinner,
  resolveAssetUrl,
  summarizeCalendarMonth,
} from './worldLogic';
import type {
  CalendarEntry,
  DateRouletteOption,
  GameQuestion,
  ImportantDate,
  LoveLetter,
} from '../types/world';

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

test('buildCalendarMonthGrid builds Monday-first grid and binds entries by ISO date', () => {
  const entries: CalendarEntry[] = [
    {
      id: '2026-12-19',
      date: '2026-12-19',
      status: 'cita',
      reason: 'Cena juntos',
      createdByRole: 'yo',
      createdByName: 'Osito',
      permissionStatus: 'pendiente',
      permissionNote: '',
      permissionBy: '',
      updatedAt: '2026-12-07T08:00:00.000Z',
    },
    {
      id: '2026-12-21',
      date: '2026-12-21',
      status: 'no-cita',
      reason: 'Cena familiar',
      createdByRole: 'ella',
      createdByName: 'Osita',
      permissionStatus: 'pendiente',
      permissionNote: '',
      permissionBy: '',
      updatedAt: '2026-12-07T08:00:00.000Z',
    },
    {
      id: '2026-12-22',
      date: '2026-12-22',
      status: 'no-cita',
      reason: 'Reunión de trabajo',
      createdByRole: 'yo',
      createdByName: 'Osito',
      permissionStatus: 'autorizado',
      permissionNote: 'Ve tranquila',
      permissionBy: 'Osita',
      updatedAt: '2026-12-07T08:00:00.000Z',
    },
  ];

  // December 2026 starts on Tuesday -> index 1 in Monday-first grid
  const cells = buildCalendarMonthGrid(2026, 11, entries, '2026-12-19');
  assert.equal(cells.length, 35);
  assert.equal(cells[0].isoDate, '2026-11-30');
  assert.equal(cells[0].inCurrentMonth, false);
  assert.equal(cells[1].isoDate, '2026-12-01');
  assert.equal(cells[1].inCurrentMonth, true);

  const cell19 = cells.find((c) => c.isoDate === '2026-12-19');
  assert.ok(cell19);
  assert.equal(cell19.isToday, true);
  assert.equal(cell19.entry?.status, 'cita');

  const summary = summarizeCalendarMonth(2026, 11, entries);
  assert.equal(summary.citasCount, 1);
  assert.equal(summary.noCitasCount, 2);
  assert.equal(summary.pendingPermissionsCount, 1);
  assert.equal(summary.authorizedCount, 1);
  assert.ok(formatSpanishMonthYear(2026, 11).toLowerCase().includes('diciembre'));
});

test('evaluateCalendarPermissionAccess blocks self-approval and allows partner response', () => {
  const unsaved = evaluateCalendarPermissionAccess({
    hasSavedEntry: false,
    entryAuthorRole: 'yo',
    responderRole: 'ella',
  });
  assert.equal(unsaved.canRespond, false);
  assert.equal(unsaved.reasonCode, 'unsaved');

  const missingResponder = evaluateCalendarPermissionAccess({
    hasSavedEntry: true,
    entryAuthorRole: 'ella',
    responderRole: null,
  });
  assert.equal(missingResponder.canRespond, false);
  assert.equal(missingResponder.reasonCode, 'missing-responder');

  const selfOsito = evaluateCalendarPermissionAccess({
    hasSavedEntry: true,
    entryAuthorRole: 'yo',
    responderRole: 'yo',
  });
  assert.equal(selfOsito.canRespond, false);
  assert.equal(selfOsito.reasonCode, 'self-blocked');
  assert.ok(selfOsito.message.includes('Osito'));

  const selfOsita = evaluateCalendarPermissionAccess({
    hasSavedEntry: true,
    entryAuthorRole: 'ella',
    responderRole: 'ella',
  });
  assert.equal(selfOsita.canRespond, false);
  assert.equal(selfOsita.reasonCode, 'self-blocked');
  assert.ok(selfOsita.message.includes('Osita'));

  const ositoRespondsOsita = evaluateCalendarPermissionAccess({
    hasSavedEntry: true,
    entryAuthorRole: 'ella',
    responderRole: 'yo',
  });
  assert.equal(ositoRespondsOsita.canRespond, true);
  assert.equal(ositoRespondsOsita.reasonCode, 'allowed');

  const ositaRespondsOsito = evaluateCalendarPermissionAccess({
    hasSavedEntry: true,
    entryAuthorRole: 'yo',
    responderRole: 'ella',
  });
  assert.equal(ositaRespondsOsito.canRespond, true);
  assert.equal(ositaRespondsOsito.reasonCode, 'allowed');
});
