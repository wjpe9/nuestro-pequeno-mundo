import { useMemo, useState } from 'react';
import { Lock, MailOpen, RotateCw, Sparkles, X } from 'lucide-react';
import type { DateRouletteOption, LoveLetter, WorldData } from '../types/world';
import { daysUntilUnlock, formatSpanishDate, isLetterUnlocked, pickRouletteWinner } from '../utils/worldLogic';
import { HollySprigIcon, PineSprigDivider, WaxSealIcon, WinterStarCrest } from './WinterOrnaments';

interface SurprisesViewProps {
  world: WorldData;
}

const SLICE_COLORS = [
  '#1C4A3A', // Verde pino
  '#962939', // Rojo arándano
  '#B88938', // Dorado champán
  '#2D5C4B', // Pino suave
  '#7D2634', // Vino cálido
  '#8C6A2E', // Bronce cálido
];

function polarToCartesian(cx: number, cy: number, r: number, angleDeg: number) {
  const rad = ((angleDeg - 90) * Math.PI) / 180;
  return {
    x: cx + r * Math.cos(rad),
    y: cy + r * Math.sin(rad),
  };
}

function buildSlicePath(cx: number, cy: number, r: number, startAngle: number, endAngle: number): string {
  const start = polarToCartesian(cx, cy, r, endAngle);
  const end = polarToCartesian(cx, cy, r, startAngle);
  const largeArcFlag = endAngle - startAngle <= 180 ? '0' : '1';
  return `M ${cx} ${cy} L ${start.x} ${start.y} A ${r} ${r} 0 ${largeArcFlag} 0 ${end.x} ${end.y} Z`;
}

