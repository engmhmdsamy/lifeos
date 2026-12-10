import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { api } from './lib/api';
import { I18nProvider, useI18n } from './lib/i18n';
import { StoreProvider, useStore } from './lib/store';
import { cls, downloadJSON, fmtDate, isoDate, todayISO, uid } from './lib/utils';
import Icon from './components/Icon';
import { Card, Field, Modal, Progress, Sheet } from './components/ui';
import Auth from './pages/Auth';
import Dashboard from './pages/Dashboard';
import Tasks from './pages/Tasks';
import CalendarPage from './pages/Calendar';
import Goals from './pages/Goals';
import Projects from './pages/Projects';
import Finance from './pages/Finance';
import Notes from './pages/Notes';
import Habits from './pages/Habits';
import Reminders from './pages/Reminders';
import Reports from './pages/Reports';
import SettingsPage from './pages/Settings';
import QuickAdd from './components/QuickAdd';
import GlobalSearch from './components/GlobalSearch';

const NAV = [
  { key: 'dashboard', icon: 'grid' },
  { key: 'tasks', icon: 'checkSquare' },
  { key: 'calendar', icon: 'calendar' },
  { key: 'goals', icon: 'target' },
  { key: 'projects', icon: 'folder' },
  { key: 'finance', icon: 'wallet' },
  { key: 'notes', icon: 'note' },
  { key: 'habits', icon: 'flame' },
  { key: 'reminders', icon: 'bell' },
  { key: 'reports', icon: 'chart' },
  { key: 'settings', icon: 'settings' },
];

const MOBILE_NAV = ['dashboard', 'tasks', 'calendar', 'finance'];

function useRoute() {
  const [route, setRoute] = useState(() => (location.hash.replace('#/', '') || 'dashboard').split('?')[0]);
  useEffect(() => {
    const onHash = () => setRoute(location.hash.replace('#/', '') || 'dashboard');
    window.addEventListener('hashchange', onHash);
    return () => window.removeEventListener('hashchange', onHash);
  }, []);
  const go = useCallback((r) => {
    location.hash = '#/' + r;
    setRoute(r);
  }, []);
  return [route, go];
}

function NavList({ route, go, onNavigate }) {
  const { t } = useI18n();
  return (
    <nav className="flex flex-col gap-0.5">
      {NAV.map((item) => (
        <button
          key={item.key}
          className="navlink text-start"
          data-active={route === item.key}
          onClick={() => {
            go(item.key);
            onNavigate?.();
          }}
        >
          <Icon name={item.icon} size={18} />
          <span className="truncate">{t(item.key)}</span>
        </button>
      ))}
    </nav>
  );
}

function SaveBadge() {
  const { saveStatus } = useStore();
  const { t } = useI18n();
  if (saveStatus === 'idle') return null;
  const map = {
    saving: { text: t('saving'), color: 'var(--muted)' },
    saved: { text: t('saved'), color: 'var(--good)' },
    error: { text: t('offline'), color: 'var(--bad)' },
  };
  const s = map[saveStatus] || map.saved;
  return (
    <span className="text-[11px] font-semibold hidden sm:inline" style={{ color: s.color }}>
      {s.text}
    </span>
  );
}

