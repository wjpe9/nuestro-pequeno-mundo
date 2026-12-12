/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useEffect, useMemo, useState } from 'react';
import { BookHeart, Compass, Gift, Home } from 'lucide-react';
import { AdminPanel } from './components/AdminPanel';
import { MysteryIntro } from './components/MysteryIntro';
import { OurSpace } from './components/OurSpace';
import { SnowOverlay } from './components/SnowOverlay';
import { StoryGame } from './components/StoryGame';
import { SurprisesView } from './components/SurprisesView';
import { ChristmasLightsStrip, HollySprigIcon } from './components/WinterOrnaments';
import { DEFAULT_WORLD_DATA } from './data/defaultSeed';
import { subscribeWorldFromFirestore } from './services/firebaseWorldService';
import type { StorageBackendMode } from './services/worldStore';
import {
  getPasscodeVerified,
  getSavedAdminToken,
  getStoryCompleted,
  loadWorldData,
  removeCalendarEntry,
  saveCalendarEntry,
  savePartnerMemory,
  setPasscodeVerified,
  setStoryCompleted,
  togglePlanCompletion,
} from './services/worldStore';
import { applyThemeCssVariables, resolveActiveTheme } from './themes/themeRegistry';
import type { AppSection, CalendarEntry, MemoryPhoto, WorldData } from './types/world';

