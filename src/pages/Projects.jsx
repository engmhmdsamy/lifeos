import React, { useState } from 'react';
import Icon from '../components/Icon';
import TaskRow from '../components/TaskRow';
import { Card, Confirm, EmptyState, Field, Modal, Progress } from '../components/ui';
import { useI18n } from '../lib/i18n';
import { useStore } from '../lib/store';
import { projectProgress } from '../lib/derive';
import { cls, fmtDate, fmtMoney, sum, todayISO, uid } from '../lib/utils';

function ProjectEditor({ open, onClose, initial, onSave, t, settings }) {
  const [form, setForm] = useState(initial || {});
  React.useEffect(() => {
    if (!open) return;
    setForm(initial || { name: '', description: '', deadline: '', budget: '', status: 'active', color: '#f97316', notes: '' });
  }, [open, initial]);
  const set = (k, v) => setForm((f) => ({ ...f, [k]: v }));

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={initial?.id ? t('edit') : t('addProject')}
      footer={
        <>
          <button className="btn" onClick={onClose}>{t('cancel')}</button>
          <button className="btn btn-primary" onClick={() => { if (form.name?.trim()) { onSave({ ...form, name: form.name.trim(), budget: Number(form.budget) || 0 }); onClose(); } }}>{t('save')}</button>
        </>
      }
    >
      <div className="flex flex-col gap-3.5">
        <Field label={t('name')}>
          <input className="input" value={form.name || ''} onChange={(e) => set('name', e.target.value)} autoFocus />
        </Field>
        <Field label={t('description')}>
          <textarea className="input" value={form.description || ''} onChange={(e) => set('description', e.target.value)} rows={2} />
        </Field>
        <div className="grid grid-cols-2 gap-3">
          <Field label={t('deadline')}>
            <input className="input" type="date" value={form.deadline || ''} onChange={(e) => set('deadline', e.target.value)} />
          </Field>
          <Field label={`${t('budget')} (${settings.currency})`}>
            <input className="input" type="number" inputMode="decimal" value={form.budget || ''} onChange={(e) => set('budget', e.target.value)} />
          </Field>
        </div>
        <Field label={t('status')}>
          <select className="input" value={form.status || 'active'} onChange={(e) => set('status', e.target.value)}>
            <option value="active">{t('active')}</option>
            <option value="archived">{t('archived')}</option>
          </select>
        </Field>
        <Field label={t('notesField')}>
          <textarea className="input" value={form.notes || ''} onChange={(e) => set('notes', e.target.value)} rows={2} />
        </Field>
      </div>
    </Modal>
  );
}

