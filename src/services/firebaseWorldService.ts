import {
  onAuthStateChanged,
  sendEmailVerification,
  signInAnonymously,
  signInWithEmailAndPassword,
  signOut,
  type User,
} from 'firebase/auth';
import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  limit,
  onSnapshot,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
  writeBatch,
} from 'firebase/firestore';
import { DEFAULT_WORLD_DATA } from '../data/defaultSeed';
import { auth, db, handleFirestoreError, OperationType } from '../firebase';
import type {
  CalendarAuthorRole,
  CalendarDayStatus,
  CalendarEntry,
  CalendarPermissionStatus,
  CouplePlan,
  GameQuestion,
  MemoryCategory,
  MemoryPhoto,
  WorldData,
} from '../types/world';

const WORLD_DOC_ID = 'main';
const ALLOWED_ADMIN_EMAIL = 'wjpe901@gmail.com';
const VALID_MEMORY_CATEGORIES: ReadonlyArray<MemoryCategory> = [
  'Invierno',
  'Viajes',
  'Cotidiano',
  'Especial',
];

function sanitizeDocId(rawId: string, fallbackPrefix: string, index: number): string {
  const cleaned = rawId.replace(/[^a-zA-Z0-9_-]/g, '-').slice(0, 100);
  return cleaned || `${fallbackPrefix}-${index + 1}`;
}

function clampString(value: string | undefined | null, maxLen: number, fallback = ''): string {
  const raw = typeof value === 'string' ? value : fallback;
  return raw.slice(0, maxLen);
}

function clampRequiredString(
  value: string | undefined | null,
  maxLen: number,
  fallback: string
): string {
  const raw = typeof value === 'string' && value.trim().length > 0 ? value : fallback;
  return raw.slice(0, maxLen);
}

function clampDateString(value: string | undefined | null): string {
  const raw = typeof value === 'string' ? value.trim() : '';
  return /^\d{4}-\d{2}-\d{2}$/.test(raw) ? raw : '';
}

function stripUndefined<T extends object>(obj: T): T {
  return Object.fromEntries(
    Object.entries(obj as Record<string, unknown>).filter(([, v]) => v !== undefined)
  ) as T;
}

async function ensureFreshVerifiedToken(): Promise<void> {
  const current = auth.currentUser;
  if (!current || current.isAnonymous) return;
  try {
    const tokenResult = await current.getIdTokenResult();
    if (tokenResult.claims.email_verified !== true) {
      await current.reload();
      await current.getIdToken(true);
    }
  } catch {
    await current.getIdToken(true).catch(() => undefined);
  }
}

function toIsoTimestamp(value: unknown, fallback: string): string {
  if (
    value &&
    typeof value === 'object' &&
    'toDate' in value &&
    typeof (value as { toDate: () => Date }).toDate === 'function'
  ) {
    return (value as { toDate: () => Date }).toDate().toISOString();
  }
  if (typeof value === 'string' && value.trim()) {
    return value;
  }
  return fallback;
}

interface FirestoreWorldMainDoc {
  worldId: string;
  ownerUid: string;
  coupleNames: string;
  partnerName: string;
  creatorName: string;
  relationshipStartDate: string;
  couplePasscode: string;
  introSettings: WorldData['introSettings'];
  finalSurprise: WorldData['finalSurprise'];
  themeSettings: WorldData['themeSettings'];
  updatedAt?: unknown;
}

interface FirestoreCatalogDoc {
  worldId: string;
  ownerUid: string;
  importantDates: WorldData['importantDates'];
  letters: WorldData['letters'];
  plans: WorldData['plans'];
  surpriseMessages: WorldData['surpriseMessages'];
  rouletteOptions: WorldData['rouletteOptions'];
  updatedAt?: unknown;
}

type FirestoreMemoryDoc = Omit<MemoryPhoto, 'id'> & {
  worldId: string;
  ownerUid: string;
  order: number;
  addedBy?: string;
  updatedAt?: unknown;
};