function Shell() {
  const { t, lang } = useI18n();
  const { data, settings, setModule } = useStore();
  const [route, go] = useRoute();
  const [drawer, setDrawer] = useState(false);
  const [quick, setQuick] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);

  useEffect(() => {
    const onKey = (e) => {
      const tag = (e.target?.tagName || '').toLowerCase();
      const typing = tag === 'input' || tag === 'textarea' || tag === 'select' || e.target?.isContentEditable;
      if ((e.key === 'k' || e.key === 'K') && (e.metaKey || e.ctrlKey)) {
        e.preventDefault();
        setSearchOpen(true);
        return;
      }
      if (typing) return;
      if (e.key === '/') {
        e.preventDefault();
        setSearchOpen(true);
      } else if (e.key === 'n' || e.key === 'N') {
        e.preventDefault();
        setQuick(true);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  const pageTitle = t(route);
  const pages = {
    dashboard: <Dashboard go={go} />,
    tasks: <Tasks />,
    calendar: <CalendarPage />,
    goals: <Goals />,
    projects: <Projects />,
    finance: <Finance />,
    notes: <Notes />,
    habits: <Habits />,
    reminders: <Reminders />,
    reports: <Reports />,
    settings: <SettingsPage />,
  };

  const today = new Date();

  return (
    <div className="min-h-dvh">
      {/* Desktop sidebar */}
      <aside className="hidden lg:flex fixed inset-y-0 start-0 w-[250px] flex-col border-e border-[var(--border)] bg-[var(--surface)] px-3 py-4 z-30">
        <div className="flex items-center gap-2.5 px-2 mb-5">
          <div
            className="w-9 h-9 rounded-xl grid place-items-center font-black text-[15px]"
            style={{ background: 'var(--accent)', color: '#1a0f04' }}
          >
            L
          </div>
          <div className="leading-tight">
            <div className="text-[15px] font-extrabold tracking-tight">LIFE OS</div>
            <div className="text-[11px] muted">{settings.name || t('tagline')}</div>
          </div>
        </div>
        <NavList route={route} go={go} />
        <div className="mt-auto pt-3 border-t border-[var(--border)]">
          <button className="navlink w-full text-start" onClick={() => setSearchOpen(true)}>
            <Icon name="search" size={18} />
            <span>{t('search')}</span>
            <span className="ms-auto badge" dir="ltr">⌘K</span>
          </button>
          <div className="px-2 pt-3 text-[11px] muted">{fmtDate(today, lang)}</div>
        </div>
      </aside>

      {/* Mobile drawer */}
      <Sheet open={drawer} onClose={() => setDrawer(false)}>
        <div className="flex items-center justify-between px-1 mb-4">
          <div className="flex items-center gap-2.5">
            <div
              className="w-9 h-9 rounded-xl grid place-items-center font-black"
              style={{ background: 'var(--accent)', color: '#1a0f04' }}
            >
              L
            </div>
            <div className="text-[15px] font-extrabold">LIFE OS</div>
          </div>
          <button className="btn btn-ghost btn-icon btn-sm" onClick={() => setDrawer(false)} aria-label="close">
            <Icon name="x" size={18} />
          </button>
        </div>
        <NavList route={route} go={go} onNavigate={() => setDrawer(false)} />
      </Sheet>

      <div className="lg:ms-[250px] min-h-dvh flex flex-col">
        {/* Top bar */}
        <header className="sticky top-0 z-20 bg-[color-mix(in_srgb,var(--bg)_88%,transparent)] backdrop-blur border-b border-[var(--border)]">
          <div className="flex items-center gap-2 px-3 md:px-6 h-14">
            <button className="btn btn-ghost btn-icon lg:hidden" onClick={() => setDrawer(true)} aria-label={t('menu')}>
              <Icon name="menu" size={20} />
            </button>
            <div className="min-w-0">
              <div className="text-[15px] font-bold leading-tight truncate">{pageTitle}</div>
              <div className="text-[11px] muted lg:hidden">{fmtDate(today, lang)}</div>
            </div>
            <div className="ms-auto flex items-center gap-1.5">
              <SaveBadge />
              <button className="btn btn-ghost btn-icon" onClick={() => setSearchOpen(true)} aria-label={t('search')}>
                <Icon name="search" size={18} />
              </button>
              <button
                className="btn btn-primary btn-icon"
                onClick={() => setQuick(true)}
                aria-label={t('quickAdd')}
              >
                <Icon name="plus" size={20} />
              </button>
            </div>
          </div>
        </header>

        <main className="flex-1 px-3 md:px-6 py-4 md:py-6 pb-24 lg:pb-8 max-w-[1180px] w-full mx-auto">
          <div key={route} className="fade-up">
            {pages[route] || <Dashboard go={go} />}
          </div>
        </main>

        {/* Mobile bottom nav */}
        <nav className="lg:hidden fixed bottom-0 inset-x-0 z-30 border-t border-[var(--border)] bg-[var(--surface)] pb-[env(safe-area-inset-bottom)]">
          <div className="grid grid-cols-5">
            {MOBILE_NAV.map((k) => {
              const item = NAV.find((n) => n.key === k);
              const active = route === k;
              return (
                <button
                  key={k}
                  onClick={() => go(k)}
                  className="flex flex-col items-center gap-1 py-2.5"
                  style={{ color: active ? 'var(--accent)' : 'var(--muted)' }}
                >
                  <Icon name={item.icon} size={20} />
                  <span className="text-[10.5px] font-semibold">{t(k)}</span>
                </button>
              );
            })}
            <button
              onClick={() => setDrawer(true)}
              className="flex flex-col items-center gap-1 py-2.5"
              style={{ color: 'var(--muted)' }}
            >
              <Icon name="menu" size={20} />
              <span className="text-[10.5px] font-semibold">{t('more')}</span>
            </button>
          </div>
        </nav>
      </div>

      <QuickAdd open={quick} onClose={() => setQuick(false)} go={go} />
      <GlobalSearch open={searchOpen} onClose={() => setSearchOpen(false)} go={go} />
    </div>
  );
}

function Boot() {
  const [session, setSession] = useState(null);
  const [checking, setChecking] = useState(true);

  const check = useCallback(async () => {
    setChecking(true);
    try {
      const me = await api.me();
      setSession(me);
    } catch {
      setSession({ setup: false, authed: false, error: true });
    }
    setChecking(false);
  }, []);

  useEffect(() => {
    check();
  }, [check]);

  if (checking) {
    return (
      <div className="min-h-dvh grid place-items-center">
        <div className="flex flex-col items-center gap-3">
          <div
            className="w-12 h-12 rounded-2xl grid place-items-center font-black text-lg animate-pulse"
            style={{ background: 'var(--accent)', color: '#1a0f04' }}
          >
            L
          </div>
          <div className="text-sm muted">…</div>
        </div>
      </div>
    );
  }

  if (!session?.setup || !session?.authed) {
    return <Auth mode={session?.setup ? 'login' : 'setup'} onDone={check} />;
  }

  return (
    <StoreProvider onSignedOut={() => setSession({ ...session, authed: false })}>
      <ShellWithTheme />
    </StoreProvider>
  );
}

function ShellWithTheme() {
  const { settings, setModule } = useStore();
  const { lang } = useI18n();
  useEffect(() => {
    const root = document.documentElement;
    root.classList.toggle('dark', settings.theme !== 'light');
    root.setAttribute('dir', lang === 'ar' ? 'rtl' : 'ltr');
    root.setAttribute('lang', lang);
    const meta = document.querySelector('meta[name="theme-color"]');
    if (meta) meta.setAttribute('content', settings.theme === 'light' ? '#f4f4f6' : '#08080a');
  }, [settings.theme, lang]);
  return <Shell />;
}

export default function App() {
  const [lang, setLang] = useState(() => localStorage.getItem('lifeos.lang') || 'ar');
  useEffect(() => {
    localStorage.setItem('lifeos.lang', lang);
  }, [lang]);
  return (
    <I18nProvider lang={lang}>
      <LangBridge setLang={setLang} />
      <Boot />
    </I18nProvider>
  );
}

function LangBridge({ setLang }) {
  // Expose language switching to Settings via a custom event (keeps providers simple).
  useEffect(() => {
    const onSet = (e) => setLang(e.detail);
    window.addEventListener('lifeos:set-lang', onSet);
    return () => window.removeEventListener('lifeos:set-lang', onSet);
  }, [setLang]);
  return null;
}
