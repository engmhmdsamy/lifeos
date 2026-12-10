import React, { useEffect, useMemo, useState } from 'react';
import Icon from './Icon';
import { useI18n } from '../lib/i18n';
import { useStore } from '../lib/store';
import { fmtMoney, fmtDate } from '../lib/utils';
import { Modal } from './ui';

export default function GlobalSearch({ open, onClose, go }) {
  const { t, lang } = useI18n();
  const { data, settings } = useStore();
  const [q, setQ] = useState('');

  useEffect(() => {
    if (open) setQ('');
  }, [open]);

  const results = useMemo(() => {
    const term = q.trim().toLowerCase();
    if (!term) return [];
    const hit = (s) => String(s || '').toLowerCase().includes(term);
    const out = [];
    for (const x of data.tasks) if (hit(x.title) || hit(x.description)) out.push({ kind: 'tasks', icon: 'checkSquare', title: x.title, sub: x.dueAt ? fmtDate(x.dueAt, lang) : '', id: x.id });
    for (const x of data.projects) if (hit(x.name) || hit(x.description)) out.push({ kind: 'projects', icon: 'folder', title: x.name, sub: x.deadline ? fmtDate(x.deadline, lang) : '', id: x.id });
    for (const x of data.notes) if (hit(x.title) || hit(x.body) || (x.tags || []).some(hit)) out.push({ kind: 'notes', icon: 'note', title: x.title, sub: (x.body || '').slice(0, 60), id: x.id });
    for (const x of data.goals) if (hit(x.title)) out.push({ kind: 'goals', icon: 'target', title: x.title, sub: t(x.type) || '', id: x.id });
    for (const x of data.events) if (hit(x.title)) out.push({ kind: 'calendar', icon: 'calendar', title: x.title, sub: fmtDate(x.startAt, lang), id: x.id });
    for (const x of data.txns) if (hit(x.note) || hit(x.category)) out.push({ kind: 'finance', icon: 'wallet', title: x.note || x.category, sub: `${fmtMoney(x.amount, settings.currency, lang)} · ${fmtDate(x.date, lang)}`, id: x.id });
    for (const x of data.debts) if (hit(x.person) || hit(x.note)) out.push({ kind: 'finance', icon: 'wallet', title: x.person, sub: fmtMoney(x.amount, settings.currency, lang), id: x.id });
    for (const x of data.habits) if (hit(x.title)) out.push({ kind: 'habits', icon: 'flame', title: x.title, sub: '', id: x.id });
    return out.slice(0, 30);
  }, [q, data, lang, settings.currency, t]);

  const grouped = results.reduce((acc, r) => {
    (acc[r.kind] = acc[r.kind] || []).push(r);
    return acc;
  }, {});

  return (
    <Modal open={open} onClose={onClose} title={t('search')} size="lg">
      <div className="flex items-center gap-2 px-3 h-11 rounded-xl bg-[var(--surface-2)] border border-[var(--border)] focus-within:border-[var(--accent)]">
        <Icon name="search" size={16} className="muted" />
        <input
          className="bg-transparent border-0 outline-none flex-1 text-sm"
          value={q}
          onChange={(e) => setQ(e.target.value)}
          placeholder={t('searchPlaceholder')}
          autoFocus
        />
        {q ? (
          <button onClick={() => setQ('')} className="muted" aria-label="clear">
            <Icon name="x" size={15} />
          </button>
        ) : null}
      </div>

      <div className="mt-3 max-h-[60dvh] overflow-y-auto">
        {q && !results.length ? <div className="text-sm muted text-center py-8">{t('noResults')}</div> : null}
        {Object.entries(grouped).map(([kind, items]) => (
          <div key={kind} className="mb-3">
            <div className="text-[11.5px] font-bold muted px-1 mb-1.5">{t(kind)}</div>
            <div className="flex flex-col">
              {items.map((r) => (
                <button
                  key={r.kind + r.id}
                  className="flex items-center gap-2.5 px-2 py-2 rounded-lg row-hover text-start"
                  onClick={() => {
                    go(r.kind);
                    onClose();
                  }}
                >
                  <Icon name={r.icon} size={15} className="muted shrink-0" />
                  <span className="text-[13.5px] font-semibold truncate">{r.title}</span>
                  <span className="text-[11.5px] muted truncate ms-auto">{r.sub}</span>
                </button>
              ))}
            </div>
          </div>
        ))}
      </div>
    </Modal>
  );
}
