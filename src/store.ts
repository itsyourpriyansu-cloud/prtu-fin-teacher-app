import { useSyncExternalStore } from 'react';
import { balance, DEFAULT_NOTIFICATION_PREFS, getSettings, lastPoll, reduce, statusIndex, type Action } from './domain';
import { DEMO_PHONE_BY_ID } from './demoConfig';
import { seed } from './seed';
import type { DB, NotificationPrefs, TextScale, ThemeMode } from './types';

// Local browser store seeded with the full PRTU Welfare dataset; swap load/save for API calls when backend is connected.
const KEY = 'prtu-welfare:v2';
const USER = 'prtu-welfare:user';
const THEME_MODE_KEY = 'prtu-welfare:theme-mode';
const TEXT_SCALE_KEY = 'prtu-welfare:text-scale';
const NOTIF_READ_PREFIX = 'prtu-welfare:notif-read:';
const NOTIF_PREFS_PREFIX = 'prtu-welfare:notif-prefs:';

export type ToastTone = 'success' | 'info' | 'warning' | 'error';

export interface ToastAction {
  label: string;
  href?: string;
  onClick?: () => void;
}

export interface ToastNotice {
  id: number;
  text: string;
  title?: string;
  tone: ToastTone;
  uniqueId?: string;
  isAutoHide?: boolean;
  autoHideDuration?: number;
  action?: ToastAction;
}

export type ToastInput = Omit<ToastNotice, 'id' | 'tone'> & { tone?: ToastTone };

interface State {
  db: DB | null;
  userId: string | null;
  error: string | null;
  readNotifIds: ReadonlySet<string>;
  notifPrefs: NotificationPrefs;
  themeMode: ThemeMode;
  textScale: TextScale;
}

function loadThemeMode(): ThemeMode {
  try {
    const raw = localStorage.getItem(THEME_MODE_KEY);
    if (raw === 'light' || raw === 'dark' || raw === 'system') return raw;
  } catch {
    // ignore storage errors
  }
  return 'light';
}

function loadTextScale(): TextScale {
  try {
    const raw = localStorage.getItem(TEXT_SCALE_KEY);
    if (raw === 'standard' || raw === 'large' || raw === 'xlarge') return raw;
  } catch {
    // ignore storage errors
  }
  return 'standard';
}

function loadReadIds(userId: string | null): ReadonlySet<string> {
  if (!userId) return new Set();
  try {
    const raw = localStorage.getItem(NOTIF_READ_PREFIX + userId);
    const parsed = raw ? JSON.parse(raw) : [];
    return new Set(Array.isArray(parsed) ? parsed.filter((x): x is string => typeof x === 'string') : []);
  } catch {
    return new Set();
  }
}

function saveReadIds(userId: string, ids: ReadonlySet<string>) {
  try {
    localStorage.setItem(NOTIF_READ_PREFIX + userId, JSON.stringify([...ids]));
  } catch {
    // non-fatal preference storage error
  }
}

function loadNotifPrefs(userId: string | null): NotificationPrefs {
  if (!userId) return { ...DEFAULT_NOTIFICATION_PREFS };
  try {
    const raw = localStorage.getItem(NOTIF_PREFS_PREFIX + userId);
    const parsed = raw ? JSON.parse(raw) : null;
    if (!parsed || typeof parsed !== 'object') return { ...DEFAULT_NOTIFICATION_PREFS };
    return {
      polls: typeof parsed.polls === 'boolean' ? parsed.polls : DEFAULT_NOTIFICATION_PREFS.polls,
      dues: typeof parsed.dues === 'boolean' ? parsed.dues : DEFAULT_NOTIFICATION_PREFS.dues,
      cases: typeof parsed.cases === 'boolean' ? parsed.cases : DEFAULT_NOTIFICATION_PREFS.cases,
      toasts: typeof parsed.toasts === 'boolean' ? parsed.toasts : DEFAULT_NOTIFICATION_PREFS.toasts,
    };
  } catch {
    return { ...DEFAULT_NOTIFICATION_PREFS };
  }
}

