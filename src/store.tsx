import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { DomainError, MOVED_ON, memberById, reduce } from './domain';
import { seed } from './seed';
import type { Action, DB, Member, NotifPrefs, TextScale } from './types';

const K = {
  db: 'prtu-welfare:v2',
  user: 'prtu-welfare:user',
  scale: 'prtu-welfare:text-scale',
  hide: 'prtu-welfare:hide-balance',
  read: (id: string) => `prtu-welfare:notif-read:${id}`,
  prefs: (id: string) => `prtu-welfare:notif-prefs:${id}`,
};
const DEFAULT_PREFS: NotifPrefs = { polls: true, dues: true, cases: true, toasts: true };

function load<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key);
    return raw == null ? fallback : (JSON.parse(raw) as T);
  } catch {
    return fallback;
  }
}

/* ── Overlays: one sheet and one modal at a time ── */
export type Sheet =
  | { kind: 'orb' }
  | { kind: 'dues'; memberId: string; upToMonth?: string }
  | { kind: 'receipt'; ledgerId: string }
  | { kind: 'approve'; caseId: string }
  | { kind: 'review'; caseId: string }
  | { kind: 'evidence'; caseId: string }
  | { kind: 'sanction'; caseId: string }
  | { kind: 'disburse'; caseId: string }
  | { kind: 'handover'; caseId: string }
  | { kind: 'addMember' };
export type Modal =
  | { kind: 'duesPaid'; amount: number; months: string[]; ledgerId: string; mode: string; memberId: string }
  | { kind: 'completed'; caseId: string }
  | { kind: 'qr' }
  | { kind: 'confirm'; title: string; body: string; confirm: string; onConfirm: () => void }
  | { kind: 'photo'; src: string; name: string };

export interface Toast {
  id: number;
  tone: 'ok' | 'warn' | 'err';
  text: string;
}

interface Store {
  db: DB;
  now: number;
  me: Member | undefined;
  dispatch: (a: Action) => DB | null;
  signIn: (id: string) => void;
  signOut: () => void;
  resetDemo: () => void;
  scale: TextScale;
  setScale: (s: TextScale) => void;
  hideBalance: boolean;
  setHideBalance: (v: boolean) => void;
  prefs: NotifPrefs;
  setPrefs: (p: NotifPrefs) => void;
  readIds: string[];
  markRead: (ids: string[]) => void;
  toasts: Toast[];
  toast: (text: string, tone?: Toast['tone']) => void;
  dismissToast: (id: number) => void;
  sheet: Sheet | null;
  openSheet: (s: Sheet | null) => void;
  modal: Modal | null;
  openModal: (m: Modal | null) => void;
}

const Ctx = createContext<Store | null>(null);
export const useStore = () => useContext(Ctx)!;

