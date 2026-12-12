import { DEFAULT_WORLD_DATA } from '../data/defaultSeed';
import { auth } from '../firebase';
import type { CalendarEntry, MemoryPhoto, WorldData } from '../types/world';
import {
  addMemoryToFirestore,
  deleteCalendarEntryInFirestore,
  ensurePartnerOrAdminSession,
  fetchWorldFromFirestore,
  isAuthorizedAdminUser,
  saveWorldToFirestore,
  updatePlansInFirestore,
  upsertCalendarEntryInFirestore,
} from './firebaseWorldService';

const LOCAL_WORLD_KEY = 'npm_world_data_v1';
const LOCAL_PROGRESS_KEY = 'npm_story_completed_v1';
const LOCAL_PASSCODE_OK_KEY = 'npm_passcode_verified_v1';
const LOCAL_ADMIN_TOKEN_KEY = 'npm_admin_token_v1';

export type StorageBackendMode = 'firebase' | 'server' | 'local';

export interface LoadWorldResult {
  data: WorldData;
  mode: StorageBackendMode;
}

function mergeWithDefaults(partial: Partial<WorldData> | null | undefined): WorldData {
  if (!partial || typeof partial !== 'object') {
    return structuredClone(DEFAULT_WORLD_DATA);
  }
  return {
    ...DEFAULT_WORLD_DATA,
    ...partial,
    introSettings: {
      ...DEFAULT_WORLD_DATA.introSettings,
      ...(partial.introSettings ?? {}),
    },
    finalSurprise: {
      ...DEFAULT_WORLD_DATA.finalSurprise,
      ...(partial.finalSurprise ?? {}),
    },
    themeSettings: {
      ...DEFAULT_WORLD_DATA.themeSettings,
      ...(partial.themeSettings ?? {}),
    },
    questions: Array.isArray(partial.questions) ? partial.questions : DEFAULT_WORLD_DATA.questions,
    memories: Array.isArray(partial.memories) ? partial.memories : DEFAULT_WORLD_DATA.memories,
    importantDates: Array.isArray(partial.importantDates)
      ? partial.importantDates
      : DEFAULT_WORLD_DATA.importantDates,
    letters: Array.isArray(partial.letters) ? partial.letters : DEFAULT_WORLD_DATA.letters,
    plans: Array.isArray(partial.plans) ? partial.plans : DEFAULT_WORLD_DATA.plans,
    surpriseMessages: Array.isArray(partial.surpriseMessages)
      ? partial.surpriseMessages
      : DEFAULT_WORLD_DATA.surpriseMessages,
    rouletteOptions: Array.isArray(partial.rouletteOptions)
      ? partial.rouletteOptions
      : DEFAULT_WORLD_DATA.rouletteOptions,
    calendarEntries: Array.isArray(partial.calendarEntries)
      ? partial.calendarEntries
      : DEFAULT_WORLD_DATA.calendarEntries,
  };
}

async function fetchJsonIfAvailable(url: string): Promise<Partial<WorldData> | null> {
  try {
    const res = await fetch(url, { cache: 'no-store' });
    if (!res.ok) return null;
    const contentType = res.headers.get('content-type') || '';
    if (!contentType.includes('application/json')) return null;
    return (await res.json()) as Partial<WorldData>;
  } catch {
    return null;
  }
}

