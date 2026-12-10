import { useEffect, useRef, useState } from 'react';
import type { ChangeEvent, FormEvent } from 'react';
import type { User } from 'firebase/auth';
import {
  ArrowLeft,
  Cloud,
  Download,
  Lock,
  LogOut,
  Plus,
  RotateCcw,
  Save,
  Trash2,
  Upload,
} from 'lucide-react';
import { DEFAULT_WORLD_DATA } from '../data/defaultSeed';
import {
  isAuthorizedAdminUser,
  refreshAdminVerification,
  resendAdminVerificationEmail,
  signInAdminWithEmailPassword,
  signOutAdmin,
  subscribeAdminAuth,
} from '../services/firebaseWorldService';
import type { StorageBackendMode } from '../services/worldStore';
import {
  authenticateAdmin,
  clearAdminToken,
  parseImportedWorldJson,
  resetLocalOverrides,
  saveWorldData,
} from '../services/worldStore';
import { FUTURE_THEME_ROADMAP, THEME_REGISTRY } from '../themes/themeRegistry';
import { ResilientImage } from './ResilientImage';
import { HollySprigIcon } from './WinterOrnaments';
import type {
  CouplePlan,
  DateRouletteOption,
  GameQuestion,
  ImportantDate,
  ImportantDateCategory,
  LoveLetter,
  MemoryCategory,
  MemoryPhoto,
  PlanCategory,
  SurpriseMessage,
  WorldData,
} from '../types/world';

interface AdminPanelProps {
  world: WorldData;
  storageMode: StorageBackendMode;
  initialToken: string | null;
  onUpdateWorld: (next: WorldData) => void;
  onExitAdmin: () => void;
}

type AdminTab =
  | 'general'
  | 'recuerdos'
  | 'fechas'
  | 'cartas'
  | 'juego'
  | 'planes'
  | 'sorpresas';

function makeId(prefix: string): string {
  return `${prefix}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`;
}

async function compressImageFile(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('No se pudo leer la imagen.'));
    reader.onload = () => {
      const img = new Image();
      img.onerror = () => reject(new Error('Formato de imagen no válido.'));
      img.onload = () => {
        const maxSide = 780;
        const scale = Math.min(1, maxSide / Math.max(img.width, img.height));
        const canvas = document.createElement('canvas');
        canvas.width = Math.max(1, Math.round(img.width * scale));
        canvas.height = Math.max(1, Math.round(img.height * scale));
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          reject(new Error('No se pudo procesar la imagen.'));
          return;
        }
        ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
        let quality = 0.74;
        let dataUrl = canvas.toDataURL('image/jpeg', quality);
        while (dataUrl.length > 300000 && quality > 0.35) {
          quality -= 0.1;
          dataUrl = canvas.toDataURL('image/jpeg', quality);
        }
        if (dataUrl.length > 320000) {
          const smallCanvas = document.createElement('canvas');
          smallCanvas.width = Math.max(1, Math.round(canvas.width * 0.7));
          smallCanvas.height = Math.max(1, Math.round(canvas.height * 0.7));
          const smallCtx = smallCanvas.getContext('2d');
          if (smallCtx) {
            smallCtx.drawImage(canvas, 0, 0, smallCanvas.width, smallCanvas.height);
            dataUrl = smallCanvas.toDataURL('image/jpeg', 0.65);
          }
        }
        resolve(dataUrl);
      };
      img.src = String(reader.result);
    };
    reader.readAsDataURL(file);
  });
}