function saveNotifPrefs(userId: string, prefs: NotificationPrefs) {
  try {
    localStorage.setItem(NOTIF_PREFS_PREFIX + userId, JSON.stringify(prefs));
  } catch {
    // non-fatal preference storage error
  }
}

function save(db: DB) {
  try { localStorage.setItem(KEY, JSON.stringify(db)); }
  catch { throw new Error('Device storage is full. Remove some photos or reset the demo data.'); }
}

function load(): State {
  try {
    const raw = localStorage.getItem(KEY);
    const db: DB = raw ? JSON.parse(raw) : seed();
    if (db?.version !== 1 || !Array.isArray(db.members)) throw new Error('Saved data is damaged or from an older version.');
    let migrated = false;
    if (!db.settings) {
      db.settings = getSettings(db);
      migrated = true;
    }
    // Backfill the bundled handover photo on seeded completed case #1001 for returning browsers without discarding user data.
    const c1001 = db.cases.find((c) => c.id === 'c1001' && c.closedAs === 'completed');
    if (c1001 && !c1001.docs.some((d) => d.kind === 'handover')) {
      c1001.docs.push({
        id: 'd1001-h',
        name: 'district-handover-nims.jpg',
        kind: 'handover',
        img: '/images/handover-moment.jpg',
        at: c1001.handover?.at ?? c1001.createdAt,
        by: c1001.handover?.by ?? 'm5',
      });
      migrated = true;
    }
    // Upgrade returning browsers' primary demo accounts (m1..m8) from legacy random phones to clean 98480 00001–00008 numbers.
    for (const m of db.members) {
      const targetPhone = DEMO_PHONE_BY_ID[m.id];
      if (targetPhone && m.phone.startsWith('98000') && m.phone !== targetPhone) {
        m.phone = targetPhone;
        migrated = true;
      }
    }
    if (!raw || migrated) save(db);
    const storedUser = localStorage.getItem(USER);
    const userId = db.members.some((m) => m.id === storedUser) ? storedUser : null;
    return {
      db,
      userId,
      error: null,
      readNotifIds: loadReadIds(userId),
      notifPrefs: loadNotifPrefs(userId),
      themeMode: loadThemeMode(),
      textScale: loadTextScale(),
    };
  } catch (e) {
    return {
      db: null,
      userId: null,
      error: (e as Error).message,
      readNotifIds: new Set(),
      notifPrefs: { ...DEFAULT_NOTIFICATION_PREFS },
      themeMode: loadThemeMode(),
      textScale: loadTextScale(),
    };
  }
}

let state: State = load();
const subs = new Set<() => void>();
const set = (s: Partial<State>) => { state = { ...state, ...s }; subs.forEach((f) => f()); };

export const getDB = () => state.db!;
export const useStore = () => useSyncExternalStore((cb) => (subs.add(cb), () => { subs.delete(cb); }), () => state);

const cache = new WeakMap<DB, ReturnType<typeof compute>>();
const compute = (db: DB) => ({ balance: balance(db.ledger), status: statusIndex(db), byId: new Map(db.members.map((m) => [m.id, m])) });
export const derive = (db: DB) => { let d = cache.get(db); if (!d) cache.set(db, (d = compute(db))); return d; };

/* ---------- toast event bus (avoids state-slot overwrites and double-timer races) ---------- */

let toastId = 0;
const toastListeners = new Set<(notice: ToastNotice) => void>();

export function subscribeToasts(fn: (notice: ToastNotice) => void) {
  toastListeners.add(fn);
  return () => { toastListeners.delete(fn); };
}

export function toast(input: string | ToastInput, tone?: ToastTone | 'ok' | 'err') {
  const normalizedTone: ToastTone =
    typeof input === 'string'
      ? tone === 'err' || tone === 'error'
        ? 'error'
        : tone === 'ok' || !tone
          ? 'success'
          : tone
      : input.tone ?? 'info';

  // Errors always surface even if non-critical action toasts are muted.
  if (normalizedTone !== 'error' && !state.notifPrefs.toasts) return;

  const notice: ToastNotice =
    typeof input === 'string'
      ? { id: ++toastId, text: input, tone: normalizedTone, isAutoHide: normalizedTone !== 'error' }
      : {
          ...input,
          id: ++toastId,
          tone: normalizedTone,
          isAutoHide: input.isAutoHide ?? (normalizedTone !== 'error'),
        };

  toastListeners.forEach((fn) => fn(notice));
}

