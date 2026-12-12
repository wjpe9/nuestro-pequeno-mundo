import { useEffect, useMemo, useState } from 'react';
import type { FormEvent } from 'react';
import {
  CalendarCheck2,
  CalendarX2,
  Check,
  ChevronLeft,
  ChevronRight,
  Clock,
  ShieldAlert,
  ShieldCheck,
  Trash2,
} from 'lucide-react';
import type {
  CalendarAuthorRole,
  CalendarDayStatus,
  CalendarEntry,
  CalendarPermissionStatus,
  WorldData,
} from '../types/world';
import {
  buildCalendarMonthGrid,
  evaluateCalendarPermissionAccess,
  formatSpanishDate,
  formatSpanishMonthYear,
  getLocalIsoDate,
  summarizeCalendarMonth,
} from '../utils/worldLogic';

interface CoupleCalendarProps {
  world: WorldData;
  onSaveEntry: (entry: CalendarEntry) => Promise<{ ok: boolean; notice?: string }>;
  onDeleteEntry: (dateId: string) => Promise<{ ok: boolean; notice?: string }>;
}

const WEEKDAY_LABELS = ['Lu', 'Ma', 'Mi', 'Ju', 'Vi', 'Sá', 'Do'];
const RESPONDER_ROLE_STORAGE_KEY = 'npm_calendar_responder_role';

function readStoredResponderRole(): CalendarAuthorRole | null {
  if (typeof window === 'undefined') return null;
  try {
    const raw = window.localStorage.getItem(RESPONDER_ROLE_STORAGE_KEY);
    return raw === 'ella' || raw === 'yo' ? raw : null;
  } catch {
    return null;
  }
}

function permissionLabel(status: CalendarPermissionStatus): string {
  if (status === 'autorizado') return 'Con permiso';
  if (status === 'no-autorizado') return 'No le doy permiso';
  return 'Prefiero hablarlo';
}

