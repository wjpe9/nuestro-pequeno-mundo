import { useState } from 'react';
import type { FormEvent } from 'react';
import { ArrowRight, KeyRound, Lock } from 'lucide-react';
import type { ThemeDefinition, WorldData } from '../types/world';
import { ResilientImage } from './ResilientImage';
import { HollySprigIcon, PineSprigDivider, WinterStarCrest } from './WinterOrnaments';

interface MysteryIntroProps {
  world: WorldData;
  theme: ThemeDefinition;
  storyCompleted: boolean;
  passcodeUnlocked: boolean;
  onUnlockPasscode: (code: string) => boolean;
  onStartAdventure: () => void;
  onEnterSpace: () => void;
  onOpenAdmin: () => void;
}

export function MysteryIntro({
  world,
  theme,
  storyCompleted,
  passcodeUnlocked,
  onUnlockPasscode,
  onStartAdventure,
  onEnterSpace,
  onOpenAdmin,
}: MysteryIntroProps) {
  const [codeInput, setCodeInput] = useState('');
  const [codeError, setCodeError] = useState('');
  const animationsOn = world.themeSettings.animationsEnabled;

  const handlePasscodeSubmit = (e: FormEvent) => {
    e.preventDefault();
    if (!codeInput.trim()) {
      setCodeError('Escribe nuestro código secreto para continuar.');
      return;
    }
    const ok = onUnlockPasscode(codeInput);
    if (!ok) {
      setCodeError('Ese código no coincide. Intenta de nuevo.');
    } else {
      setCodeError('');
    }
  };

  return (
    <div className="relative z-20 min-h-[calc(100vh-1.25rem)] flex flex-col justify-between px-4 sm:px-8 py-5 max-w-6xl mx-auto">
      {/* Encabezado sutil de temporada */}
      <header className="flex items-center justify-between gap-4 py-2 border-b border-white/15">
        <span className="font-display text-lg sm:text-xl font-semibold tracking-tight text-[var(--theme-on-bg)] whitespace-nowrap shrink-0">
          Nuestro Pequeño Mundo
        </span>
        <div className="flex items-center gap-2 text-xs sm:text-sm text-[var(--theme-on-bg-muted)] whitespace-nowrap shrink-0">
          <HollySprigIcon className="w-6 h-4 shrink-0" />
          <span>{theme.introBannerText}</span>
        </div>
      </header>

      {/* Contenido principal */}
      <div className="my-8 sm:my-10 grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-stretch">
        <section
          className={`lg:col-span-7 flex flex-col justify-center space-y-6 ${
            animationsOn ? 'animate-fade-up' : ''
          }`}
        >
          <div className="space-y-4">
            <div className="flex items-center gap-2.5 text-sm font-medium text-[#F4D58D]">
              <WinterStarCrest className="w-5 h-5 text-[#F4D58D] shrink-0" />
              <span>{world.introSettings.eyebrow}</span>
            </div>
            <h1 className="font-display text-3xl sm:text-5xl font-semibold leading-[1.1] text-[var(--theme-on-bg)] text-balance">
              {world.introSettings.title}
            </h1>
            <p className="text-base sm:text-lg leading-relaxed text-[var(--theme-on-bg-muted)] max-w-xl">
              {world.introSettings.subtitle}
            </p>
          </div>

          <blockquote className="pine-velvet-card py-4 px-5 rounded-2xl text-sm sm:text-base italic text-[#F5E9D6] max-w-xl">
            <span className="flex items-center gap-1.5 font-display text-[#F4D58D] not-italic text-xs font-medium mb-1">
              <HollySprigIcon className="w-4 h-3 shrink-0" />
              <span>Primera pista</span>
            </span>
            {world.introSettings.mysteryQuote}
          </blockquote>

          {!passcodeUnlocked ? (
            <form
              onSubmit={handlePasscodeSubmit}
              className="keepsake-card p-5 rounded-2xl max-w-md space-y-4 text-[var(--theme-text)]"
            >
              <div className="flex items-center gap-2.5 text-sm font-medium text-[var(--theme-text)]">
                <Lock className="w-4 h-4 text-[var(--theme-primary)]" aria-hidden="true" />
                <label htmlFor="couple-passcode-input">Llave secreta de pareja</label>
              </div>
              <div className="flex flex-col sm:flex-row gap-3">
                <input
                  id="couple-passcode-input"
                  type="password"
                  value={codeInput}
                  onChange={(e) => setCodeInput(e.target.value)}
                  placeholder="Ingresa nuestro código"
                  className="flex-1 min-h-[44px] px-4 rounded-xl bg-[var(--theme-surface-muted)] border border-[var(--theme-border)] text-[var(--theme-text)] text-sm focus:outline-none focus:ring-2 focus:ring-[var(--theme-primary)]"
                />
                <button
                  type="submit"
                  className="min-h-[44px] px-5 py-2.5 rounded-xl bg-[var(--theme-primary)] hover:bg-[var(--theme-primary-hover)] text-[var(--theme-primary-contrast)] text-sm font-medium inline-flex items-center justify-center gap-2 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                >
                  <KeyRound className="w-4 h-4" aria-hidden="true" />
                  <span>Abrir puerta</span>
                </button>
              </div>
              {codeError ? (
                <p className="text-xs text-[var(--theme-accent)]" role="alert">
                  {codeError}
                </p>
              ) : null}
            </form>
          ) : (
            <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-4 pt-1">
              <button
                type="button"
                onClick={onStartAdventure}
                className="min-h-[52px] px-7 py-3 rounded-xl bg-[var(--theme-primary)] hover:bg-[var(--theme-primary-hover)] border border-[#E5C170]/60 text-[var(--theme-primary-contrast)] text-base font-medium inline-flex items-center justify-center gap-3 shadow-lg shadow-black/25 transition-all active:scale-[0.98] whitespace-nowrap shrink-0 cursor-pointer"
              >
                <span>{world.introSettings.buttonLabel}</span>
                <ArrowRight className="w-4 h-4" aria-hidden="true" />
              </button>

              {storyCompleted ? (
                <button
                  type="button"
                  onClick={onEnterSpace}
                  className="min-h-[44px] px-5 py-2.5 rounded-xl border border-[#E5C170]/55 bg-black/25 hover:bg-black/40 text-[#F7ECD8] text-sm font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                >
                  Ir directo a Nuestro Espacio
                </button>
              ) : null}
            </div>
          )}

          <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-[var(--theme-on-bg-muted)] pt-1">
            <span>Para {world.partnerName}</span>
            <span aria-hidden="true">·</span>
            <span>{world.questions.length} pistas sobre nosotros</span>
            <span aria-hidden="true">·</span>
            <span>Una sorpresa al final</span>
          </div>
        </section>

        <section
          className={`lg:col-span-5 flex ${animationsOn ? 'animate-fade-up' : ''}`}
        >
          <div className="w-full rounded-3xl overflow-hidden pine-velvet-card gold-frame-ring p-3 flex flex-col">
            <div className="relative flex-1 min-h-[260px] sm:min-h-[360px] rounded-2xl overflow-hidden">
              <ResilientImage
                src={world.introSettings.heroImageUrl}
                alt="Linterna cálida de invierno junto a una ventana nevada"
                className="w-full h-full object-cover"
              />
              <div
                aria-hidden="true"
                className="absolute inset-x-0 bottom-0 h-24 bg-gradient-to-t from-black/60 via-black/15 to-transparent"
              />
              <div className="absolute bottom-3.5 left-4 right-4 flex items-center justify-between text-xs text-white/95">
                <span className="font-medium">{world.coupleNames}</span>
                <span className="text-[#F4D58D]">{theme.name}</span>
              </div>
            </div>
          </div>
        </section>
      </div>

      {/* Pie discreto con ornamento navideño */}
      <div className="space-y-4">
        <PineSprigDivider light />
        <footer className="flex flex-wrap items-center justify-between gap-3 text-xs text-[var(--theme-on-bg-muted)]">
          <span>{theme.footerSignature}</span>
          <button
            type="button"
            onClick={onOpenAdmin}
            className="min-h-[36px] px-2 text-xs text-[var(--theme-on-bg-muted)] hover:text-white underline underline-offset-4 cursor-pointer"
          >
            Acceso privado
          </button>
        </footer>
      </div>
    </div>
  );
}