type FirestoreQuestionDoc = Omit<GameQuestion, 'id'> & {
  worldId: string;
  ownerUid: string;
  order: number;
  updatedAt?: unknown;
};

interface FirestoreCalendarDoc {
  worldId: string;
  ownerUid: string;
  lastUpdatedByUid: string;
  date: string;
  status: CalendarDayStatus;
  reason: string;
  createdByRole: CalendarAuthorRole;
  createdByName: string;
  permissionStatus: CalendarPermissionStatus;
  permissionNote: string;
  permissionBy: string;
  updatedAt?: unknown;
}

function assembleWorldData(
  mainDoc: FirestoreWorldMainDoc,
  catalogDoc: FirestoreCatalogDoc | null,
  memoriesDocs: Array<{ id: string; data: FirestoreMemoryDoc }>,
  questionsDocs: Array<{ id: string; data: FirestoreQuestionDoc }>,
  calendarDocs: Array<{ id: string; data: FirestoreCalendarDoc }>
): WorldData {
  const sortedMemories: MemoryPhoto[] = [...memoriesDocs]
    .sort((a, b) => (a.data.order ?? 0) - (b.data.order ?? 0))
    .map((entry) => ({
      id: entry.id,
      title: entry.data.title,
      date: entry.data.date,
      category: VALID_MEMORY_CATEGORIES.includes(entry.data.category)
        ? entry.data.category
        : 'Especial',
      description: entry.data.description,
      imageUrl: entry.data.imageUrl,
      addedBy: entry.data.addedBy ? entry.data.addedBy : undefined,
    }));

  const sortedQuestions: GameQuestion[] = [...questionsDocs]
    .sort((a, b) => (a.data.order ?? 0) - (b.data.order ?? 0))
    .map((entry) => ({
      id: entry.id,
      prompt: entry.data.prompt,
      options: Array.isArray(entry.data.options) ? entry.data.options : [],
      correctIndex: entry.data.correctIndex ?? 0,
      hint: entry.data.hint ?? '',
      revealedTitle: entry.data.revealedTitle ?? '',
      revealedMessage: entry.data.revealedMessage ?? '',
      revealedImage: entry.data.revealedImage || undefined,
    }));

  const sortedCalendar: CalendarEntry[] = [...calendarDocs]
    .filter((entry) => /^\d{4}-\d{2}-\d{2}$/.test(entry.data.date || entry.id))
    .map((entry): CalendarEntry => ({
      id: entry.id,
      date: entry.data.date || entry.id,
      status: entry.data.status === 'no-cita' ? 'no-cita' : 'cita',
      reason: entry.data.reason ?? '',
      createdByRole: entry.data.createdByRole === 'yo' ? 'yo' : 'ella',
      createdByName: entry.data.createdByName || 'Pareja',
      permissionStatus:
        entry.data.permissionStatus === 'autorizado' ||
        entry.data.permissionStatus === 'no-autorizado'
          ? entry.data.permissionStatus
          : 'pendiente',
      permissionNote: entry.data.permissionNote ?? '',
      permissionBy: entry.data.permissionBy ?? '',
      updatedAt: toIsoTimestamp(entry.data.updatedAt, DEFAULT_WORLD_DATA.updatedAt),
    }))
    .sort((a, b) => a.date.localeCompare(b.date));

  return {
    coupleNames: mainDoc.coupleNames || DEFAULT_WORLD_DATA.coupleNames,
    partnerName: mainDoc.partnerName || DEFAULT_WORLD_DATA.partnerName,
    creatorName: mainDoc.creatorName || DEFAULT_WORLD_DATA.creatorName,
    relationshipStartDate:
      mainDoc.relationshipStartDate || DEFAULT_WORLD_DATA.relationshipStartDate,
    couplePasscode: mainDoc.couplePasscode ?? '',
    introSettings: {
      ...DEFAULT_WORLD_DATA.introSettings,
      ...(mainDoc.introSettings ?? {}),
    },
    finalSurprise: {
      ...DEFAULT_WORLD_DATA.finalSurprise,
      ...(mainDoc.finalSurprise ?? {}),
    },
    themeSettings: {
      ...DEFAULT_WORLD_DATA.themeSettings,
      ...(mainDoc.themeSettings ?? {}),
    },
    questions:
      sortedQuestions.length > 0 ? sortedQuestions : structuredClone(DEFAULT_WORLD_DATA.questions),
    memories: sortedMemories,
    importantDates: catalogDoc?.importantDates ?? structuredClone(DEFAULT_WORLD_DATA.importantDates),
    letters: catalogDoc?.letters ?? structuredClone(DEFAULT_WORLD_DATA.letters),
    plans: catalogDoc?.plans ?? structuredClone(DEFAULT_WORLD_DATA.plans),
    surpriseMessages:
      catalogDoc?.surpriseMessages ?? structuredClone(DEFAULT_WORLD_DATA.surpriseMessages),
    rouletteOptions:
      catalogDoc?.rouletteOptions ?? structuredClone(DEFAULT_WORLD_DATA.rouletteOptions),
    calendarEntries: sortedCalendar,
    updatedAt: toIsoTimestamp(mainDoc.updatedAt, DEFAULT_WORLD_DATA.updatedAt),
  };
}

