import React from 'react';
import Icon from './Icon';
import { cls, fmtTime, parseISO, relativeDay } from '../lib/utils';
import { isTaskOverdue } from '../lib/derive';

const PRIORITY = {
  urgent: { color: 'var(--bad)', label: 'urgent' },
  high: { color: 'var(--accent)', label: 'high' },
  medium: { color: '#8b8b96', label: 'medium' },
  low: { color: 'var(--muted)', label: 'low' },
};

export default function TaskRow({ task, onToggle, onOpen, t, lang, project, compact }) {
  const done = task.status === 'completed';
  const overdue = isTaskOverdue(task);
  const pr = PRIORITY[task.priority] || PRIORITY.medium;
  const due = task.dueAt ? parseISO(task.dueAt) : null;
  const subtasks = task.subtasks || [];
  const stDone = subtasks.filter((s) => s.done).length;

  return (
    <div className={cls('group flex items-start gap-2.5 px-2 py-2.5 rounded-xl row-hover', compact && 'py-2')}>
      <button
        onClick={() => onToggle(task.id)}
        className="mt-0.5 w-[19px] h-[19px] rounded-md border grid place-items-center shrink-0 transition-colors"
        style={{
          borderColor: done ? 'var(--good)' : overdue ? 'var(--bad)' : 'var(--border-strong)',
          background: done ? 'var(--good)' : 'transparent',
          color: '#fff',
        }}
        aria-label={t('markDone')}
      >
        {done ? <Icon name="check" size={13} strokeWidth={3} /> : null}
      </button>

      <button onClick={() => onOpen?.(task)} className="flex-1 min-w-0 text-start">
        <div className={cls('text-[13.5px] font-semibold leading-snug truncate', done && 'line-through opacity-55')}>
          {task.title}
        </div>
        <div className="flex items-center gap-1.5 mt-1 flex-wrap">
          <span className="w-1.5 h-1.5 rounded-full shrink-0" style={{ background: pr.color }} title={t(pr.label)} />
          {task.category ? <span className="text-[11px] muted">{task.category}</span> : null}
          {project ? (
            <>
              <span className="text-[11px] muted">·</span>
              <span className="text-[11px] muted truncate max-w-[110px]">{project.name}</span>
            </>
          ) : null}
          {task.recurrence && task.recurrence !== 'none' ? (
            <span className="text-[11px] muted inline-flex items-center gap-0.5">
              · <Icon name="repeat" size={10} /> {t(task.recurrence)}
            </span>
          ) : null}
          {subtasks.length ? (
            <span className="text-[11px] muted tabular-nums">
              · {stDone}/{subtasks.length}
            </span>
          ) : null}
          {due ? (
            <span
              className="text-[11px] font-semibold ms-auto tabular-nums"
              style={{ color: overdue ? 'var(--bad)' : 'var(--muted)' }}
            >
              {relativeDay(due, lang)}
              {task.dueAt?.includes('T') ? ` · ${fmtTime(task.dueAt)}` : ''}
            </span>
          ) : null}
        </div>
      </button>
    </div>
  );
}
