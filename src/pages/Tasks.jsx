import React, { useMemo, useState } from 'react';
import Icon from '../components/Icon';
import TaskRow from '../components/TaskRow';
import { Card, CardHead, Confirm, EmptyState, Field, Modal } from '../components/ui';
import { useI18n } from '../lib/i18n';
import { useStore } from '../lib/store';
import { isTaskDone, isTaskOverdue } from '../lib/derive';
import { cls, fmtDate, parseISO, todayISO, uid } from '../lib/utils';

const PRIORITIES = ['low', 'medium', 'high', 'urgent'];
const STATUSES = ['not_started', 'in_progress', 'completed', 'cancelled'];
const RECURRENCE = ['none', 'daily', 'weekly', 'monthly'];

const splitDT = (iso) => {
  if (!iso) return { date: '', time: '' };
  const [date, time] = String(iso).split('T');
  return { date, time: (time || '').slice(0, 5) };
};

function emptyTask(settings) {
  return {
    title: '',
    description: '',
    category: settings.taskCategories[0] || '',
    priority: 'medium',
    status: 'not_started',
    startAt: '',
    dueAt: todayISO() + 'T18:00',
    recurrence: 'none',
    subtasks: [],
    notes: '',
    projectId: '',
    goalId: '',
  };
}

export function TaskEditor({ open, onClose, initial, onSave, settings, projects, goals, t, lang }) {
  const [form, setForm] = useState(initial || emptyTask(settings));
  const [sub, setSub] = useState('');
  const [err, setErr] = useState('');

  React.useEffect(() => {
    if (open) {
      setForm(initial || emptyTask(settings));
      setErr('');
    }
  }, [open, initial, settings]);

  const set = (k, v) => setForm((f) => ({ ...f, [k]: v }));
  const start = splitDT(form.startAt);
  const due = splitDT(form.dueAt);

  const save = () => {
    if (!form.title.trim()) {
      setErr(t('title'));
      return;
    }
    const payload = {
      ...form,
      title: form.title.trim(),
      startAt: start.date ? `${start.date}T${start.time || '09:00'}` : null,
      dueAt: due.date ? `${due.date}T${due.time || '23:59'}` : null,
    };
    onSave(payload);
    onClose();
  };

  const addSub = () => {
    if (!sub.trim()) return;
    set('subtasks', [...(form.subtasks || []), { id: uid('st'), title: sub.trim(), done: false }]);
    setSub('');
  };

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={initial?.id ? t('edit') : t('addTask')}
      size="lg"
      footer={
        <>
          <button className="btn" onClick={onClose}>
            {t('cancel')}
          </button>
          <button className="btn btn-primary" onClick={save}>
            {t('save')}
          </button>
        </>
      }
    >
      <div className="flex flex-col gap-3.5">
        <Field label={t('title')}>
          <input className="input" value={form.title} onChange={(e) => set('title', e.target.value)} autoFocus placeholder={t('quickAddHint')} />
        </Field>
        {err ? <div className="text-[12px]" style={{ color: 'var(--bad)' }}>{err}</div> : null}

        <Field label={t('description')}>
          <textarea className="input" value={form.description || ''} onChange={(e) => set('description', e.target.value)} rows={2} />
        </Field>

        <div className="grid grid-cols-2 gap-3">
          <Field label={t('category')}>
            <select className="input" value={form.category} onChange={(e) => set('category', e.target.value)}>
              {settings.taskCategories.map((c) => (
                <option key={c} value={c}>{c}</option>
              ))}
            </select>
          </Field>
          <Field label={t('status')}>
            <select className="input" value={form.status} onChange={(e) => set('status', e.target.value)}>
              {STATUSES.map((s) => (
                <option key={s} value={s}>{t(s === 'not_started' ? 'notStarted' : s === 'in_progress' ? 'inProgress' : s)}</option>
              ))}
            </select>
          </Field>
        </div>

        <div>
          <span className="label">{t('priority')}</span>
          <div className="flex gap-1.5 flex-wrap">
            {PRIORITIES.map((p) => (
              <button key={p} className="chip" data-active={form.priority === p} onClick={() => set('priority', p)} type="button">
                {t(p)}
              </button>
            ))}
          </div>
        </div>

        <div className="grid grid-cols-2 gap-3">
          <Field label={t('startDate')}>
            <input className="input" type="date" value={start.date} onChange={(e) => set('startAt', e.target.value ? `${e.target.value}T${start.time || '09:00'}` : '')} />
          </Field>
          <Field label={t('startTime')}>
            <input className="input" type="time" value={start.time} onChange={(e) => set('startAt', start.date ? `${start.date}T${e.target.value}` : '')} />
          </Field>
          <Field label={t('deadline')}>
            <input className="input" type="date" value={due.date} onChange={(e) => set('dueAt', e.target.value ? `${e.target.value}T${due.time || '23:59'}` : '')} />
          </Field>
          <Field label={t('time')}>
            <input className="input" type="time" value={due.time} onChange={(e) => set('dueAt', due.date ? `${due.date}T${e.target.value}` : '')} />
          </Field>
        </div>

        <div className="grid grid-cols-2 gap-3">
          <Field label={t('project')}>
            <select className="input" value={form.projectId || ''} onChange={(e) => set('projectId', e.target.value)}>
              <option value="">—</option>
              {projects.map((p) => (
                <option key={p.id} value={p.id}>{p.name}</option>
              ))}
            </select>
          </Field>
          <Field label={t('goal')}>
            <select className="input" value={form.goalId || ''} onChange={(e) => set('goalId', e.target.value)}>
              <option value="">—</option>
              {goals.map((g) => (
                <option key={g.id} value={g.id}>{g.title}</option>
              ))}
            </select>
          </Field>
        </div>

        <Field label={t('recurrence')}>
          <select className="input" value={form.recurrence || 'none'} onChange={(e) => set('recurrence', e.target.value)}>
            {RECURRENCE.map((r) => (
              <option key={r} value={r}>{t(r)}</option>
            ))}
          </select>
        </Field>

        <div>
          <span className="label">{t('subtasks')}</span>
          <div className="flex flex-col gap-1.5">
            {(form.subtasks || []).map((s) => (
              <div key={s.id} className="flex items-center gap-2 px-2 py-1.5 rounded-lg" style={{ background: 'var(--surface-2)' }}>
                <button
                  type="button"
                  className="w-4 h-4 rounded border grid place-items-center shrink-0"
                  style={{ borderColor: s.done ? 'var(--good)' : 'var(--border-strong)', background: s.done ? 'var(--good)' : 'transparent', color: '#fff' }}
                  onClick={() => set('subtasks', form.subtasks.map((x) => (x.id === s.id ? { ...x, done: !x.done } : x)))}
                >
                  {s.done ? <Icon name="check" size={11} strokeWidth={3} /> : null}
                </button>
                <span className={cls('text-[13px] flex-1 truncate', s.done && 'line-through opacity-60')}>{s.title}</span>
                <button type="button" className="muted" onClick={() => set('subtasks', form.subtasks.filter((x) => x.id !== s.id))}>
                  <Icon name="x" size={14} />
                </button>
              </div>
            ))}
            <div className="flex gap-2">
              <input
                className="input"
                value={sub}
                onChange={(e) => setSub(e.target.value)}
                onKeyDown={(e) => e.key === 'Enter' && (e.preventDefault(), addSub())}
                placeholder={t('addStep')}
              />
              <button type="button" className="btn btn-icon" onClick={addSub}>
                <Icon name="plus" size={16} />
              </button>
            </div>
          </div>
        </div>

        <Field label={t('notesField')}>
          <textarea className="input" value={form.notes || ''} onChange={(e) => set('notes', e.target.value)} rows={2} />
        </Field>
      </div>
    </Modal>
  );
}