export default function App() {
  const [world, setWorld] = useState<WorldData>(DEFAULT_WORLD_DATA);
  const [storageMode, setStorageMode] = useState<StorageBackendMode>('local');
  const [loading, setLoading] = useState(true);
  const [section, setSection] = useState<AppSection>('intro');
  const [storyCompleted, setStoryDoneState] = useState<boolean>(() => getStoryCompleted());
  const [passcodeUnlocked, setPasscodeUnlocked] = useState<boolean>(true);
  const [adminToken, setAdminToken] = useState<string | null>(() => getSavedAdminToken());

  useEffect(() => {
    let active = true;
    const params = new URLSearchParams(window.location.search);
    const isAdminRoute =
      window.location.pathname.replace(/\/+$/, '').endsWith('/admin') ||
      window.location.hash === '#admin';
    const autostart = params.get('autostart') === '1';

    loadWorldData().then(({ data, mode }) => {
      if (!active) return;
      setWorld(data);
      setStorageMode(mode);
      setPasscodeUnlocked(getPasscodeVerified(data.couplePasscode));

      if (isAdminRoute) {
        setSection('admin');
      } else if (autostart) {
        setStoryDoneState(true);
        setStoryCompleted(true);
        setSection('space');
      }

      setLoading(false);
    });

    const unsubscribeCloud = subscribeWorldFromFirestore((cloudWorld) => {
      if (!active) return;
      setWorld(cloudWorld);
      setStorageMode('firebase');
      setPasscodeUnlocked(getPasscodeVerified(cloudWorld.couplePasscode));
    });

    const onHashChange = () => {
      if (window.location.hash === '#admin') {
        setSection('admin');
      }
    };
    window.addEventListener('hashchange', onHashChange);

    return () => {
      active = false;
      unsubscribeCloud();
      window.removeEventListener('hashchange', onHashChange);
    };
  }, []);

  const activeTheme = useMemo(
    () => resolveActiveTheme(world.themeSettings.activeThemeId),
    [world.themeSettings.activeThemeId]
  );

  useEffect(() => {
    applyThemeCssVariables(activeTheme, document.documentElement);
  }, [activeTheme]);

  const handleUnlockPasscode = (candidate: string): boolean => {
    if (candidate.trim() === world.couplePasscode.trim()) {
      setPasscodeVerified(world.couplePasscode);
      setPasscodeUnlocked(true);
      return true;
    }
    return false;
  };

  const handleCompleteStory = () => {
    setStoryDoneState(true);
    setStoryCompleted(true);
    setSection('space');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleTogglePlan = async (planId: string) => {
    const next = await togglePlanCompletion(world, planId, storageMode);
    setWorld(next);
  };

  const handleAddMemory = async (memory: MemoryPhoto) => {
    const res = await savePartnerMemory(world, memory, storageMode);
    setWorld(res.nextWorld);
    return { ok: true, notice: res.notice };
  };

  const handleSaveCalendarEntry = async (entry: CalendarEntry) => {
    const res = await saveCalendarEntry(world, entry, storageMode);
    setWorld(res.nextWorld);
    return { ok: true, notice: res.notice };
  };

  const handleDeleteCalendarEntry = async (dateId: string) => {
    const res = await removeCalendarEntry(world, dateId, storageMode);
    setWorld(res.nextWorld);
    return { ok: true, notice: res.notice };
  };

  const handleNavigate = (next: AppSection) => {
    if ((next === 'space' || next === 'surprises') && !storyCompleted) {
      setSection('story');
    } else {
      setSection(next);
    }
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const showCoupleNav = section === 'story' || section === 'space' || section === 'surprises';

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center winter-atmosphere text-[var(--theme-on-bg)] text-sm">
        Preparando Nuestro Pequeño Mundo...
      </div>
    );
  }

  return (
    <div className="min-h-screen winter-atmosphere text-[var(--theme-on-bg)] relative overflow-x-hidden">
      <div className="christmas-ribbon-line w-full relative z-40" aria-hidden="true" />
      <ChristmasLightsStrip enabled={world.themeSettings.animationsEnabled} />
      <SnowOverlay theme={activeTheme} settings={world.themeSettings} />

      {/* Barra superior limpia para escritorio (contrato estricto de 3 zonas) */}
      {showCoupleNav ? (
        <header className="sticky top-0 z-30 bg-[#5C0E18]/92 backdrop-blur-md border-b border-[#E5C170]/25">
          <div className="max-w-6xl mx-auto px-4 sm:px-6 h-12 md:h-14 flex items-center justify-between gap-8">
            <button
              type="button"
              onClick={() => handleNavigate('intro')}
              className="font-display text-base sm:text-lg font-semibold text-[var(--theme-on-bg)] whitespace-nowrap shrink-0 inline-flex items-center gap-2 cursor-pointer"
            >
              <HollySprigIcon className="w-5 h-3.5 shrink-0" />
              <span>Nuestro Pequeño Mundo</span>
            </button>

            <nav aria-label="Navegación principal" className="hidden md:flex items-center gap-6 text-sm font-medium">
              <button
                type="button"
                onClick={() => handleNavigate('intro')}
                className="whitespace-nowrap shrink-0 transition-colors cursor-pointer text-[var(--theme-on-bg-muted)] hover:text-white"
              >
                Inicio
              </button>
              <button
                type="button"
                onClick={() => handleNavigate('story')}
                className={`whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                  section === 'story'
                    ? 'text-[#F7DF9C] underline underline-offset-4'
                    : 'text-[var(--theme-on-bg-muted)] hover:text-white'
                }`}
              >
                Nuestra Historia
              </button>
              {storyCompleted ? (
                <>
                  <button
                    type="button"
                    onClick={() => handleNavigate('space')}
                    className={`whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                      section === 'space'
                        ? 'text-[#F7DF9C] underline underline-offset-4'
                        : 'text-[var(--theme-on-bg-muted)] hover:text-white'
                    }`}
                  >
                    Nuestro Espacio
                  </button>
                  <button
                    type="button"
                    onClick={() => handleNavigate('surprises')}
                    className={`whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                      section === 'surprises'
                        ? 'text-[#F7DF9C] underline underline-offset-4'
                        : 'text-[var(--theme-on-bg-muted)] hover:text-white'
                    }`}
                  >
                    Sorpresas
                  </button>
                </>
              ) : null}
            </nav>

            <div className="flex items-center shrink-0">
              <button
                type="button"
                onClick={() => setSection('admin')}
                className="min-h-[38px] px-3.5 py-1.5 rounded-lg border border-[#F4D58D]/45 bg-black/20 hover:bg-black/30 text-xs font-medium text-[var(--theme-on-bg)] whitespace-nowrap shrink-0 cursor-pointer"
              >
                Privado
              </button>
            </div>
          </div>
        </header>
      ) : null}

      <main className={showCoupleNav && storyCompleted ? 'pb-20 md:pb-8' : ''}>
        {section === 'intro' ? (
          <MysteryIntro
            world={world}
            theme={activeTheme}
            storyCompleted={storyCompleted}
            passcodeUnlocked={passcodeUnlocked}
            onUnlockPasscode={handleUnlockPasscode}
            onStartAdventure={() => setSection('story')}
            onEnterSpace={() => setSection('space')}
            onOpenAdmin={() => setSection('admin')}
          />
        ) : null}

        {section === 'story' ? (
          <StoryGame
            world={world}
            onCompleteStory={handleCompleteStory}
            onBackToIntro={() => setSection('intro')}
          />
        ) : null}

        {section === 'space' ? (
          <OurSpace
            world={world}
            onTogglePlan={handleTogglePlan}
            onReplayStory={() => setSection('story')}
            onAddMemory={handleAddMemory}
            onSaveCalendarEntry={handleSaveCalendarEntry}
            onDeleteCalendarEntry={handleDeleteCalendarEntry}
          />
        ) : null}

        {section === 'surprises' ? <SurprisesView world={world} /> : null}

        {section === 'admin' ? (
          <AdminPanel
            world={world}
            storageMode={storageMode}
            initialToken={adminToken}
            onUpdateWorld={(next) => {
              setWorld(next);
              setAdminToken(getSavedAdminToken());
              setPasscodeUnlocked(getPasscodeVerified(next.couplePasscode));
            }}
            onExitAdmin={() => setSection(storyCompleted ? 'space' : 'intro')}
          />
        ) : null}
      </main>

      {/* Navegación inferior ergonómica para celular (<= 15% del alto, 4 destinos) */}
      {showCoupleNav && storyCompleted ? (
        <nav
          aria-label="Navegación móvil"
          className="md:hidden fixed bottom-0 left-0 right-0 z-30 h-14 bg-[#123829]/95 text-[#E6CFB7] backdrop-blur-md border-t border-[#E5C170]/35 grid grid-cols-4 items-center"
        >
          <button
            type="button"
            onClick={() => handleNavigate('intro')}
            className="flex flex-col items-center justify-center h-full text-[11px] font-medium cursor-pointer text-[#E6CFB7] hover:text-[#F8EFE0]"
          >
            <Home className="w-5 h-5 mb-0.5" aria-hidden="true" />
            <span>Inicio</span>
          </button>
          <button
            type="button"
            onClick={() => handleNavigate('story')}
            className={`flex flex-col items-center justify-center h-full text-[11px] font-medium cursor-pointer ${
              section === 'story' ? 'text-[#F4D58D]' : 'text-[#E6CFB7]'
            }`}
          >
            <Compass className="w-5 h-5 mb-0.5" aria-hidden="true" />
            <span>Historia</span>
          </button>
          <button
            type="button"
            onClick={() => handleNavigate('space')}
            className={`flex flex-col items-center justify-center h-full text-[11px] font-medium cursor-pointer ${
              section === 'space' ? 'text-[#F4D58D]' : 'text-[#E6CFB7]'
            }`}
          >
            <BookHeart className="w-5 h-5 mb-0.5" aria-hidden="true" />
            <span>Espacio</span>
          </button>
          <button
            type="button"
            onClick={() => handleNavigate('surprises')}
            className={`flex flex-col items-center justify-center h-full text-[11px] font-medium cursor-pointer ${
              section === 'surprises' ? 'text-[#F4D58D]' : 'text-[#E6CFB7]'
            }`}
          >
            <Gift className="w-5 h-5 mb-0.5" aria-hidden="true" />
            <span>Sorpresas</span>
          </button>
        </nav>
      ) : null}
    </div>
  );
}