/* ---------- notification read state & preferences ---------- */

export function markNotificationRead(id: string) {
  if (!state.userId || state.readNotifIds.has(id)) return;
  const next = new Set(state.readNotifIds);
  next.add(id);
  saveReadIds(state.userId, next);
  set({ readNotifIds: next });
}

export function markAllNotificationsRead(ids: string[]) {
  if (!state.userId || ids.length === 0) return;
  const next = new Set(state.readNotifIds);
  let changed = false;
  for (const id of ids) {
    if (!next.has(id)) { next.add(id); changed = true; }
  }
  if (!changed) return;
  saveReadIds(state.userId, next);
  set({ readNotifIds: next });
}

export function updateNotificationPrefs(patch: Partial<NotificationPrefs>) {
  const next = { ...state.notifPrefs, ...patch };
  if (state.userId) saveNotifPrefs(state.userId, next);
  set({ notifPrefs: next });
}

export function setThemeMode(mode: ThemeMode) {
  try { localStorage.setItem(THEME_MODE_KEY, mode); } catch { /* ignore */ }
  set({ themeMode: mode });
}

export function setTextScale(textScale: TextScale) {
  try { localStorage.setItem(TEXT_SCALE_KEY, textScale); } catch { /* ignore */ }
  set({ textScale });
}

/** Runs an action; returns true on success, shows the reason on failure. State is untouched if validation or saving fails. */
export function act(a: Action, ok?: string | ToastInput): boolean {
  try {
    if (!state.db) throw new Error('Data is not loaded.');
    const actor = a.type === 'expirePolls' ? 'system' : state.userId;
    if (!actor) throw new Error('Please sign in again.');
    const next = reduce(state.db, actor, a);
    save(next);
    set({ db: next });
    if (ok) {
      toast(typeof ok === 'string' ? { text: ok, tone: 'success' } : { tone: 'success', ...ok });
    }
    return true;
  } catch (e) {
    toast({ text: (e as Error).message, tone: 'error', isAutoHide: false });
    return false;
  }
}

export function signIn(id: string) {
  localStorage.setItem(USER, id);
  set({
    userId: id,
    readNotifIds: loadReadIds(id),
    notifPrefs: loadNotifPrefs(id),
  });
}

export function signOut() {
  localStorage.removeItem(USER);
  set({
    userId: null,
    readNotifIds: new Set(),
    notifPrefs: { ...DEFAULT_NOTIFICATION_PREFS },
  });
  location.hash = '/';
}

export function resetDemo() {
  localStorage.removeItem(KEY);
  for (const k of Object.keys(localStorage)) {
    if (k.startsWith(NOTIF_READ_PREFIX) || k.startsWith(NOTIF_PREFS_PREFIX)) localStorage.removeItem(k);
  }
  set(load());
  toast({ text: 'Demo data reset to original state', tone: 'info', uniqueId: 'reset-demo' });
}

// another tab changed the data: reload instead of overwriting it with stale state
addEventListener('storage', (e) => {
  if (
    e.key === KEY ||
    e.key === USER ||
    e.key === THEME_MODE_KEY ||
    e.key === TEXT_SCALE_KEY ||
    e.key?.startsWith(NOTIF_READ_PREFIX) ||
    e.key?.startsWith(NOTIF_PREFS_PREFIX)
  ) {
    set(load());
  }
});

function expirePolls() {
  const now = new Date().toISOString();
  if (state.db?.cases.some((c) => c.status === 'polling' && lastPoll(c)!.endsAt <= now)) act({ type: 'expirePolls' });
}
expirePolls();
setInterval(expirePolls, 30_000);
