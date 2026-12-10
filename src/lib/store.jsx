import React, { createContext, useContext, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { api } from './api';
import { addDays, addMonths, monthKey, parseISO, startOfMonth, uid } from './utils';

export const defaultSettings = {
  name: '',
  lang: 'ar',
  theme: 'dark',
  currency: 'EGP',
  weekStart: 6,
  taskCategories: ['شغل', 'شخصي', 'صحة', 'دراسة', 'بيت', 'مال'],
  eventCategories: ['موعد', 'اجتماع', 'شخصي', 'شغل', 'صحة'],
  noteCategories: ['عام', 'شغل', 'شخصي', 'أفكار', 'اجتماع'],
  incomeCategories: ['راتب', 'بيع', 'مشروع', 'هدية', 'أخرى'],
  expenseCategories: ['أكل', 'مواصلات', 'فواتير', 'بيت', 'صحة', 'تعليم', 'تسوق', 'أخرى'],
  accounts: [
    { id: 'cash', name: 'cash' },
    { id: 'bank', name: 'bank' },
  ],
  openingCash: 0,
  openingBank: 0,
  morningTime: '08:00',
  eveningTime: '21:00',
  readingGoal: 0,
};

const EMPTY = {
  settings: defaultSettings,
  tasks: [],
  projects: [],
  events: [],
  goals: [],
  txns: [],
  budgets: [],
  debts: [],
  notes: [],
  habits: [],
  reminders: [],
};

const StoreCtx = createContext(null);
export const useStore = () => useContext(StoreCtx);

const CACHE_KEY = 'lifeos.cache.v1';

function withDefaults(docs) {
  const out = { ...EMPTY };
  for (const k of Object.keys(EMPTY)) {
    if (Array.isArray(EMPTY[k])) out[k] = Array.isArray(docs?.[k]) ? docs[k] : [];
    else out[k] = { ...defaultSettings, ...(docs?.[k] || {}) };
  }
  return out;
}

export function StoreProvider({ children, onSignedOut }) {
  const [data, setData] = useState(() => {
    try {
      const raw = localStorage.getItem(CACHE_KEY);
      return raw ? withDefaults(JSON.parse(raw)) : withDefaults({});
    } catch {
      return withDefaults({});
    }
  });
  const [ready, setReady] = useState(false);
  const [saveStatus, setSaveStatus] = useState('idle');
  const [loadError, setLoadError] = useState(null);
  const pending = useRef(new Map());
  const timers = useRef(new Map());

  const flush = useCallback(async (module) => {
    const value = pending.current.get(module);
    pending.current.delete(module);
    try {
      setSaveStatus('saving');
      await api.putDoc(module, value);
      setSaveStatus('saved');
    } catch (err) {
      if (err.status === 401) {
        onSignedOut?.();
        return;
      }
      setSaveStatus('error');
    }
  }, [onSignedOut]);

  const persist = useCallback(
    (module, value) => {
      pending.current.set(module, value);
      const t = timers.current.get(module);
      if (t) clearTimeout(t);
      timers.current.set(
        module,
        setTimeout(() => flush(module), 500),
      );
    },
    [flush],
  );

  const setModule = useCallback(
    (module, updater) => {
      setData((prev) => {
        const nextValue = typeof updater === 'function' ? updater(prev[module]) : updater;
        const next = { ...prev, [module]: nextValue };
        try {
          localStorage.setItem(CACHE_KEY, JSON.stringify(next));
        } catch {
          /* cache is best effort */
        }
        persist(module, nextValue);
        return next;
      });
    },
    [persist],
  );

  const load = useCallback(async () => {
    try {
      const res = await api.state();
      const docs = withDefaults(res.docs || {});
      docs.settings = { ...docs.settings, name: docs.settings.name || res.name || '' };
      setData(docs);
      try {
        localStorage.setItem(CACHE_KEY, JSON.stringify(docs));
      } catch {
        /* ignore */
      }
      setLoadError(null);
      setReady(true);
      return true;
    } catch (err) {
      setReady(true);
      if (err.status === 401) onSignedOut?.();
      else setLoadError(err.message);
      return false;
    }
  }, [onSignedOut]);

  // Load server state once on mount.
  useEffect(() => {
    load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Materialise monthly recurring transactions for the current month.
  useEffect(() => {
    if (!ready) return;
    const current = monthKey(new Date());
    const missing = [];
    for (const t of data.txns) {
      if (t.recurring !== 'monthly' || t.auto) continue;
      const already = data.txns.some((x) => x.auto && x.sourceId === t.id && String(x.date).slice(0, 7) === current);
      if (already) continue;
      const base = parseISO(t.date);
      if (!base || monthKey(base) >= current) continue;
      missing.push({
        ...t,
        id: uid('txn'),
        date: current + '-' + String(base.getDate()).padStart(2, '0'),
        auto: true,
        sourceId: t.id,
        createdAt: new Date().toISOString(),
      });
    }
    if (missing.length) setModule('txns', (prev) => [...prev, ...missing]);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [ready]);

  const add = useCallback(
    (module, item) => {
      const withId = { id: item.id || uid(module.slice(0, 3)), createdAt: new Date().toISOString(), ...item };
      setModule(module, (prev) => [withId, ...prev]);
      return withId;
    },
    [setModule],
  );

  const update = useCallback(
    (module, id, patch) => {
      setModule(module, (prev) =>
        prev.map((x) => (x.id === id ? { ...x, ...(typeof patch === 'function' ? patch(x) : patch), updatedAt: new Date().toISOString() } : x)),
      );
    },
    [setModule],
  );

  const remove = useCallback(
    (module, id) => setModule(module, (prev) => prev.filter((x) => x.id !== id)),
    [setModule],
  );

  const toggleTask = useCallback(
    (id) => {
      setModule('tasks', (prev) => {
        const task = prev.find((t) => t.id === id);
        if (!task) return prev;
        const nowDone = task.status !== 'completed';
        const next = prev.map((t) =>
          t.id === id
            ? { ...t, status: nowDone ? 'completed' : 'not_started', completedAt: nowDone ? new Date().toISOString() : null }
            : t,
        );
        if (nowDone && task.recurrence && task.recurrence !== 'none' && task.dueAt) {
          const base = parseISO(task.dueAt);
          let nextDate = base;
          if (task.recurrence === 'daily') nextDate = addDays(base, 1);
          if (task.recurrence === 'weekly') nextDate = addDays(base, 7);
          if (task.recurrence === 'monthly') nextDate = addMonths(base, 1);
          next.unshift({
            ...task,
            id: uid('tsk'),
            status: 'not_started',
            completedAt: null,
            dueAt: nextDate.toISOString(),
            createdAt: new Date().toISOString(),
          });
        }
        return next;
      });
    },
    [setModule],
  );

  const value = useMemo(
    () => ({
      data,
      ready,
      loadError,
      saveStatus,
      setModule,
      add,
      update,
      remove,
      toggleTask,
      reload: load,
      settings: data.settings,
    }),
    [data, ready, loadError, saveStatus, setModule, add, update, remove, toggleTask, load],
  );

  return <StoreCtx.Provider value={value}>{children}</StoreCtx.Provider>;
}
