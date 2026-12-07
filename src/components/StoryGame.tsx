import { useState } from 'react';
import { ArrowRight, CheckCircle2, Gift, HelpCircle, RotateCcw } from 'lucide-react';
import type { WorldData } from '../types/world';
import { evaluateGameAnswer } from '../utils/worldLogic';
import { ResilientImage } from './ResilientImage';
import { HollySprigIcon, PineSprigDivider, WinterStarCrest } from './WinterOrnaments';

interface StoryGameProps {
  world: WorldData;
  onCompleteStory: () => void;
  onBackToIntro: () => void;
}

const OPTION_LETTERS = ['A', 'B', 'C', 'D', 'E'];

export function StoryGame({ world, onCompleteStory, onBackToIntro }: StoryGameProps) {
  const questions = world.questions;
  const [currentIndex, setCurrentIndex] = useState(0);
  const [selectedOption, setSelectedOption] = useState<number | null>(null);
  const [hintText, setHintText] = useState<string | null>(null);
  const [stepSolved, setStepSolved] = useState(false);
  const [finished, setFinished] = useState(false);
  const animationsOn = world.themeSettings.animationsEnabled;

  if (questions.length === 0) {
    return (
      <div className="relative z-20 max-w-2xl mx-auto px-4 py-12 text-center space-y-6">
        <h2 className="font-display text-2xl font-semibold text-[var(--theme-on-bg)]">
          Nuestra Historia está lista para descubrirse
        </h2>
        <p className="text-sm text-[var(--theme-on-bg-muted)]">
          Aún no hay preguntas configuradas en el juego.
        </p>
        <button
          type="button"
          onClick={onCompleteStory}
          className="min-h-[44px] px-6 py-2.5 rounded-xl bg-[var(--theme-primary)] hover:bg-[var(--theme-primary-hover)] border border-[#E5C170]/60 text-[var(--theme-primary-contrast)] text-sm font-medium cursor-pointer"
        >
          Entrar a Nuestro Espacio
        </button>
      </div>
    );
  }

  const safeIndex = Math.min(currentIndex, questions.length - 1);
  const currentQuestion = questions[safeIndex];
  const progressPercent = finished
    ? 100
    : Math.round(((safeIndex + (stepSolved ? 1 : 0)) / questions.length) * 100);

  const handleChooseOption = (optionIndex: number) => {
    if (stepSolved) return;
    setSelectedOption(optionIndex);
    const evaluation = evaluateGameAnswer(currentQuestion, optionIndex);
    if (evaluation.isCorrect) {
      setStepSolved(true);
      setHintText(null);
    } else {
      setHintText(evaluation.feedback);
    }
  };

  const handleNextStep = () => {
    if (safeIndex + 1 < questions.length) {
      setCurrentIndex(safeIndex + 1);
      setSelectedOption(null);
      setHintText(null);
      setStepSolved(false);
    } else {
      setFinished(true);
    }
  };

  const handleReplay = () => {
    setCurrentIndex(0);
    setSelectedOption(null);
    setHintText(null);
    setStepSolved(false);
    setFinished(false);
  };

  if (finished) {
    return (
      <div className="relative z-20 max-w-3xl mx-auto px-4 sm:px-6 py-8 sm:py-12">
        <div
          className={`rounded-3xl keepsake-card text-[var(--theme-text)] overflow-hidden p-3 sm:p-4 ${
            animationsOn ? 'animate-fade-up' : ''
          }`}
        >
          <div className="grid grid-cols-1 md:grid-cols-12 gap-6 items-stretch">
            <div className="md:col-span-5 min-h-[240px] rounded-2xl overflow-hidden">
              <ResilientImage
                src={world.finalSurprise.imageUrl}
                alt={world.finalSurprise.title}
                className="w-full h-full object-cover"
              />
            </div>
            <div className="md:col-span-7 p-4 sm:p-6 flex flex-col justify-center space-y-5">
              <div className="flex items-center gap-2 text-xs font-medium text-[var(--theme-accent)]">
                <Gift className="w-4 h-4" aria-hidden="true" />
                <span>Sorpresa final desbloqueada</span>
              </div>
              <h2 className="font-display text-2xl sm:text-3xl font-semibold text-[var(--theme-text)] text-balance">
                {world.finalSurprise.title}
              </h2>
              <p className="text-sm font-medium text-[var(--theme-primary)]">
                {world.finalSurprise.subtitle}
              </p>
              <p className="text-sm sm:text-base leading-relaxed text-[var(--theme-text-muted)]">
                {world.finalSurprise.message}
              </p>

              <div className="flex flex-col sm:flex-row gap-3 pt-2">
                <button
                  type="button"
                  onClick={onCompleteStory}
                  className="min-h-[48px] px-6 py-3 rounded-xl bg-[var(--theme-primary)] hover:bg-[var(--theme-primary-hover)] text-[var(--theme-primary-contrast)] text-sm sm:text-base font-medium inline-flex items-center justify-center gap-2 shadow-md shadow-[#1c4a3a]/15 transition-colors cursor-pointer"
                >
                  <span>Entrar a Nuestro Espacio</span>
                  <ArrowRight className="w-4 h-4" aria-hidden="true" />
                </button>
                <button
                  type="button"
                  onClick={handleReplay}
                  className="min-h-[44px] px-4 py-2.5 rounded-xl border border-[var(--theme-border)] bg-[var(--theme-surface-muted)] hover:bg-[#D5BD98] text-[var(--theme-text)] text-sm font-medium inline-flex items-center justify-center gap-2 transition-colors cursor-pointer"
                >
                  <RotateCcw className="w-4 h-4" aria-hidden="true" />
                  <span>Jugar de nuevo</span>
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="relative z-20 max-w-3xl mx-auto px-4 sm:px-6 py-6 sm:py-10 space-y-6">
      {/* Barra superior de progreso */}
      <div className="space-y-3">
        <div className="flex items-center justify-between gap-4 text-xs sm:text-sm text-[var(--theme-on-bg-muted)]">
          <button
            type="button"
            onClick={onBackToIntro}
            className="min-h-[36px] text-xs font-medium text-[var(--theme-on-bg-muted)] hover:text-white underline underline-offset-4 cursor-pointer"
          >
            Volver al inicio
          </button>
          <span className="font-mono-tabular text-[#F4D58D]">
            Desafío {safeIndex + 1} de {questions.length}
          </span>
        </div>

        <div
          className="h-2.5 w-full rounded-full bg-black/25 border border-white/15 overflow-hidden"
          role="progressbar"
          aria-valuenow={progressPercent}
          aria-valuemin={0}
          aria-valuemax={100}
          aria-label="Progreso de Nuestra Historia"
        >
          <div
            className="h-full bg-gradient-to-r from-[#164A37] via-[#E5C170] to-[#FFFDF8] transition-all duration-300"
            style={{ width: `${progressPercent}%` }}
          />
        </div>
      </div>

      {/* Tarjeta principal de pregunta */}
      <section
        key={currentQuestion.id}
        className={`rounded-3xl stationery-panel text-[var(--theme-text)] p-5 sm:p-8 space-y-6 ${
          animationsOn ? 'animate-fade-up' : ''
        }`}
      >
        <div className="space-y-2">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2 text-xs font-medium text-[var(--theme-gold)]">
              <WinterStarCrest className="w-4 h-4" />
              <span>Nuestra Historia · Capítulo {safeIndex + 1}</span>
            </div>
            <HollySprigIcon className="w-6 h-4 shrink-0" />
          </div>
          <h2 className="font-display text-xl sm:text-2xl font-semibold text-[var(--theme-text)] leading-snug text-balance">
            {currentQuestion.prompt}
          </h2>
        </div>

        <div className="space-y-3">
          {currentQuestion.options.map((option, idx) => {
            const isSelected = selectedOption === idx;
            const isCorrectChoice = stepSolved && idx === currentQuestion.correctIndex;
            const isWrongSelected = !stepSolved && isSelected && hintText !== null;

            return (
              <button
                key={`${currentQuestion.id}-opt-${idx}`}
                type="button"
                disabled={stepSolved}
                onClick={() => handleChooseOption(idx)}
                className={`w-full min-h-[52px] px-4 py-3 rounded-2xl border text-left text-sm sm:text-base transition-all flex items-center justify-between gap-3 cursor-pointer disabled:cursor-default ${
                  isCorrectChoice
                    ? 'border-[var(--theme-primary)] bg-[var(--theme-surface)] text-[var(--theme-primary)] font-medium shadow-xs'
                    : isWrongSelected
                    ? 'border-[var(--theme-accent)] bg-[var(--theme-surface)] text-[var(--theme-accent)]'
                    : 'border-[var(--theme-border)] bg-[#E3D1B5] hover:border-[var(--theme-primary)] hover:bg-[#DAC39F] text-[var(--theme-text)]'
                }`}
              >
                <span className="flex items-center gap-3">
                  <span
                    className={`w-7 h-7 rounded-lg text-xs font-mono-tabular font-semibold inline-flex items-center justify-center shrink-0 ${
                      isCorrectChoice
                        ? 'bg-[var(--theme-primary)] text-[var(--theme-primary-contrast)]'
                        : 'bg-[#D6BF9B] text-[var(--theme-text)]'
                    }`}
                  >
                    {OPTION_LETTERS[idx] || idx + 1}
                  </span>
                  <span>{option}</span>
                </span>
                {isCorrectChoice ? (
                  <CheckCircle2 className="w-5 h-5 shrink-0 text-[var(--theme-primary)]" aria-hidden="true" />
                ) : null}
              </button>
            );
          })}
        </div>

        {hintText && !stepSolved ? (
          <div
            role="status"
            className="flex items-start gap-2.5 p-4 rounded-2xl bg-[var(--theme-surface)] border border-[var(--theme-accent)]/30 text-sm text-[var(--theme-text)]"
          >
            <HelpCircle className="w-4 h-4 mt-0.5 shrink-0 text-[var(--theme-accent)]" aria-hidden="true" />
            <span>{hintText}</span>
          </div>
        ) : null}

        {/* Recuerdo revelado al acertar */}
        {stepSolved ? (
          <div
            className={`pt-2 space-y-5 ${animationsOn ? 'animate-fade-up' : ''}`}
          >
            <PineSprigDivider />
            <div className="rounded-2xl bg-[var(--theme-surface)] border border-[var(--theme-border)] p-4 sm:p-5 grid grid-cols-1 sm:grid-cols-12 gap-5 items-center">
              {currentQuestion.revealedImage ? (
                <div className="sm:col-span-5 rounded-xl overflow-hidden border border-[var(--theme-border)] aspect-[4/3]">
                  <ResilientImage
                    src={currentQuestion.revealedImage}
                    alt={currentQuestion.revealedTitle}
                    className="w-full h-full object-cover"
                  />
                </div>
              ) : null}
              <div className={currentQuestion.revealedImage ? 'sm:col-span-7 space-y-2' : 'sm:col-span-12 space-y-2'}>
                <div className="flex items-center gap-2 text-xs font-medium text-[var(--theme-accent)]">
                  <HollySprigIcon className="w-5 h-3.5 shrink-0" />
                  <span>Recuerdo desbloqueado</span>
                </div>
                <h3 className="font-display text-lg sm:text-xl font-semibold text-[var(--theme-text)]">
                  {currentQuestion.revealedTitle}
                </h3>
                <p className="text-sm leading-relaxed text-[var(--theme-text-muted)]">
                  {currentQuestion.revealedMessage}
                </p>
              </div>
            </div>

            <div className="flex justify-end">
              <button
                type="button"
                onClick={handleNextStep}
                className="min-h-[46px] px-6 py-2.5 rounded-xl bg-[var(--theme-primary)] hover:bg-[var(--theme-primary-hover)] text-[var(--theme-primary-contrast)] text-sm font-medium inline-flex items-center gap-2 transition-colors cursor-pointer"
              >
                <span>
                  {safeIndex + 1 < questions.length ? 'Siguiente recuerdo' : 'Ver sorpresa final'}
                </span>
                <ArrowRight className="w-4 h-4" aria-hidden="true" />
              </button>
            </div>
          </div>
        ) : null}
      </section>
    </div>
  );
}