export function SurprisesView({ world }: SurprisesViewProps) {
  const [revealedIds, setRevealedIds] = useState<Record<string, boolean>>({});
  const [openedLetter, setOpenedLetter] = useState<LoveLetter | null>(null);

  // Ruleta de citas
  const activeRoulette = useMemo(
    () => world.rouletteOptions.filter((o) => o.active),
    [world.rouletteOptions]
  );
  const [rotationDeg, setRotationDeg] = useState(0);
  const [spinning, setSpinning] = useState(false);
  const [selectedIdea, setSelectedIdea] = useState<DateRouletteOption | null>(null);

  const now = new Date();
  const unlockableLetters = useMemo(
    () => world.letters.filter((l) => l.isLocked || Boolean(l.unlockDate)),
    [world.letters]
  );

  const toggleSurpriseCard = (id: string) => {
    setRevealedIds((prev) => ({ ...prev, [id]: !prev[id] }));
  };

  const handleSpin = () => {
    if (spinning || activeRoulette.length === 0) return;
    const pick = pickRouletteWinner(activeRoulette, Math.random());
    if (!pick.winner) return;

    setSpinning(true);
    setSelectedIdea(null);

    const currentBase = rotationDeg - (rotationDeg % 360);
    const nextDeg = currentBase + pick.targetRotationDeg;
    setRotationDeg(nextDeg);

    window.setTimeout(() => {
      setSpinning(false);
      setSelectedIdea(pick.winner);
    }, 3200);
  };

  return (
    <div className="relative z-20 max-w-6xl mx-auto px-4 sm:px-6 py-6 sm:py-8 space-y-10">
      {/* Encabezado */}
      <div className="border-b border-white/20 pb-5 space-y-1">
        <div className="flex items-center gap-2 text-xs font-medium text-[#F4D58D]">
          <WinterStarCrest className="w-4 h-4 text-[#F4D58D]" />
          <span>Detalles y momentos espontáneos</span>
        </div>
        <h1 className="font-display text-2xl sm:text-4xl font-semibold text-[var(--theme-on-bg)]">
          Sorpresas
        </h1>
      </div>

      {/* 1. Mensajes sorpresa */}
      <section className="space-y-5">
        <div className="space-y-1">
          <h2 className="font-display text-2xl font-semibold text-[var(--theme-on-bg)]">
            Mensajes sorpresa
          </h2>
          <p className="text-sm text-[var(--theme-on-bg-muted)]">
            Toca una tarjeta cuando el momento coincida contigo.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {world.surpriseMessages.map((item) => {
            const isOpen = Boolean(revealedIds[item.id]);
            return (
              <button
                key={item.id}
                type="button"
                aria-expanded={isOpen}
                onClick={() => toggleSurpriseCard(item.id)}
                className={`text-left rounded-3xl text-[var(--theme-text)] p-6 space-y-3 transition-all cursor-pointer ${
                  isOpen ? 'keepsake-card border-[var(--theme-primary)]' : 'stationery-panel hover:-translate-y-0.5'
                }`}
              >
                <div className="flex items-center justify-between gap-2 text-xs text-[var(--theme-text-muted)]">
                  <span>{item.occasionLabel}</span>
                  <span className="font-medium text-[var(--theme-primary)]">
                    {isOpen ? 'Ocultar' : 'Descubrir'}
                  </span>
                </div>
                <h3 className="font-display text-xl font-semibold text-[var(--theme-text)]">
                  {item.title}
                </h3>
                {isOpen ? (
                  <p className="pt-3 border-t border-[var(--theme-border)] text-sm sm:text-base leading-relaxed text-[var(--theme-text)]">
                    {item.message}
                  </p>
                ) : (
                  <p className="text-xs text-[var(--theme-text-muted)]">
                    Pulsa para revelar este mensaje guardado para ti.
                  </p>
                )}
              </button>
            );
          })}
        </div>
      </section>

      <PineSprigDivider light />

      {/* 2. Cartas desbloqueables */}
      <section className="space-y-5">
        <div className="space-y-1">
          <h2 className="font-display text-2xl font-semibold text-[var(--theme-on-bg)]">
            Cartas desbloqueables
          </h2>
          <p className="text-sm text-[var(--theme-on-bg-muted)]">
            Sobres reservados para fechas señaladas del calendario.
          </p>
        </div>

        {unlockableLetters.length === 0 ? (
          <div className="rounded-2xl keepsake-card text-[var(--theme-text)] p-6 text-sm text-[var(--theme-text-muted)]">
            No hay cartas programadas en este momento.
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {unlockableLetters.map((letter) => {
              const unlocked = isLetterUnlocked(letter, now);
              const daysLeft = daysUntilUnlock(letter.unlockDate, now);

              return (
                <article
                  key={`sur-let-${letter.id}`}
                  className="rounded-3xl stationery-panel text-[var(--theme-text)] p-6 flex flex-col justify-between space-y-4"
                >
                  <div className="flex items-start justify-between gap-4">
                    <div className="space-y-2">
                      <div className="flex items-center gap-2 text-xs text-[var(--theme-text-muted)]">
                        <span>{letter.occasion}</span>
                        <span>·</span>
                        <span className="inline-flex items-center gap-1 font-medium text-[var(--theme-accent)]">
                          {unlocked ? (
                            <>
                              <MailOpen className="w-3.5 h-3.5 text-[var(--theme-primary)]" aria-hidden="true" />
                              <span className="text-[var(--theme-primary)]">Desbloqueada</span>
                            </>
                          ) : (
                            <>
                              <Lock className="w-3.5 h-3.5" aria-hidden="true" />
                              <span>
                                {daysLeft !== null ? `En ${daysLeft} días` : 'Bloqueada'}
                              </span>
                            </>
                          )}
                        </span>
                      </div>
                      <h3 className="font-display text-xl font-semibold text-[var(--theme-text)]">
                        {letter.title}
                      </h3>
                    </div>
                    <WaxSealIcon locked={!unlocked} className="w-10 h-10 shrink-0" />
                  </div>

                  <p className="text-sm text-[var(--theme-text-muted)]">
                    {unlocked
                      ? letter.preview
                      : letter.lockHint ||
                        (letter.unlockDate
                          ? `Disponible el ${formatSpanishDate(letter.unlockDate)}`
                          : 'Esperando su momento')}
                  </p>

                  {unlocked ? (
                    <button
                      type="button"
                      onClick={() => setOpenedLetter(letter)}
                      className="min-h-[44px] self-start px-5 py-2 rounded-xl bg-[var(--theme-primary)] text-[var(--theme-primary-contrast)] text-sm font-medium cursor-pointer"
                    >
                      Leer carta ahora
                    </button>
                  ) : null}
                </article>
              );
            })}
          </div>
        )}
      </section>

      <PineSprigDivider light />

      {/* 3. Ruleta de citas */}
      <section className="rounded-3xl keepsake-card text-[var(--theme-text)] p-6 sm:p-8">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
          <div className="lg:col-span-6 flex flex-col items-center justify-center space-y-4">
            <div className="relative w-68 h-68 sm:w-76 sm:h-76 flex items-center justify-center">
              {/* Puntero superior */}
              <div
                aria-hidden="true"
                className="absolute -top-2.5 left-1/2 -translate-x-1/2 z-20 w-0 h-0 border-l-[11px] border-l-transparent border-r-[11px] border-r-transparent border-t-[20px] border-t-[var(--theme-text)]"
              />

              {activeRoulette.length > 0 ? (
                <svg
                  viewBox="0 0 260 260"
                  data-testid="date-roulette-wheel"
                  className="w-full h-full drop-shadow-md"
                  style={{
                    transform: `rotate(${rotationDeg}deg)`,
                    transition: spinning
                      ? 'transform 3.2s cubic-bezier(0.15, 0.85, 0.2, 1)'
                      : 'none',
                  }}
                >
                  {/* Aro dorado exterior */}
                  <circle cx="130" cy="130" r="126" fill="#DEC8A8" stroke="#B5852E" strokeWidth="2.5" />
                  {activeRoulette.map((opt, idx) => {
                    const sliceAngle = 360 / activeRoulette.length;
                    const start = idx * sliceAngle;
                    const end = start + sliceAngle;
                    const mid = start + sliceAngle / 2;
                    const textPos = polarToCartesian(130, 130, 76, mid);
                    const color = SLICE_COLORS[idx % SLICE_COLORS.length];

                    return (
                      <g key={opt.id}>
                        <path
                          d={buildSlicePath(130, 130, 120, start, end)}
                          fill={color}
                          stroke="#EADAC2"
                          strokeWidth="2"
                        />
                        <text
                          x={textPos.x}
                          y={textPos.y}
                          fill="#F8EFE0"
                          fontSize="9.5"
                          fontWeight="600"
                          textAnchor="middle"
                          dominantBaseline="middle"
                          transform={`rotate(${mid - 90}, ${textPos.x}, ${textPos.y})`}
                        >
                          {opt.title.length > 15 ? `${opt.title.slice(0, 14)}…` : opt.title}
                        </text>
                      </g>
                    );
                  })}
                  <circle cx="130" cy="130" r="22" fill="#EADAC2" stroke="#B5852E" strokeWidth="2.5" />
                  <path
                    d="M130 121L132.2 127.8L139 130L132.2 132.2L130 139L127.8 132.2L121 130L127.8 127.8L130 121Z"
                    fill="#B5852E"
                  />
                </svg>
              ) : (
                <div className="w-full h-full rounded-full border border-[var(--theme-border)] flex items-center justify-center text-sm text-[var(--theme-text-muted)]">
                  Sin opciones activas
                </div>
              )}
            </div>
          </div>

          <div className="lg:col-span-6 space-y-5">
            <div className="space-y-2">
              <p className="inline-flex items-center gap-1.5 text-xs font-medium text-[#8F651D]">
                <HollySprigIcon className="w-5 h-3.5 shrink-0" />
                <span>¿Qué hacemos hoy?</span>
              </p>
              <h2 className="font-display text-2xl sm:text-3xl font-semibold text-[var(--theme-text)]">
                Ruleta de citas
              </h2>
              <p className="text-sm sm:text-base text-[var(--theme-text-muted)]">
                Cuando no sepamos qué plan elegir, gira la ruleta y dejemos que el destino decida nuestra próxima cita.
              </p>
            </div>

            <button
              type="button"
              disabled={spinning || activeRoulette.length === 0}
              onClick={handleSpin}
              className="min-h-[48px] px-6 py-3 rounded-xl bg-[var(--theme-primary)] hover:bg-[var(--theme-primary-hover)] disabled:opacity-60 text-[var(--theme-primary-contrast)] text-sm sm:text-base font-medium inline-flex items-center gap-2.5 shadow-md shadow-[#1c4a3a]/15 transition-colors cursor-pointer"
            >
              <RotateCw className={`w-4 h-4 ${spinning ? 'animate-spin' : ''}`} aria-hidden="true" />
              <span>{spinning ? 'Girando...' : 'Girar ruleta'}</span>
            </button>

            {selectedIdea ? (
              <div
                role="status"
                data-testid="roulette-winner"
                className="p-5 rounded-2xl stationery-panel space-y-2"
              >
                <div className="flex items-center gap-2 text-xs font-medium text-[var(--theme-accent)]">
                  <Sparkles className="w-4 h-4" aria-hidden="true" />
                  <span>
                    Plan elegido · {selectedIdea.category} · {selectedIdea.duration}
                  </span>
                </div>
                <h3 className="font-display text-xl font-semibold text-[var(--theme-text)]">
                  {selectedIdea.title}
                </h3>
                <p className="text-sm text-[var(--theme-text-muted)]">
                  {selectedIdea.description}
                </p>
              </div>
            ) : null}
          </div>
        </div>
      </section>

      {/* Lector de carta desbloqueada */}
      {openedLetter ? (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={openedLetter.title}
          className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4"
          onClick={() => setOpenedLetter(null)}
        >
          <div
            className="max-w-xl w-full max-h-[85vh] overflow-y-auto rounded-3xl stationery-panel text-[var(--theme-text)] p-6 sm:p-8 space-y-5"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-4 border-b border-[var(--theme-border)] pb-4">
              <div>
                <p className="text-xs text-[var(--theme-text-muted)]">
                  {openedLetter.occasion}
                </p>
                <h3 className="font-display text-2xl font-semibold text-[var(--theme-text)]">
                  {openedLetter.title}
                </h3>
              </div>
              <button
                type="button"
                aria-label="Cerrar carta"
                onClick={() => setOpenedLetter(null)}
                className="w-11 h-11 rounded-xl border border-[var(--theme-border)] flex items-center justify-center text-[var(--theme-text)] cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="whitespace-pre-line text-base leading-relaxed text-[var(--theme-text)]">
              {openedLetter.body}
            </div>
            <p className="pt-4 border-t border-[var(--theme-border)] font-display italic text-[var(--theme-primary)]">
              {openedLetter.sender}
            </p>
          </div>
        </div>
      ) : null}
    </div>
  );
}