export async function fetchWorldFromFirestore(): Promise<WorldData | null> {
  const mainRef = doc(db, 'worlds', WORLD_DOC_ID);
  let mainSnap;
  try {
    mainSnap = await getDoc(mainRef);
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, `worlds/${WORLD_DOC_ID}`);
  }

  if (!mainSnap.exists()) {
    return null;
  }

  const catalogRef = doc(db, 'worlds', WORLD_DOC_ID, 'sections', 'catalog');
  const memoriesQuery = query(
    collection(db, 'worlds', WORLD_DOC_ID, 'memories'),
    where('worldId', '==', WORLD_DOC_ID),
    limit(50)
  );
  const questionsQuery = query(
    collection(db, 'worlds', WORLD_DOC_ID, 'questions'),
    where('worldId', '==', WORLD_DOC_ID),
    limit(50)
  );
  const calendarQuery = query(
    collection(db, 'worlds', WORLD_DOC_ID, 'calendar'),
    where('worldId', '==', WORLD_DOC_ID),
    limit(120)
  );

  let catalogSnap;
  try {
    catalogSnap = await getDoc(catalogRef);
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, `worlds/${WORLD_DOC_ID}/sections/catalog`);
  }

  let memoriesSnap;
  try {
    memoriesSnap = await getDocs(memoriesQuery);
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, `worlds/${WORLD_DOC_ID}/memories`);
  }

  let questionsSnap;
  try {
    questionsSnap = await getDocs(questionsQuery);
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, `worlds/${WORLD_DOC_ID}/questions`);
  }

  let calendarSnap;
  try {
    calendarSnap = await getDocs(calendarQuery);
  } catch {
    calendarSnap = null;
  }

  return assembleWorldData(
    mainSnap.data() as FirestoreWorldMainDoc,
    catalogSnap.exists() ? (catalogSnap.data() as FirestoreCatalogDoc) : null,
    memoriesSnap.docs.map((d) => ({ id: d.id, data: d.data() as FirestoreMemoryDoc })),
    questionsSnap.docs.map((d) => ({ id: d.id, data: d.data() as FirestoreQuestionDoc })),
    calendarSnap ? calendarSnap.docs.map((d) => ({ id: d.id, data: d.data() as FirestoreCalendarDoc })) : []
  );
}

