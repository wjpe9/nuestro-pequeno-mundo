import type { ThemeDefinition, ThemeId, ThemeSettings } from '../types/world';

export const CHRISTMAS_THEME: ThemeDefinition = {
  id: 'christmas',
  name: 'Navidad Luminosa',
  seasonLabel: 'Temporada Navideña',
  description:
    'Fondo rojo navideño profundo combinado con pergamino cálido sobrio, verde pino, dorado champán y nieve animada.',
  ambientEffect: 'snow',
  ornamentStyle: 'winter-botanical',
  tokens: {
    background: '#7E1422',
    onBackground: '#F7ECD8',
    onBackgroundMuted: '#E6CFB7',
    surface: '#EADAC2',
    surfaceMuted: '#DEC8A8',
    border: '#C7A678',
    text: '#19271F',
    textMuted: '#4E5A52',
    primary: '#144230',
    primaryHover: '#0F3224',
    primaryContrast: '#F8EFE0',
    accent: '#8C1B2B',
    gold: '#B5852E',
  },
  introBannerText: 'Edición Navideña · Diciembre',
  footerSignature: 'Hecho con cariño para nuestro pequeño mundo',
  available: true,
};

/**
 * Registro extensible de temáticas.
 * Para agregar San Valentín, Carnavales, Cumpleaños o Aniversario en el futuro,
 * basta con añadir una nueva entrada aquí sin modificar los datos de la pareja.
 */
export const THEME_REGISTRY: Record<string, ThemeDefinition> = {
  christmas: CHRISTMAS_THEME,
};

export interface PlannedSeasonIdea {
  id: string;
  name: string;
  description: string;
}

export const FUTURE_THEME_ROADMAP: PlannedSeasonIdea[] = [
  {
    id: 'valentine',
    name: 'San Valentín',
    description: 'Pétalos suaves, tonos rosados cálidos y detalles románticos.',
  },
  {
    id: 'carnival',
    name: 'Carnavales',
    description: 'Confeti ligero, colores vivos y animaciones festivas.',
  },
  {
    id: 'birthday',
    name: 'Cumpleaños',
    description: 'Celebración especial, tarjetas festivas y mensajes de deseo.',
  },
  {
    id: 'anniversary',
    name: 'Aniversario',
    description: 'Edición conmemorativa dorada para nuestra fecha especial.',
  },
];

export function resolveActiveTheme(themeId: ThemeId | undefined): ThemeDefinition {
  if (themeId && THEME_REGISTRY[themeId] && THEME_REGISTRY[themeId].available) {
    return THEME_REGISTRY[themeId];
  }
  return CHRISTMAS_THEME;
}

export function applyThemeCssVariables(
  theme: ThemeDefinition,
  target?: HTMLElement | null
): void {
  if (!target) return;
  const { tokens } = theme;
  target.style.setProperty('--theme-bg', tokens.background);
  target.style.setProperty('--theme-on-bg', tokens.onBackground);
  target.style.setProperty('--theme-on-bg-muted', tokens.onBackgroundMuted);
  target.style.setProperty('--theme-surface', tokens.surface);
  target.style.setProperty('--theme-surface-muted', tokens.surfaceMuted);
  target.style.setProperty('--theme-border', tokens.border);
  target.style.setProperty('--theme-text', tokens.text);
  target.style.setProperty('--theme-text-muted', tokens.textMuted);
  target.style.setProperty('--theme-primary', tokens.primary);
  target.style.setProperty('--theme-primary-hover', tokens.primaryHover);
  target.style.setProperty('--theme-primary-contrast', tokens.primaryContrast);
  target.style.setProperty('--theme-accent', tokens.accent);
  target.style.setProperty('--theme-gold', tokens.gold);
}

export function getSnowParticleCount(settings: ThemeSettings): number {
  if (!settings.animationsEnabled) return 0;
  const base = Math.max(12, Math.min(80, settings.snowDensity));
  return settings.animationIntensity === 'suave' ? Math.round(base * 0.55) : base;
}