export async function loadWorldData(): Promise<LoadWorldResult> {
  // 1. Intentar Firebase Firestore (fuente principal compartida entre celular y PC)
  let firebaseReachable = false;
  try {
    const cloudData = await fetchWorldFromFirestore();
    firebaseReachable = true;
    if (cloudData) {
      return {
        data: mergeWithDefaults(cloudData),
        mode: 'firebase',
      };
    }
  } catch {
    // Si está sin conexión o hay error transitorio, continuar con respaldos
  }

  // 2. Intentar servidor Express (/api/world) si está activo en desarrollo local
  const serverPayload = await fetchJsonIfAvailable('/api/world');
  if (serverPayload) {
    return {
      data: mergeWithDefaults(serverPayload),
      mode: firebaseReachable ? 'firebase' : 'server',
    };
  }

  // 3. Revisar localStorage del navegador
  try {
    const rawLocal = window.localStorage.getItem(LOCAL_WORLD_KEY);
    if (rawLocal) {
      const parsed = JSON.parse(rawLocal) as Partial<WorldData>;
      return {
        data: mergeWithDefaults(parsed),
        mode: firebaseReachable ? 'firebase' : 'local',
      };
    }
  } catch {
    // Ignorar error de parseo local
  }

  // 4. Archivo estático opcional public/world-data.json en despliegues GitHub
  const baseUrl = import.meta.env.BASE_URL || '/';
  const staticUrl = `${baseUrl.endsWith('/') ? baseUrl : `${baseUrl}/`}world-data.json`;
  const staticPayload = await fetchJsonIfAvailable(staticUrl);
  if (staticPayload) {
    return {
      data: mergeWithDefaults(staticPayload),
      mode: firebaseReachable ? 'firebase' : 'local',
    };
  }

  // 5. Semilla inicial por defecto
  return {
    data: structuredClone(DEFAULT_WORLD_DATA),
    mode: firebaseReachable ? 'firebase' : 'local',
  };
}