export function subscribeWorldFromFirestore(
  onWorldUpdate: (data: WorldData) => void
): () => void {
  let mainDoc: FirestoreWorldMainDoc | null = null;
  let catalogDoc: FirestoreCatalogDoc | null = null;
  let memoriesDocs: Array<{ id: string; data: FirestoreMemoryDoc }> = [];
  let questionsDocs: Array<{ id: string; data: FirestoreQuestionDoc }> = [];
  let calendarDocs: Array<{ id: string; data: FirestoreCalendarDoc }> = [];

  const emitIfReady = () => {
    if (!mainDoc) return;
    onWorldUpdate(assembleWorldData(mainDoc, catalogDoc, memoriesDocs, questionsDocs, calendarDocs));
  };

  const unsubMain = onSnapshot(
    doc(db, 'worlds', WORLD_DOC_ID),
    (snap) => {
      if (!snap.exists()) {
        mainDoc = null;
        return;
      }
      mainDoc = snap.data() as FirestoreWorldMainDoc;
      emitIfReady();
    },
    (error) => {
      handleFirestoreError(error, OperationType.GET, `worlds/${WORLD_DOC_ID}`);
    }
  );

  const unsubCatalog = onSnapshot(
    doc(db, 'worlds', WORLD_DOC_ID, 'sections', 'catalog'),
    (snap) => {
      catalogDoc = snap.exists() ? (snap.data() as FirestoreCatalogDoc) : null;
      emitIfReady();
    },
    (error) => {
      handleFirestoreError(error, OperationType.GET, `worlds/${WORLD_DOC_ID}/sections/catalog`);
    }
  );

  const memoriesQuery = query(
    collection(db, 'worlds', WORLD_DOC_ID, 'memories'),
    where('worldId', '==', WORLD_DOC_ID),
    limit(50)
  );
  const unsubMemories = onSnapshot(
    memoriesQuery,
    (snap) => {
      memoriesDocs = snap.docs.map((d) => ({
        id: d.id,
        data: d.data() as FirestoreMemoryDoc,
      }));
      emitIfReady();
    },
    (error) => {
      handleFirestoreError(error, OperationType.LIST, `worlds/${WORLD_DOC_ID}/memories`);
    }
  );

  const questionsQuery = query(
    collection(db, 'worlds', WORLD_DOC_ID, 'questions'),
    where('worldId', '==', WORLD_DOC_ID),
    limit(50)
  );
  const unsubQuestions = onSnapshot(
    questionsQuery,
    (snap) => {
      questionsDocs = snap.docs.map((d) => ({
        id: d.id,
        data: d.data() as FirestoreQuestionDoc,
      }));
      emitIfReady();
    },
    (error) => {
      handleFirestoreError(error, OperationType.LIST, `worlds/${WORLD_DOC_ID}/questions`);
    }
  );

  const calendarQuery = query(
    collection(db, 'worlds', WORLD_DOC_ID, 'calendar'),
    where('worldId', '==', WORLD_DOC_ID),
    limit(120)
  );
  const unsubCalendar = onSnapshot(
    calendarQuery,
    (snap) => {
      calendarDocs = snap.docs.map((d) => ({
        id: d.id,
        data: d.data() as FirestoreCalendarDoc,
      }));
      emitIfReady();
    },
    () => {
      // Si las reglas aún no se han desplegado en Firebase, mantener lista vacía sin romper el resto
      calendarDocs = [];
    }
  );

  return () => {
    unsubMain();
    unsubCatalog();
    unsubMemories();
    unsubQuestions();
    unsubCalendar();
  };
}

export interface PartnerSessionResult {
  ok: boolean;
  uid?: string;
  needsAnonymousSetup?: boolean;
  error?: string;
}

export async function ensurePartnerOrAdminSession(): Promise<PartnerSessionResult> {
  if (auth.currentUser) {
    return { ok: true, uid: auth.currentUser.uid };
  }
  try {
    const cred = await signInAnonymously(auth);
    return { ok: true, uid: cred.user.uid };
  } catch (error: unknown) {
    const code =
      error && typeof error === 'object' && 'code' in error
        ? String((error as { code?: string }).code)
        : '';
    if (code === 'auth/operation-not-allowed' || code === 'auth/admin-restricted-operation') {
      return {
        ok: false,
        needsAnonymousSetup: true,
        error:
          'Activa el proveedor "Anónimo" en Firebase Console → Authentication → Sign-in method para que ella pueda subir recuerdos y editar el calendario en la nube sin iniciar sesión.',
      };
    }
    return {
      ok: false,
      error: 'No se pudo iniciar la sincronización automática con la nube.',
    };
  }
}

