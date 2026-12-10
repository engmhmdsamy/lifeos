import React, { useMemo, useState } from 'react';
import Icon from '../components/Icon';
import { Ring } from '../components/charts';
import { Card, CardHead, Confirm, EmptyState, Field, Modal, Progress, Segmented } from '../components/ui';
import { useI18n } from '../lib/i18n';
import { useStore } from '../lib/store';
import { goalProgress, plannedVsDone } from '../lib/derive';
import { addDays, addMonths, cls, fmtDate, isoDate, startOfMonth, startOfWeek, todayISO, uid } from '../lib/utils';

const TYPES = ['daily', 'weekly', 'monthly', 'yearly'];

function GoalEditor({ open, onClose, initial, onSave, t }) {
  const [form, setForm] = useState(initial || {});
  const [step, setStep] = useState('');
  React.useEffect(() => {
    if (!open) return;
    setForm(
      initial || {
        title: '', description: '', type: 'monthly', startAt: todayISO(),
        endAt: isoDate(addMonths(new Date(), 1)), steps: [], progress: 0, status: 'active',
      },
    );
    setStep('');
  }, [open, initial]);

  const set = (k, v) => setForm((f) => ({ ...f, [k]: v }));
  const addStep = () => {
    if (!step.trim()) return;
    set('steps', [...(form.steps || []), { id: uid('gs'), title: step.trim(), done: false }]);
    setStep('');
  };

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={initial?.id ? t('edit') : t('addGoal')}
      footer={
        <>
          <button className="btn" onClick={onClose}>{t('cancel')}</button>
          <button className="btn btn-primary" onClick={() => { if (form.title?.trim()) { onSave({ ...form, title: form.title.trim() }); onClose(); } }}>{t('save')}</button>
        </>
      }
    >
      <div className="flex flex-col gap-3.5">
        <Field label={t('title')}>
          <input className="input" value={form.title || ''} onChange={(e) => set('title', e.target.value)} autoFocus />
        </Field>
        <Field label={t('description')}>
          <textarea className="input" value={form.description || ''} onChange={(e) => set('description', e.target.value)} rows={2} />
        </Field>
        <div>
          <span className="label">{t('type')}</span>
          <div className="flex gap-1.5 flex-wrap">
            {TYPES.map((x) => (
              <button key={x} type="button" className="chip" data-active={form.type === x} onClick={() => set('type', x)}>{t(x)}</button>
            ))}
          </div>
        </div>
        <div className="grid grid-cols-2 gap-3">
          <Field label={t('startDate')}>
            <input className="input" type="date" value={form.startAt || ''} onChange={(e) => set('startAt', e.target.value)} />
          </Field>
          <Field label={t('endDate')}>
            <input className="input" type="date" value={form.endAt || ''} onChange={(e) => set('endAt', e.target.value)} />
          </Field>
        </div>
        <div>
          <span className="label">{t('steps')}</span>
          <div className="flex flex-col gap-1.5">
            {(form.steps || []).map((s) => (
              <div key={s.id} className="flex items-center gap-2 px-2 py-1.5 rounded-lg" style={{ background: 'var(--surface-2)' }}>
                <button
                  type="button"
                  className="w-4 h-4 rounded border grid place-items-center shrink-0"
                  style={{ borderColor: s.done ? 'var(--good)' : 'var(--border-strong)', background: s.done ? 'var(--good)' : 'transparent', color: '#fff' }}
                  onClick={() => set('steps', form.steps.map((x) => (x.id === s.id ? { ...x, done: !x.done } : x)))}
                >
                  {s.done ? <Icon name="check" size={11} strokeWidth={3} /> : null}
                </button>
                <span className={cls('text-[13px] flex-1 truncate', s.done && 'line-through opacity-60')}>{s.title}</span>
                <button type="button" className="muted" onClick={() => set('steps', form.steps.filter((x) => x.id !== s.id))}>
                  <Icon name="x" size={14} />
                </button>
              </div>
            ))}
            <div className="flex gap-2">
              <input className="input" value={step} onChange={(e) => setStep(e.target.value)} onKeyDown={(e) => e.key === 'Enter' && (e.preventDefault(), addStep())} placeholder={t('addStep')} />
              <button type="button" className="btn btn-icon" onClick={addStep}><Icon name="plus" size={16} /></button>
            </div>
          </div>
        </div>
      </div>
    </Modal>
  );
}