export function AdminPanel({
  world,
  storageMode,
  initialToken,
  onUpdateWorld,
  onExitAdmin,
}: AdminPanelProps) {
  const [token, setToken] = useState<string | null>(initialToken);
  const [cloudUser, setCloudUser] = useState<User | null>(null);
  const [showLocalPassword, setShowLocalPassword] = useState(false);
  const [emailInput, setEmailInput] = useState('');
  const [cloudPasswordInput, setCloudPasswordInput] = useState('');
  const [passwordInput, setPasswordInput] = useState('');
  const [authError, setAuthError] = useState('');
  const [authNotice, setAuthNotice] = useState('');
  const [needsEmailVerification, setNeedsEmailVerification] = useState(false);
  const [needsProviderSetup, setNeedsProviderSetup] = useState(false);
  const [authBusy, setAuthBusy] = useState(false);

  const [draft, setDraft] = useState<WorldData>(() => structuredClone(world));
  const lastWorldUpdatedAtRef = useRef<string>(world.updatedAt);
  const [activeTab, setActiveTab] = useState<AdminTab>('general');
  const [saving, setSaving] = useState(false);
  const [statusMessage, setStatusMessage] = useState<{ type: 'ok' | 'err'; text: string } | null>(
    null
  );
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    const unsubscribe = subscribeAdminAuth(async (user) => {
      if (user && (await isAuthorizedAdminUser(user))) {
        setCloudUser(user);
        setAuthError('');
        setNeedsEmailVerification(false);
        setNeedsProviderSetup(false);
      } else {
        setCloudUser(null);
      }
    });
    return unsubscribe;
  }, []);

  useEffect(() => {
    if (world.updatedAt !== lastWorldUpdatedAtRef.current) {
      lastWorldUpdatedAtRef.current = world.updatedAt;
      setDraft(structuredClone(world));
    }
  }, [world]);

  const isAuthenticated = Boolean(cloudUser || token);

  const handleCloudCredentialsLogin = async (e: FormEvent) => {
    e.preventDefault();
    setAuthBusy(true);
    setAuthError('');
    setAuthNotice('');
    setNeedsProviderSetup(false);
    setNeedsEmailVerification(false);

    const result = await signInAdminWithEmailPassword(emailInput, cloudPasswordInput);
    setAuthBusy(false);

    if (result.ok && result.user) {
      setCloudUser(result.user);
      setCloudPasswordInput('');
      setDraft(structuredClone(world));
      lastWorldUpdatedAtRef.current = world.updatedAt;
    } else {
      setAuthError(result.error || 'No se pudo iniciar sesión.');
      if (result.needsEmailVerification) {
        setNeedsEmailVerification(true);
      }
      if (result.needsProviderSetup) {
        setNeedsProviderSetup(true);
      }
    }
  };

  const handleCheckVerification = async () => {
    setAuthBusy(true);
    setAuthError('');
    setAuthNotice('');
    const result = await refreshAdminVerification();
    setAuthBusy(false);
    if (result.ok && result.user) {
      setCloudUser(result.user);
      setNeedsEmailVerification(false);
      setCloudPasswordInput('');
      setDraft(structuredClone(world));
      lastWorldUpdatedAtRef.current = world.updatedAt;
    } else {
      setAuthError(result.error || 'Aún falta confirmar el correo.');
    }
  };

  const handleResendVerification = async () => {
    setAuthBusy(true);
    setAuthError('');
    setAuthNotice('');
    const res = await resendAdminVerificationEmail();
    setAuthBusy(false);
    if (res.ok) {
      setAuthNotice('Enlace reenviado. Revisa tu bandeja de entrada o carpeta de Spam.');
    } else {
      setAuthError(res.error || 'No se pudo reenviar el enlace.');
    }
  };

  const handleResetPendingAuth = async () => {
    await signOutAdmin().catch(() => undefined);
    setNeedsEmailVerification(false);
    setNeedsProviderSetup(false);
    setAuthError('');
    setAuthNotice('');
  };

  const handleLogin = async (e: FormEvent) => {
    e.preventDefault();
    if (!passwordInput.trim()) {
      setAuthError('Ingresa la contraseña de administrador.');
      return;
    }
    setAuthBusy(true);
    setAuthError('');
    const result = await authenticateAdmin(passwordInput, storageMode);
    setAuthBusy(false);
    if (result.ok && result.token) {
      setToken(result.token);
      setPasswordInput('');
      setDraft(structuredClone(world));
      lastWorldUpdatedAtRef.current = world.updatedAt;
    } else {
      setAuthError(result.error || 'No se pudo iniciar sesión.');
    }
  };

  const handleLogout = async () => {
    clearAdminToken();
    setToken(null);
    await signOutAdmin().catch(() => undefined);
    setCloudUser(null);
  };

  const handleSaveAll = async () => {
    setSaving(true);
    setStatusMessage(null);
    const result = await saveWorldData(draft, storageMode, token);
    setSaving(false);
    if (result.ok) {
      onUpdateWorld(draft);
      setStatusMessage({
        type: 'ok',
        text:
          result.savedMode === 'firebase'
            ? 'Cambios guardados en la nube. Ya se reflejan en tu celular, tu PC y para todos.'
            : result.savedMode === 'server'
              ? 'Cambios guardados en el servidor correctamente.'
              : 'Cambios guardados solo en este navegador. Inicia sesión arriba con tu usuario y contraseña para sincronizar entre dispositivos.',
      });
    } else {
      setStatusMessage({
        type: 'err',
        text: result.error || 'Ocurrió un error al guardar.',
      });
    }
  };

  const handleExportJson = () => {
    const blob = new Blob([JSON.stringify(draft, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'world-data.json';
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleImportJson = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const text = await file.text();
      const parsed = parseImportedWorldJson(text);
      if (!parsed) {
        setStatusMessage({ type: 'err', text: 'El archivo JSON no tiene un formato válido.' });
        return;
      }
      setDraft(parsed);
      setStatusMessage({
        type: 'ok',
        text: 'Datos importados al borrador. Pulsa "Guardar cambios" para aplicarlos.',
      });
    } catch {
      setStatusMessage({ type: 'err', text: 'No se pudo leer el archivo seleccionado.' });
    } finally {
      e.target.value = '';
    }
  };

  const handleRestoreDefaults = () => {
    resetLocalOverrides();
    setDraft(structuredClone(DEFAULT_WORLD_DATA));
    setStatusMessage({
      type: 'ok',
      text: 'Se cargaron los valores iniciales en el borrador. Pulsa "Guardar cambios" para confirmar.',
    });
  };

  if (!isAuthenticated) {
    return (
      <div className="relative z-20 min-h-screen flex items-center justify-center px-4 py-12">
        <div className="w-full max-w-md rounded-2xl border border-[var(--theme-border)] bg-[var(--theme-surface)] text-[var(--theme-text)] p-6 sm:p-8 space-y-6 shadow-xl">
          <div className="space-y-2">
            <button
              type="button"
              onClick={onExitAdmin}
              className="min-h-[36px] inline-flex items-center gap-1.5 text-xs font-medium text-[var(--theme-text-muted)] hover:text-[var(--theme-text)] cursor-pointer"
            >
              <ArrowLeft className="w-4 h-4" aria-hidden="true" />
              <span>Volver a la experiencia</span>
            </button>
            <div className="flex items-center gap-2 text-xs font-medium text-[var(--theme-primary)] pt-2">
              <Lock className="w-4 h-4" aria-hidden="true" />
              <span>Área restringida</span>
              <HollySprigIcon className="w-5 h-3.5 ml-auto shrink-0" />
            </div>
            <h1 className="font-display text-2xl font-semibold text-[var(--theme-text)]">
              Panel privado de administración
            </h1>
            <p className="text-sm text-[var(--theme-text-muted)]">
              Ingresa con tu usuario y contraseña para editar y sincronizar cambios entre tu celular y tu PC al instante.
            </p>
          </div>

          {needsEmailVerification ? (
            <div className="space-y-4">
              <div className="rounded-xl border border-[var(--theme-border)] bg-[#DFCCB0] p-4 text-xs text-[var(--theme-text)] space-y-2">
                <p className="font-semibold">Confirmación única de correo</p>
                <p>
                  {authError ||
                    'Te enviamos un enlace a tu correo. Ábrelo (revisa también Spam) y luego presiona el botón de abajo.'}
                </p>
                {authNotice ? (
                  <p className="text-[var(--theme-primary)] font-medium">{authNotice}</p>
                ) : null}
              </div>

              <button
                type="button"
                onClick={handleCheckVerification}
                disabled={authBusy}
                className="w-full min-h-[46px] px-5 py-2.5 rounded-xl bg-[var(--theme-primary)] hover:bg-[var(--theme-primary-hover)] text-[var(--theme-primary-contrast)] text-sm font-medium transition-colors cursor-pointer"
              >
                {authBusy ? 'Comprobando...' : 'Ya verifiqué mi correo'}
              </button>

              <div className="flex items-center justify-between text-xs">
                <button
                  type="button"
                  onClick={handleResendVerification}
                  disabled={authBusy}
                  className="text-[var(--theme-primary)] hover:underline cursor-pointer"
                >
                  Reenviar correo
                </button>
                <button
                  type="button"
                  onClick={handleResetPendingAuth}
                  className="text-[var(--theme-text-muted)] hover:text-[var(--theme-text)] cursor-pointer"
                >
                  Usar otro usuario
                </button>
              </div>
            </div>
          ) : (
            <form onSubmit={handleCloudCredentialsLogin} className="space-y-4">
              <div className="space-y-1.5">
                <label htmlFor="admin-email" className="block text-xs font-medium text-[var(--theme-text)]">
                  Usuario (correo electrónico)
                </label>
                <input
                  id="admin-email"
                  type="email"
                  autoComplete="username"
                  value={emailInput}
                  onChange={(e) => setEmailInput(e.target.value)}
                  placeholder="tu-correo@ejemplo.com"
                  className="w-full min-h-[44px] px-4 rounded-xl bg-[#DFCCB0] border border-[var(--theme-border)] text-sm text-[var(--theme-text)] focus:outline-none focus:ring-2 focus:ring-[var(--theme-primary)]"
                />
              </div>

              <div className="space-y-1.5">
                <label htmlFor="admin-cloud-password" className="block text-xs font-medium text-[var(--theme-text)]">
                  Contraseña
                </label>
                <input
                  id="admin-cloud-password"
                  type="password"
                  autoComplete="current-password"
                  value={cloudPasswordInput}
                  onChange={(e) => setCloudPasswordInput(e.target.value)}
                  placeholder="Tu contraseña privada"
                  className="w-full min-h-[44px] px-4 rounded-xl bg-[#DFCCB0] border border-[var(--theme-border)] text-sm text-[var(--theme-text)] focus:outline-none focus:ring-2 focus:ring-[var(--theme-primary)]"
                />
              </div>

              {authError ? (
                <div
                  role="alert"
                  className="rounded-xl border border-[var(--theme-accent)]/40 bg-[#DFCCB0] p-3 text-xs text-[var(--theme-accent)] space-y-1.5"
                >
                  <p>{authError}</p>
                  {needsProviderSetup ? (
                    <p className="text-[var(--theme-text)]">
                      En Firebase Console entra a <strong>Authentication → Sign-in method → Correo electrónico/contraseña</strong> (activar), y luego en la pestaña <strong>Users → Add user</strong> crea tu usuario y contraseña.
                    </p>
                  ) : null}
                </div>
              ) : null}

              <button
                type="submit"
                disabled={authBusy}
                className="w-full min-h-[48px] px-5 py-2.5 rounded-xl bg-[var(--theme-primary)] hover:bg-[var(--theme-primary-hover)] text-[var(--theme-primary-contrast)] text-sm font-medium inline-flex items-center justify-center gap-2 transition-colors cursor-pointer"
              >
                <Cloud className="w-4 h-4" aria-hidden="true" />
                <span>{authBusy ? 'Entrando...' : 'Entrar al panel'}</span>
              </button>
            </form>
          )}

          <div className="pt-3 border-t border-[var(--theme-border)] space-y-3">
            <button
              type="button"
              onClick={() => setShowLocalPassword((prev) => !prev)}
              className="text-xs font-medium text-[var(--theme-text-muted)] hover:text-[var(--theme-text)] underline underline-offset-4 cursor-pointer"
            >
              {showLocalPassword
                ? 'Ocultar acceso en modo local'
                : '¿Entrar en modo local (sin sincronizar en la nube)?'}
            </button>

            {showLocalPassword ? (
              <form onSubmit={handleLogin} className="space-y-3 pt-1">
                <div className="space-y-1.5">
                  <label htmlFor="admin-password" className="block text-xs font-medium text-[var(--theme-text)]">
                    Contraseña local (solo guarda en este dispositivo)
                  </label>
                  <input
                    id="admin-password"
                    type="password"
                    value={passwordInput}
                    onChange={(e) => setPasswordInput(e.target.value)}
                    placeholder="Contraseña local"
                    className="w-full min-h-[44px] px-4 rounded-xl bg-[#DFCCB0] border border-[var(--theme-border)] text-sm text-[var(--theme-text)] focus:outline-none focus:ring-2 focus:ring-[var(--theme-primary)]"
                  />
                </div>

                <button
                  type="submit"
                  disabled={authBusy}
                  className="w-full min-h-[44px] px-5 py-2 rounded-xl border border-[var(--theme-border)] bg-[#DFCCB0] hover:bg-[#D5BE9C] text-[var(--theme-text)] text-sm font-medium transition-colors cursor-pointer"
                >
                  {authBusy ? 'Verificando...' : 'Entrar en modo local'}
                </button>
              </form>
            ) : null}
          </div>
        </div>
      </div>
    );
  }

  const tabs: { id: AdminTab; label: string }[] = [
    { id: 'general', label: 'General y Temática' },
    { id: 'recuerdos', label: `Recuerdos (${draft.memories.length})` },
    { id: 'fechas', label: `Fechas (${draft.importantDates.length})` },
    { id: 'cartas', label: `Cartas (${draft.letters.length})` },
    { id: 'juego', label: `Juego (${draft.questions.length})` },
    { id: 'planes', label: `Planes (${draft.plans.length})` },
    { id: 'sorpresas', label: 'Sorpresas y Ruleta' },
  ];

  const handlePhotoUpload = async (memoryId: string, file: File) => {
    try {
      const dataUrl = await compressImageFile(file);
      setDraft((prev) => ({
        ...prev,
        memories: prev.memories.map((m) => (m.id === memoryId ? { ...m, imageUrl: dataUrl } : m)),
      }));
    } catch (err) {
      setStatusMessage({
        type: 'err',
        text: err instanceof Error ? err.message : 'Error al procesar imagen.',
      });
    }
  };

  return (
    <div className="relative z-20 max-w-6xl mx-auto px-4 sm:px-6 py-6 sm:py-8 space-y-6">
      {/* Barra superior del panel */}
      <header className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-white/20 pb-5">
        <div className="space-y-1">
          <button
            type="button"
            onClick={onExitAdmin}
            className="min-h-[36px] inline-flex items-center gap-1.5 text-xs font-medium text-[var(--theme-on-bg-muted)] hover:text-white cursor-pointer"
          >
            <ArrowLeft className="w-4 h-4" aria-hidden="true" />
            <span>Volver a la vista de pareja</span>
          </button>
          <h1 className="font-display text-2xl sm:text-3xl font-semibold text-[var(--theme-on-bg)]">
            Administración de Nuestro Pequeño Mundo
          </h1>
          <p className="text-xs text-[var(--theme-on-bg-muted)] inline-flex items-center gap-1.5">
            <Cloud className="w-3.5 h-3.5 text-[#F4D58D]" aria-hidden="true" />
            <span>
              {cloudUser
                ? 'Sincronizado en la nube — celular y PC actualizados en vivo'
                : 'Modo local (solo guarda en este navegador). Cierra sesión e ingresa con tu usuario y contraseña para sincronizar entre dispositivos.'}
            </span>
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <button
            type="button"
            onClick={handleSaveAll}
            disabled={saving}
            className="min-h-[44px] px-5 py-2.5 rounded-xl bg-[var(--theme-primary)] hover:bg-[var(--theme-primary-hover)] border border-[#E5C170]/60 text-[var(--theme-primary-contrast)] text-sm font-medium inline-flex items-center gap-2 cursor-pointer"
          >
            <Save className="w-4 h-4" aria-hidden="true" />
            <span>{saving ? 'Guardando...' : 'Guardar cambios'}</span>
          </button>

          <button
            type="button"
            onClick={handleLogout}
            className="min-h-[44px] px-4 py-2 rounded-xl border border-[#E5C170]/45 bg-black/25 text-sm font-medium text-[var(--theme-on-bg)] inline-flex items-center gap-2 hover:bg-black/40 cursor-pointer"
          >
            <LogOut className="w-4 h-4" aria-hidden="true" />
            <span>Cerrar sesión</span>
          </button>
        </div>
      </header>

      {statusMessage ? (
        <div
          role="status"
          className={`p-4 rounded-xl border text-sm ${
            statusMessage.type === 'ok'
              ? 'bg-[var(--theme-surface)] border-[var(--theme-primary)] text-[var(--theme-primary)]'
              : 'bg-[var(--theme-surface)] border-[var(--theme-accent)] text-[var(--theme-accent)]'
          }`}
        >
          {statusMessage.text}
        </div>
      ) : null}

      {/* Pestañas del panel */}
      <nav
        aria-label="Secciones de administración"
        className="flex items-center gap-1 p-1 rounded-xl bg-black/30 border border-[#E5C170]/30 overflow-x-auto"
      >
        {tabs.map((tab) => (
          <button
            key={tab.id}
            type="button"
            onClick={() => setActiveTab(tab.id)}
            className={`min-h-[40px] px-3.5 py-1.5 rounded-lg text-xs sm:text-sm font-medium whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
              activeTab === tab.id
                ? 'bg-[var(--theme-primary)] text-[var(--theme-primary-contrast)] border border-[#E5C170]/55'
                : 'text-[var(--theme-on-bg-muted)] hover:text-white'
            }`}
          >
            {tab.label}
          </button>
        ))}
      </nav>

      {/* TAB 1: GENERAL Y TEMÁTICA */}
      {activeTab === 'general' ? (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 text-[var(--theme-text)]">
          <section className="lg:col-span-7 rounded-2xl border border-[var(--theme-border)] bg-[var(--theme-surface)] p-6 space-y-5">
            <h2 className="font-display text-xl font-semibold text-[var(--theme-text)]">
              Datos de pareja y bienvenida
            </h2>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="space-y-1.5">
                <label className="text-xs font-medium text-[var(--theme-text)]">Nombres de la pareja</label>
                <input
                  type="text"
                  value={draft.coupleNames}
                  onChange={(e) => setDraft({ ...draft, coupleNames: e.target.value })}
                  className="w-full min-h-[42px] px-3.5 rounded-xl bg-[#DFCCB0] border border-[var(--theme-border)] text-sm"
                />
              </div>
              <div className="space-y-1.5">
                <label className="text-xs font-medium text-[var(--theme-text)]">Nombre o apodo de ella</label>
                <input
                  type="text"
                  value={draft.partnerName}
                  onChange={(e) => setDraft({ ...draft, partnerName: e.target.value })}
                  className="w-full min-h-[42px] px-3.5 rounded-xl bg-[#DFCCB0] border border-[var(--theme-border)] text-sm"
                />
              </div>
              <div className="space-y-1.5">
                <label className="text-xs font-medium text-[var(--theme-text)]">Fecha de inicio juntos</label>
                <input
                  type="date"
                  value={draft.relationshipStartDate}
                  onChange={(e) => setDraft({ ...draft, relationshipStartDate: e.target.value })}
                  className="w-full min-h-[42px] px-3.5 rounded-xl bg-[#DFCCB0] border border-[var(--theme-border)] text-sm"
                />
              </div>
              <div className="space-y-1.5">
                <label className="text-xs font-medium text-[var(--theme-text)]">
                  Código secreto de pareja (opcional)
                </label>
                <input
                  type="text"
                  value={draft.couplePasscode}
                  placeholder="Déjalo vacío para entrada directa"
                  onChange={(e) => setDraft({ ...draft, couplePasscode: e.target.value })}
                  className="w-full min-h-[42px] px-3.5 rounded-xl bg-[#DFCCB0] border border-[var(--theme-border)] text-sm"
                />
              </div>
            </div>

            <div className="space-y-3 pt-2 border-t border-[var(--theme-border)]">
              <h3 className="text-sm font-semibold text-[var(--theme-text)]">Pantalla inicial misteriosa</h3>
              <div className="space-y-1.5">
                <label className="text-xs font-medium text-[var(--theme-text)]">Título principal</label>
                <input
                  type="text"
                  value={draft.introSettings.title}
                  onChange={(e) =>
                    setDraft({
                      ...draft,
                      introSettings: { ...draft.introSettings, title: e.target.value },
                    })
                  }
                  className="w-full min-h-[42px] px-3.5 rounded-xl bg-[#DFCCB0] border border-[var(--theme-border)] text-sm"
                />
              </div>
              <div className="space-y-1.5">
                <label className="text-xs font-medium text-[var(--theme-text)]">Mensaje misterioso</label>
                <textarea
                  rows={2}
                  value={draft.introSettings.subtitle}
                  onChange={(e) =>
                    setDraft({
                      ...draft,
                      introSettings: { ...draft.introSettings, subtitle: e.target.value },
                    })
                  }
                  className="w-full p-3.5 rounded-xl bg-[#DFCCB0] border border-[var(--theme-border)] text-sm"
                />
              </div>
              <div className="space-y-1.5">
                <label className="text-xs font-medium text-[var(--theme-text)]">Frase o pista poética</label>
                <input
                  type="text"
                  value={draft.introSettings.mysteryQuote}
                  onChange={(e) =>
                    setDraft({
                      ...draft,
                      introSettings: { ...draft.introSettings, mysteryQuote: e.target.value },
                    })
                  }
                  className="w-full min-h-[42px] px-3.5 rounded-xl bg-[#DFCCB0] border border-[var(--theme-border)] text-sm"
                />
              </div>
            </div>

            <div className="space-y-3 pt-2 border-t border-[var(--theme-border)]">
              <h3 className="text-sm font-semibold text-[var(--theme-text)]">Sorpresa final del juego</h3>
              <div className="space-y-1.5">
                <label className="text-xs font-medium text-[var(--theme-text)]">Título de cierre</label>
                <input
                  type="text"
                  value={draft.finalSurprise.title}
                  onChange={(e) =>
                    setDraft({
                      ...draft,
                      finalSurprise: { ...draft.finalSurprise, title: e.target.value },
                    })
                  }
                  className="w-full min-h-[42px] px-3.5 rounded-xl bg-[#DFCCB0] border border-[var(--theme-border)] text-sm"
                />
              </div>
              <div className="space-y-1.5">
                <label className="text-xs font-medium text-[var(--theme-text)]">Dedicatoria final</label>
                <textarea
                  rows={3}
                  value={draft.finalSurprise.message}
                  onChange={(e) =>
                    setDraft({
                      ...draft,
                      finalSurprise: { ...draft.finalSurprise, message: e.target.value },
                    })
                  }
                  className="w-full p-3.5 rounded-xl bg-[#DFCCB0] border border-[var(--theme-border)] text-sm"
                />
              </div>
            </div>
          </section>

          <section className="lg:col-span-5 space-y-6">
            <div className="rounded-2xl border border-[var(--theme-border)] bg-[var(--theme-surface)] p-6 space-y-5">
              <h2 className="font-display text-xl font-semibold text-[var(--theme-text)]">
                Temática visual y animaciones
              </h2>

              <div className="space-y-1.5">
                <label className="text-xs font-medium text-[var(--theme-text)]">Temática activa</label>
                <select
                  value={draft.themeSettings.activeThemeId}
                  onChange={(e) =>
                    setDraft({
                      ...draft,
                      themeSettings: { ...draft.themeSettings, activeThemeId: e.target.value },
                    })
                  }
                  className="w-full min-h-[42px] px-3.5 rounded-xl bg-[#DFCCB0] border border-[var(--theme-border)] text-sm"
                >
                  {Object.values(THEME_REGISTRY).map((t) => (
                    <option key={t.id} value={t.id}>
                      {t.name} ({t.seasonLabel})
                    </option>
                  ))}
                </select>
              </div>

              <label className="flex items-center justify-between gap-3 py-2 cursor-pointer">
                <span className="text-sm font-medium text-[var(--theme-text)]">
                  Activar animación de nieve navideña
                </span>
                <input
                  type="checkbox"
                  checked={draft.themeSettings.animationsEnabled}
                  onChange={(e) =>
                    setDraft({
                      ...draft,
                      themeSettings: {
                        ...draft.themeSettings,
                        animationsEnabled: e.target.checked,
                      },
                    })
                  }
                  className="w-5 h-5 accent-[var(--theme-primary)]"
                />
              </label>

              <div className="space-y-1.5">
                <label className="text-xs font-medium text-[var(--theme-text)]">Intensidad visual</label>
                <select
                  value={draft.themeSettings.animationIntensity}
                  onChange={(e) =>
                    setDraft({
                      ...draft,
                      themeSettings: {
                        ...draft.themeSettings,
                        animationIntensity: e.target.value as 'suave' | 'normal',
                      },
                    })
                  }
                  className="w-full min-h-[42px] px-3.5 rounded-xl bg-[#DFCCB0] border border-[var(--theme-border)] text-sm"
                >
                  <option value="suave">Suave y discreta</option>
                  <option value="normal">Festiva</option>
                </select>
              </div>

              <div className="pt-3 border-t border-[var(--theme-border)] space-y-2">
                <p className="text-xs font-medium text-[var(--theme-text)]">
                  Arquitectura preparada para futuras temporadas:
                </p>
                <ul className="space-y-1.5 text-xs text-[var(--theme-text-muted)]">
                  {FUTURE_THEME_ROADMAP.map((idea) => (
                    <li key={idea.id}>
                      <span className="font-medium text-[var(--theme-text)]">{idea.name}:</span>{' '}
                      {idea.description}
                    </li>
                  ))}
                </ul>
              </div>
            </div>

            {/* Respaldo y sincronización GitHub */}
            <div className="rounded-2xl border border-[var(--theme-border)] bg-[var(--theme-surface)] p-6 space-y-4">
              <h2 className="font-display text-xl font-semibold text-[var(--theme-text)]">
                Respaldo y publicación en GitHub
              </h2>
              <p className="text-xs leading-relaxed text-[var(--theme-text-muted)]">
                Exporta tus datos a <code className="font-mono">world-data.json</code> para guardar una copia o actualizar la versión estática publicada desde GitHub (<code className="font-mono">public/world-data.json</code>).
              </p>

              <div className="flex flex-wrap gap-2.5">
                <button
                  type="button"
                  onClick={handleExportJson}
                  className="min-h-[42px] px-4 py-2 rounded-xl border border-[var(--theme-border)] bg-[#DFCCB0] hover:bg-[var(--theme-surface-muted)] text-xs font-medium inline-flex items-center gap-2 cursor-pointer"
                >
                  <Download className="w-4 h-4" aria-hidden="true" />
                  <span>Exportar JSON</span>
                </button>

                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  className="min-h-[42px] px-4 py-2 rounded-xl border border-[var(--theme-border)] bg-[#DFCCB0] hover:bg-[var(--theme-surface-muted)] text-xs font-medium inline-flex items-center gap-2 cursor-pointer"
                >
                  <Upload className="w-4 h-4" aria-hidden="true" />
                  <span>Importar JSON</span>
                </button>

                <button
                  type="button"
                  onClick={handleRestoreDefaults}
                  className="min-h-[42px] px-4 py-2 rounded-xl border border-[var(--theme-border)] bg-[#DFCCB0] hover:bg-[var(--theme-surface-muted)] text-xs font-medium inline-flex items-center gap-2 text-[var(--theme-accent)] cursor-pointer"
                >
                  <RotateCcw className="w-4 h-4" aria-hidden="true" />
                  <span>Restaurar inicial</span>
                </button>

                <input
                  ref={fileInputRef}
                  type="file"
                  accept="application/json"
                  onChange={handleImportJson}
                  className="hidden"
                />
              </div>
            </div>
          </section>
        </div>
      ) : null}

      {/* TAB 2: RECUERDOS */}
      {activeTab === 'recuerdos' ? (
        <section className="space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="font-display text-xl font-semibold text-[var(--theme-on-bg)]">
              Galería de recuerdos
            </h2>
            <button
              type="button"
              onClick={() => {
                const next: MemoryPhoto = {
                  id: makeId('mem'),
                  title: 'Nuevo recuerdo',
                  date: new Date().toISOString().slice(0, 10),
                  category: 'Especial',
                  description: 'Describe este momento especial.',
                  imageUrl: DEFAULT_WORLD_DATA.memories[0].imageUrl,
                };
                setDraft({ ...draft, memories: [next, ...draft.memories] });
              }}
              className="min-h-[42px] px-4 py-2 rounded-xl bg-[var(--theme-primary)] border border-[#E5C170]/60 text-[var(--theme-primary-contrast)] text-xs font-medium inline-flex items-center gap-2 cursor-pointer"
            >
              <Plus className="w-4 h-4" aria-hidden="true" />
              <span>Agregar fotografía</span>
            </button>
          </div>

          <div className="space-y-4 text-[var(--theme-text)]">
            {draft.memories.map((mem) => (
              <div
                key={mem.id}
                className="rounded-2xl border border-[var(--theme-border)] bg-[var(--theme-surface)] p-5 grid grid-cols-1 md:grid-cols-12 gap-4 items-start"
              >
                <div className="md:col-span-3 space-y-2">
                  <ResilientImage
                    src={mem.imageUrl}
                    alt={mem.title}
                    className="w-full aspect-[4/3] object-cover rounded-xl border border-[var(--theme-border)]"
                  />
                  <label className="block">
                    <span className="sr-only">Subir nueva imagen para {mem.title}</span>
                    <input
                      type="file"
                      accept="image/*"
                      onChange={(e) => {
                        const f = e.target.files?.[0];
                        if (f) void handlePhotoUpload(mem.id, f);
                      }}
                      className="block w-full text-xs text-[var(--theme-text-muted)] file:mr-2 file:py-1.5 file:px-3 file:rounded-lg file:border file:border-[var(--theme-border)] file:bg-[#DFCCB0] file:text-xs"
                    />
                  </label>
                </div>

                <div className="md:col-span-8 grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <input
                    type="text"
                    aria-label="Título del recuerdo"
                    value={mem.title}
                    onChange={(e) =>
                      setDraft({
                        ...draft,
                        memories: draft.memories.map((m) =>
                          m.id === mem.id ? { ...m, title: e.target.value } : m
                        ),
                      })
                    }
                    className="min-h-[40px] px-3 rounded-xl bg-[#DFCCB0] border border-[var(--theme-border)] text-sm"
                  />
                  <div className="grid grid-cols-2 gap-2">
                    <input
                      type="date"
                      aria-label="Fecha del recuerdo"
                      value={mem.date}
                      onChange={(e) =>
                        setDraft({
                          ...draft,
                          memories: draft.memories.map((m) =>
                            m.id === mem.id ? { ...m, date: e.target.value } : m
                          ),
                        })
                      }
                      className="min-h-[40px] px-3 rounded-xl bg-[#DFCCB0] border border-[var(--theme-border)] text-sm"
                    />
                    <select
                      aria-label="Categoría del recuerdo"
                      value={mem.category}
                      onChange={(e) =>
                        setDraft({
                          ...draft,
                          memories: draft.memories.map((m) =>
                            m.id === mem.id
                              ? { ...m, category: e.target.value as MemoryCategory }
                              : m
                          ),
                        })
                      }
                      className="min-h-[40px] px-3 rounded-xl bg-[#DFCCB0] border border-[var(--theme-border)] text-sm"
                    >
                      <option value="Invierno">Invierno</option>
                      <option value="Especial">Especial</option>
                      <option value="Viajes">Viajes</option>
                      <option value="Cotidiano">Cotidiano</option>
                    </select>
                  </div>
                  <input
                    type="text"
                    aria-label="URL de imagen"
                    value={mem.imageUrl.startsWith('data:') ? 'Imagen subida localmente' : mem.imageUrl}
                    disabled={mem.imageUrl.startsWith('data:')}
                    onChange={(e) =>
                      setDraft({
                        ...draft,
                        memories: draft.memories.map((m) =>
                          m.id === mem.id ? { ...m, imageUrl: e.target.value } : m
                        ),
                      })
                    }
                    className="sm:col-span-2 min-h-[40px] px-3 rounded-xl bg-[#DFCCB0] border border-[var(--theme-border)] text-xs"
                  />
                  <textarea
                    rows={2}
                    aria-label="Descripción del recuerdo"
                    value={mem.description}
                    onChange={(e) =>
                      setDraft({
                        ...draft,
                        memories: draft.memories.map((m) =>
                          m.id === mem.id ? { ...m, description: e.target.value } : m
                        ),
                      })
                    }
                    className="sm:col-span-2 p-3 rounded-xl bg-[#DFCCB0] border border-[var(--theme-border)] text-sm"
                  />
                </div>

                <div className="md:col-span-1 flex justify-end">
                  <button
                    type="button"
                    aria-label={`Eliminar recuerdo '${mem.title}'`}
                    onClick={() =>
                      setDraft({
                        ...draft,
                        memories: draft.memories.filter((m) => m.id !== mem.id),
                      })
                    }
                    className="min-h-[40px] min-w-[40px] rounded-xl border border-[var(--theme-border)] flex items-center justify-center text-[var(--theme-accent)] hover:bg-[var(--theme-surface-muted)] cursor-pointer"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        </section>
      ) : null}

      {/* TAB 3: FECHAS IMPORTANTES */}
      {activeTab === 'fechas' ? (
        <section className="space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="font-display text-xl font-semibold text-[var(--theme-on-bg)]">
              Fechas importantes
            </h2>
            <button
              type="button"
              onClick={() => {
                const next: ImportantDate = {
                  id: makeId('date'),
                  title: 'Nueva fecha especial',
                  date: new Date().toISOString().slice(0, 10),
                  category: 'especial',
                  recurring: true,
                  note: 'Descripción del evento.',
                };
                setDraft({ ...draft, importantDates: [next, ...draft.importantDates] });
              }}
              className="min-h-[42px] px-4 py-2 rounded-xl bg-[var(--theme-primary)] border border-[#E5C170]/60 text-[var(--theme-primary-contrast)] text-xs font-medium inline-flex items-center gap-2 cursor-pointer"
            >
              <Plus className="w-4 h-4" aria-hidden="true" />
              <span>Agregar fecha</span>
            </button>
          </div>

          <div className="space-y-3 text-[var(--theme-text)]">
            {draft.importantDates.map((item) => (
              <div
                key={item.id}
                className="rounded-2xl border border-[var(--theme-border)] bg-[var(--theme-surface)] p-5 grid grid-cols-1 md:grid-cols-12 gap-3 items-center"
              >
                <input
                  type="text"
                  aria-label="Título de la fecha"
                  value={item.title}
                  onChange={(e) =>
                    setDraft({
                      ...draft,
                      importantDates: draft.importantDates.map((d) =>
                        d.id === item.id ? { ...d, title: e.target.value } : d
                      ),
                    })
                  }
                  className="md:col-span-3 min-h-[40px] px-3 rounded-xl bg-[#DFCCB0] border border-[var(--theme-border)] text-sm"
                />
                <input
                  type="date"
                  aria-label="Fecha"
                  value={item.date}
                  onChange={(e) =>
                    setDraft({
                      ...draft,
                      importantDates: draft.importantDates.map((d) =>
                        d.id === item.id ? { ...d, date: e.target.value } : d
                      ),
                    })
                  }
                  className="md:col-span-2 min-h-[40px] px-3 rounded-xl bg-[#DFCCB0] border border-[var(--theme-border)] text-sm"
                />
                <select
                  aria-label="Tipo de fecha"
                  value={item.category}
                  onChange={(e) =>
                    setDraft({
                      ...draft,
                      importantDates: draft.importantDates.map((d) =>
                        d.id === item.id
                          ? { ...d, category: e.target.value as ImportantDateCategory }
                          : d
                      ),
                    })
                  }
                  className="md:col-span-2 min-h-[40px] px-3 rounded-xl bg-[#DFCCB0] border border-[var(--theme-border)] text-sm"
                >
                  <option value="aniversario">Aniversario</option>
                  <option value="cumpleanos">Cumpleaños</option>
                  <option value="especial">Fecha especial</option>
                  <option value="hito">Hito</option>
                </select>
                <label className="md:col-span-2 flex items-center gap-2 text-xs text-[var(--theme-text)] cursor-pointer">
                  <input
                    type="checkbox"
                    checked={item.recurring}
                    onChange={(e) =>
                      setDraft({
                        ...draft,
                        importantDates: draft.importantDates.map((d) =>
                          d.id === item.id ? { ...d, recurring: e.target.checked } : d
                        ),
                      })
                    }
                    className="w-4 h-4 accent-[var(--theme-primary)]"
                  />
                  <span>Anual</span>
                </label>
                <input
                  type="text"
                  aria-label="Nota de la fecha"
                  value={item.note}
                  onChange={(e) =>
                    setDraft({
                      ...draft,
                      importantDates: draft.importantDates.map((d) =>
                        d.id === item.id ? { ...d, note: e.target.value } : d
                      ),
                    })
                  }
                  className="md:col-span-2 min-h-[40px] px-3 rounded-xl bg-[#DFCCB0] border border-[var(--theme-border)] text-sm"
                />
                <div className="md:col-span-1 flex justify-end">
                  <button
                    type="button"
                    aria-label={`Eliminar fecha '${item.title}'`}
                    onClick={() =>
                      setDraft({
                        ...draft,
                        importantDates: draft.importantDates.filter((d) => d.id !== item.id),
                      })
                    }
                    className="min-h-[40px] min-w-[40px] rounded-xl border border-[var(--theme-border)] flex items-center justify-center text-[var(--theme-accent)] cursor-pointer"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        </section>
      ) : null}

      {/* TAB 4: CARTAS */}
      {activeTab === 'cartas' ? (
        <section className="space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="font-display text-xl font-semibold text-[var(--theme-on-bg)]">
              Cartas y mensajes
            </h2>
            <button
              type="button"
              onClick={() => {
                const next: LoveLetter = {
                  id: makeId('let'),
                  title: 'Nueva carta para ti',
                  sender: draft.creatorName,
                  occasion: 'Especial',
                  preview: 'Unas palabras guardadas especialmente...',
                  body: 'Escribe aquí tu carta...',
                  writtenDate: new Date().toISOString().slice(0, 10),
                  isLocked: false,
                };
                setDraft({ ...draft, letters: [next, ...draft.letters] });
              }}
              className="min-h-[42px] px-4 py-2 rounded-xl bg-[var(--theme-primary)] border border-[#E5C170]/60 text-[var(--theme-primary-contrast)] text-xs font-medium inline-flex items-center gap-2 cursor-pointer"
            >
              <Plus className="w-4 h-4" aria-hidden="true" />
              <span>Escribir carta</span>
            </button>
          </div>

          <div className="space-y-4 text-[var(--theme-text)]">
            {draft.letters.map((letter) => (
              <div
                key={letter.id}
                className="rounded-2xl border border-[var(--theme-border)] bg-[var(--theme-surface)] p-5 space-y-3"
              >
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 flex-1">
                    <input
                      type="text"
                      aria-label="Título de la carta"
                      value={letter.title}
                      onChange={(e) =>
                        setDraft({
                          ...draft,
                          letters: draft.letters.map((l) =>
                            l.id === letter.id ? { ...l, title: e.target.value } : l
                          ),
                        })
                      }
                      className="min-h-[40px] px-3 rounded-xl bg-[#DFCCB0] border border-[var(--theme-border)] text-sm"
                    />
                    <input
                      type="text"
                      aria-label="Ocasión"
                      value={letter.occasion}
                      onChange={(e) =>
                        setDraft({
                          ...draft,
                          letters: draft.letters.map((l) =>
                            l.id === letter.id ? { ...l, occasion: e.target.value } : l
                          ),
                        })
                      }
                      className="min-h-[40px] px-3 rounded-xl bg-[#DFCCB0] border border-[var(--theme-border)] text-sm"
                    />
                    <input
                      type="text"
                      aria-label="Firma"
                      value={letter.sender}
                      onChange={(e) =>
                        setDraft({
                          ...draft,
                          letters: draft.letters.map((l) =>
                            l.id === letter.id ? { ...l, sender: e.target.value } : l
                          ),
                        })
                      }
                      className="min-h-[40px] px-3 rounded-xl bg-[#DFCCB0] border border-[var(--theme-border)] text-sm"
                    />
                  </div>
                  <button
                    type="button"
                    aria-label={`Eliminar carta '${letter.title}'`}
                    onClick={() =>
                      setDraft({
                        ...draft,
                        letters: draft.letters.filter((l) => l.id !== letter.id),
                      })
                    }
                    className="min-h-[40px] min-w-[40px] rounded-xl border border-[var(--theme-border)] flex items-center justify-center text-[var(--theme-accent)] cursor-pointer"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>

                <input
                  type="text"
                  aria-label="Resumen previo"
                  value={letter.preview}
                  onChange={(e) =>
                    setDraft({
                      ...draft,
                      letters: draft.letters.map((l) =>
                        l.id === letter.id ? { ...l, preview: e.target.value } : l
                      ),
                    })
                  }
                  className="w-full min-h-[40px] px-3 rounded-xl bg-[#DFCCB0] border border-[var(--theme-border)] text-sm"
                />

                <textarea
                  rows={4}
                  aria-label="Contenido completo de la carta"
                  value={letter.body}
                  onChange={(e) =>
                    setDraft({
                      ...draft,
                      letters: draft.letters.map((l) =>
                        l.id === letter.id ? { ...l, body: e.target.value } : l
                      ),
                    })
                  }
                  className="w-full p-3 rounded-xl bg-[#DFCCB0] border border-[var(--theme-border)] text-sm"
                />

                <div className="flex flex-wrap items-center gap-4 pt-2 border-t border-[var(--theme-border)]">
                  <label className="flex items-center gap-2 text-xs font-medium cursor-pointer">
                    <input
                      type="checkbox"
                      checked={letter.isLocked}
                      onChange={(e) =>
                        setDraft({
                          ...draft,
                          letters: draft.letters.map((l) =>
                            l.id === letter.id ? { ...l, isLocked: e.target.checked } : l
                          ),
                        })
                      }
                      className="w-4 h-4 accent-[var(--theme-primary)]"
                    />
                    <span>Bloquear hasta fecha especial</span>
                  </label>
                  {letter.isLocked ? (
                    <>
                      <input
                        type="date"
                        aria-label="Fecha de desbloqueo"
                        value={letter.unlockDate || ''}
                        onChange={(e) =>
                          setDraft({
                            ...draft,
                            letters: draft.letters.map((l) =>
                              l.id === letter.id ? { ...l, unlockDate: e.target.value } : l
                            ),
                          })
                        }
                        className="min-h-[38px] px-3 rounded-xl bg-[#DFCCB0] border border-[var(--theme-border)] text-xs"
                      />
                      <input
                        type="text"
                        placeholder="Pista de desbloqueo"
                        value={letter.lockHint || ''}
                        onChange={(e) =>
                          setDraft({
                            ...draft,
                            letters: draft.letters.map((l) =>
                              l.id === letter.id ? { ...l, lockHint: e.target.value } : l
                            ),
                          })
                        }
                        className="flex-1 min-w-[200px] min-h-[38px] px-3 rounded-xl bg-[#DFCCB0] border border-[var(--theme-border)] text-xs"
                      />
                    </>
                  ) : null}
                </div>
              </div>
            ))}
          </div>
        </section>
      ) : null}

      {/* TAB 5: JUEGO INTERACTIVO */}
      {activeTab === 'juego' ? (
        <section className="space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="font-display text-xl font-semibold text-[var(--theme-on-bg)]">
              Preguntas de Nuestra Historia
            </h2>
            <button
              type="button"
              onClick={() => {
                const next: GameQuestion = {
                  id: makeId('q'),
                  prompt: 'Nueva pregunta sobre nuestra historia',
                  options: ['Opción correcta', 'Segunda opción', 'Tercera opción'],
                  correctIndex: 0,
                  hint: 'Pista amable si no acierta.',
                  revealedTitle: 'Recuerdo desbloqueado',
                  revealedMessage: 'Mensaje que aparece al responder bien.',
                };
                setDraft({ ...draft, questions: [...draft.questions, next] });
              }}
              className="min-h-[42px] px-4 py-2 rounded-xl bg-[var(--theme-primary)] border border-[#E5C170]/60 text-[var(--theme-primary-contrast)] text-xs font-medium inline-flex items-center gap-2 cursor-pointer"
            >
              <Plus className="w-4 h-4" aria-hidden="true" />
              <span>Agregar pregunta</span>
            </button>
          </div>

          <div className="space-y-4 text-[var(--theme-text)]">
            {draft.questions.map((q, qIdx) => (
              <div
                key={q.id}
                className="rounded-2xl border border-[var(--theme-border)] bg-[var(--theme-surface)] p-5 space-y-3"
              >
                <div className="flex items-center justify-between gap-3">
                  <span className="text-xs font-medium text-[var(--theme-gold)]">
                    Desafío {qIdx + 1}
                  </span>
                  <button
                    type="button"
                    aria-label={`Eliminar pregunta ${qIdx + 1}`}
                    onClick={() =>
                      setDraft({
                        ...draft,
                        questions: draft.questions.filter((item) => item.id !== q.id),
                      })
                    }
                    className="min-h-[38px] min-w-[38px] rounded-xl border border-[var(--theme-border)] flex items-center justify-center text-[var(--theme-accent)] cursor-pointer"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>

                <input
                  type="text"
                  aria-label="Enunciado de la pregunta"
                  value={q.prompt}
                  onChange={(e) =>
                    setDraft({
                      ...draft,
                      questions: draft.questions.map((item) =>
                        item.id === q.id ? { ...item, prompt: e.target.value } : item
                      ),
                    })
                  }
                  className="w-full min-h-[40px] px-3 rounded-xl bg-[#DFCCB0] border border-[var(--theme-border)] text-sm"
                />

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                  {q.options.map((opt, optIdx) => (
                    <div key={`${q.id}-edit-opt-${optIdx}`} className="flex items-center gap-2">
                      <input
                        type="radio"
                        name={`correct-${q.id}`}
                        checked={q.correctIndex === optIdx}
                        aria-label={`Marcar opción ${optIdx + 1} como correcta`}
                        onChange={() =>
                          setDraft({
                            ...draft,
                            questions: draft.questions.map((item) =>
                              item.id === q.id ? { ...item, correctIndex: optIdx } : item
                            ),
                          })
                        }
                        className="w-4 h-4 accent-[var(--theme-primary)]"
                      />
                      <input
                        type="text"
                        value={opt}
                        onChange={(e) =>
                          setDraft({
                            ...draft,
                            questions: draft.questions.map((item) =>
                              item.id === q.id
                                ? {
                                    ...item,
                                    options: item.options.map((o, i) =>
                                      i === optIdx ? e.target.value : o
                                    ),
                                  }
                                : item
                            ),
                          })
                        }
                        className="flex-1 min-h-[38px] px-3 rounded-xl bg-[#DFCCB0] border border-[var(--theme-border)] text-xs"
                      />
                    </div>
                  ))}
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <input
                    type="text"
                    placeholder="Pista si falla"
                    value={q.hint}
                    onChange={(e) =>
                      setDraft({
                        ...draft,
                        questions: draft.questions.map((item) =>
                          item.id === q.id ? { ...item, hint: e.target.value } : item
                        ),
                      })
                    }
                    className="min-h-[38px] px-3 rounded-xl bg-[#DFCCB0] border border-[var(--theme-border)] text-xs"
                  />
                  <input
                    type="text"
                    placeholder="Título del recuerdo revelado"
                    value={q.revealedTitle}
                    onChange={(e) =>
                      setDraft({
                        ...draft,
                        questions: draft.questions.map((item) =>
                          item.id === q.id ? { ...item, revealedTitle: e.target.value } : item
                        ),
                      })
                    }
                    className="min-h-[38px] px-3 rounded-xl bg-[#DFCCB0] border border-[var(--theme-border)] text-xs"
                  />
                </div>

                <textarea
                  rows={2}
                  placeholder="Mensaje del recuerdo revelado"
                  value={q.revealedMessage}
                  onChange={(e) =>
                    setDraft({
                      ...draft,
                      questions: draft.questions.map((item) =>
                        item.id === q.id ? { ...item, revealedMessage: e.target.value } : item
                      ),
                    })
                  }
                  className="w-full p-3 rounded-xl bg-[#DFCCB0] border border-[var(--theme-border)] text-xs"
                />
              </div>
            ))}
          </div>
        </section>
      ) : null}

      {/* TAB 6: PLANES PENDIENTES */}
      {activeTab === 'planes' ? (
        <section className="space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="font-display text-xl font-semibold text-[var(--theme-on-bg)]">
              Planes pendientes
            </h2>
            <button
              type="button"
              onClick={() => {
                const next: CouplePlan = {
                  id: makeId('plan'),
                  title: 'Nuevo plan juntos',
                  category: 'actividad',
                  note: 'Detalles del plan.',
                  completed: false,
                };
                setDraft({ ...draft, plans: [next, ...draft.plans] });
              }}
              className="min-h-[42px] px-4 py-2 rounded-xl bg-[var(--theme-primary)] border border-[#E5C170]/60 text-[var(--theme-primary-contrast)] text-xs font-medium inline-flex items-center gap-2 cursor-pointer"
            >
              <Plus className="w-4 h-4" aria-hidden="true" />
              <span>Agregar plan</span>
            </button>
          </div>

          <div className="space-y-3 text-[var(--theme-text)]">
            {draft.plans.map((plan) => (
              <div
                key={plan.id}
                className="rounded-2xl border border-[var(--theme-border)] bg-[var(--theme-surface)] p-5 grid grid-cols-1 md:grid-cols-12 gap-3 items-center"
              >
                <input
                  type="text"
                  value={plan.title}
                  onChange={(e) =>
                    setDraft({
                      ...draft,
                      plans: draft.plans.map((p) =>
                        p.id === plan.id ? { ...p, title: e.target.value } : p
                      ),
                    })
                  }
                  className="md:col-span-4 min-h-[40px] px-3 rounded-xl bg-[#DFCCB0] border border-[var(--theme-border)] text-sm"
                />
                <select
                  value={plan.category}
                  onChange={(e) =>
                    setDraft({
                      ...draft,
                      plans: draft.plans.map((p) =>
                        p.id === plan.id ? { ...p, category: e.target.value as PlanCategory } : p
                      ),
                    })
                  }
                  className="md:col-span-2 min-h-[40px] px-3 rounded-xl bg-[#DFCCB0] border border-[var(--theme-border)] text-sm"
                >
                  <option value="lugar">Lugar</option>
                  <option value="actividad">Actividad</option>
                  <option value="experiencia">Experiencia</option>
                </select>
                <input
                  type="text"
                  value={plan.note}
                  onChange={(e) =>
                    setDraft({
                      ...draft,
                      plans: draft.plans.map((p) =>
                        p.id === plan.id ? { ...p, note: e.target.value } : p
                      ),
                    })
                  }
                  className="md:col-span-4 min-h-[40px] px-3 rounded-xl bg-[#DFCCB0] border border-[var(--theme-border)] text-sm"
                />
                <label className="md:col-span-1 flex items-center gap-1.5 text-xs cursor-pointer">
                  <input
                    type="checkbox"
                    checked={plan.completed}
                    onChange={(e) =>
                      setDraft({
                        ...draft,
                        plans: draft.plans.map((p) =>
                          p.id === plan.id ? { ...p, completed: e.target.checked } : p
                        ),
                      })
                    }
                    className="w-4 h-4 accent-[var(--theme-primary)]"
                  />
                  <span>Listo</span>
                </label>
                <div className="md:col-span-1 flex justify-end">
                  <button
                    type="button"
                    aria-label={`Eliminar plan '${plan.title}'`}
                    onClick={() =>
                      setDraft({
                        ...draft,
                        plans: draft.plans.filter((p) => p.id !== plan.id),
                      })
                    }
                    className="min-h-[40px] min-w-[40px] rounded-xl border border-[var(--theme-border)] flex items-center justify-center text-[var(--theme-accent)] cursor-pointer"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        </section>
      ) : null}

      {/* TAB 7: SORPRESAS Y RULETA */}
      {activeTab === 'sorpresas' ? (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <section className="space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="font-display text-xl font-semibold text-[var(--theme-on-bg)]">
                Mensajes sorpresa
              </h2>
              <button
                type="button"
                onClick={() => {
                  const next: SurpriseMessage = {
                    id: makeId('sur'),
                    title: 'Ábrelo cuando...',
                    occasionLabel: 'Detalle',
                    message: 'Escribe aquí tu mensaje sorpresa.',
                  };
                  setDraft({ ...draft, surpriseMessages: [next, ...draft.surpriseMessages] });
                }}
                className="min-h-[40px] px-3.5 py-1.5 rounded-xl bg-[var(--theme-primary)] border border-[#E5C170]/60 text-[var(--theme-primary-contrast)] text-xs font-medium inline-flex items-center gap-1.5 cursor-pointer"
              >
                <Plus className="w-4 h-4" aria-hidden="true" />
                <span>Agregar</span>
              </button>
            </div>

            <div className="space-y-3 text-[var(--theme-text)]">
              {draft.surpriseMessages.map((msg) => (
                <div
                  key={msg.id}
                  className="rounded-2xl border border-[var(--theme-border)] bg-[var(--theme-surface)] p-4 space-y-2.5"
                >
                  <div className="flex items-center gap-2">
                    <input
                      type="text"
                      value={msg.title}
                      onChange={(e) =>
                        setDraft({
                          ...draft,
                          surpriseMessages: draft.surpriseMessages.map((s) =>
                            s.id === msg.id ? { ...s, title: e.target.value } : s
                          ),
                        })
                      }
                      className="flex-1 min-h-[38px] px-3 rounded-xl bg-[#DFCCB0] border border-[var(--theme-border)] text-sm"
                    />
                    <input
                      type="text"
                      value={msg.occasionLabel}
                      onChange={(e) =>
                        setDraft({
                          ...draft,
                          surpriseMessages: draft.surpriseMessages.map((s) =>
                            s.id === msg.id ? { ...s, occasionLabel: e.target.value } : s
                          ),
                        })
                      }
                      className="w-28 min-h-[38px] px-3 rounded-xl bg-[#DFCCB0] border border-[var(--theme-border)] text-xs"
                    />
                    <button
                      type="button"
                      aria-label={`Eliminar mensaje '${msg.title}'`}
                      onClick={() =>
                        setDraft({
                          ...draft,
                          surpriseMessages: draft.surpriseMessages.filter((s) => s.id !== msg.id),
                        })
                      }
                      className="min-h-[38px] min-w-[38px] rounded-xl border border-[var(--theme-border)] flex items-center justify-center text-[var(--theme-accent)] cursor-pointer"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                  <textarea
                    rows={2}
                    value={msg.message}
                    onChange={(e) =>
                      setDraft({
                        ...draft,
                        surpriseMessages: draft.surpriseMessages.map((s) =>
                          s.id === msg.id ? { ...s, message: e.target.value } : s
                        ),
                      })
                    }
                    className="w-full p-3 rounded-xl bg-[#DFCCB0] border border-[var(--theme-border)] text-xs"
                  />
                </div>
              ))}
            </div>
          </section>

          <section className="space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="font-display text-xl font-semibold text-[var(--theme-on-bg)]">
                Opciones de la Ruleta de Citas
              </h2>
              <button
                type="button"
                onClick={() => {
                  const next: DateRouletteOption = {
                    id: makeId('rou'),
                    title: 'Nueva cita',
                    description: 'Describe el plan.',
                    duration: '2 horas',
                    category: 'Especial',
                    active: true,
                  };
                  setDraft({ ...draft, rouletteOptions: [...draft.rouletteOptions, next] });
                }}
                className="min-h-[40px] px-3.5 py-1.5 rounded-xl bg-[var(--theme-primary)] border border-[#E5C170]/60 text-[var(--theme-primary-contrast)] text-xs font-medium inline-flex items-center gap-1.5 cursor-pointer"
              >
                <Plus className="w-4 h-4" aria-hidden="true" />
                <span>Agregar</span>
              </button>
            </div>

            <div className="space-y-3 text-[var(--theme-text)]">
              {draft.rouletteOptions.map((opt) => (
                <div
                  key={opt.id}
                  className="rounded-2xl border border-[var(--theme-border)] bg-[var(--theme-surface)] p-4 space-y-2.5"
                >
                  <div className="flex items-center gap-2">
                    <input
                      type="checkbox"
                      checked={opt.active}
                      aria-label={`Activar '${opt.title}' en ruleta`}
                      onChange={(e) =>
                        setDraft({
                          ...draft,
                          rouletteOptions: draft.rouletteOptions.map((r) =>
                            r.id === opt.id ? { ...r, active: e.target.checked } : r
                          ),
                        })
                      }
                      className="w-4 h-4 accent-[var(--theme-primary)]"
                    />
                    <input
                      type="text"
                      value={opt.title}
                      onChange={(e) =>
                        setDraft({
                          ...draft,
                          rouletteOptions: draft.rouletteOptions.map((r) =>
                            r.id === opt.id ? { ...r, title: e.target.value } : r
                          ),
                        })
                      }
                      className="flex-1 min-h-[38px] px-3 rounded-xl bg-[#DFCCB0] border border-[var(--theme-border)] text-sm"
                    />
                    <input
                      type="text"
                      value={opt.duration}
                      onChange={(e) =>
                        setDraft({
                          ...draft,
                          rouletteOptions: draft.rouletteOptions.map((r) =>
                            r.id === opt.id ? { ...r, duration: e.target.value } : r
                          ),
                        })
                      }
                      className="w-24 min-h-[38px] px-3 rounded-xl bg-[#DFCCB0] border border-[var(--theme-border)] text-xs"
                    />
                    <button
                      type="button"
                      aria-label={`Eliminar opción '${opt.title}'`}
                      onClick={() =>
                        setDraft({
                          ...draft,
                          rouletteOptions: draft.rouletteOptions.filter((r) => r.id !== opt.id),
                        })
                      }
                      className="min-h-[38px] min-w-[38px] rounded-xl border border-[var(--theme-border)] flex items-center justify-center text-[var(--theme-accent)] cursor-pointer"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                  <input
                    type="text"
                    value={opt.description}
                    onChange={(e) =>
                      setDraft({
                        ...draft,
                        rouletteOptions: draft.rouletteOptions.map((r) =>
                          r.id === opt.id ? { ...r, description: e.target.value } : r
                        ),
                      })
                    }
                    className="w-full min-h-[38px] px-3 rounded-xl bg-[#DFCCB0] border border-[var(--theme-border)] text-xs"
                  />
                </div>
              ))}
            </div>
          </section>
        </div>
      ) : null}
    </div>
  );
}