export async function addMemoryToFirestore(
  memory: MemoryPhoto,
  uid: string,
  orderIndex: number
): Promise<void> {
  const mainRef = doc(db, 'worlds', WORLD_DOC_ID);
  const mainSnap = await getDoc(mainRef);
  if (!mainSnap.exists()) {
    throw new Error(
      'Falta guardar el mundo una primera vez desde "Acceso privado" con tu cuenta administradora para activar la nube.'
    );
  }

  const docId = sanitizeDocId(memory.id, 'mem', orderIndex);
  const category = VALID_MEMORY_CATEGORIES.includes(memory.category) ? memory.category : 'Especial';

  try {
    await setDoc(doc(db, 'worlds', WORLD_DOC_ID, 'memories', docId), {
      worldId: WORLD_DOC_ID,
      ownerUid: uid,
      order: Math.max(0, Math.min(100000, Math.round(orderIndex))),
      title: clampRequiredString(memory.title, 140, 'Recuerdo'),
      date: clampString(memory.date, 40, ''),
      category,
      description: clampString(memory.description, 1200, ''),
      imageUrl: clampString(memory.imageUrl, 450000, ''),
      addedBy: clampString(memory.addedBy, 80, ''),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, `worlds/${WORLD_DOC_ID}/memories/${docId}`);
  }
}

export async function upsertCalendarEntryInFirestore(
  entry: CalendarEntry,
  uid: string
): Promise<void> {
  const dateId = clampDateString(entry.date);
  if (!dateId) {
    throw new Error('Fecha inválida para el calendario.');
  }

  const mainSnap = await getDoc(doc(db, 'worlds', WORLD_DOC_ID));
  if (!mainSnap.exists()) {
    throw new Error(
      'Falta guardar el mundo una primera vez desde "Acceso privado" con tu cuenta administradora para activar la nube.'
    );
  }

  const entryRef = doc(db, 'worlds', WORLD_DOC_ID, 'calendar', dateId);
  const existingSnap = await getDoc(entryRef);

  const normalizedStatus: CalendarDayStatus = entry.status === 'no-cita' ? 'no-cita' : 'cita';
  const normalizedRole: CalendarAuthorRole = entry.createdByRole === 'yo' ? 'yo' : 'ella';
  const normalizedPerm: CalendarPermissionStatus =
    entry.permissionStatus === 'autorizado' || entry.permissionStatus === 'no-autorizado'
      ? entry.permissionStatus
      : 'pendiente';

  try {
    if (!existingSnap.exists()) {
      await setDoc(entryRef, {
        worldId: WORLD_DOC_ID,
        ownerUid: uid,
        lastUpdatedByUid: uid,
        date: dateId,
        status: normalizedStatus,
        reason: clampString(entry.reason, 800, ''),
        createdByRole: normalizedRole,
        createdByName: clampRequiredString(entry.createdByName, 80, 'Pareja'),
        permissionStatus: normalizedPerm,
        permissionNote: clampString(entry.permissionNote, 400, ''),
        permissionBy: clampString(entry.permissionBy, 80, ''),
        updatedAt: serverTimestamp(),
      });
    } else {
      await updateDoc(entryRef, {
        status: normalizedStatus,
        reason: clampString(entry.reason, 800, ''),
        createdByRole: normalizedRole,
        createdByName: clampRequiredString(entry.createdByName, 80, 'Pareja'),
        permissionStatus: normalizedPerm,
        permissionNote: clampString(entry.permissionNote, 400, ''),
        permissionBy: clampString(entry.permissionBy, 80, ''),
        lastUpdatedByUid: uid,
        updatedAt: serverTimestamp(),
      });
    }
  } catch (error) {
    handleFirestoreError(
      error,
      existingSnap.exists() ? OperationType.UPDATE : OperationType.CREATE,
      `worlds/${WORLD_DOC_ID}/calendar/${dateId}`
    );
  }
}

export async function deleteCalendarEntryInFirestore(dateId: string): Promise<void> {
  const cleanDate = clampDateString(dateId);
  if (!cleanDate) return;
  try {
    await deleteDoc(doc(db, 'worlds', WORLD_DOC_ID, 'calendar', cleanDate));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, `worlds/${WORLD_DOC_ID}/calendar/${cleanDate}`);
  }
}