export default function Goals() {
  const { t, lang } = useI18n();
  const { data, settings, add, update, remove } = useStore();
  const [filter, setFilter] = useState('all');
  const [open, setOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [toDelete, setToDelete] = useState(null);
  const [newStep, setNewStep] = useState({});

  const goals = useMemo(() => (filter === 'all' ? data.goals : data.goals.filter((g) => g.type === filter)), [data.goals, filter]);

  const week = plannedVsDone(data.tasks, startOfWeek(new Date(), settings.weekStart), addDays(startOfWeek(new Date(), settings.weekStart), 6));
  const monthStart = startOfMonth(new Date());
  const month = plannedVsDone(data.tasks, monthStart, new Date(monthStart.getFullYear(), monthStart.getMonth() + 1, 0));

  const addStepTo = (goal) => {
    const title = (newStep[goal.id] || '').trim();
    if (!title) return;
    update('goals', goal.id, { steps: [...(goal.steps || []), { id: uid('gs'), title, done: false }] });
    setNewStep((s) => ({ ...s, [goal.id]: '' }));
  };

  return (
    <div className="flex flex-col gap-4">
      <div className="grid md:grid-cols-2 gap-4">
        <Card>
          <CardHead title={t('plannedVsDone')} sub={t('thisWeek')} />
          <div className="px-4 pb-4">
            <div className="flex items-end justify-between mb-2">
              <span className="text-[26px] font-extrabold tabular-nums">{week.done}<span className="text-[15px] muted font-semibold">/{week.planned}</span></span>
              <span className="text-[12px] muted">{week.pct}%</span>
            </div>
            <Progress value={week.pct} height={8} />
          </div>
        </Card>
        <Card>
          <CardHead title={t('plannedVsDone')} sub={t('thisMonth')} />
          <div className="px-4 pb-4">
            <div className="flex items-end justify-between mb-2">
              <span className="text-[26px] font-extrabold tabular-nums">{month.done}<span className="text-[15px] muted font-semibold">/{month.planned}</span></span>
              <span className="text-[12px] muted">{month.pct}%</span>
            </div>
            <Progress value={month.pct} height={8} />
          </div>
        </Card>
      </div>

      <div className="flex items-center gap-2 flex-wrap">
        <Segmented
          value={filter}
          onChange={setFilter}
          options={[{ value: 'all', label: t('all') }, ...TYPES.map((x) => ({ value: x, label: t(x) }))]}
        />
        <button className="btn btn-primary btn-sm ms-auto" onClick={() => { setEditing(null); setOpen(true); }}>
          <Icon name="plus" size={15} /> {t('addGoal')}
        </button>
      </div>

      <div className="grid md:grid-cols-2 gap-4">
        {goals.map((g) => {
          const prog = goalProgress(g);
          return (
            <Card key={g.id}>
              <div className="p-4">
                <div className="flex items-start gap-3">
                  <Ring value={prog} size={56} thickness={6} />
                  <div className="min-w-0 flex-1">
                    <div className="flex items-start gap-2">
                      <div className="min-w-0 flex-1">
                        <div className="text-[14px] font-bold truncate">{g.title}</div>
                        <div className="flex items-center gap-1.5 mt-1">
                          <span className="badge">{t(g.type)}</span>
                          {g.endAt ? <span className="text-[11px] muted">{fmtDate(g.endAt, lang)}</span> : null}
                        </div>
                      </div>
                      <button className="btn btn-ghost btn-icon btn-sm" onClick={() => { setEditing(g); setOpen(true); }}>
                        <Icon name="edit" size={14} />
                      </button>
                      <button className="btn btn-ghost btn-icon btn-sm" onClick={() => setToDelete(g)}>
                        <Icon name="trash" size={14} />
                      </button>
                    </div>
                    {g.description ? <div className="text-[12px] muted mt-2 line-clamp-2">{g.description}</div> : null}
                  </div>
                </div>

                <div className="mt-3 flex flex-col gap-1">
                  {(g.steps || []).map((s) => (
                    <button
                      key={s.id}
                      className="flex items-center gap-2 text-start px-1.5 py-1 rounded-lg row-hover"
                      onClick={() => update('goals', g.id, { steps: g.steps.map((x) => (x.id === s.id ? { ...x, done: !x.done } : x)) })}
                    >
                      <span
                        className="w-4 h-4 rounded border grid place-items-center shrink-0"
                        style={{ borderColor: s.done ? 'var(--good)' : 'var(--border-strong)', background: s.done ? 'var(--good)' : 'transparent', color: '#fff' }}
                      >
                        {s.done ? <Icon name="check" size={11} strokeWidth={3} /> : null}
                      </span>
                      <span className={cls('text-[12.5px]', s.done && 'line-through opacity-60')}>{s.title}</span>
                    </button>
                  ))}
                  <div className="flex gap-1.5 mt-1">
                    <input
                      className="input h-8 text-[12.5px]"
                      value={newStep[g.id] || ''}
                      onChange={(e) => setNewStep((s) => ({ ...s, [g.id]: e.target.value }))}
                      onKeyDown={(e) => e.key === 'Enter' && (e.preventDefault(), addStepTo(g))}
                      placeholder={t('addStep')}
                    />
                    <button className="btn btn-sm btn-icon" onClick={() => addStepTo(g)}><Icon name="plus" size={14} /></button>
                  </div>
                </div>
              </div>
            </Card>
          );
        })}
      </div>

      {!goals.length ? (
        <Card>
          <EmptyState
            icon="target"
            title={t('noGoals')}
            action={<button className="btn btn-primary" onClick={() => { setEditing(null); setOpen(true); }}><Icon name="plus" size={16} /> {t('addGoal')}</button>}
          />
        </Card>
      ) : null}

      <GoalEditor open={open} onClose={() => setOpen(false)} initial={editing} t={t} onSave={(payload) => (editing?.id ? update('goals', editing.id, payload) : add('goals', payload))} />
      <Confirm open={!!toDelete} onClose={() => setToDelete(null)} onConfirm={() => { remove('goals', toDelete.id); setToDelete(null); }} text={t('confirmDelete')} />
    </div>
  );
}
