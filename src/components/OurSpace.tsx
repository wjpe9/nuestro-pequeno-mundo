import { useEffect, useMemo, useState } from 'react';
import type { ChangeEvent, FormEvent } from 'react';
import {
  Calendar,
  Camera,
  CheckCircle2,
  Circle,
  Clock,
  Image as ImageIcon,
  Lock,
  Mail,
  MailOpen,
  Plus,
  X,
} from 'lucide-react';
import type {
  CalendarEntry,
  LoveLetter,
  MemoryCategory,
  MemoryPhoto,
  WorldData,
} from '../types/world';
import { compressImageFile } from '../utils/imageCompression';
import {
  calculateTimeTogether,
  daysUntilUnlock,
  formatSpanishDate,
  getLocalIsoDate,
  isLetterUnlocked,
  partitionImportantDates,
} from '../utils/worldLogic';
import { CoupleCalendar } from './CoupleCalendar';
import { ResilientImage } from './ResilientImage';
import { HollySprigIcon, PineSprigDivider, WaxSealIcon, WinterStarCrest } from './WinterOrnaments';

interface OurSpaceProps {
  world: WorldData;
  onTogglePlan: (planId: string) => void;
  onReplayStory: () => void;
  onAddMemory: (memory: MemoryPhoto) => Promise<{ ok: boolean; notice?: string }>;
  onSaveCalendarEntry: (entry: CalendarEntry) => Promise<{ ok: boolean; notice?: string }>;
  onDeleteCalendarEntry: (dateId: string) => Promise<{ ok: boolean; notice?: string }>;
}

type SpaceTab = 'resumen' | 'fechas' | 'calendario' | 'recuerdos' | 'cartas' | 'planes';

const CATEGORY_LABELS: Record<string, string> = {
  aniversario: 'Aniversario',
  cumpleanos: 'Cumpleaños',
  especial: 'Fecha especial',
  hito: 'Hito',
  lugar: 'Lugar',
  actividad: 'Actividad',
  experiencia: 'Experiencia',
};