export async function saveWorldToFirestore(data: WorldData, ownerUid: string): Promise<void> {
  await ensureFreshVerifiedToken();

  const mainPayload = {
    worldId: WORLD_DOC_ID,
    ownerUid,
    coupleNames: clampRequiredString(data.coupleNames, 120, 'Nosotros'),
    partnerName: clampRequiredString(data.partnerName, 80, 'Mi amor'),
    creatorName: clampRequiredString(data.creatorName, 80, 'Yo'),
    relationshipStartDate: clampDateString(data.relationshipStartDate),
    couplePasscode: clampString(data.couplePasscode, 60, ''),
    introSettings: {
      eyebrow: clampString(data.introSettings.eyebrow, 120, ''),
      title: clampRequiredString(data.introSettings.title, 200, 'Nuestro Pequeño Mundo'),
      subtitle: clampString(data.introSettings.subtitle, 500, ''),
      mysteryQuote: clampString(data.introSettings.mysteryQuote, 400, ''),
      buttonLabel: clampRequiredString(data.introSettings.buttonLabel, 80, 'Entrar'),
      heroImageUrl: clampString(data.introSettings.heroImageUrl, 350000, ''),
    },
    finalSurprise: {
      title: clampRequiredString(data.finalSurprise.title, 200, 'Sorpresa'),
      subtitle: clampString(data.finalSurprise.subtitle, 300, ''),
      message: clampString(data.finalSurprise.message, 2000, ''),
      imageUrl: clampString(data.finalSurprise.imageUrl, 350000, ''),
    },
    themeSettings: {
      activeThemeId: clampRequiredString(data.themeSettings.activeThemeId, 40, 'christmas'),
      animationsEnabled: Boolean(data.themeSettings.animationsEnabled),
      animationIntensity: data.themeSettings.animationIntensity === 'suave' ? 'suave' : 'normal',
      snowDensity: Math.min(120, Math.max(10, Math.round(Number(data.themeSettings.snowDensity) || 55))),
    },
    updatedAt: serverTimestamp(),
  };

  try {
    await setDoc(doc(db, 'worlds', WORLD_DOC_ID), mainPayload);
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `worlds/${WORLD_DOC_ID}`);
  }

  const memoriesCol = collection(db, 'worlds', WORLD_DOC_ID, 'memories');
  const questionsCol = collection(db, 'worlds', WORLD_DOC_ID, 'questions');

  let existingMemoriesSnap;
  try {
    existingMemoriesSnap = await getDocs(
      query(memoriesCol, where('worldId', '==', WORLD_DOC_ID), limit(50))
    );
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, `worlds/${WORLD_DOC_ID}/memories`);
  }

  let existingQuestionsSnap;
  try {
    existingQuestionsSnap = await getDocs(
      query(questionsCol, where('worldId', '==', WORLD_DOC_ID), limit(50))
    );
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, `worlds/${WORLD_DOC_ID}/questions`);
  }

  const batch = writeBatch(db);

  const catalogPayload = {
    worldId: WORLD_DOC_ID,
    ownerUid,
    importantDates: data.importantDates.slice(0, 40).map(stripUndefined),
    letters: data.letters.slice(0, 40).map(stripUndefined),
    plans: data.plans.slice(0, 50).map(stripUndefined),
    surpriseMessages: data.surpriseMessages.slice(0, 40).map(stripUndefined),
    rouletteOptions: data.rouletteOptions.slice(0, 30).map(stripUndefined),
    updatedAt: serverTimestamp(),
  };
  batch.set(doc(db, 'worlds', WORLD_DOC_ID, 'sections', 'catalog'), catalogPayload);

  const nextMemoryIds = new Set<string>();
  data.memories.slice(0, 50).forEach((mem, idx) => {
    const docId = sanitizeDocId(mem.id, 'mem', idx);
    nextMemoryIds.add(docId);
    const category = VALID_MEMORY_CATEGORIES.includes(mem.category) ? mem.category : 'Especial';
    batch.set(doc(db, 'worlds', WORLD_DOC_ID, 'memories', docId), {
      worldId: WORLD_DOC_ID,
      ownerUid,
      order: idx,
      title: clampRequiredString(mem.title, 140, 'Recuerdo'),
      date: clampString(mem.date, 40, ''),
      category,
      description: clampString(mem.description, 1200, ''),
      imageUrl: clampString(mem.imageUrl, 450000, ''),
      addedBy: clampString(mem.addedBy, 80, ''),
      updatedAt: serverTimestamp(),
    });
  });

  existingMemoriesSnap.docs.forEach((existingDoc) => {
    if (!nextMemoryIds.has(existingDoc.id)) {
      batch.delete(existingDoc.ref);
    }
  });

  const nextQuestionIds = new Set<string>();
  data.questions.slice(0, 50).forEach((q, idx) => {
    const docId = sanitizeDocId(q.id, 'q', idx);
    nextQuestionIds.add(docId);
    const cleanOptions = (Array.isArray(q.options) ? q.options : ['Opción A', 'Opción B'])
      .slice(0, 6)
      .map((opt) => clampRequiredString(opt, 160, 'Opción'));
    while (cleanOptions.length < 2) {
      cleanOptions.push('Opción');
    }
    const safeCorrectIndex = Math.min(
      cleanOptions.length - 1,
      Math.max(0, Math.round(Number(q.correctIndex) || 0))
    );
    batch.set(doc(db, 'worlds', WORLD_DOC_ID, 'questions', docId), {
      worldId: WORLD_DOC_ID,
      ownerUid,
      order: idx,
      prompt: clampRequiredString(q.prompt, 400, 'Pregunta'),
      options: cleanOptions,
      correctIndex: safeCorrectIndex,
      hint: clampString(q.hint, 400, ''),
      revealedTitle: clampString(q.revealedTitle, 180, ''),
      revealedMessage: clampString(q.revealedMessage, 1200, ''),
      revealedImage: clampString(q.revealedImage, 450000, ''),
      updatedAt: serverTimestamp(),
    });
  });

  existingQuestionsSnap.docs.forEach((existingDoc) => {
    if (!nextQuestionIds.has(existingDoc.id)) {
      batch.delete(existingDoc.ref);
    }
  });

  try {
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `worlds/${WORLD_DOC_ID}/sections/catalog`);
  }
}