export default function Projects() {
  const { t, lang } = useI18n();
  const { data, settings, add, update, remove, toggleTask } = useStore();
  const [open, setOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [expanded, setExpanded] = useState(null);
  const [toDelete, setToDelete] = useState(null);
  const [newTask, setNewTask] = useState({});
  const [newMs, setNewMs] = useState({});

  const projects = data.projects;

  const addTaskTo = (project) => {
    const title = (newTask[project.id] || '').trim();
    if (!title) return;
    add('tasks', {
      title,
      projectId: project.id,
      status: 'not_started',
      priority: 'medium',
      category: settings.taskCategories[0] || '',
      dueAt: `${todayISO()}T18:00`,
      subtasks: [],
      recurrence: 'none',
    });
    setNewTask((s) => ({ ...s, [project.id]: '' }));
  };

  const addMsTo = (project) => {
    const title = (newMs[project.id] || '').trim();
    if (!title) return;
    update('projects', project.id, { milestones: [...(project.milestones || []), { id: uid('ms'), title, done: false }] });
    setNewMs((s) => ({ ...s, [project.id]: '' }));
  };

  return (
    <div className="flex flex-col gap-4">
      <div className="flex items-center justify-between">
        <div className="text-[13px] muted">{projects.length} {t('projects')}</div>
        <button className="btn btn-primary btn-sm" onClick={() => { setEditing(null); setOpen(true); }}>
          <Icon name="plus" size={15} /> {t('addProject')}
        </button>
      </div>

      <div className="grid md:grid-cols-2 gap-4">
        {projects.map((p) => {
          const prog = projectProgress(p, data.tasks);
          const spent = sum(data.txns.filter((x) => x.projectId === p.id && x.type === 'expense'), (x) => x.amount);
          const linked = data.tasks.filter((x) => x.projectId === p.id);
          const isOpen = expanded === p.id;
          return (
            <Card key={p.id} className={cls(p.status === 'archived' && 'opacity-70')}>
              <div className="p-4">
                <div className="flex items-start gap-2">
                  <div className="w-9 h-9 rounded-xl grid place-items-center shrink-0" style={{ background: 'var(--accent-soft)', color: 'var(--accent)' }}>
                    <Icon name="folder" size={17} />
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="text-[14px] font-bold truncate">{p.name}</div>
                    <div className="text-[11.5px] muted mt-0.5 flex items-center gap-1.5 flex-wrap">
                      {p.deadline ? <span>{t('deadline')}: {fmtDate(p.deadline, lang)}</span> : null}
                      {p.budget ? <span>· {t('budget')}: {fmtMoney(p.budget, settings.currency, lang)}</span> : null}
                    </div>
                  </div>
                  <button className="btn btn-ghost btn-icon btn-sm" onClick={() => { setEditing(p); setOpen(true); }}>
                    <Icon name="edit" size={14} />
                  </button>
                  <button className="btn btn-ghost btn-icon btn-sm" onClick={() => setToDelete(p)}>
                    <Icon name="trash" size={14} />
                  </button>
                </div>

                {p.description ? <div className="text-[12.5px] muted mt-2.5">{p.description}</div> : null}

                <div className="mt-3">
                  <div className="flex items-center justify-between text-[11.5px] muted mb-1.5">
                    <span>{t('progress')}</span>
                    <span className="tabular-nums font-semibold">{prog.pct}%</span>
                  </div>
                  <Progress value={prog.pct} height={7} />
                  <div className="flex items-center gap-3 mt-2 text-[11.5px] muted">
                    <span>{t('completedWork')}: <b className="text-[var(--text)]">{prog.done}</b></span>
                    <span>{t('pending')}: <b className="text-[var(--text)]">{prog.pending}</b></span>
                    {p.budget ? <span className="ms-auto">{t('spent')}: <b className="text-[var(--text)]">{fmtMoney(spent, settings.currency, lang)}</b></span> : null}
                  </div>
                  {p.budget ? (
                    <div className="mt-2">
                      <Progress value={Math.min(100, (spent / p.budget) * 100)} height={5} tone={spent > p.budget ? 'bad' : 'good'} />
                    </div>
                  ) : null}
                </div>

                <button className="btn btn-sm btn-ghost mt-3 w-full" onClick={() => setExpanded(isOpen ? null : p.id)}>
                  {isOpen ? t('showLess') : t('showMore')} <Icon name="chevronDown" size={14} className={isOpen ? 'rotate-180' : ''} />
                </button>

                {isOpen ? (
                  <div className="mt-2 flex flex-col gap-3">
                    <div>
                      <div className="text-[11.5px] font-bold muted mb-1">{t('milestones')}</div>
                      {(p.milestones || []).map((m) => (
                        <button
                          key={m.id}
                          className="flex items-center gap-2 w-full text-start px-1.5 py-1 rounded-lg row-hover"
                          onClick={() => update('projects', p.id, { milestones: p.milestones.map((x) => (x.id === m.id ? { ...x, done: !x.done } : x)) })}
                        >
                          <span
                            className="w-4 h-4 rounded border grid place-items-center shrink-0"
                            style={{ borderColor: m.done ? 'var(--good)' : 'var(--border-strong)', background: m.done ? 'var(--good)' : 'transparent', color: '#fff' }}
                          >
                            {m.done ? <Icon name="check" size={11} strokeWidth={3} /> : null}
                          </span>
                          <span className={cls('text-[12.5px]', m.done && 'line-through opacity-60')}>{m.title}</span>
                        </button>
                      ))}
                      <div className="flex gap-1.5 mt-1">
                        <input className="input h-8 text-[12.5px]" value={newMs[p.id] || ''} onChange={(e) => setNewMs((s) => ({ ...s, [p.id]: e.target.value }))} onKeyDown={(e) => e.key === 'Enter' && (e.preventDefault(), addMsTo(p))} placeholder={t('addStep')} />
                        <button className="btn btn-sm btn-icon" onClick={() => addMsTo(p)}><Icon name="plus" size={14} /></button>
                      </div>
                    </div>

                    <div>
                      <div className="text-[11.5px] font-bold muted mb-1">{t('projectTasks')} · {linked.length}</div>
                      <div className="flex flex-col divide-y divide-[var(--border)]">
                        {linked.map((task) => (
                          <TaskRow key={task.id} task={task} t={t} lang={lang} onToggle={toggleTask} compact />
                        ))}
                      </div>
                      <div className="flex gap-1.5 mt-1">
                        <input className="input h-8 text-[12.5px]" value={newTask[p.id] || ''} onChange={(e) => setNewTask((s) => ({ ...s, [p.id]: e.target.value }))} onKeyDown={(e) => e.key === 'Enter' && (e.preventDefault(), addTaskTo(p))} placeholder={t('addTask')} />
                        <button className="btn btn-sm btn-icon" onClick={() => addTaskTo(p)}><Icon name="plus" size={14} /></button>
                      </div>
                    </div>

                    {p.notes ? <div className="text-[12px] muted whitespace-pre-wrap">{p.notes}</div> : null}
                  </div>
                ) : null}
              </div>
            </Card>
          );
        })}
      </div>

      {!projects.length ? (
        <Card>
          <EmptyState
            icon="folder"
            title={t('noProjects')}
            action={<button className="btn btn-primary" onClick={() => { setEditing(null); setOpen(true); }}><Icon name="plus" size={16} /> {t('addProject')}</button>}
          />
        </Card>
      ) : null}

      <ProjectEditor open={open} onClose={() => setOpen(false)} initial={editing} t={t} settings={settings} onSave={(payload) => (editing?.id ? update('projects', editing.id, payload) : add('projects', payload))} />
      <Confirm open={!!toDelete} onClose={() => setToDelete(null)} onConfirm={() => { remove('projects', toDelete.id); setToDelete(null); }} text={t('confirmDelete')} />
    </div>
  );
}
