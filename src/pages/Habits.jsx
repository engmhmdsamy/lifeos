import React, { useState } from 'react';
import Icon from '../components/Icon';
import { Heatmap } from '../components/charts';
import { Card, CardHead, Confirm, EmptyState, Field, Modal, Progress } from '../components/ui';
import { useI18n } from '../lib/i18n';
import { useStore } from '../lib/store';
import { habitLast7, habitStreak, lastNDays } from '../lib/derive';
import { WEEKDAYS_AR, WEEKDAYS_EN, cls, isoDate, parseISO, todayISO } from '../lib/utils';

function HabitEditor({ open, onClose, initial, onSave, t }) {
  const [form, setForm] = useState(initial || {});
  React.useEffect(() => {
    if (!open) return;
    setForm(initial || { title: '', type: 'daily', target: 1, unit: '', icon: 'flame' });
  }, [open, initial]);
  return (
    <Modal
      open={open}
      onClose={onClose}
      title={initial?.id ? t('edit') : t('addHabit')}
      size="sm"
      footer={
        <>
          <button className="btn" onClick={onClose}>{t('cancel')}</button>
          <button className="btn btn-primary" onClick={() => { if (form.title?.trim()) { onSave({ ...form, title: form.title.trim(), target: Number(form.target) || 1 }); onClose(); } }}>{t('save')}</button>
        </>
      }
    >
      <div className="flex flex-col gap-3.5">
        <Field label={t('title')}>
          <input className="input" value={form.title || ''} onChange={(e) => setForm({ ...form, title: e.target.value })} autoFocus />
        </Field>
        <div className="grid grid-cols-2 gap-3">
          <Field label={t('type')}>
            <select className="input" value={form.type} onChange={(e) => setForm({ ...form, type: e.target.value })}>
              <option value="daily">{t('daily')}</option>
              <option value="weekly">{t('weekly')}</option>
            </select>
          </Field>
          <Field label={t('target')}>
            <input className="input" type="number" value={form.target || 1} onChange={(e) => setForm({ ...form, target: e.target.value })} />
          </Field>
        </div>
        <Field label={t('unit')}>
          <input className="input" value={form.unit || ''} onChange={(e) => setForm({ ...form, unit: e.target.value })} placeholder="صفحة / دقيقة / تمرين" />
        </Field>
      </div>
    </Modal>
  );
}

export default function Habits() {
  const { t, lang } = useI18n();
  const { data, settings, add, update, remove } = useStore();
  const [open, setOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [toDelete, setToDelete] = useState(null);
  const weekdays = lang === 'ar' ? WEEKDAYS_AR : WEEKDAYS_EN;

  const toggle = (habit) => {
    const key = todayISO();
    const log = { ...(habit.log || {}) };
    if (log[key]) delete log[key];
    else log[key] = true;
    update('habits', habit.id, { log });
  };

  const weekTotal = data.habits.reduce((s, h) => {
    const log = h.log || {};
    return s + lastNDays(7).filter((d) => log[isoDate(d)]).length;
  }, 0);

  return (
    <div className="flex flex-col gap-4">
      <div className="flex items-center justify-between">
        <div className="text-[13px] muted">{t('last7')}: <b className="text-[var(--text)]">{weekTotal}</b> {t('checkIn')}</div>
        <button className="btn btn-primary btn-sm" onClick={() => { setEditing(null); setOpen(true); }}>
          <Icon name="plus" size={15} /> {t('addHabit')}
        </button>
      </div>

      <div className="grid md:grid-cols-2 gap-4">
        {data.habits.map((h) => {
          const streak = habitStreak(h);
          const days = habitLast7(h).map((d) => ({ ...d, short: weekdays[(parseISO(d.label).getDay() + 1) % 7].slice(0, 2) }));
          const doneToday = !!(h.log || {})[todayISO()];
          const weekCount = days.filter((d) => d.on).length;
          return (
            <Card key={h.id}>
              <div className="p-4">
                <div className="flex items-start gap-2.5">
                  <div className="w-9 h-9 rounded-xl grid place-items-center shrink-0" style={{ background: 'var(--accent-soft)', color: 'var(--accent)' }}>
                    <Icon name="flame" size={17} />
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="text-[14px] font-bold truncate">{h.title}</div>
                    <div className="text-[11.5px] muted mt-0.5 flex items-center gap-2">
                      <span>{t(h.type)}</span>
                      {h.target > 1 ? <span>· {h.target} {h.unit}</span> : null}
                      <span className="flex items-center gap-1">· <Icon name="flame" size={11} /> {streak} {t('streak')}</span>
                    </div>
                  </div>
                  <button className="btn btn-ghost btn-icon btn-sm" onClick={() => { setEditing(h); setOpen(true); }}><Icon name="edit" size={14} /></button>
                  <button className="btn btn-ghost btn-icon btn-sm" onClick={() => setToDelete(h)}><Icon name="trash" size={14} /></button>
                </div>

                <div className="mt-3">
                  <Heatmap days={days} />
                </div>

                <div className="flex items-center justify-between mt-3">
                  <span className="text-[11.5px] muted">{weekCount}/7 {t('thisWeek')}</span>
                  <button
                    className="btn btn-sm"
                    style={doneToday ? { borderColor: 'var(--good)', color: 'var(--good)' } : undefined}
                    onClick={() => toggle(h)}
                  >
                    <Icon name={doneToday ? 'check' : 'plus'} size={14} /> {doneToday ? t('done') : t('checkIn')}
                  </button>
                </div>
              </div>
            </Card>
          );
        })}
      </div>

      {!data.habits.length ? (
        <Card>
          <EmptyState icon="flame" title={t('noHabits')} action={<button className="btn btn-primary" onClick={() => { setEditing(null); setOpen(true); }}><Icon name="plus" size={16} /> {t('addHabit')}</button>} />
        </Card>
      ) : null}

      <HabitEditor open={open} onClose={() => setOpen(false)} initial={editing} t={t} onSave={(payload) => (editing?.id ? update('habits', editing.id, payload) : add('habits', { ...payload, log: {} }))} />
      <Confirm open={!!toDelete} onClose={() => setToDelete(null)} onConfirm={() => { remove('habits', toDelete.id); setToDelete(null); }} text={t('confirmDelete')} />
    </div>
  );
}