export async function saveWorldData(
  data: WorldData,
  mode: StorageBackendMode,
  adminToken: string | null
): Promise<{ ok: boolean; savedMode: StorageBackendMode; error?: string }> {
  const payload: WorldData = {
    ...data,
    updatedAt: new Date().toISOString(),
  };

  // Si hay sesión de administrador de Firebase activa, guardar siempre en Firestore
  const currentUser = auth.currentUser;
  if (currentUser && (await isAuthorizedAdminUser(currentUser))) {
    try {
      await saveWorldToFirestore(payload, currentUser.uid);
      try {
        window.localStorage.setItem(LOCAL_WORLD_KEY, JSON.stringify(payload));
      } catch {
        // Ignorar si supera cuota local
      }
      return { ok: true, savedMode: 'firebase' };
    } catch (err) {
      return {
        ok: false,
        savedMode: 'firebase',
        error:
          err instanceof Error
            ? `No se pudo guardar en la nube de Firebase: ${err.message}`
            : 'No se pudo guardar en la nube de Firebase.',
      };
    }
  }

  if (adminToken && adminToken !== 'local-admin-session') {
    try {
      const res = await fetch('/api/admin/world', {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${adminToken}`,
        },
        body: JSON.stringify(payload),
      });
      if (res.ok) {
        return { ok: true, savedMode: 'server' };
      }
      if (res.status === 401) {
        return {
          ok: false,
          savedMode: 'server',
          error: 'Tu sesión de administrador expiró. Vuelve a iniciar sesión.',
        };
      }
      return { ok: false, savedMode: 'server', error: 'No se pudieron guardar los cambios en el servidor.' };
    } catch {
      return { ok: false, savedMode: 'server', error: 'Error de conexión con el servidor al guardar.' };
    }
  }

  try {
    window.localStorage.setItem(LOCAL_WORLD_KEY, JSON.stringify(payload));
    return { ok: true, savedMode: 'local' };
  } catch {
    return {
      ok: false,
      savedMode: 'local',
      error: 'No se pudo guardar en el navegador (el tamaño de las imágenes puede superar el límite local).',
    };
  }
}

export async function togglePlanCompletion(
  data: WorldData,
  planId: string,
  mode: StorageBackendMode
): Promise<WorldData> {
  const updatedPlans = data.plans.map((p) => {
    if (p.id !== planId) return p;
    const nextCompleted = !p.completed;
    return {
      ...p,
      completed: nextCompleted,
      completedAt: nextCompleted ? new Date().toISOString().slice(0, 10) : undefined,
    };
  });

  const nextData: WorldData = {
    ...data,
    plans: updatedPlans,
    updatedAt: new Date().toISOString(),
  };

  try {
    window.localStorage.setItem(LOCAL_WORLD_KEY, JSON.stringify(nextData));
  } catch {
    // Ignorar cuota local
  }

  const currentUser = auth.currentUser;
  if (currentUser && (await isAuthorizedAdminUser(currentUser))) {
    try {
      await updatePlansInFirestore(updatedPlans, currentUser.uid);
    } catch {
      // Silencioso si falla red o documento aún no inicializado
    }
  } else if (mode === 'server') {
    try {
      await fetch(`/api/plans/${encodeURIComponent(planId)}/toggle`, {
        method: 'POST',
      });
    } catch {
      // Silencioso si falla red; estado local actualizado
    }
  }

  return nextData;
}

export interface PartnerMutationResult {
  nextWorld: WorldData;
  syncedToCloud: boolean;
  notice?: string;
}

export async function savePartnerMemory(
  data: WorldData,
  memory: MemoryPhoto,
  mode: StorageBackendMode
): Promise<PartnerMutationResult> {
  const nextMemories = [memory, ...data.memories];
  const nextWorld: WorldData = {
    ...data,
    memories: nextMemories,
    updatedAt: new Date().toISOString(),
  };

  try {
    window.localStorage.setItem(LOCAL_WORLD_KEY, JSON.stringify(nextWorld));
  } catch {
    // Ignorar cuota local si imagen grande
  }

  if (mode === 'server') {
    try {
      const res = await fetch('/api/memories', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(memory),
      });
      if (res.ok) {
        return { nextWorld, syncedToCloud: false };
      }
    } catch {
      // Continuar con Firebase si aplica
    }
  }

  const session = await ensurePartnerOrAdminSession();
  if (!session.ok || !session.uid) {
    return {
      nextWorld,
      syncedToCloud: false,
      notice: session.error,
    };
  }

  try {
    await addMemoryToFirestore(memory, session.uid, data.memories.length);
    return { nextWorld, syncedToCloud: true };
  } catch (err) {
    return {
      nextWorld,
      syncedToCloud: false,
      notice:
        err instanceof Error
          ? err.message
          : 'Se guardó en este dispositivo, pero no se pudo subir a la nube.',
    };
  }
}

export async function saveCalendarEntry(
  data: WorldData,
  entry: CalendarEntry,
  mode: StorageBackendMode
): Promise<PartnerMutationResult> {
  const exists = data.calendarEntries.some((item) => item.date === entry.date);
  const nextCalendar = exists
    ? data.calendarEntries.map((item) => (item.date === entry.date ? entry : item))
    : [...data.calendarEntries, entry].sort((a, b) => a.date.localeCompare(b.date));

  const nextWorld: WorldData = {
    ...data,
    calendarEntries: nextCalendar,
    updatedAt: new Date().toISOString(),
  };

  try {
    window.localStorage.setItem(LOCAL_WORLD_KEY, JSON.stringify(nextWorld));
  } catch {
    // Ignorar cuota local
  }

  if (mode === 'server') {
    try {
      const res = await fetch(`/api/calendar/${encodeURIComponent(entry.date)}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(entry),
      });
      if (res.ok) {
        return { nextWorld, syncedToCloud: false };
      }
    } catch {
      // Intentar Firebase
    }
  }

  const session = await ensurePartnerOrAdminSession();
  if (!session.ok || !session.uid) {
    return {
      nextWorld,
      syncedToCloud: false,
      notice: session.error,
    };
  }

  try {
    await upsertCalendarEntryInFirestore(entry, session.uid);
    return { nextWorld, syncedToCloud: true };
  } catch (err) {
    return {
      nextWorld,
      syncedToCloud: false,
      notice:
        err instanceof Error
          ? err.message
          : 'Se guardó en este dispositivo, pero no se pudo sincronizar en la nube.',
    };
  }
}

