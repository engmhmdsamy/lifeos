import React, { useMemo, useState } from 'react';
import Icon from '../components/Icon';
import { Card, CardHead, Confirm, EmptyState, Field, Modal } from '../components/ui';
import { useI18n } from '../lib/i18n';
import { useStore } from '../lib/store';
import { isTaskDone, remindersDerived } from '../lib/derive';
import { cls, fmtDate, fmtTime, isoDate, parseISO, relativeDay, todayISO } from '../lib/utils';

export default function Reminders() {
  const { t, lang } = useI18n();
  const { data, add, update, remove } = useStore();
  const [open, setOpen] = useState(false);
  const [form, setForm] = useState({ title: '', date: todayISO(), time: '09:00' });
  const [toDelete, setToDelete] = useState(null);
  const [perm, setPerm] = useState(typeof Notification !== 'undefined' ? Notification.permission : 'denied');

  const derived = useMemo(() => remindersDerived(data), [data]);
  const today = todayISO();
  const todaysTasks = data.tasks.filter((x) => x.dueAt && isoDate(parseISO(x.dueAt)) === today);
  const doneToday = todaysTasks.filter(isTaskDone).length;
  const todaysEvents = data.events.filter((e) => e.startAt && isoDate(parseISO(e.startAt)) === today);

  const save = () => {
    if (!form.title.trim()) return;
    add('reminders', { title: form.title.trim(), at: `${form.date}T${form.time}`, done: false, kind: 'custom' });
    setOpen(false);
    setForm({ title: '', date: todayISO(), time: '09:00' });
  };

  const askPerm = async () => {
    if (typeof Notification === 'undefined') return;
    const p = await Notification.requestPermission();
    setPerm(p);
  };

  return (
    <div className="flex flex-col gap-4">
      <div className="grid md:grid-cols-2 gap-4">
        <Card>
          <CardHead title={t('morningAgenda')} sub={fmtDate(new Date(), lang)} icon={<Icon name="sun" size={16} />} />
          <div className="px-4 pb-4 flex flex-col gap-1.5">
            <div className="text-[12.5px] muted">{todaysTasks.length} {t('todayTasks')} · {todaysEvents.length} {t('upcoming')}</div>
            {todaysEvents.slice(0, 3).map((e) => (
              <div key={e.id} className="text-[12.5px] flex items-center gap-2">
                <span className="w-1.5 h-1.5 rounded-full" style={{ background: 'var(--accent)' }} />
                <span className="truncate flex-1">{e.title}</span>
                <span className="muted text-[11px]">{e.allDay ? '' : fmtTime(e.startAt)}</span>
              </div>
            ))}
          </div>
        </Card>
        <Card>
          <CardHead title={t('eveningReview')} sub={`${doneToday}/${todaysTasks.length}`} icon={<Icon name="moon" size={16} />} />
          <div className="px-4 pb-4">
            <div className="text-[12.5px] muted">
              {doneToday === todaysTasks.length && todaysTasks.length ? t('allCaughtUp') : `${todaysTasks.length - doneToday} ${t('left')}`}
            </div>
          </div>
        </Card>
      </div>

      <Card>
        <CardHead
          title={t('reminders')}
          sub={`${derived.length}`}
          action={<button className="btn btn-sm btn-primary" onClick={() => setOpen(true)}><Icon name="plus" size={14} /> {t('addReminder')}</button>}
        />
        <div className="px-3 pb-3 flex flex-col gap-1">
          {derived.map((r) => (
            <div key={r.id} className="flex items-center gap-2.5 px-2 py-2 rounded-xl row-hover">
              <span className="w-1.5 h-1.5 rounded-full shrink-0" style={{ background: r.tone === 'bad' ? 'var(--bad)' : r.tone === 'warn' ? 'var(--accent)' : 'var(--muted)' }} />
              <div className="min-w-0 flex-1">
                <div className="text-[13px] font-semibold truncate">{r.title}</div>
                <div className="text-[11px] muted">{t(r.kind === 'custom' ? 'reminders' : r.kind === 'debt' ? 'debts' : r.kind)} · {relativeDay(r.at, lang)} {r.at?.includes('T') ? fmtTime(r.at) : ''}</div>
              </div>
              {r.kind === 'custom' ? (
                <button className="p-1.5" onClick={() => update('reminders', r.id.replace('rem-', ''), { done: true })}>
                  <Icon name="check" size={14} className="muted" />
                </button>
              ) : null}
            </div>
          ))}
          {!derived.length ? <EmptyState icon="bell" title={t('allCaughtUp')} /> : null}
        </div>
      </Card>

      <Card>
        <CardHead title={t('notifications')} />
        <div className="px-4 pb-4 flex flex-col gap-2">
          <p className="text-[12px] muted">{t('notificationNote')}</p>
          {perm !== 'granted' ? (
            <button className="btn btn-sm self-start" onClick={askPerm}>{t('enableNotifications')}</button>
          ) : (
            <span className="text-[12px] font-semibold" style={{ color: 'var(--good)' }}>{t('notificationsOn')}</span>
          )}
        </div>
      </Card>

      <Card>
        <CardHead title={t('addReminder')} action={<button className="btn btn-sm" onClick={() => setOpen(true)}><Icon name="plus" size={14} /></button>} />
        <div className="px-3 pb-3 flex flex-col gap-1">
          {data.reminders.map((r) => (
            <div key={r.id} className="flex items-center gap-2.5 px-2 py-2 rounded-xl row-hover">
              <button
                className="w-[18px] h-[18px] rounded-md border grid place-items-center shrink-0"
                style={{ borderColor: r.done ? 'var(--good)' : 'var(--border-strong)', background: r.done ? 'var(--good)' : 'transparent', color: '#fff' }}
                onClick={() => update('reminders', r.id, { done: !r.done })}
              >
                {r.done ? <Icon name="check" size={12} strokeWidth={3} /> : null}
              </button>
              <div className="min-w-0 flex-1">
                <div className={cls('text-[13px] font-semibold truncate', r.done && 'line-through opacity-55')}>{r.title}</div>
                <div className="text-[11px] muted">{r.at ? `${fmtDate(r.at, lang)} · ${fmtTime(r.at)}` : ''}</div>
              </div>
              <button className="p-1.5" onClick={() => setToDelete(r)}><Icon name="trash" size={13} className="muted" /></button>
            </div>
          ))}
          {!data.reminders.length ? <EmptyState icon="bell" title={t('addReminder')} /> : null}
        </div>
      </Card>

      <Modal
        open={open}
        onClose={() => setOpen(false)}
        title={t('addReminder')}
        size="sm"
        footer={
          <>
            <button className="btn" onClick={() => setOpen(false)}>{t('cancel')}</button>
            <button className="btn btn-primary" onClick={save}>{t('save')}</button>
          </>
        }
      >
        <div className="flex flex-col gap-3.5">
          <Field label={t('title')}>
            <input className="input" value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} autoFocus />
          </Field>
          <div className="grid grid-cols-2 gap-3">
            <Field label={t('date')}>
              <input className="input" type="date" value={form.date} onChange={(e) => setForm({ ...form, date: e.target.value })} />
            </Field>
            <Field label={t('time')}>
              <input className="input" type="time" value={form.time} onChange={(e) => setForm({ ...form, time: e.target.value })} />
            </Field>
          </div>
        </div>
      </Modal>

      <Confirm open={!!toDelete} onClose={() => setToDelete(null)} onConfirm={() => { remove('reminders', toDelete.id); setToDelete(null); }} text={t('confirmDelete')} />
    </div>
  );
}