export async function updatePlansInFirestore(
  plans: CouplePlan[],
  ownerUid: string
): Promise<void> {
  await ensureFreshVerifiedToken();
  const catalogRef = doc(db, 'worlds', WORLD_DOC_ID, 'sections', 'catalog');
  try {
    await updateDoc(catalogRef, {
      ownerUid,
      plans: plans.slice(0, 50).map(stripUndefined),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `worlds/${WORLD_DOC_ID}/sections/catalog`);
  }
}

export async function isAuthorizedAdminUser(user: User | null): Promise<boolean> {
  if (!user || user.isAnonymous || !user.emailVerified) return false;
  if (user.email === ALLOWED_ADMIN_EMAIL) return true;
  try {
    const adminSnap = await getDoc(doc(db, 'admins', user.uid));
    return adminSnap.exists();
  } catch {
    return false;
  }
}

export interface AdminSignInResult {
  ok: boolean;
  user?: User;
  error?: string;
  needsEmailVerification?: boolean;
  needsProviderSetup?: boolean;
}

export async function signInAdminWithEmailPassword(
  email: string,
  password: string
): Promise<AdminSignInResult> {
  const normalizedEmail = email.trim();
  if (!normalizedEmail || !password) {
    return {
      ok: false,
      error: 'Ingresa tu usuario (correo) y contraseña.',
    };
  }

  try {
    const cred = await signInWithEmailAndPassword(auth, normalizedEmail, password);
    if (!cred.user.emailVerified) {
      await sendEmailVerification(cred.user).catch(() => undefined);
      return {
        ok: false,
        user: cred.user,
        needsEmailVerification: true,
        error:
          'Solo esta primera vez, confirma tu correo: te enviamos un enlace de verificación. Ábrelo y luego pulsa "Ya verifiqué mi correo".',
      };
    }

    await ensureFreshVerifiedToken();

    const allowed = await isAuthorizedAdminUser(cred.user);
    if (!allowed) {
      await signOut(auth);
      return {
        ok: false,
        error: `La cuenta ${cred.user.email || ''} no tiene permiso de administrador en las reglas de seguridad. Usa ${ALLOWED_ADMIN_EMAIL} o agrega su UID a la colección admins.`,
      };
    }
    return { ok: true, user: cred.user };
  } catch (error: unknown) {
    const code =
      error && typeof error === 'object' && 'code' in error
        ? String((error as { code?: string }).code)
        : '';

    if (code === 'auth/operation-not-allowed' || code === 'auth/admin-restricted-operation') {
      return {
        ok: false,
        needsProviderSetup: true,
        error:
          'Falta activar el acceso con "Correo electrónico/contraseña" en Firebase Console → Authentication → Sign-in method.',
      };
    }
    if (
      code === 'auth/invalid-credential' ||
      code === 'auth/wrong-password' ||
      code === 'auth/user-not-found'
    ) {
      return {
        ok: false,
        error: 'Usuario o contraseña incorrectos.',
      };
    }
    if (code === 'auth/invalid-email') {
      return {
        ok: false,
        error: 'El usuario debe tener formato de correo electrónico (por ejemplo, tu-correo@ejemplo.com).',
      };
    }
    if (code === 'auth/too-many-requests') {
      return {
        ok: false,
        error: 'Demasiados intentos seguidos. Espera un momento antes de volver a intentar.',
      };
    }
    return {
      ok: false,
      error: 'No se pudo iniciar sesión en este momento. Revisa tu conexión e intenta de nuevo.',
    };
  }
}

export async function refreshAdminVerification(): Promise<AdminSignInResult> {
  const current = auth.currentUser;
  if (!current) {
    return { ok: false, error: 'Vuelve a ingresar tu usuario y contraseña.' };
  }
  try {
    await current.reload();
    const refreshed = auth.currentUser;
    if (!refreshed || !refreshed.emailVerified) {
      return {
        ok: false,
        needsEmailVerification: true,
        error: 'Todavía aparece sin confirmar. Abre el enlace en tu correo (revisa Spam) y vuelve a pulsar este botón.',
      };
    }
    await refreshed.getIdToken(true);
    const allowed = await isAuthorizedAdminUser(refreshed);
    if (!allowed) {
      await signOut(auth);
      return {
        ok: false,
        error: `La cuenta ${refreshed.email || ''} no está autorizada como administradora.`,
      };
    }
    return { ok: true, user: refreshed };
  } catch {
    return { ok: false, error: 'No se pudo comprobar la verificación. Intenta nuevamente.' };
  }
}

export async function resendAdminVerificationEmail(): Promise<{ ok: boolean; error?: string }> {
  const current = auth.currentUser;
  if (!current) {
    return { ok: false, error: 'Inicia sesión primero para reenviar el enlace.' };
  }
  try {
    await sendEmailVerification(current);
    return { ok: true };
  } catch {
    return {
      ok: false,
      error: 'Espera unos segundos antes de volver a solicitar el correo de verificación.',
    };
  }
}

export async function signOutAdmin(): Promise<void> {
  await signOut(auth);
}

export function subscribeAdminAuth(callback: (user: User | null) => void): () => void {
  return onAuthStateChanged(auth, callback);
}