export async function removeCalendarEntry(
  data: WorldData,
  dateId: string,
  mode: StorageBackendMode
): Promise<PartnerMutationResult> {
  const nextCalendar = data.calendarEntries.filter((item) => item.date !== dateId);
  const nextWorld: WorldData = {
    ...data,
    calendarEntries: nextCalendar,
    updatedAt: new Date().toISOString(),
  };

  try {
    window.localStorage.setItem(LOCAL_WORLD_KEY, JSON.stringify(nextWorld));
  } catch {
    // Ignorar cuota local
  }

  if (mode === 'server') {
    try {
      await fetch(`/api/calendar/${encodeURIComponent(dateId)}`, {
        method: 'DELETE',
      });
    } catch {
      // ignore
    }
  }

  const session = await ensurePartnerOrAdminSession();
  if (!session.ok || !session.uid) {
    return { nextWorld, syncedToCloud: false, notice: session.error };
  }

  try {
    await deleteCalendarEntryInFirestore(dateId);
    return { nextWorld, syncedToCloud: true };
  } catch {
    return {
      nextWorld,
      syncedToCloud: false,
      notice: 'Solo quien creó esa fecha o el administrador puede quitarla desde la nube.',
    };
  }
}

export async function authenticateAdmin(
  password: string,
  _mode: StorageBackendMode
): Promise<{ ok: boolean; token: string | null; error?: string }> {
  try {
    const res = await fetch('/api/admin/login', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ password }),
    });
    const contentType = res.headers.get('content-type') || '';
    if (contentType.includes('application/json')) {
      const body = (await res.json()) as { token?: string; error?: string };
      if (res.ok && body.token) {
        try {
          window.sessionStorage.setItem(LOCAL_ADMIN_TOKEN_KEY, body.token);
        } catch {
          // ignore
        }
        return { ok: true, token: body.token };
      }
      return { ok: false, token: null, error: body.error || 'Contraseña incorrecta.' };
    }
  } catch {
    // En sitios estáticos como GitHub Pages no existe /api/admin/login; continuar con validación estática
  }

  const expected = import.meta.env.VITE_ADMIN_PASSWORD || 'navidad2026';
  if (password.trim() === expected) {
    const localToken = 'local-admin-session';
    try {
      window.sessionStorage.setItem(LOCAL_ADMIN_TOKEN_KEY, localToken);
    } catch {
      // ignore
    }
    return { ok: true, token: localToken };
  }
  return { ok: false, token: null, error: 'Contraseña incorrecta.' };
}

export function getSavedAdminToken(): string | null {
  try {
    return window.sessionStorage.getItem(LOCAL_ADMIN_TOKEN_KEY);
  } catch {
    return null;
  }
}

export function clearAdminToken(): void {
  try {
    window.sessionStorage.removeItem(LOCAL_ADMIN_TOKEN_KEY);
  } catch {
    // ignore
  }
}

export function getStoryCompleted(): boolean {
  try {
    return window.localStorage.getItem(LOCAL_PROGRESS_KEY) === 'true';
  } catch {
    return false;
  }
}

export function setStoryCompleted(done: boolean): void {
  try {
    window.localStorage.setItem(LOCAL_PROGRESS_KEY, done ? 'true' : 'false');
  } catch {
    // ignore
  }
}

export function getPasscodeVerified(passcode: string): boolean {
  if (!passcode.trim()) return true;
  try {
    return window.localStorage.getItem(LOCAL_PASSCODE_OK_KEY) === passcode.trim();
  } catch {
    return false;
  }
}

export function setPasscodeVerified(passcode: string): void {
  try {
    window.localStorage.setItem(LOCAL_PASSCODE_OK_KEY, passcode.trim());
  } catch {
    // ignore
  }
}

export function resetLocalOverrides(): void {
  try {
    window.localStorage.removeItem(LOCAL_WORLD_KEY);
  } catch {
    // ignore
  }
}

export function parseImportedWorldJson(rawText: string): WorldData | null {
  try {
    const parsed = JSON.parse(rawText) as Partial<WorldData>;
    if (!parsed || typeof parsed !== 'object') return null;
    return mergeWithDefaults(parsed);
  } catch {
    return null;
  }
}
