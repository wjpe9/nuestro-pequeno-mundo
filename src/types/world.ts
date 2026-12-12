export type AnimationIntensity = 'suave' | 'normal';

export type ThemeId = 'christmas' | (string & {});

export interface ThemeTokens {
  background: string;
  onBackground: string;
  onBackgroundMuted: string;
  surface: string;
  surfaceMuted: string;
  border: string;
  text: string;
  textMuted: string;
  primary: string;
  primaryHover: string;
  primaryContrast: string;
  accent: string;
  gold: string;
}

export interface ThemeDefinition {
  id: ThemeId;
  name: string;
  seasonLabel: string;
  description: string;
  ambientEffect: 'snow' | 'none';
  ornamentStyle: 'winter-botanical' | 'minimal';
  tokens: ThemeTokens;
  introBannerText: string;
  footerSignature: string;
  available: boolean;
}

export interface ThemeSettings {
  activeThemeId: ThemeId;
  animationsEnabled: boolean;
  animationIntensity: AnimationIntensity;
  snowDensity: number;
}

export interface IntroSettings {
  eyebrow: string;
  title: string;
  subtitle: string;
  mysteryQuote: string;
  buttonLabel: string;
  heroImageUrl: string;
}

export interface FinalSurprise {
  title: string;
  subtitle: string;
  message: string;
  imageUrl: string;
}

export interface GameQuestion {
  id: string;
  prompt: string;
  options: string[];
  correctIndex: number;
  hint: string;
  revealedTitle: string;
  revealedMessage: string;
  revealedImage?: string;
}

export type MemoryCategory = 'Invierno' | 'Viajes' | 'Cotidiano' | 'Especial';

export interface MemoryPhoto {
  id: string;
  title: string;
  date: string;
  category: MemoryCategory;
  description: string;
  imageUrl: string;
  addedBy?: string;
}

export type ImportantDateCategory = 'aniversario' | 'cumpleanos' | 'especial' | 'hito';

export interface ImportantDate {
  id: string;
  title: string;
  date: string; // YYYY-MM-DD
  category: ImportantDateCategory;
  recurring: boolean;
  note: string;
}

export interface LoveLetter {
  id: string;
  title: string;
  sender: string;
  occasion: string;
  preview: string;
  body: string;
  writtenDate: string; // YYYY-MM-DD
  isLocked: boolean;
  unlockDate?: string; // YYYY-MM-DD
  lockHint?: string;
}

export type PlanCategory = 'lugar' | 'actividad' | 'experiencia';

export interface CouplePlan {
  id: string;
  title: string;
  category: PlanCategory;
  note: string;
  completed: boolean;
  completedAt?: string;
}

export interface SurpriseMessage {
  id: string;
  title: string;
  occasionLabel: string;
  message: string;
}

export interface DateRouletteOption {
  id: string;
  title: string;
  description: string;
  duration: string;
  category: string;
  active: boolean;
}

export type CalendarDayStatus = 'cita' | 'no-cita';

export type CalendarAuthorRole = 'yo' | 'ella';

export type CalendarPermissionStatus = 'pendiente' | 'autorizado' | 'no-autorizado';

export interface CalendarEntry {
  id: string; // YYYY-MM-DD
  date: string; // YYYY-MM-DD
  status: CalendarDayStatus;
  reason: string;
  createdByRole: CalendarAuthorRole;
  createdByName: string;
  permissionStatus: CalendarPermissionStatus;
  permissionNote: string;
  permissionBy: string;
  updatedAt: string;
}

export interface WorldData {
  coupleNames: string;
  partnerName: string;
  creatorName: string;
  relationshipStartDate: string; // YYYY-MM-DD
  couplePasscode: string; // Empty string disables passcode gate
  introSettings: IntroSettings;
  finalSurprise: FinalSurprise;
  themeSettings: ThemeSettings;
  questions: GameQuestion[];
  memories: MemoryPhoto[];
  importantDates: ImportantDate[];
  letters: LoveLetter[];
  plans: CouplePlan[];
  surpriseMessages: SurpriseMessage[];
  rouletteOptions: DateRouletteOption[];
  calendarEntries: CalendarEntry[];
  updatedAt: string;
}

export type AppSection = 'intro' | 'story' | 'space' | 'surprises' | 'admin';