export function OurSpace({
  world,
  onTogglePlan,
  onReplayStory,
  onAddMemory,
  onSaveCalendarEntry,
  onDeleteCalendarEntry,
}: OurSpaceProps) {
  const [activeTab, setActiveTab] = useState<SpaceTab>('resumen');
  const [now, setNow] = useState<Date>(() => new Date());
  const [datesFilter, setDatesFilter] = useState<'upcoming' | 'past'>('upcoming');
  const [memoryFilter, setMemoryFilter] = useState<'Todas' | MemoryCategory>('Todas');
  const [planFilter, setPlanFilter] = useState<'pendientes' | 'cumplidos'>('pendientes');
  const [selectedPhoto, setSelectedPhoto] = useState<MemoryPhoto | null>(null);
  const [selectedLetter, setSelectedLetter] = useState<LoveLetter | null>(null);

  const [showUploadForm, setShowUploadForm] = useState(false);
  const [newTitle, setNewTitle] = useState('');
  const [newDate, setNewDate] = useState(() => getLocalIsoDate());
  const [newCategory, setNewCategory] = useState<MemoryCategory>('Especial');
  const [newAddedBy, setNewAddedBy] = useState(() => world.partnerName || 'Mi amor');
  const [newDescription, setNewDescription] = useState('');
  const [newImageUrl, setNewImageUrl] = useState('');
  const [uploadingPhoto, setUploadingPhoto] = useState(false);
  const [uploadStatus, setUploadStatus] = useState<{ type: 'ok' | 'err'; text: string } | null>(
    null
  );

  useEffect(() => {
    const timer = window.setInterval(() => {
      setNow(new Date());
    }, 1000);
    return () => window.clearInterval(timer);
  }, []);

  const timeTogether = useMemo(
    () => calculateTimeTogether(world.relationshipStartDate, now),
    [world.relationshipStartDate, now]
  );

  const { upcoming, past } = useMemo(
    () => partitionImportantDates(world.importantDates, now),
    [world.importantDates, now]
  );

  const filteredMemories = useMemo(() => {
    if (memoryFilter === 'Todas') return world.memories;
    return world.memories.filter((m) => m.category === memoryFilter);
  }, [world.memories, memoryFilter]);

  const filteredPlans = useMemo(() => {
    return world.plans.filter((p) =>
      planFilter === 'pendientes' ? !p.completed : p.completed
    );
  }, [world.plans, planFilter]);

  const pendingCount = world.plans.filter((p) => !p.completed).length;
  const completedCount = world.plans.length - pendingCount;
  const nextDate = upcoming[0] ?? null;

  const handleSelectUploadFile = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploadStatus(null);
    try {
      const compressed = await compressImageFile(file);
      setNewImageUrl(compressed);
    } catch (err) {
      setUploadStatus({
        type: 'err',
        text: err instanceof Error ? err.message : 'No se pudo procesar la foto seleccionada.',
      });
    }
  };

  const handleSubmitMemory = async (e: FormEvent) => {
    e.preventDefault();
    if (!newTitle.trim()) {
      setUploadStatus({ type: 'err', text: 'Escribe un título para este recuerdo.' });
      return;
    }
    if (!newImageUrl) {
      setUploadStatus({ type: 'err', text: 'Selecciona primero una fotografía.' });
      return;
    }
    setUploadingPhoto(true);
    setUploadStatus(null);
    const created: MemoryPhoto = {
      id: `mem-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`,
      title: newTitle.trim(),
      date: newDate || getLocalIsoDate(),
      category: newCategory,
      description: newDescription.trim() || 'Momento guardado en nuestro álbum compartido.',
      imageUrl: newImageUrl,
      addedBy: newAddedBy.trim() || world.partnerName || 'Mi amor',
    };
    const res = await onAddMemory(created);
    setUploadingPhoto(false);
    setNewTitle('');
    setNewDescription('');
    setNewImageUrl('');
    setMemoryFilter('Todas');
    setShowUploadForm(false);
    setUploadStatus({
      type: res.notice ? 'err' : 'ok',
      text: res.notice || '¡Recuerdo guardado! Ya aparece en nuestro álbum compartido.',
    });
  };

  const tabs: { id: SpaceTab; label: string }[] = [
    { id: 'resumen', label: 'Resumen' },
    { id: 'fechas', label: 'Fechas' },
    { id: 'calendario', label: 'Calendario' },
    { id: 'recuerdos', label: 'Recuerdos' },
    { id: 'cartas', label: 'Cartas' },
    { id: 'planes', label: 'Planes' },
  ];

  return (
    <div className="relative z-20 max-w-6xl mx-auto px-4 sm:px-6 py-6 sm:py-8 space-y-8">
      {/* Encabezado de sección y sub-navegación segmentada */}
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 border-b border-white/20 pb-5">
        <div className="space-y-1">
          <div className="flex items-center gap-2 text-xs font-medium text-[#F4D58D]">
            <WinterStarCrest className="w-4 h-4 text-[#F4D58D]" />
            <span>Espacio privado · {world.coupleNames}</span>
          </div>
          <h1 className="font-display text-2xl sm:text-4xl font-semibold text-[var(--theme-on-bg)]">
            Nuestro Espacio
          </h1>
        </div>

        <div
          role="tablist"
          aria-label="Secciones de Nuestro Espacio"
          className="grid grid-cols-3 sm:inline-flex items-center gap-1 p-1 rounded-xl bg-black/30 border border-[#E5C170]/30 w-full md:w-auto"
        >
          {tabs.map((tab) => {
            const isActive = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                role="tab"
                type="button"
                aria-selected={isActive}
                onClick={() => setActiveTab(tab.id)}
                className={`min-h-[40px] px-1.5 sm:px-3.5 py-1.5 rounded-lg text-[11px] sm:text-sm font-medium text-center transition-colors whitespace-nowrap cursor-pointer ${
                  isActive
                    ? 'bg-[var(--theme-primary)] text-[var(--theme-primary-contrast)] border border-[#E5C170]/55 shadow-xs'
                    : 'text-[var(--theme-on-bg-muted)] hover:text-white'
                }`}
              >
                {tab.label}
              </button>
            );
          })}
        </div>
      </div>

      {/* RESUMEN Y CONTADOR */}
      {activeTab === 'resumen' ? (
        <div className="space-y-8">
          <section
            aria-label="Contador de tiempo juntos"
            className="rounded-3xl overflow-hidden keepsake-card text-[var(--theme-text)]"
          >
            {/* Banda superior verde pino invernal con filete dorado */}
            <div className="px-6 sm:px-8 py-5 bg-[var(--theme-primary)] border-b-2 border-[#E5C170] text-[#F8EFE0] flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="space-y-1">
                <div className="flex items-center gap-2 text-xs font-medium text-[#e9cf92]">
                  <Clock className="w-4 h-4 text-[#e9cf92]" aria-hidden="true" />
                  <span>Nuestro tiempo juntos</span>
                  <HollySprigIcon className="w-5 h-3.5 shrink-0" />
                </div>
                <h2 className="font-display text-xl sm:text-2xl font-semibold text-[#F8EFE0]">
                  Desde el {formatSpanishDate(world.relationshipStartDate)}
                </h2>
              </div>
              <p className="text-xs sm:text-sm text-[#f7ebd2] font-mono-tabular">
                {timeTogether.totalDays.toLocaleString('es-ES')} días compartidos
              </p>
            </div>

            <div className="p-5 sm:p-8 bg-[var(--theme-surface)] grid grid-cols-3 sm:grid-cols-6 gap-3">
              {[
                { label: 'Años', value: timeTogether.years, tone: 'text-[var(--theme-primary)]' },
                { label: 'Meses', value: timeTogether.months, tone: 'text-[var(--theme-primary)]' },
                { label: 'Días', value: timeTogether.days, tone: 'text-[var(--theme-primary)]' },
                { label: 'Horas', value: String(timeTogether.hours).padStart(2, '0'), tone: 'text-[#8F651D]' },
                { label: 'Minutos', value: String(timeTogether.minutes).padStart(2, '0'), tone: 'text-[#8F651D]' },
                { label: 'Segundos', value: String(timeTogether.seconds).padStart(2, '0'), tone: 'text-[var(--theme-accent)]' },
              ].map((unit) => (
                <div
                  key={unit.label}
                  className="rounded-2xl bg-[#DFCBB0] border border-[var(--theme-border)] px-3 py-4 text-center"
                >
                  <div className={`font-mono-tabular text-2xl sm:text-3xl font-semibold ${unit.tone}`}>
                    {unit.value}
                  </div>
                  <div className="text-xs text-[var(--theme-text-muted)] mt-1">
                    {unit.label}
                  </div>
                </div>
              ))}
            </div>
          </section>

          <PineSprigDivider light />

          {/* Tarjetas resumen */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            <article className="rounded-2xl stationery-panel text-[var(--theme-text)] p-6 flex flex-col justify-between space-y-4">
              <div className="space-y-2">
                <p className="text-xs text-[var(--theme-text-muted)]">
                  Próxima fecha especial
                </p>
                {nextDate ? (
                  <>
                    <h3 className="font-display text-xl font-semibold text-[var(--theme-text)]">
                      {nextDate.item.title}
                    </h3>
                    <p className="text-sm text-[var(--theme-accent)] font-medium">
                      {nextDate.isToday
                        ? 'Es hoy'
                        : nextDate.daysUntil === 1
                        ? 'Falta 1 día'
                        : `Faltan ${nextDate.daysUntil} días`}
                      {' · '}
                      {formatSpanishDate(nextDate.nextOccurrenceIso)}
                    </p>
                    <p className="text-sm text-[var(--theme-text-muted)]">
                      {nextDate.item.note}
                    </p>
                  </>
                ) : (
                  <p className="text-sm text-[var(--theme-text-muted)]">
                    Aún no hay fechas próximas registradas.
                  </p>
                )}
              </div>
              <div className="flex flex-wrap items-center gap-4">
                <button
                  type="button"
                  onClick={() => setActiveTab('fechas')}
                  className="min-h-[40px] text-sm font-medium text-[var(--theme-primary)] hover:underline underline-offset-4 cursor-pointer"
                >
                  Ver fechas
                </button>
                <button
                  type="button"
                  onClick={() => setActiveTab('calendario')}
                  className="min-h-[40px] text-sm font-medium text-[var(--theme-accent)] hover:underline underline-offset-4 cursor-pointer"
                >
                  Calendario de citas
                </button>
              </div>
            </article>

            <article className="rounded-2xl stationery-panel text-[var(--theme-text)] p-6 flex flex-col justify-between space-y-4">
              <div className="space-y-2">
                <p className="text-xs text-[var(--theme-text-muted)]">
                  Nuestros recuerdos · {world.memories.length} fotografías
                </p>
                <h3 className="font-display text-xl font-semibold text-[var(--theme-text)]">
                  Álbum compartido
                </h3>
                <p className="text-sm text-[var(--theme-text-muted)]">
                  Momentos guardados con su fecha e historia para volver cuando queramos.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setActiveTab('recuerdos')}
                className="min-h-[40px] self-start text-sm font-medium text-[var(--theme-primary)] hover:underline underline-offset-4 cursor-pointer"
              >
                Abrir galería
              </button>
            </article>

            <article className="rounded-2xl stationery-panel text-[var(--theme-text)] p-6 flex flex-col justify-between space-y-4">
              <div className="space-y-2">
                <p className="text-xs text-[var(--theme-text-muted)]">
                  Cartas y planes · {pendingCount} por cumplir
                </p>
                <h3 className="font-display text-xl font-semibold text-[var(--theme-text)]">
                  Palabras y aventuras
                </h3>
                <p className="text-sm text-[var(--theme-text-muted)]">
                  {world.letters.length} cartas guardadas y {world.plans.length} ideas en nuestra lista de deseos.
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-4">
                <button
                  type="button"
                  onClick={() => setActiveTab('cartas')}
                  className="min-h-[40px] text-sm font-medium text-[var(--theme-primary)] hover:underline underline-offset-4 cursor-pointer"
                >
                  Leer cartas
                </button>
                <button
                  type="button"
                  onClick={() => setActiveTab('planes')}
                  className="min-h-[40px] text-sm font-medium text-[var(--theme-accent)] hover:underline underline-offset-4 cursor-pointer"
                >
                  Ver planes
                </button>
              </div>
            </article>
          </div>

          <div className="flex justify-end">
            <button
              type="button"
              onClick={onReplayStory}
              className="min-h-[40px] text-xs font-medium text-[var(--theme-on-bg-muted)] hover:text-white underline underline-offset-4 cursor-pointer"
            >
              Volver a jugar Nuestra Historia
            </button>
          </div>
        </div>
      ) : null}

      {/* FECHAS IMPORTANTES */}
      {activeTab === 'fechas' ? (
        <section className="space-y-6">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <h2 className="font-display text-2xl font-semibold text-[var(--theme-on-bg)]">
              Fechas importantes
            </h2>
            <div className="flex items-center gap-1 p-1 rounded-xl bg-black/30 border border-[#E5C170]/30">
              <button
                type="button"
                onClick={() => setDatesFilter('upcoming')}
                className={`min-h-[38px] px-4 py-1.5 rounded-lg text-xs sm:text-sm font-medium transition-colors cursor-pointer ${
                  datesFilter === 'upcoming'
                    ? 'bg-[var(--theme-primary)] text-[var(--theme-primary-contrast)] border border-[#E5C170]/55'
                    : 'text-[var(--theme-on-bg-muted)] hover:text-white'
                }`}
              >
                Próximas ({upcoming.length})
              </button>
              <button
                type="button"
                onClick={() => setDatesFilter('past')}
                className={`min-h-[38px] px-4 py-1.5 rounded-lg text-xs sm:text-sm font-medium transition-colors cursor-pointer ${
                  datesFilter === 'past'
                    ? 'bg-[var(--theme-primary)] text-[var(--theme-primary-contrast)] border border-[#E5C170]/55'
                    : 'text-[var(--theme-on-bg-muted)] hover:text-white'
                }`}
              >
                Anteriores ({past.length})
              </button>
            </div>
          </div>

          {datesFilter === 'upcoming' ? (
            upcoming.length === 0 ? (
              <div className="rounded-2xl keepsake-card text-[var(--theme-text)] p-8 text-center text-sm text-[var(--theme-text-muted)]">
                No hay fechas próximas registradas todavía.
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {upcoming.map((entry) => (
                  <article
                    key={entry.item.id}
                    className="rounded-2xl stationery-panel text-[var(--theme-text)] p-6 space-y-2"
                  >
                    <div className="flex items-center justify-between gap-2 text-xs text-[var(--theme-text-muted)]">
                      <span>
                        {CATEGORY_LABELS[entry.item.category] || entry.item.category}
                        {entry.item.recurring ? ' · Cada año' : ''}
                      </span>
                      <span className="font-medium text-[var(--theme-accent)] font-mono-tabular">
                        {entry.isToday
                          ? 'Hoy'
                          : entry.daysUntil === 1
                          ? 'Mañana'
                          : `En ${entry.daysUntil} días`}
                      </span>
                    </div>
                    <h3 className="font-display text-xl font-semibold text-[var(--theme-text)]">
                      {entry.item.title}
                    </h3>
                    <p className="text-xs text-[var(--theme-primary)] font-medium flex items-center gap-1.5">
                      <Calendar className="w-3.5 h-3.5" aria-hidden="true" />
                      <span>{formatSpanishDate(entry.nextOccurrenceIso)}</span>
                      {entry.yearsCount > 0 ? <span>· {entry.yearsCount} años</span> : null}
                    </p>
                    <p className="text-sm text-[var(--theme-text-muted)] pt-1">
                      {entry.item.note}
                    </p>
                  </article>
                ))}
              </div>
            )
          ) : past.length === 0 ? (
            <div className="rounded-2xl keepsake-card text-[var(--theme-text)] p-8 text-center text-sm text-[var(--theme-text-muted)]">
              Aún no hay recuerdos históricos en el calendario.
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {past.map((item) => (
                <article
                  key={`past-${item.id}`}
                  className="rounded-2xl keepsake-card text-[var(--theme-text)] p-6 space-y-2"
                >
                  <div className="text-xs text-[var(--theme-text-muted)]">
                    {CATEGORY_LABELS[item.category] || item.category} · {formatSpanishDate(item.date)}
                  </div>
                  <h3 className="font-display text-lg font-semibold text-[var(--theme-text)]">
                    {item.title}
                  </h3>
                  <p className="text-sm text-[var(--theme-text-muted)]">{item.note}</p>
                </article>
              ))}
            </div>
          )}
        </section>
      ) : null}

      {/* CALENDARIO DE CITAS Y NO-CITAS */}
      {activeTab === 'calendario' ? (
        <CoupleCalendar
          world={world}
          onSaveEntry={onSaveCalendarEntry}
          onDeleteEntry={onDeleteCalendarEntry}
        />
      ) : null}

      {/* NUESTROS RECUERDOS */}
      {activeTab === 'recuerdos' ? (
        <section className="space-y-6">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
            <div className="flex items-center justify-between gap-3">
              <h2 className="font-display text-2xl font-semibold text-[var(--theme-on-bg)]">
                Nuestros recuerdos
              </h2>
              <button
                type="button"
                onClick={() => {
                  setShowUploadForm((prev) => !prev);
                  setUploadStatus(null);
                }}
                className="min-h-[40px] px-4 py-2 rounded-xl bg-[var(--theme-primary)] hover:bg-[var(--theme-primary-hover)] border border-[#E5C170]/60 text-[var(--theme-primary-contrast)] text-xs sm:text-sm font-medium inline-flex items-center gap-2 transition-colors cursor-pointer"
              >
                <Plus className="w-4 h-4" aria-hidden="true" />
                <span>{showUploadForm ? 'Cerrar' : 'Subir recuerdo'}</span>
              </button>
            </div>

            <div className="flex items-center gap-1 p-1 rounded-xl bg-black/30 border border-[#E5C170]/30 overflow-x-auto">
              {(['Todas', 'Invierno', 'Especial', 'Viajes', 'Cotidiano'] as const).map((cat) => (
                <button
                  key={cat}
                  type="button"
                  onClick={() => setMemoryFilter(cat)}
                  className={`min-h-[38px] px-3.5 py-1.5 rounded-lg text-xs sm:text-sm font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    memoryFilter === cat
                      ? 'bg-[var(--theme-primary)] text-[var(--theme-primary-contrast)] border border-[#E5C170]/55'
                      : 'text-[var(--theme-on-bg-muted)] hover:text-white'
                  }`}
                >
                  {cat}
                </button>
              ))}
            </div>
          </div>

          {uploadStatus ? (
            <div
              role="status"
              className={`rounded-2xl border p-4 text-sm ${
                uploadStatus.type === 'ok'
                  ? 'bg-[var(--theme-surface)] border-[var(--theme-primary)] text-[var(--theme-primary)]'
                  : 'bg-[var(--theme-surface)] border-[var(--theme-accent)] text-[var(--theme-accent)]'
              }`}
            >
              {uploadStatus.text}
            </div>
          ) : null}

          {showUploadForm ? (
            <form
              onSubmit={handleSubmitMemory}
              className="rounded-3xl stationery-panel text-[var(--theme-text)] p-5 sm:p-7 space-y-5"
            >
              <div className="flex items-center justify-between gap-2 border-b border-[var(--theme-border)] pb-3">
                <div className="flex items-center gap-2">
                  <Camera className="w-5 h-5 text-[var(--theme-primary)]" aria-hidden="true" />
                  <h3 className="font-display text-xl font-semibold text-[var(--theme-text)]">
                    Agregar nuevo recuerdo al álbum
                  </h3>
                </div>
                <button
                  type="button"
                  aria-label="Cerrar formulario de subida"
                  onClick={() => setShowUploadForm(false)}
                  className="w-9 h-9 rounded-xl border border-[var(--theme-border)] flex items-center justify-center text-[var(--theme-text-muted)] hover:text-[var(--theme-text)] cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-12 gap-5 items-start">
                <div className="md:col-span-4 space-y-3">
                  {newImageUrl ? (
                    <div className="aspect-[4/3] rounded-2xl overflow-hidden border border-[var(--theme-border)] bg-black/5">
                      <img
                        src={newImageUrl}
                        alt="Vista previa del recuerdo"
                        className="w-full h-full object-cover"
                      />
                    </div>
                  ) : (
                    <div className="aspect-[4/3] rounded-2xl border-2 border-dashed border-[var(--theme-border)] bg-[#DFCBB0]/60 flex flex-col items-center justify-center gap-2 p-4 text-center">
                      <ImageIcon className="w-7 h-7 text-[var(--theme-text-muted)]" aria-hidden="true" />
                      <span className="text-xs text-[var(--theme-text-muted)]">
                        Elige una foto de tu galería o cámara
                      </span>
                    </div>
                  )}

                  <label className="block space-y-1">
                    <span className="block text-xs font-medium text-[var(--theme-text)]">
                      Seleccionar fotografía
                    </span>
                    <input
                      type="file"
                      accept="image/*"
                      onChange={handleSelectUploadFile}
                      className="block w-full text-xs text-[var(--theme-text-muted)] file:mr-3 file:py-2 file:px-3.5 file:rounded-xl file:border file:border-[var(--theme-border)] file:bg-[#DFCCB0] file:text-xs file:font-medium file:text-[var(--theme-text)] cursor-pointer"
                    />
                  </label>
                </div>

                <div className="md:col-span-8 grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                  <div className="sm:col-span-2 space-y-1">
                    <label htmlFor="mem-upload-title" className="block text-xs font-medium text-[var(--theme-text)]">
                      Título del recuerdo
                    </label>
                    <input
                      id="mem-upload-title"
                      type="text"
                      value={newTitle}
                      onChange={(e) => setNewTitle(e.target.value)}
                      placeholder="Ej: Tarde de helado y risas"
                      className="w-full min-h-[42px] px-3.5 rounded-xl bg-[#DFCCB0] border border-[var(--theme-border)] text-sm"
                    />
                  </div>

                  <div className="space-y-1">
                    <label htmlFor="mem-upload-date" className="block text-xs font-medium text-[var(--theme-text)]">
                      Fecha
                    </label>
                    <input
                      id="mem-upload-date"
                      type="date"
                      value={newDate}
                      onChange={(e) => setNewDate(e.target.value)}
                      className="w-full min-h-[42px] px-3.5 rounded-xl bg-[#DFCCB0] border border-[var(--theme-border)] text-sm"
                    />
                  </div>

                  <div className="space-y-1">
                    <label htmlFor="mem-upload-category" className="block text-xs font-medium text-[var(--theme-text)]">
                      Categoría
                    </label>
                    <select
                      id="mem-upload-category"
                      value={newCategory}
                      onChange={(e) => setNewCategory(e.target.value as MemoryCategory)}
                      className="w-full min-h-[42px] px-3.5 rounded-xl bg-[#DFCCB0] border border-[var(--theme-border)] text-sm"
                    >
                      <option value="Especial">Especial</option>
                      <option value="Invierno">Invierno</option>
                      <option value="Viajes">Viajes</option>
                      <option value="Cotidiano">Cotidiano</option>
                    </select>
                  </div>

                  <div className="sm:col-span-2 space-y-1">
                    <label htmlFor="mem-upload-author" className="block text-xs font-medium text-[var(--theme-text)]">
                      ¿Quién sube este recuerdo?
                    </label>
                    <input
                      id="mem-upload-author"
                      type="text"
                      value={newAddedBy}
                      onChange={(e) => setNewAddedBy(e.target.value)}
                      placeholder={world.partnerName || 'Mi amor'}
                      className="w-full min-h-[42px] px-3.5 rounded-xl bg-[#DFCCB0] border border-[var(--theme-border)] text-sm"
                    />
                  </div>

                  <div className="sm:col-span-2 space-y-1">
                    <label htmlFor="mem-upload-desc" className="block text-xs font-medium text-[var(--theme-text)]">
                      Historia o dedicatoria (opcional)
                    </label>
                    <textarea
                      id="mem-upload-desc"
                      rows={2}
                      value={newDescription}
                      onChange={(e) => setNewDescription(e.target.value)}
                      placeholder="Cuenta qué pasó en este momento..."
                      className="w-full p-3.5 rounded-xl bg-[#DFCCB0] border border-[var(--theme-border)] text-sm"
                    />
                  </div>

                  <div className="sm:col-span-2 flex flex-wrap items-center justify-end gap-3 pt-1">
                    <button
                      type="button"
                      onClick={() => setShowUploadForm(false)}
                      className="min-h-[42px] px-4 py-2 rounded-xl border border-[var(--theme-border)] bg-[#DFCCB0] text-xs font-medium text-[var(--theme-text)] cursor-pointer"
                    >
                      Cancelar
                    </button>
                    <button
                      type="submit"
                      disabled={uploadingPhoto}
                      className="min-h-[42px] px-5 py-2 rounded-xl bg-[var(--theme-primary)] hover:bg-[var(--theme-primary-hover)] text-[var(--theme-primary-contrast)] text-xs sm:text-sm font-medium transition-colors cursor-pointer"
                    >
                      {uploadingPhoto ? 'Subiendo...' : 'Guardar en recuerdos'}
                    </button>
                  </div>
                </div>
              </div>
            </form>
          ) : null}

          {filteredMemories.length === 0 ? (
            <div className="rounded-2xl keepsake-card text-[var(--theme-text)] p-8 text-center space-y-2">
              <ImageIcon className="w-6 h-6 mx-auto text-[var(--theme-text-muted)]" aria-hidden="true" />
              <p className="text-sm text-[var(--theme-text-muted)]">
                No hay fotografías en esta categoría todavía.
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
              {filteredMemories.map((photo) => (
                <button
                  key={photo.id}
                  type="button"
                  onClick={() => setSelectedPhoto(photo)}
                  className="group text-left rounded-3xl keepsake-card text-[var(--theme-text)] p-3 transition-transform hover:-translate-y-1 cursor-pointer"
                >
                  <div className="aspect-[4/3] rounded-2xl overflow-hidden">
                    <ResilientImage
                      src={photo.imageUrl}
                      alt={photo.title}
                      className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-[1.03]"
                    />
                  </div>
                  <div className="px-2 pt-4 pb-2 space-y-1.5">
                    <p className="text-xs text-[var(--theme-text-muted)]">
                      {photo.category} · {formatSpanishDate(photo.date)}
                      {photo.addedBy ? ` · Por ${photo.addedBy}` : ''}
                    </p>
                    <h3 className="font-display text-lg font-semibold text-[var(--theme-text)]">
                      {photo.title}
                    </h3>
                    <p className="text-sm text-[var(--theme-text-muted)] line-clamp-2">
                      {photo.description}
                    </p>
                  </div>
                </button>
              ))}
            </div>
          )}
        </section>
      ) : null}

      {/* CARTAS Y MENSAJES */}
      {activeTab === 'cartas' ? (
        <section className="space-y-6">
          <div className="space-y-1">
            <h2 className="font-display text-2xl font-semibold text-[var(--theme-on-bg)]">
              Cartas y mensajes
            </h2>
            <p className="text-sm text-[var(--theme-on-bg-muted)]">
              Sobres sellados y escritos especialmente para acompañar distintos momentos.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
            {world.letters.map((letter) => {
              const unlocked = isLetterUnlocked(letter, now);
              const remainingDays = daysUntilUnlock(letter.unlockDate, now);

              return (
                <article
                  key={letter.id}
                  className="rounded-3xl stationery-panel text-[var(--theme-text)] p-6 flex flex-col justify-between space-y-5"
                >
                  <div className="flex items-start justify-between gap-4">
                    <div className="space-y-2">
                      <div className="flex items-center gap-2 text-xs text-[var(--theme-text-muted)]">
                        <span>
                          {letter.occasion} · {formatSpanishDate(letter.writtenDate)}
                        </span>
                      </div>
                      <h3 className="font-display text-xl font-semibold text-[var(--theme-text)]">
                        {letter.title}
                      </h3>
                    </div>
                    <WaxSealIcon locked={!unlocked} className="w-10 h-10 shrink-0" />
                  </div>

                  <p className="text-sm leading-relaxed text-[var(--theme-text-muted)]">
                    {unlocked
                      ? letter.preview
                      : letter.lockHint || 'Esta carta está guardada para una ocasión especial.'}
                  </p>

                  {unlocked ? (
                    <div className="flex items-center justify-between pt-2 border-t border-[var(--theme-border)]">
                      <span className="inline-flex items-center gap-1.5 text-xs font-medium text-[var(--theme-primary)]">
                        <MailOpen className="w-3.5 h-3.5" aria-hidden="true" />
                        <span>Lista para leer</span>
                      </span>
                      <button
                        type="button"
                        onClick={() => setSelectedLetter(letter)}
                        className="min-h-[42px] px-5 py-2 rounded-xl bg-[var(--theme-primary)] hover:bg-[var(--theme-primary-hover)] text-[var(--theme-primary-contrast)] text-sm font-medium inline-flex items-center gap-2 transition-colors cursor-pointer"
                      >
                        <Mail className="w-4 h-4" aria-hidden="true" />
                        <span>Abrir carta</span>
                      </button>
                    </div>
                  ) : (
                    <div className="flex items-center gap-2 text-xs text-[var(--theme-accent)] pt-2 border-t border-[var(--theme-border)]">
                      <Lock className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                      <span>
                        {letter.unlockDate
                          ? `Se abre el ${formatSpanishDate(letter.unlockDate)}${
                              remainingDays !== null ? ` (faltan ${remainingDays} días)` : ''
                            }`
                          : 'Pendiente de desbloqueo especial'}
                      </span>
                    </div>
                  )}
                </article>
              );
            })}
          </div>
        </section>
      ) : null}

      {/* PLANES PENDIENTES */}
      {activeTab === 'planes' ? (
        <section className="space-y-6">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <h2 className="font-display text-2xl font-semibold text-[var(--theme-on-bg)]">
                Planes pendientes
              </h2>
              <p className="text-sm text-[var(--theme-on-bg-muted)]">
                Lugares y experiencias para tachar juntos cuando los hagamos realidad.
              </p>
            </div>
            <div className="flex items-center gap-1 p-1 rounded-xl bg-black/30 border border-[#E5C170]/30">
              <button
                type="button"
                onClick={() => setPlanFilter('pendientes')}
                className={`min-h-[38px] px-4 py-1.5 rounded-lg text-xs sm:text-sm font-medium transition-colors cursor-pointer ${
                  planFilter === 'pendientes'
                    ? 'bg-[var(--theme-primary)] text-[var(--theme-primary-contrast)] border border-[#E5C170]/55'
                    : 'text-[var(--theme-on-bg-muted)] hover:text-white'
                }`}
              >
                Por vivir ({pendingCount})
              </button>
              <button
                type="button"
                onClick={() => setPlanFilter('cumplidos')}
                className={`min-h-[38px] px-4 py-1.5 rounded-lg text-xs sm:text-sm font-medium transition-colors cursor-pointer ${
                  planFilter === 'cumplidos'
                    ? 'bg-[var(--theme-primary)] text-[var(--theme-primary-contrast)] border border-[#E5C170]/55'
                    : 'text-[var(--theme-on-bg-muted)] hover:text-white'
                }`}
              >
                Cumplidos ({completedCount})
              </button>
            </div>
          </div>

          {filteredPlans.length === 0 ? (
            <div className="rounded-2xl keepsake-card text-[var(--theme-text)] p-8 text-center text-sm text-[var(--theme-text-muted)]">
              {planFilter === 'pendientes'
                ? '¡Completaron todos los planes de la lista! Hora de agregar nuevos sueños.'
                : 'Todavía no marcan planes como cumplidos.'}
            </div>
          ) : (
            <div className="space-y-3">
              {filteredPlans.map((plan) => (
                <div
                  key={plan.id}
                  className="rounded-2xl keepsake-card text-[var(--theme-text)] p-5 flex items-start justify-between gap-4"
                >
                  <div className="space-y-1">
                    <p className="text-xs text-[var(--theme-text-muted)]">
                      {CATEGORY_LABELS[plan.category] || plan.category}
                      {plan.completed && plan.completedAt
                        ? ` · Cumplido el ${formatSpanishDate(plan.completedAt)}`
                        : ''}
                    </p>
                    <h3
                      className={`font-display text-lg font-semibold ${
                        plan.completed
                          ? 'line-through text-[var(--theme-text-muted)]'
                          : 'text-[var(--theme-text)]'
                      }`}
                    >
                      {plan.title}
                    </h3>
                    <p className="text-sm text-[var(--theme-text-muted)]">{plan.note}</p>
                  </div>

                  <button
                    type="button"
                    onClick={() => onTogglePlan(plan.id)}
                    aria-label={
                      plan.completed
                        ? `Marcar '${plan.title}' como pendiente`
                        : `Marcar '${plan.title}' como cumplido`
                    }
                    className="min-h-[44px] min-w-[44px] px-3 py-2 rounded-xl border border-[var(--theme-border)] bg-[var(--theme-surface-muted)] hover:bg-[#D5BD98] text-xs font-medium text-[var(--theme-text)] inline-flex items-center gap-2 shrink-0 cursor-pointer"
                  >
                    {plan.completed ? (
                      <>
                        <CheckCircle2 className="w-4 h-4 text-[var(--theme-primary)]" aria-hidden="true" />
                        <span className="hidden sm:inline">Cumplido</span>
                      </>
                    ) : (
                      <>
                        <Circle className="w-4 h-4 text-[var(--theme-text-muted)]" aria-hidden="true" />
                        <span className="hidden sm:inline">Marcar listo</span>
                      </>
                    )}
                  </button>
                </div>
              ))}
            </div>
          )}
        </section>
      ) : null}

      {/* Visor de fotografía ampliada */}
      {selectedPhoto ? (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={selectedPhoto.title}
          className="fixed inset-0 z-50 bg-black/65 backdrop-blur-xs flex items-center justify-center p-4"
          onClick={() => setSelectedPhoto(null)}
        >
          <div
            className="max-w-2xl w-full rounded-3xl bg-[var(--theme-surface)] text-[var(--theme-text)] border border-[var(--theme-border)] overflow-hidden p-3"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="relative aspect-[4/3] max-h-[60vh] w-full rounded-2xl overflow-hidden bg-black/5">
              <ResilientImage
                src={selectedPhoto.imageUrl}
                alt={selectedPhoto.title}
                className="w-full h-full object-cover"
              />
              <button
                type="button"
                aria-label="Cerrar fotografía"
                onClick={() => setSelectedPhoto(null)}
                className="absolute top-3 right-3 w-11 h-11 rounded-full bg-black/60 text-white flex items-center justify-center hover:bg-black/80 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="p-4 sm:p-5 space-y-2">
              <p className="text-xs text-[var(--theme-text-muted)]">
                {selectedPhoto.category} · {formatSpanishDate(selectedPhoto.date)}
                {selectedPhoto.addedBy ? ` · Por ${selectedPhoto.addedBy}` : ''}
              </p>
              <h3 className="font-display text-2xl font-semibold text-[var(--theme-text)]">
                {selectedPhoto.title}
              </h3>
              <p className="text-sm sm:text-base leading-relaxed text-[var(--theme-text-muted)]">
                {selectedPhoto.description}
              </p>
            </div>
          </div>
        </div>
      ) : null}

      {/* Lector de carta */}
      {selectedLetter ? (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={selectedLetter.title}
          className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4"
          onClick={() => setSelectedLetter(null)}
        >
          <div
            className="max-w-xl w-full max-h-[85vh] overflow-y-auto rounded-3xl stationery-panel text-[var(--theme-text)] p-6 sm:p-8 space-y-5"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-4 border-b border-[var(--theme-border)] pb-4">
              <div className="space-y-1">
                <p className="text-xs text-[var(--theme-text-muted)]">
                  {selectedLetter.occasion} · {formatSpanishDate(selectedLetter.writtenDate)}
                </p>
                <h3 className="font-display text-2xl font-semibold text-[var(--theme-text)]">
                  {selectedLetter.title}
                </h3>
              </div>
              <button
                type="button"
                aria-label="Cerrar carta"
                onClick={() => setSelectedLetter(null)}
                className="w-11 h-11 rounded-xl border border-[var(--theme-border)] flex items-center justify-center text-[var(--theme-text)] hover:bg-[var(--theme-surface-muted)] shrink-0 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="whitespace-pre-line text-base leading-relaxed text-[var(--theme-text)]">
              {selectedLetter.body}
            </div>

            <p className="pt-4 border-t border-[var(--theme-border)] font-display italic text-base text-[var(--theme-primary)]">
              {selectedLetter.sender}
            </p>
          </div>
        </div>
      ) : null}
    </div>
  );
}
