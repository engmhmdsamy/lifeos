import React, { useMemo, useState } from 'react';
import Icon from '../components/Icon';
import { Card, CardHead, EmptyState, Field, Modal, Segmented } from '../components/ui';
import { useI18n } from '../lib/i18n';
import { useStore } from '../lib/store';
import {
  MONTHS_AR, MONTHS_EN, WEEKDAYS_AR, WEEKDAYS_EN, addDays, addMonths, cls, fmtDate, fmtTime,
  isoDate, isSameDay, monthMatrix, parseISO, relativeDay, startOfWeek, todayISO,
} from '../lib/utils';

const CAT_COLORS = ['#f97316', '#38bdf8', '#a78bfa', '#34d399', '#f472b6', '#fbbf24'];

function colorFor(category, categories) {
  const i = Math.max(0, categories.indexOf(category));
  return CAT_COLORS[i % CAT_COLORS.length];
}

function EventEditor({ open, onClose, initial, date, onSave, settings, tasks, t }) {
  const [form, setForm] = useState(initial || {});
  React.useEffect(() => {
    if (!open) return;
    if (initial) setForm(initial);
    else
      setForm({
        title: '', category: settings.eventCategories[0] || '', description: '', allDay: false,
        startAt: `${date || todayISO()}T09:00`, endAt: `${date || todayISO()}T10:00`, taskId: '',
      });
  }, [open, initial, date, settings]);

  const set = (k, v) => setForm((f) => ({ ...f, [k]: v }));
  const start = String(form.startAt || '').split('T');
  const end = String(form.endAt || '').split('T');

  const save = () => {
    if (!form.title?.trim()) return;
    onSave({
      ...form,
      title: form.title.trim(),
      startAt: form.allDay ? `${start[0]}T00:00` : `${start[0]}T${(start[1] || '09:00').slice(0, 5)}`,
      endAt: form.allDay ? `${end[0] || start[0]}T23:59` : `${end[0] || start[0]}T${(end[1] || '10:00').slice(0, 5)}`,
    });
    onClose();
  };

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={initial?.id ? t('edit') : t('addEvent')}
      footer={
        <>
          <button className="btn" onClick={onClose}>{t('cancel')}</button>
          <button className="btn btn-primary" onClick={save}>{t('save')}</button>
        </>
      }
    >
      <div className="flex flex-col gap-3.5">
        <Field label={t('title')}>
          <input className="input" value={form.title || ''} onChange={(e) => set('title', e.target.value)} autoFocus />
        </Field>
        <Field label={t('category')}>
          <select className="input" value={form.category || ''} onChange={(e) => set('category', e.target.value)}>
            {settings.eventCategories.map((c) => (
              <option key={c} value={c}>{c}</option>
            ))}
          </select>
        </Field>
        <div className="grid grid-cols-2 gap-3">
          <Field label={t('date')}>
            <input
              className="input"
              type="date"
              value={start[0] || ''}
              onChange={(e) => {
                const d = e.target.value;
                set('startAt', `${d}T${(start[1] || '09:00').slice(0, 5)}`);
                set('endAt', `${d}T${(end[1] || '10:00').slice(0, 5)}`);
              }}
            />
          </Field>
          <Field label={t('endDate')}>
            <input className="input" type="date" value={end[0] || ''} onChange={(e) => set('endAt', `${e.target.value}T${(end[1] || '10:00').slice(0, 5)}`)} />
          </Field>
          {!form.allDay ? (
            <>
              <Field label={t('startTime')}>
                <input className="input" type="time" value={(start[1] || '').slice(0, 5)} onChange={(e) => set('startAt', `${start[0]}T${e.target.value}`)} />
              </Field>
              <Field label={t('endTime')}>
                <input className="input" type="time" value={(end[1] || '').slice(0, 5)} onChange={(e) => set('endAt', `${end[0] || start[0]}T${e.target.value}`)} />
              </Field>
            </>
          ) : null}
        </div>
        <label className="flex items-center gap-2 text-sm font-semibold">
          <input type="checkbox" checked={!!form.allDay} onChange={(e) => set('allDay', e.target.checked)} />
          {t('all')} اليوم
        </label>
        <Field label={t('linkedTask')}>
          <select className="input" value={form.taskId || ''} onChange={(e) => set('taskId', e.target.value)}>
            <option value="">—</option>
            {tasks.filter((x) => x.status !== 'completed').map((x) => (
              <option key={x.id} value={x.id}>{x.title}</option>
            ))}
          </select>
        </Field>
        <Field label={t('description')}>
          <textarea className="input" value={form.description || ''} onChange={(e) => set('description', e.target.value)} rows={2} />
        </Field>
      </div>
    </Modal>
  );
}