export default function Tasks() {
  const { t, lang } = useI18n();
  const { data, settings, add, update, remove, toggleTask } = useStore();
  const [filter, setFilter] = useState('active');
  const [q, setQ] = useState('');
  const [sort, setSort] = useState('due');
  const [editing, setEditing] = useState(null);
  const [open, setOpen] = useState(false);
  const [toDelete, setToDelete] = useState(null);

  const projectById = useMemo(() => Object.fromEntries(data.projects.map((p) => [p.id, p])), [data.projects]);

  const filtered = useMemo(() => {
    let list = [...data.tasks];
    if (filter === 'active') list = list.filter((x) => !isTaskDone(x) && x.status !== 'cancelled');
    if (filter === 'completed') list = list.filter(isTaskDone);
    if (filter === 'overdue') list = list.filter(isTaskOverdue);
    if (q.trim()) {
      const s = q.trim().toLowerCase();
      list = list.filter((x) => x.title.toLowerCase().includes(s) || (x.description || '').toLowerCase().includes(s));
    }
    const prioRank = { urgent: 0, high: 1, medium: 2, low: 3 };
    if (sort === 'due') list.sort((a, b) => new Date(a.dueAt || '2999-01-01') - new Date(b.dueAt || '2999-01-01'));
    if (sort === 'priority') list.sort((a, b) => (prioRank[a.priority] ?? 9) - (prioRank[b.priority] ?? 9));
    if (sort === 'created') list.sort((a, b) => new Date(b.createdAt || 0) - new Date(a.createdAt || 0));
    return list;
  }, [data.tasks, filter, q, sort]);

  const overdue = filtered.filter(isTaskOverdue);
  const rest = filtered.filter((x) => !isTaskOverdue(x));
  const doneCount = data.tasks.filter(isTaskDone).length;

  const saveTask = (payload) => {
    if (editing?.id) update('tasks', editing.id, payload);
    else add('tasks', payload);
    setEditing(null);
  };

  const Section = ({ title, items, tone }) => (
    <>
      {items.length ? (
        <div className="px-3 pb-3">
          <div className="text-[11.5px] font-bold px-2 pt-2 pb-1" style={{ color: tone || 'var(--muted)' }}>
            {title} · {items.length}
          </div>
          <div className="flex flex-col divide-y divide-[var(--border)]">
            {items.map((task) => (
              <div key={task.id} className="relative group">
                <TaskRow
                  task={task}
                  t={t}
                  lang={lang}
                  project={projectById[task.projectId]}
                  onToggle={toggleTask}
                  onOpen={() => {
                    setEditing(task);
                    setOpen(true);
                  }}
                />
                <button
                  className="absolute top-2 end-1 opacity-0 group-hover:opacity-100 transition-opacity p-1.5 rounded-lg"
                  style={{ background: 'var(--surface)' }}
                  onClick={() => setToDelete(task)}
                  aria-label={t('delete')}
                >
                  <Icon name="trash" size={14} className="muted" />
                </button>
              </div>
            ))}
          </div>
        </div>
      ) : null}
    </>
  );

  return (
    <div className="flex flex-col gap-4">
      <Card>
        <div className="p-3 flex flex-col gap-2.5">
          <div className="flex gap-2">
            <div className="flex items-center gap-2 px-3 h-10 rounded-xl bg-[var(--surface-2)] border border-[var(--border)] flex-1 focus-within:border-[var(--accent)]">
              <Icon name="search" size={15} className="muted" />
              <input
                className="bg-transparent border-0 outline-none flex-1 text-[13.5px]"
                value={q}
                onChange={(e) => setQ(e.target.value)}
                placeholder={t('searchTasks')}
              />
            </div>
            <button
              className="btn btn-primary"
              onClick={() => {
                setEditing(null);
                setOpen(true);
              }}
            >
              <Icon name="plus" size={16} /> <span className="hidden sm:inline">{t('addTask')}</span>
            </button>
          </div>
          <div className="flex gap-1.5 overflow-x-auto pb-0.5">
            {[
              { k: 'active', label: t('activeTasks') },
              { k: 'all', label: t('allTasks') },
              { k: 'overdue', label: t('overdue') },
              { k: 'completed', label: `${t('doneTasks')} (${doneCount})` },
            ].map((f) => (
              <button key={f.k} className="chip" data-active={filter === f.k} onClick={() => setFilter(f.k)}>
                {f.label}
              </button>
            ))}
            <div className="ms-auto flex gap-1.5">
              {[
                { k: 'due', label: t('deadline') },
                { k: 'priority', label: t('priority') },
                { k: 'created', label: t('createdAt') },
              ].map((s) => (
                <button key={s.k} className="chip" data-active={sort === s.k} onClick={() => setSort(s.k)}>
                  {s.label}
                </button>
              ))}
            </div>
          </div>
        </div>
      </Card>

      <Card>
        <CardHead title={t('tasks')} sub={`${filtered.length} ${t('count')}`} />
        {filtered.length ? (
          <>
            <Section title={t('overdueSection')} items={overdue} tone="var(--bad)" />
            <Section title={filter === 'completed' ? t('doneTasks') : t('activeTasks')} items={rest} />
          </>
        ) : (
          <EmptyState
            icon="checkSquare"
            title={t('noTasks')}
            hint={t('addFirstTask')}
            action={
              <button className="btn btn-primary" onClick={() => { setEditing(null); setOpen(true); }}>
                <Icon name="plus" size={16} /> {t('addTask')}
              </button>
            }
          />
        )}
      </Card>

      <TaskEditor
        open={open}
        onClose={() => setOpen(false)}
        initial={editing}
        onSave={saveTask}
        settings={settings}
        projects={data.projects}
        goals={data.goals}
        t={t}
        lang={lang}
      />

      <Confirm
        open={!!toDelete}
        onClose={() => setToDelete(null)}
        onConfirm={() => {
          remove('tasks', toDelete.id);
          setToDelete(null);
        }}
        text={t('confirmDelete')}
      />
    </div>
  );
}