export function StoreProvider({ children }: { children: ReactNode }) {
  const [db, setDb] = useState<DB>(() => load<DB | null>(K.db, null) ?? seed());
  const [userId, setUserId] = useState<string | null>(() => load<string | null>(K.user, null));
  const [now, setNow] = useState(Date.now);
  const [scale, setScaleState] = useState<TextScale>(() => load<TextScale>(K.scale, 'standard'));
  const [hideBalance, setHideState] = useState(() => load(K.hide, false));
  const [toasts, setToasts] = useState<Toast[]>([]);
  const [sheet, openSheet] = useState<Sheet | null>(null);
  const [modal, openModal] = useState<Modal | null>(null);
  const [rev, setRev] = useState(0); // bumps per-user prefs/read state
  const dbRef = useRef(db);
  dbRef.current = db;

  const me = userId ? memberById(db, userId) : undefined;

  const dismissToast = useCallback((id: number) => {
    setToasts((t) => t.filter((x) => x.id !== id));
  }, []);

  const toast = useCallback((text: string, tone: Toast['tone'] = 'ok') => {
    const id = Date.now() + Math.random();
    setToasts((t) => [...t.slice(-2), { id, tone, text }]);
    setTimeout(() => setToasts((t) => t.filter((x) => x.id !== id)), tone === 'err' ? 5000 : 3200);
  }, []);

  const persist = useCallback(
    (next: DB) => {
      try {
        localStorage.setItem(K.db, JSON.stringify(next));
      } catch (e) {
        if (e instanceof DOMException && e.name === 'QuotaExceededError') toast('Device storage full — remove older photos', 'err');
        else throw e;
      }
      setDb(next);
    },
    [toast],
  );

  const dispatch = useCallback(
    (a: Action): DB | null => {
      if (!userId) return null;
      try {
        const next = reduce(dbRef.current, userId, a, Date.now());
        persist(next);
        return next;
      } catch (e) {
        if (e instanceof DomainError) {
          toast(e.message === MOVED_ON ? `${MOVED_ON} · Refreshed` : e.message, 'err');
          return null;
        }
        throw e;
      }
    },
    [userId, persist, toast],
  );

  // Clock + automatic poll expiry every 30s.
  useEffect(() => {
    const tick = () => {
      const t = Date.now();
      setNow(t);
      const next = reduce(dbRef.current, 'system', { type: 'expirePolls' }, t);
      if (next !== dbRef.current) persist(next);
    };
    tick();
    const id = setInterval(tick, 30_000);
    return () => clearInterval(id);
  }, [persist]);

  // Cross-tab sync.
  useEffect(() => {
    const onStorage = (e: StorageEvent) => {
      if (e.key === K.db && e.newValue) setDb(JSON.parse(e.newValue));
      if (e.key === K.user) setUserId(e.newValue ? JSON.parse(e.newValue) : null);
      if (e.key === K.scale && e.newValue) setScaleState(JSON.parse(e.newValue));
      if (e.key === K.hide && e.newValue) setHideState(JSON.parse(e.newValue));
      if (e.key?.startsWith('prtu-welfare:notif')) setRev((r) => r + 1);
    };
    window.addEventListener('storage', onStorage);
    return () => window.removeEventListener('storage', onStorage);
  }, []);

  useEffect(() => {
    document.documentElement.dataset.scale = scale;
  }, [scale]);

  const save = (key: string, v: unknown) => {
    try {
      localStorage.setItem(key, JSON.stringify(v));
    } catch {
      /* preferences are best-effort */
    }
  };

  const value = useMemo<Store>(() => {
    void rev;
    const prefs = userId ? { ...DEFAULT_PREFS, ...load<Partial<NotifPrefs>>(K.prefs(userId), {}) } : DEFAULT_PREFS;
    const readIds = userId ? load<string[]>(K.read(userId), []) : [];
    const safeToast = (text: string, tone: Toast['tone'] = 'ok') => {
      if (tone !== 'err' && !prefs.toasts) return;
      toast(text, tone);
    };
    return {
      db,
      now,
      me,
      dispatch,
      signIn: (id) => {
        save(K.user, id);
        setUserId(id);
      },
      signOut: () => {
        localStorage.removeItem(K.user);
        setUserId(null);
        openSheet(null);
        openModal(null);
        location.hash = '#/';
      },
      resetDemo: () => {
        const fresh = seed();
        persist(fresh);
        openSheet(null);
        openModal(null);
        safeToast('Demo data restored');
      },
      scale,
      setScale: (s) => {
        save(K.scale, s);
        setScaleState(s);
      },
      hideBalance,
      setHideBalance: (v) => {
        save(K.hide, v);
        setHideState(v);
      },
      prefs,
      setPrefs: (p) => {
        if (userId) save(K.prefs(userId), p);
        setRev((r) => r + 1);
      },
      readIds,
      markRead: (ids) => {
        if (!userId) return;
        save(K.read(userId), Array.from(new Set([...readIds, ...ids])).slice(-400));
        setRev((r) => r + 1);
      },
      toasts,
      toast: safeToast,
      dismissToast,
      sheet,
      openSheet,
      modal,
      openModal,
    };
  }, [db, now, me, userId, dispatch, persist, scale, hideBalance, toasts, toast, dismissToast, sheet, modal, rev]);

  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

/* ── Hash router ── */
export function useRoute(): string {
  const [hash, setHash] = useState(() => location.hash.slice(1) || '/');
  useEffect(() => {
    const on = () => setHash(location.hash.slice(1) || '/');
    window.addEventListener('hashchange', on);
    return () => window.removeEventListener('hashchange', on);
  }, []);
  return hash;
}
let inAppDepth = 0; // in-app pushes, so Back never leaves the app
export const go = (path: string) => {
  inAppDepth++;
  location.hash = `#${path}`;
};
export const back = (fallback = '/') => {
  if (inAppDepth > 0) {
    inAppDepth--;
    history.back();
  } else location.replace(`#${fallback}`);
};

/* ── Files ── */
/** Resize photos to 640px JPEG so they fit in localStorage. PDFs and SVGs pass through. */
export function compressImage(file: File, max = 640): Promise<{ name: string; dataUrl: string; size: number }> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('Could not read the file.'));
    reader.onload = () => {
      const src = reader.result as string;
      if (!file.type.startsWith('image/') || file.type === 'image/svg+xml') return resolve({ name: file.name, dataUrl: src, size: file.size });
      const img = new Image();
      img.onerror = () => reject(new Error('This image could not be opened.'));
      img.onload = () => {
        const k = Math.min(1, max / Math.max(img.width, img.height));
        const c = document.createElement('canvas');
        c.width = Math.round(img.width * k);
        c.height = Math.round(img.height * k);
        c.getContext('2d')!.drawImage(img, 0, 0, c.width, c.height);
        const dataUrl = c.toDataURL('image/jpeg', 0.78);
        resolve({ name: file.name.replace(/\.\w+$/, '') + '.jpg', dataUrl, size: Math.round((dataUrl.length * 3) / 4) });
      };
      img.src = src;
    };
    reader.readAsDataURL(file);
  });
}

export function downloadText(name: string, text: string, type = 'text/csv') {
  const url = URL.createObjectURL(new Blob([text], { type }));
  const a = document.createElement('a');
  a.href = url;
  a.download = name;
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