export default function CalendarPage() {
  const { t, lang } = useI18n();
  const { data, settings, add, update, remove } = useStore();
  const [view, setView] = useState('month');
  const [cursor, setCursor] = useState(new Date());
  const [editor, setEditor] = useState({ open: false, event: null, date: null });
  const [dragId, setDragId] = useState(null);

  const months = lang === 'ar' ? MONTHS_AR : MONTHS_EN;
  const weekdays = lang === 'ar' ? WEEKDAYS_AR : WEEKDAYS_EN;
  const cats = settings.eventCategories;
  const eventsSorted = useMemo(() => [...data.events].sort((a, b) => new Date(a.startAt) - new Date(b.startAt)), [data.events]);

  const eventsOn = (d) => eventsSorted.filter((e) => e.startAt && isoDate(parseISO(e.startAt)) === isoDate(d));
  const tasksOn = (d) => data.tasks.filter((x) => x.dueAt && isoDate(parseISO(x.dueAt)) === isoDate(d) && x.status !== 'completed');

  const monthCells = useMemo(() => monthMatrix(cursor.getFullYear(), cursor.getMonth(), settings.weekStart), [cursor, settings.weekStart]);
  const weekDays = useMemo(() => {
    const s = startOfWeek(cursor, settings.weekStart);
    return Array.from({ length: 7 }, (_, i) => addDays(s, i));
  }, [cursor, settings.weekStart]);

  const save = (payload) => {
    if (editor.event?.id) update('events', editor.event.id, payload);
    else add('events', payload);
    setEditor({ open: false, event: null, date: null });
  };

  const moveEvent = (id, day) => {
    const ev = data.events.find((x) => x.id === id);
    if (!ev) return;
    const s = String(ev.startAt).split('T');
    const e = String(ev.endAt || ev.startAt).split('T');
    update('events', id, { startAt: `${isoDate(day)}T${s[1] || '09:00'}`, endAt: `${isoDate(day)}T${e[1] || '10:00'}` });
  };

  const title = view === 'day' ? fmtDate(cursor, lang) : `${months[cursor.getMonth()]} ${cursor.getFullYear()}`;

  return (
    <div className="flex flex-col gap-4">
      <Card>
        <div className="p-3 flex flex-wrap items-center gap-2">
          <div className="flex items-center gap-1">
            <button className="btn btn-ghost btn-icon btn-sm" onClick={() => setCursor(view === 'month' ? addMonths(cursor, -1) : addDays(cursor, view === 'week' ? -7 : -1))}>
              <Icon name="chevronLeft" size={18} className={lang === 'ar' ? 'rotate-180' : ''} />
            </button>
            <button className="btn btn-ghost btn-sm" onClick={() => setCursor(new Date())}>{t('today')}</button>
            <button className="btn btn-ghost btn-icon btn-sm" onClick={() => setCursor(view === 'month' ? addMonths(cursor, 1) : addDays(cursor, view === 'week' ? 7 : 1))}>
              <Icon name="chevronRight" size={18} className={lang === 'ar' ? 'rotate-180' : ''} />
            </button>
          </div>
          <div className="text-[14px] font-bold">{title}</div>
          <div className="ms-auto flex items-center gap-2">
            <button className="btn btn-primary btn-sm" onClick={() => setEditor({ open: true, event: null, date: isoDate(cursor) })}>
              <Icon name="plus" size={15} />
            </button>
          </div>
          <div className="order-3 w-full md:order-none md:w-auto md:ms-auto overflow-x-auto">
            <Segmented
              value={view}
              onChange={setView}
              options={[
                { value: 'month', label: t('month') },
                { value: 'week', label: t('week') },
                { value: 'day', label: t('day') },
                { value: 'agenda', label: t('agenda') },
              ]}
            />
          </div>
        </div>
      </Card>

      {view === 'month' ? (
        <Card className="overflow-hidden">
          <div className="grid grid-cols-7 border-b border-[var(--border)]">
            {weekdays.map((d) => (
              <div key={d} className="text-[11px] font-bold muted text-center py-2">{d}</div>
            ))}
          </div>
          <div className="grid grid-cols-7">
            {monthCells.map((d, i) => {
              const inMonth = d.getMonth() === cursor.getMonth();
              const isToday = isSameDay(d, new Date());
              const evs = eventsOn(d);
              const tks = tasksOn(d);
              return (
                <div
                  key={i}
                  className={cls('min-h-[76px] md:min-h-[104px] border-b border-e border-[var(--border)] p-1 md:p-1.5 relative', !inMonth && 'opacity-40')}
                  onDragOver={(e) => e.preventDefault()}
                  onDrop={() => {
                    if (dragId) moveEvent(dragId, d);
                    setDragId(null);
                  }}
                  onClick={() => setEditor({ open: true, event: null, date: isoDate(d) })}
                >
                  <div className="flex items-center justify-between">
                    <span
                      className="text-[11.5px] font-bold w-5 h-5 grid place-items-center rounded-full tabular-nums"
                      style={isToday ? { background: 'var(--accent)', color: '#1a0f04' } : { color: 'var(--muted)' }}
                    >
                      {d.getDate()}
                    </span>
                  </div>
                  <div className="flex flex-col gap-0.5 mt-0.5">
                    {evs.slice(0, 2).map((e) => (
                      <button
                        key={e.id}
                        draggable
                        onDragStart={() => setDragId(e.id)}
                        onClick={(ev) => {
                          ev.stopPropagation();
                          setEditor({ open: true, event: e, date: null });
                        }}
                        className="text-[10px] md:text-[11px] font-semibold text-start truncate rounded px-1 py-0.5"
                        style={{ background: `${colorFor(e.category, cats)}22`, color: colorFor(e.category, cats) }}
                      >
                        {!e.allDay ? <span className="hidden md:inline">{fmtTime(e.startAt)} </span> : null}{e.title}
                      </button>
                    ))}
                    {evs.length > 2 ? <span className="text-[10px] muted px-1">+{evs.length - 2}</span> : null}
                    {tks.slice(0, 1).map((x) => (
                      <span key={x.id} className="text-[10px] muted truncate px-1">◦ {x.title}</span>
                    ))}
                  </div>
                </div>
              );
            })}
          </div>
        </Card>
      ) : null}

      {view === 'week' ? (
        <div className="grid grid-cols-1 md:grid-cols-7 gap-2">
          {weekDays.map((d) => (
            <Card key={isoDate(d)} className={cls('overflow-hidden', isSameDay(d, new Date()) && 'ring-1')}>
              <div className="px-2.5 py-2 border-b border-[var(--border)] flex items-center justify-between">
                <span className="text-[11.5px] font-bold muted">{weekdays[(d.getDay() + 1) % 7]}</span>
                <span className="text-[12px] font-bold tabular-nums">{d.getDate()}</span>
              </div>
              <div className="p-1.5 flex flex-col gap-1 min-h-[70px]">
                {eventsOn(d).map((e) => (
                  <button
                    key={e.id}
                    onClick={() => setEditor({ open: true, event: e, date: null })}
                    className="text-[11px] font-semibold text-start rounded px-1.5 py-1 truncate"
                    style={{ background: `${colorFor(e.category, cats)}22`, color: colorFor(e.category, cats) }}
                  >
                    {!e.allDay ? fmtTime(e.startAt) : ''} {e.title}
                  </button>
                ))}
                {tasksOn(d).map((x) => (
                  <span key={x.id} className="text-[10.5px] muted truncate px-1.5">◦ {x.title}</span>
                ))}
                {!eventsOn(d).length && !tasksOn(d).length ? (
                  <button className="text-[10.5px] muted py-3" onClick={() => setEditor({ open: true, event: null, date: isoDate(d) })}>
                    +
                  </button>
                ) : null}
              </div>
            </Card>
          ))}
        </div>
      ) : null}

      {view === 'day' ? (
        <Card>
          <CardHead
            title={fmtDate(cursor, lang)}
            action={
              <button className="btn btn-sm btn-primary" onClick={() => setEditor({ open: true, event: null, date: isoDate(cursor) })}>
                <Icon name="plus" size={14} /> {t('addEvent')}
              </button>
            }
          />
          <div className="px-3 pb-4 flex flex-col gap-1.5">
            {eventsOn(cursor).map((e) => (
              <button key={e.id} onClick={() => setEditor({ open: true, event: e, date: null })} className="flex items-center gap-3 p-2.5 rounded-xl text-start" style={{ background: 'var(--surface-2)' }}>
                <div className="w-1 self-stretch rounded-full" style={{ background: colorFor(e.category, cats) }} />
                <div className="min-w-0 flex-1">
                  <div className="text-[13.5px] font-semibold truncate">{e.title}</div>
                  <div className="text-[11.5px] muted">
                    {e.allDay ? t('all') : `${fmtTime(e.startAt)} — ${fmtTime(e.endAt)}`} · {e.category}
                  </div>
                </div>
              </button>
            ))}
            {tasksOn(cursor).length ? (
              <div className="mt-2">
                <div className="text-[11.5px] font-bold muted mb-1">{t('todayTasks')}</div>
                {tasksOn(cursor).map((x) => (
                  <div key={x.id} className="text-[12.5px] py-1.5 flex items-center gap-2">
                    <span className="w-1.5 h-1.5 rounded-full" style={{ background: 'var(--accent)' }} />
                    {x.title}
                  </div>
                ))}
              </div>
            ) : null}
            {!eventsOn(cursor).length && !tasksOn(cursor).length ? <EmptyState icon="calendar" title={t('noEvents')} /> : null}
          </div>
        </Card>
      ) : null}

      {view === 'agenda' ? (
        <Card>
          <CardHead title={t('agenda')} />
          <div className="px-3 pb-4 flex flex-col gap-3">
            {Array.from({ length: 14 }, (_, i) => addDays(new Date(), i))
              .filter((d) => eventsOn(d).length || tasksOn(d).length)
              .map((d) => (
                <div key={isoDate(d)}>
                  <div className="text-[11.5px] font-bold muted mb-1.5">
                    {relativeDay(d, lang)} · {fmtDate(d, lang)}
                  </div>
                  <div className="flex flex-col gap-1">
                    {eventsOn(d).map((e) => (
                      <button key={e.id} onClick={() => setEditor({ open: true, event: e, date: null })} className="flex items-center gap-2.5 p-2 rounded-lg text-start" style={{ background: 'var(--surface-2)' }}>
                        <span className="w-1.5 h-1.5 rounded-full" style={{ background: colorFor(e.category, cats) }} />
                        <span className="text-[13px] font-semibold truncate flex-1">{e.title}</span>
                        <span className="text-[11px] muted">{e.allDay ? '' : fmtTime(e.startAt)}</span>
                      </button>
                    ))}
                    {tasksOn(d).map((x) => (
                      <div key={x.id} className="text-[12px] muted px-2.5">◦ {x.title}</div>
                    ))}
                  </div>
                </div>
              ))}
            {!data.events.length ? <EmptyState icon="calendar" title={t('noEvents')} /> : null}
          </div>
        </Card>
      ) : null}

      <EventEditor
        open={editor.open}
        onClose={() => setEditor({ open: false, event: null, date: null })}
        initial={editor.event}
        date={editor.date}
        onSave={save}
        settings={settings}
        tasks={data.tasks}
        t={t}
      />

      {editor.open && editor.event?.id ? (
        <div className="flex justify-end">
          <button className="btn btn-sm" onClick={() => { remove('events', editor.event.id); setEditor({ open: false, event: null, date: null }); }}>
            <Icon name="trash" size={14} /> {t('delete')}
          </button>
        </div>
      ) : null}
    </div>
  );
}