export function CoupleCalendar({
  world,
  onSaveEntry,
  onDeleteEntry,
}: CoupleCalendarProps) {
  const todayIso = useMemo(() => getLocalIsoDate(), []);
  const [viewDate, setViewDate] = useState<{ year: number; month: number }>(() => {
    const now = new Date();
    return { year: now.getFullYear(), month: now.getMonth() };
  });
  const [selectedDate, setSelectedDate] = useState<string>(todayIso);

  const selectedExisting = useMemo(
    () => world.calendarEntries.find((e) => e.date === selectedDate) ?? null,
    [world.calendarEntries, selectedDate]
  );

  const [status, setStatus] = useState<CalendarDayStatus>('cita');
  const [reason, setReason] = useState<string>('');
  const [createdByRole, setCreatedByRole] = useState<CalendarAuthorRole>('ella');
  const [responderRole, setResponderRole] = useState<CalendarAuthorRole | null>(() =>
    readStoredResponderRole()
  );
  const [permissionStatus, setPermissionStatus] = useState<CalendarPermissionStatus>('pendiente');
  const [permissionNote, setPermissionNote] = useState<string>('');
  const [saving, setSaving] = useState(false);
  const [feedback, setFeedback] = useState<{ type: 'ok' | 'warn'; text: string } | null>(null);

  useEffect(() => {
    setFeedback(null);
  }, [selectedDate]);

  useEffect(() => {
    if (selectedExisting) {
      setStatus(selectedExisting.status);
      setReason(selectedExisting.reason);
      setCreatedByRole(selectedExisting.createdByRole);
      setPermissionStatus(selectedExisting.permissionStatus);
      setPermissionNote(selectedExisting.permissionNote);
    } else {
      setStatus('cita');
      setReason('');
      setCreatedByRole('ella');
      setPermissionStatus('pendiente');
      setPermissionNote('');
    }
  }, [selectedDate, selectedExisting]);

  const cells = useMemo(
    () => buildCalendarMonthGrid(viewDate.year, viewDate.month, world.calendarEntries, todayIso),
    [viewDate.year, viewDate.month, world.calendarEntries, todayIso]
  );

  const summary = useMemo(
    () => summarizeCalendarMonth(viewDate.year, viewDate.month, world.calendarEntries),
    [viewDate.year, viewDate.month, world.calendarEntries]
  );

  const monthEntries = useMemo(() => {
    const prefix = `${viewDate.year}-${String(viewDate.month + 1).padStart(2, '0')}-`;
    return world.calendarEntries
      .filter((item) => item.date.startsWith(prefix))
      .sort((a, b) => a.date.localeCompare(b.date));
  }, [viewDate.year, viewDate.month, world.calendarEntries]);

  const partnerLabel = 'Osita';
  const creatorLabel = 'Osito';

  const effectiveAuthorRole = selectedExisting ? selectedExisting.createdByRole : createdByRole;
  const permissionAccess = useMemo(
    () =>
      evaluateCalendarPermissionAccess({
        hasSavedEntry: Boolean(selectedExisting),
        entryAuthorRole: effectiveAuthorRole,
        responderRole,
      }),
    [selectedExisting, effectiveAuthorRole, responderRole]
  );

  const handleSelectResponderRole = (role: CalendarAuthorRole) => {
    setResponderRole(role);
    try {
      window.localStorage.setItem(RESPONDER_ROLE_STORAGE_KEY, role);
    } catch {
      // Ignore storage failures
    }
  };

  const handleChangeMonth = (delta: number) => {
    setViewDate((prev) => {
      const next = new Date(prev.year, prev.month + delta, 1);
      return { year: next.getFullYear(), month: next.getMonth() };
    });
  };

  const handleSelectCell = (isoDate: string) => {
    setSelectedDate(isoDate);
    const [yStr, mStr] = isoDate.split('-');
    const y = Number.parseInt(yStr, 10);
    const m = Number.parseInt(mStr, 10) - 1;
    if (!Number.isNaN(y) && !Number.isNaN(m)) {
      setViewDate({ year: y, month: m });
    }
  };

  const buildEntryPayload = (
    overridePermission?: CalendarPermissionStatus
  ): CalendarEntry => {
    const authorName = createdByRole === 'yo' ? creatorLabel : partnerLabel;

    if (status === 'cita' || !selectedExisting || selectedExisting.status === 'cita') {
      return {
        id: selectedDate,
        date: selectedDate,
        status,
        reason: reason.trim(),
        createdByRole,
        createdByName: authorName,
        permissionStatus: 'pendiente',
        permissionNote: '',
        permissionBy: '',
        updatedAt: new Date().toISOString(),
      };
    }

    const canEditPermission = permissionAccess.canRespond && responderRole !== null;
    const nextPerm = canEditPermission
      ? overridePermission ?? permissionStatus
      : selectedExisting.permissionStatus;
    const nextNote = canEditPermission ? permissionNote.trim() : selectedExisting.permissionNote;
    const responderName = responderRole === 'yo' ? creatorLabel : partnerLabel;
    const nextPermissionBy = canEditPermission
      ? nextPerm === 'pendiente' && !nextNote
        ? ''
        : responderName
      : selectedExisting.permissionBy;

    return {
      id: selectedDate,
      date: selectedDate,
      status,
      reason: reason.trim(),
      createdByRole,
      createdByName: authorName,
      permissionStatus: nextPerm,
      permissionNote: nextNote,
      permissionBy: nextPermissionBy,
      updatedAt: new Date().toISOString(),
    };
  };

  const handleSaveSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!reason.trim()) {
      setFeedback({
        type: 'warn',
        text: 'Escribe brevemente el motivo o qué plan hay para ese día antes de guardar.',
      });
      return;
    }
    setSaving(true);
    setFeedback(null);
    const payload = buildEntryPayload();
    const res = await onSaveEntry(payload);
    setSaving(false);
    setFeedback({
      type: res.notice ? 'warn' : 'ok',
      text: res.notice || 'Día guardado y sincronizado en nuestro calendario.',
    });
  };

  const handleQuickPermission = async (nextPerm: CalendarPermissionStatus) => {
    if (status !== 'no-cita') return;
    if (!permissionAccess.canRespond || !selectedExisting) {
      setFeedback({
        type: 'warn',
        text: permissionAccess.message,
      });
      return;
    }
    setPermissionStatus(nextPerm);
    setSaving(true);
    setFeedback(null);
    const payload = buildEntryPayload(nextPerm);
    const res = await onSaveEntry(payload);
    setSaving(false);
    setFeedback({
      type: res.notice ? 'warn' : 'ok',
      text:
        res.notice ||
        (nextPerm === 'autorizado'
          ? 'Permiso confirmado y guardado.'
          : nextPerm === 'no-autorizado'
            ? 'Marcado como "No le doy permiso" y guardado.'
            : 'Marcado como "Prefiero hablarlo" y guardado.'),
    });
  };

  const handleDelete = async () => {
    if (!selectedExisting) return;
    setSaving(true);
    setFeedback(null);
    const res = await onDeleteEntry(selectedDate);
    setSaving(false);
    if (res.notice) {
      setFeedback({ type: 'warn', text: res.notice });
    } else {
      setFeedback({ type: 'ok', text: 'Se quitó la marca de este día.' });
    }
  };

  return (
    <section className="space-y-6">
      {/* Encabezado y resumen del mes */}
      <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4">
        <div className="space-y-1">
          <h2 className="font-display text-2xl font-semibold text-[var(--theme-on-bg)]">
            Calendario de Citas y No-citas
          </h2>
          <p className="text-sm text-[var(--theme-on-bg-muted)]">
            Marquen qué días sí pueden salir juntos (citas), cuándo no se puede y por qué (no-citas), y confirmen su permiso en los días de no-cita.
          </p>
        </div>

        <div className="flex flex-wrap lg:flex-nowrap items-center gap-2 text-xs lg:shrink-0">
          <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-[#144230]/90 text-[#F8EFE0] border border-[#E5C170]/35 whitespace-nowrap">
            <CalendarCheck2 className="w-3.5 h-3.5 text-[#F4D58D]" aria-hidden="true" />
            <span>{summary.citasCount} citas</span>
          </span>
          <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-[#5B0E18]/90 text-[#F8EFE0] border border-[#E5C170]/35 whitespace-nowrap">
            <CalendarX2 className="w-3.5 h-3.5 text-[#F4D58D]" aria-hidden="true" />
            <span>{summary.noCitasCount} no-citas</span>
          </span>
          <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-black/30 text-[#F4D58D] border border-[#E5C170]/35 whitespace-nowrap">
            <Clock className="w-3.5 h-3.5" aria-hidden="true" />
            <span>{summary.pendingPermissionsCount} por hablar</span>
          </span>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Cuadrícula mensual */}
        <div className="lg:col-span-7 rounded-3xl keepsake-card text-[var(--theme-text)] p-4 sm:p-6 space-y-4">
          <div className="flex items-center justify-between gap-2 pb-2 border-b border-[var(--theme-border)]">
            <div className="flex items-center gap-2">
              <button
                type="button"
                aria-label="Mes anterior"
                onClick={() => handleChangeMonth(-1)}
                className="w-10 h-10 rounded-xl border border-[var(--theme-border)] bg-[var(--theme-surface-muted)] hover:bg-[#D5BD98] flex items-center justify-center cursor-pointer"
              >
                <ChevronLeft className="w-4 h-4" />
              </button>
              <h3 className="font-display text-lg sm:text-xl font-semibold text-[var(--theme-text)] min-w-[165px] text-center">
                {formatSpanishMonthYear(viewDate.year, viewDate.month)}
              </h3>
              <button
                type="button"
                aria-label="Mes siguiente"
                onClick={() => handleChangeMonth(1)}
                className="w-10 h-10 rounded-xl border border-[var(--theme-border)] bg-[var(--theme-surface-muted)] hover:bg-[#D5BD98] flex items-center justify-center cursor-pointer"
              >
                <ChevronRight className="w-4 h-4" />
              </button>
            </div>

            <button
              type="button"
              onClick={() => handleSelectCell(todayIso)}
              className="min-h-[36px] px-3 py-1.5 rounded-lg border border-[var(--theme-border)] bg-[var(--theme-surface-muted)] hover:bg-[#D5BD98] text-xs font-medium cursor-pointer"
            >
              Ir a hoy
            </button>
          </div>

          <div className="grid grid-cols-7 gap-1.5 text-center">
            {WEEKDAY_LABELS.map((day) => (
              <div
                key={day}
                className="text-[11px] font-semibold uppercase tracking-wide text-[var(--theme-text-muted)] py-1"
              >
                {day}
              </div>
            ))}

            {cells.map((cell) => {
              const isSelected = cell.isoDate === selectedDate;
              const entry = cell.entry;

              let toneClass =
                'bg-[#DFCBB0]/70 border-[var(--theme-border)] hover:bg-[#D7C09E] text-[var(--theme-text)]';
              if (!cell.inCurrentMonth) {
                toneClass =
                  'bg-[#DFCBB0]/30 border-transparent text-[var(--theme-text-muted)]/60 hover:bg-[#DFCBB0]/55';
              } else if (entry?.status === 'cita') {
                toneClass =
                  'bg-[#144230]/18 border-[#144230]/55 text-[#103324] hover:bg-[#144230]/25';
              } else if (entry?.status === 'no-cita') {
                toneClass =
                  'bg-[#7E1422]/16 border-[#7E1422]/55 text-[#5D0D18] hover:bg-[#7E1422]/24';
              }

              const ariaDesc = entry
                ? entry.status === 'cita'
                  ? `${formatSpanishDate(cell.isoDate)} — Cita`
                  : `${formatSpanishDate(cell.isoDate)} — No-cita — ${permissionLabel(entry.permissionStatus)}`
                : `${formatSpanishDate(cell.isoDate)} — Sin marcar`;

              return (
                <button
                  key={cell.isoDate}
                  type="button"
                  aria-label={ariaDesc}
                  aria-pressed={isSelected}
                  onClick={() => handleSelectCell(cell.isoDate)}
                  className={`relative min-h-[52px] sm:min-h-[60px] rounded-xl border p-1.5 flex flex-col items-center justify-between transition-all cursor-pointer ${toneClass} ${
                    isSelected
                      ? 'ring-2 ring-[var(--theme-primary)] ring-offset-1 ring-offset-[var(--theme-surface)] shadow-sm'
                      : ''
                  }`}
                >
                  <span
                    className={`text-xs sm:text-sm font-mono-tabular leading-none ${
                      cell.isToday
                        ? 'px-1.5 py-0.5 rounded-md bg-[var(--theme-primary)] text-[var(--theme-primary-contrast)] font-semibold'
                        : 'font-medium'
                    }`}
                  >
                    {cell.dayNumber}
                  </span>

                  {entry ? (
                    <div className="flex items-center gap-1 mt-1">
                      <span
                        className={`inline-block w-2 h-2 rounded-full ${
                          entry.status === 'cita' ? 'bg-[#144230]' : 'bg-[#7E1422]'
                        }`}
                      />
                      {entry.status === 'no-cita' ? (
                        entry.permissionStatus === 'autorizado' ? (
                          <Check className="w-3 h-3 text-[#144230]" aria-hidden="true" />
                        ) : entry.permissionStatus === 'no-autorizado' ? (
                          <ShieldAlert className="w-3 h-3 text-[#7E1422]" aria-hidden="true" />
                        ) : (
                          <span
                            className="inline-block w-1.5 h-1.5 rounded-full bg-[#B5852E]"
                            title="Prefiero hablarlo"
                          />
                        )
                      ) : null}
                    </div>
                  ) : (
                    <span className="h-3" aria-hidden="true" />
                  )}
                </button>
              );
            })}
          </div>

          <div className="flex flex-wrap items-center gap-4 pt-2 border-t border-[var(--theme-border)] text-xs text-[var(--theme-text-muted)]">
            <span className="inline-flex items-center gap-1.5">
              <span className="w-2.5 h-2.5 rounded-full bg-[#144230]" />
              <span>Cita (sí podemos salir)</span>
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="w-2.5 h-2.5 rounded-full bg-[#7E1422]" />
              <span>No-cita (no se puede)</span>
            </span>
            <span className="inline-flex items-center gap-1.5">
              <Check className="w-3.5 h-3.5 text-[#144230]" />
              <span>Con permiso (no-cita)</span>
            </span>
          </div>
        </div>

        {/* Panel de detalle y edición del día */}
        <form
          onSubmit={handleSaveSubmit}
          className="lg:col-span-5 rounded-3xl stationery-panel text-[var(--theme-text)] p-5 sm:p-6 space-y-5"
        >
          <div className="flex items-start justify-between gap-3 border-b border-[var(--theme-border)] pb-3">
            <div>
              <p className="text-xs font-medium text-[var(--theme-text-muted)]">
                Fecha seleccionada
              </p>
              <h3 className="font-display text-xl font-semibold text-[var(--theme-text)]">
                {formatSpanishDate(selectedDate)}
              </h3>
            </div>

            {selectedExisting ? (
              <button
                type="button"
                onClick={() => void handleDelete()}
                disabled={saving}
                aria-label={`Quitar marca del ${formatSpanishDate(selectedDate)}`}
                className="min-h-[36px] px-2.5 py-1.5 rounded-xl border border-[var(--theme-border)] bg-[var(--theme-surface-muted)] hover:bg-[#D5BD98] text-xs font-medium text-[var(--theme-accent)] inline-flex items-center gap-1 cursor-pointer"
              >
                <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Quitar</span>
              </button>
            ) : null}
          </div>

          {/* Tipo: Cita o No-cita */}
          <div className="space-y-2">
            <span className="block text-xs font-semibold text-[var(--theme-text)]">
              ¿Podemos vernos este día?
            </span>
            <div className="grid grid-cols-2 gap-2.5">
              <button
                type="button"
                onClick={() => setStatus('cita')}
                className={`min-h-[46px] px-3 py-2 rounded-xl border text-xs sm:text-sm font-medium inline-flex items-center justify-center gap-2 transition-colors cursor-pointer ${
                  status === 'cita'
                    ? 'bg-[#144230] text-[#F8EFE0] border-[#144230] shadow-xs'
                    : 'bg-[#DFCBB0] text-[var(--theme-text)] border-[var(--theme-border)] hover:bg-[#D5BE9D]'
                }`}
              >
                <CalendarCheck2 className="w-4 h-4 shrink-0" aria-hidden="true" />
                <span>Cita (Sí salimos)</span>
              </button>
              <button
                type="button"
                onClick={() => setStatus('no-cita')}
                className={`min-h-[46px] px-3 py-2 rounded-xl border text-xs sm:text-sm font-medium inline-flex items-center justify-center gap-2 transition-colors cursor-pointer ${
                  status === 'no-cita'
                    ? 'bg-[#7E1422] text-[#F8EFE0] border-[#7E1422] shadow-xs'
                    : 'bg-[#DFCBB0] text-[var(--theme-text)] border-[var(--theme-border)] hover:bg-[#D5BE9D]'
                }`}
              >
                <CalendarX2 className="w-4 h-4 shrink-0" aria-hidden="true" />
                <span>No-cita</span>
              </button>
            </div>
          </div>

          {/* Quién lo registra */}
          <div className="space-y-2">
            <span className="block text-xs font-semibold text-[var(--theme-text)]">
              ¿Quién registra este día?
            </span>
            <div className="grid grid-cols-2 gap-2.5">
              <button
                type="button"
                onClick={() => setCreatedByRole('ella')}
                className={`min-h-[40px] px-3 py-1.5 rounded-xl border text-xs font-medium cursor-pointer ${
                  createdByRole === 'ella'
                    ? 'bg-[var(--theme-primary)] text-[var(--theme-primary-contrast)] border-[var(--theme-primary)]'
                    : 'bg-[#DFCBB0] text-[var(--theme-text)] border-[var(--theme-border)]'
                }`}
              >
                {partnerLabel}
              </button>
              <button
                type="button"
                onClick={() => setCreatedByRole('yo')}
                className={`min-h-[40px] px-3 py-1.5 rounded-xl border text-xs font-medium cursor-pointer ${
                  createdByRole === 'yo'
                    ? 'bg-[var(--theme-primary)] text-[var(--theme-primary-contrast)] border-[var(--theme-primary)]'
                    : 'bg-[#DFCBB0] text-[var(--theme-text)] border-[var(--theme-border)]'
                }`}
              >
                {creatorLabel}
              </button>
            </div>
          </div>

          {/* Motivo / qué hará */}
          <div className="space-y-1.5">
            <label htmlFor="calendar-reason" className="block text-xs font-semibold text-[var(--theme-text)]">
              {status === 'cita'
                ? '¿Qué les gustaría hacer ese día?'
                : 'Motivo / qué vas a hacer ese día'}
            </label>
            <textarea
              id="calendar-reason"
              rows={3}
              value={reason}
              onChange={(e) => setReason(e.target.value)}
              placeholder={
                status === 'cita'
                  ? 'Ej: Cenar juntos y ver películas navideñas...'
                  : 'Ej: Salgo con mi familia / tengo trabajo o plan con amistades...'
              }
              className="w-full p-3 rounded-xl bg-[#DFCBB0] border border-[var(--theme-border)] text-sm text-[var(--theme-text)] focus:outline-none focus:ring-2 focus:ring-[var(--theme-primary)]"
            />
          </div>

          {/* Bloque de permiso (solo visible en No-cita) */}
          {status === 'no-cita' ? (
            <div className="rounded-2xl border border-[var(--theme-border)] bg-[#DFCBB0]/75 p-4 space-y-3">
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-semibold text-[var(--theme-text)] inline-flex items-center gap-1.5">
                  <ShieldCheck className="w-4 h-4 text-[var(--theme-primary)]" aria-hidden="true" />
                  <span>Permiso para hacer ese plan</span>
                </span>
                <span
                  className={`text-[11px] font-semibold px-2.5 py-0.5 rounded-md ${
                    permissionStatus === 'autorizado'
                      ? 'bg-[#144230] text-[#F8EFE0]'
                      : permissionStatus === 'no-autorizado'
                        ? 'bg-[#7E1422] text-[#F8EFE0]'
                        : 'bg-[#B5852E]/25 text-[#5D3F0E]'
                  }`}
                >
                  {permissionLabel(permissionStatus)}
                </span>
              </div>

              {selectedExisting && selectedExisting.status === 'no-cita' ? (
                <div className="space-y-1.5">
                  <span className="block text-xs font-medium text-[var(--theme-text)]">
                    ¿Quién está dando este permiso?
                  </span>
                  <div className="grid grid-cols-2 gap-2">
                    <button
                      type="button"
                      onClick={() => handleSelectResponderRole('ella')}
                      aria-pressed={responderRole === 'ella'}
                      className={`min-h-[38px] px-3 py-1.5 rounded-xl border text-xs font-medium cursor-pointer transition-colors ${
                        responderRole === 'ella'
                          ? 'bg-[var(--theme-primary)] text-[var(--theme-primary-contrast)] border-[var(--theme-primary)]'
                          : 'bg-[var(--theme-surface)] text-[var(--theme-text)] border-[var(--theme-border)] hover:bg-[#D5BD98]'
                      }`}
                    >
                      Soy Osita
                    </button>
                    <button
                      type="button"
                      onClick={() => handleSelectResponderRole('yo')}
                      aria-pressed={responderRole === 'yo'}
                      className={`min-h-[38px] px-3 py-1.5 rounded-xl border text-xs font-medium cursor-pointer transition-colors ${
                        responderRole === 'yo'
                          ? 'bg-[var(--theme-primary)] text-[var(--theme-primary-contrast)] border-[var(--theme-primary)]'
                          : 'bg-[var(--theme-surface)] text-[var(--theme-text)] border-[var(--theme-border)] hover:bg-[#D5BD98]'
                      }`}
                    >
                      Soy Osito
                    </button>
                  </div>
                </div>
              ) : null}

              <div
                role="note"
                className={`rounded-xl border px-3 py-2.5 text-xs flex items-start gap-2 ${
                  permissionAccess.reasonCode === 'self-blocked'
                    ? 'border-[#7E1422]/45 bg-[#7E1422]/12 text-[#5D0D18]'
                    : permissionAccess.reasonCode === 'allowed'
                      ? 'border-[#144230]/35 bg-[#144230]/10 text-[#103324]'
                      : 'border-[var(--theme-border)] bg-[var(--theme-surface)]/70 text-[var(--theme-text-muted)]'
                }`}
              >
                {permissionAccess.reasonCode === 'self-blocked' ? (
                  <ShieldAlert className="w-4 h-4 shrink-0 mt-0.5 text-[#7E1422]" aria-hidden="true" />
                ) : (
                  <ShieldCheck className="w-4 h-4 shrink-0 mt-0.5 text-[var(--theme-primary)]" aria-hidden="true" />
                )}
                <span>
                  {selectedExisting && selectedExisting.status === 'cita'
                    ? 'Guarda primero este cambio a No-cita para que la otra persona pueda dar o negar su permiso.'
                    : permissionAccess.message}
                </span>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                <button
                  type="button"
                  disabled={saving || !permissionAccess.canRespond || selectedExisting?.status !== 'no-cita'}
                  onClick={() => void handleQuickPermission('autorizado')}
                  className={`min-h-[38px] px-2.5 py-1.5 rounded-xl border text-xs font-medium transition-colors ${
                    !permissionAccess.canRespond || selectedExisting?.status !== 'no-cita'
                      ? 'opacity-50 cursor-not-allowed bg-[var(--theme-surface)] text-[var(--theme-text-muted)] border-[var(--theme-border)]'
                      : permissionStatus === 'autorizado'
                        ? 'bg-[#144230] text-[#F8EFE0] border-[#144230] cursor-pointer'
                        : 'bg-[var(--theme-surface)] text-[var(--theme-text)] border-[var(--theme-border)] hover:bg-[#D5BD98] cursor-pointer'
                  }`}
                >
                  Le doy permiso
                </button>
                <button
                  type="button"
                  disabled={saving || !permissionAccess.canRespond || selectedExisting?.status !== 'no-cita'}
                  onClick={() => void handleQuickPermission('pendiente')}
                  className={`min-h-[38px] px-2.5 py-1.5 rounded-xl border text-xs font-medium transition-colors ${
                    !permissionAccess.canRespond || selectedExisting?.status !== 'no-cita'
                      ? 'opacity-50 cursor-not-allowed bg-[var(--theme-surface)] text-[var(--theme-text-muted)] border-[var(--theme-border)]'
                      : permissionStatus === 'pendiente'
                        ? 'bg-[#8F651D] text-[#F8EFE0] border-[#8F651D] cursor-pointer'
                        : 'bg-[var(--theme-surface)] text-[var(--theme-text)] border-[var(--theme-border)] hover:bg-[#D5BD98] cursor-pointer'
                  }`}
                >
                  Prefiero hablarlo
                </button>
                <button
                  type="button"
                  disabled={saving || !permissionAccess.canRespond || selectedExisting?.status !== 'no-cita'}
                  onClick={() => void handleQuickPermission('no-autorizado')}
                  className={`min-h-[38px] px-2.5 py-1.5 rounded-xl border text-xs font-medium transition-colors ${
                    !permissionAccess.canRespond || selectedExisting?.status !== 'no-cita'
                      ? 'opacity-50 cursor-not-allowed bg-[var(--theme-surface)] text-[var(--theme-text-muted)] border-[var(--theme-border)]'
                      : permissionStatus === 'no-autorizado'
                        ? 'bg-[#7E1422] text-[#F8EFE0] border-[#7E1422] cursor-pointer'
                        : 'bg-[var(--theme-surface)] text-[var(--theme-text)] border-[var(--theme-border)] hover:bg-[#D5BD98] cursor-pointer'
                  }`}
                >
                  No le doy permiso
                </button>
              </div>

              <div className="space-y-1">
                <label htmlFor="calendar-permission-note" className="block text-[11px] font-medium text-[var(--theme-text-muted)]">
                  Nota de respuesta (opcional)
                </label>
                <input
                  id="calendar-permission-note"
                  type="text"
                  disabled={saving || !permissionAccess.canRespond || selectedExisting?.status !== 'no-cita'}
                  value={permissionNote}
                  onChange={(e) => setPermissionNote(e.target.value)}
                  placeholder={
                    permissionAccess.canRespond && selectedExisting?.status === 'no-cita'
                      ? 'Ej: ¡Claro! Pásala bonito y me cuentas luego'
                      : 'Disponible solo para la otra persona'
                  }
                  className="w-full min-h-[38px] px-3 rounded-xl bg-[var(--theme-surface)] border border-[var(--theme-border)] text-xs text-[var(--theme-text)] disabled:opacity-60 disabled:cursor-not-allowed focus:outline-none focus:ring-2 focus:ring-[var(--theme-primary)]"
                />
              </div>
            </div>
          ) : null}

          {feedback ? (
            <div
              role="status"
              className={`rounded-xl border p-3 text-xs ${
                feedback.type === 'ok'
                  ? 'border-[var(--theme-primary)] bg-[#144230]/10 text-[var(--theme-primary)]'
                  : 'border-[var(--theme-accent)] bg-[#7E1422]/10 text-[var(--theme-accent)]'
              }`}
            >
              {feedback.text}
            </div>
          ) : null}

          <button
            type="submit"
            disabled={saving}
            className="w-full min-h-[46px] px-5 py-2.5 rounded-xl bg-[var(--theme-primary)] hover:bg-[var(--theme-primary-hover)] text-[var(--theme-primary-contrast)] text-sm font-medium transition-colors cursor-pointer"
          >
            {saving ? 'Guardando...' : selectedExisting ? 'Actualizar este día' : 'Guardar este día'}
          </button>
        </form>
      </div>

      {/* Lista rápida de días marcados en este mes */}
      <div className="rounded-2xl keepsake-card text-[var(--theme-text)] p-5 sm:p-6 space-y-4">
        <h3 className="font-display text-lg font-semibold text-[var(--theme-text)]">
          Resumen de {formatSpanishMonthYear(viewDate.year, viewDate.month)}
        </h3>

        {monthEntries.length === 0 ? (
          <p className="text-sm text-[var(--theme-text-muted)]">
            No han marcado citas ni no-citas en este mes todavía. Toca cualquier fecha del calendario para empezar.
          </p>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {monthEntries.map((item) => (
              <button
                key={item.date}
                type="button"
                onClick={() => handleSelectCell(item.date)}
                className="text-left rounded-2xl border border-[var(--theme-border)] bg-[var(--theme-surface-muted)]/60 hover:bg-[var(--theme-surface-muted)] p-4 space-y-1.5 transition-colors cursor-pointer"
              >
                <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                  <span
                    className={`font-semibold ${
                      item.status === 'cita' ? 'text-[#144230]' : 'text-[#7E1422]'
                    }`}
                  >
                    {item.status === 'cita' ? 'Cita · Sí salimos' : 'No-cita'} · {formatSpanishDate(item.date)}
                  </span>
                  {item.status === 'no-cita' ? (
                    <span className="text-[11px] font-medium text-[var(--theme-text-muted)]">
                      {permissionLabel(item.permissionStatus)}
                    </span>
                  ) : null}
                </div>
                <p className="text-sm text-[var(--theme-text)]">{item.reason}</p>
                <p className="text-xs text-[var(--theme-text-muted)]">
                  Anotado por {item.createdByName}
                  {item.status === 'no-cita' && item.permissionBy
                    ? ` · Respondió ${item.permissionBy}`
                    : ''}
                  {item.status === 'no-cita' && item.permissionNote
                    ? ` · "${item.permissionNote}"`
                    : ''}
                </p>
              </button>
            ))}
          </div>
        )}
      </div>
    </section>
  );
}
