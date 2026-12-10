import React, { useMemo } from 'react';
import Icon from '../components/Icon';
import TaskRow from '../components/TaskRow';
import { BarChart, Ring } from '../components/charts';
import { Card, CardHead, EmptyState, Progress, Stat } from '../components/ui';
import { useI18n } from '../lib/i18n';
import { useStore } from '../lib/store';
import {
  completionOf, financeSummary, goalProgress, isTaskDone, isTaskOverdue, projectProgress,
  remindersDerived, taskCompletionSeries, totalBalance, upcomingEvents,
} from '../lib/derive';
import {
  fmtDate, fmtMoney, fmtTime, isoDate, monthKey, parseISO, relativeDay, todayISO, WEEKDAYS_AR, WEEKDAYS_EN,
} from '../lib/utils';

export default function Dashboard({ go }) {
  const { t, lang } = useI18n();
  const { data, settings, toggleTask } = useStore();

  const today = todayISO();
  const now = new Date();

  const todays = useMemo(
    () => data.tasks.filter((x) => x.dueAt && isoDate(parseISO(x.dueAt)) === today && x.status !== 'cancelled'),
    [data.tasks, today],
  );
  const overdue = useMemo(() => data.tasks.filter(isTaskOverdue), [data.tasks]);
  const todayStats = completionOf(todays);
  const weekSeries = useMemo(() => taskCompletionSeries(data.tasks, 7), [data.tasks]);
  const weekDone = weekSeries.reduce((s, d) => s + d.done, 0);
  const month = monthKey(now);
  const monthFrom = `${month}-01`;
  const monthTo = isoDate(new Date(now.getFullYear(), now.getMonth() + 1, 0));
  const fin = useMemo(() => financeSummary(data.txns, monthFrom, monthTo), [data.txns, monthFrom, monthTo]);
  const balance = useMemo(() => totalBalance(data.txns, settings), [data.txns, settings]);
  const events = useMemo(() => upcomingEvents(data.events, 14).slice(0, 4), [data.events]);
  const priorities = useMemo(
    () =>
      data.tasks
        .filter((x) => !isTaskDone(x) && x.status !== 'cancelled' && (x.priority === 'urgent' || x.priority === 'high'))
        .slice(0, 4),
    [data.tasks],
  );
  const activeProjects = useMemo(() => data.projects.filter((p) => p.status !== 'archived').slice(0, 3), [data.projects]);
  const reminders = useMemo(() => remindersDerived(data).slice(0, 4), [data]);
  const deadlines = useMemo(() => {
    const out = [];
    for (const p of data.projects) if (p.deadline && p.status !== 'archived') out.push({ title: p.name, at: p.deadline, page: 'projects' });
    for (const g of data.goals) if (g.endAt && goalProgress(g) < 100) out.push({ title: g.title, at: g.endAt, page: 'goals' });
    for (const d of data.debts) if (!d.paid && d.dueAt) out.push({ title: d.person, at: d.dueAt, page: 'finance' });
    return out.sort((a, b) => new Date(a.at) - new Date(b.at)).slice(0, 4);
  }, [data]);

  const projectById = useMemo(() => Object.fromEntries(data.projects.map((p) => [p.id, p])), [data.projects]);
  const dayNames = lang === 'ar' ? WEEKDAYS_AR : WEEKDAYS_EN;
  const chartData = weekSeries.map((d) => {
    const dt = parseISO(d.key);
    return { label: dayNames[(dt.getDay() + 1) % 7].slice(0, 3), value: d.done };
  });

  const greeting = settings.name ? `${t('welcome')}، ${settings.name}` : t('welcome');

  return (
    <div className="flex flex-col gap-4">
      <div className="card card-pad relative overflow-hidden">
        <div
          className="absolute -top-24 -end-16 w-64 h-64 rounded-full blur-3xl opacity-[0.18] pointer-events-none"
          style={{ background: 'radial-gradient(circle, var(--accent), transparent 65%)' }}
        />
        <div className="relative flex items-start justify-between gap-4">
          <div className="min-w-0">
            <div className="text-[19px] md:text-[22px] font-extrabold tracking-tight truncate">{greeting}</div>
            <div className="text-[12.5px] muted mt-1">{fmtDate(now, lang)}</div>
            <div className="text-[12.5px] mt-2.5 flex items-center gap-1.5 flex-wrap">
              <span className="badge" style={{ borderColor: 'var(--accent)', color: 'var(--accent)', background: 'var(--accent-soft)' }}>
                {todayStats.done}/{todayStats.total} {t('todayTasks')}
              </span>
              {overdue.length ? (
                <span className="badge" style={{ borderColor: 'var(--bad)', color: 'var(--bad)' }}>
                  {overdue.length} {t('overdue')}
                </span>
              ) : null}
              {events.length ? <span className="badge">{events.length} {t('upcoming')}</span> : null}
            </div>
          </div>
          <Ring value={todayStats.pct} size={68} thickness={8} />
        </div>
      </div>

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        <Stat label={t('todayTasks')} value={`${todayStats.done}/${todayStats.total}`} sub={`${todayStats.pct}% ${t('completion')}`} icon={<Icon name="checkSquare" size={16} />} />
        <Stat label={t('weeklyStats')} value={String(weekDone)} sub={t('tasksDone')} icon={<Icon name="chart" size={16} />} />
        <Stat
          label={t('netThisMonth')}
          value={fmtMoney(fin.net, settings.currency, lang)}
          tone={fin.net >= 0 ? 'good' : 'bad'}
          sub={`${t('income')} ${fmtMoney(fin.income, settings.currency, lang)}`}
          icon={<Icon name="wallet" size={16} />}
        />
        <Stat
          label={t('currentBalance')}
          value={fmtMoney(balance, settings.currency, lang)}
          tone={balance >= 0 ? 'good' : 'bad'}
          icon={<Icon name="creditCard" size={16} />}
        />
      </div>

      <div className="grid lg:grid-cols-3 gap-4">
        <Card className="lg:col-span-2">
          <CardHead
            title={t('todayTasks')}
            sub={`${todayStats.done} ${t('of')} ${todayStats.total}`}
            action={
              <button className="btn btn-sm btn-ghost" onClick={() => go('tasks')}>
                {t('all')} <Icon name="arrowRight" size={14} className={lang === 'ar' ? 'rotate-180' : ''} />
              </button>
            }
          />
          <div className="px-3 pb-3">
            <Progress value={todayStats.pct} height={6} />
            <div className="mt-2 flex flex-col divide-y divide-[var(--border)]">
              {[...overdue, ...todays.filter((x) => !overdue.some((o) => o.id === x.id))].slice(0, 6).map((task) => (
                <TaskRow
                  key={task.id}
                  task={task}
                  t={t}
                  lang={lang}
                  project={projectById[task.projectId]}
                  onToggle={toggleTask}
                  onOpen={() => go('tasks')}
                  compact
                />
              ))}
              {!todays.length && !overdue.length ? <EmptyState icon="check" title={t('noTasksToday')} hint={t('addFirstTask')} /> : null}
            </div>
          </div>
        </Card>

        <Card>
          <CardHead
            title={t('upcoming')}
            action={<button className="btn btn-sm btn-ghost" onClick={() => go('calendar')}><Icon name="calendar" size={14} /></button>}
          />
          <div className="px-3 pb-3 flex flex-col gap-1.5">
            {events.map((e) => (
              <div key={e.id} className="flex items-start gap-2.5 px-2 py-2 rounded-xl" style={{ background: 'var(--surface-2)' }}>
                <div className="w-1 self-stretch rounded-full shrink-0" style={{ background: 'var(--accent)' }} />
                <div className="min-w-0">
                  <div className="text-[13px] font-semibold truncate">{e.title}</div>
                  <div className="text-[11px] muted mt-0.5">
                    {relativeDay(e.startAt, lang)}
                    {!e.allDay ? ` · ${fmtTime(e.startAt)}` : ''}
                  </div>
                </div>
              </div>
            ))}
            {!events.length ? <div className="text-[12.5px] muted text-center py-6">{t('noUpcoming')}</div> : null}
          </div>
        </Card>
      </div>

      <div className="grid lg:grid-cols-3 gap-4">
        <Card>
          <CardHead title={t('priorities')} action={<Icon name="flag" size={15} />} />
          <div className="px-3 pb-3 flex flex-col divide-y divide-[var(--border)]">
            {priorities.map((task) => (
              <TaskRow
                key={task.id}
                task={task}
                t={t}
                lang={lang}
                project={projectById[task.projectId]}
                onToggle={toggleTask}
                onOpen={() => go('tasks')}
                compact
              />
            ))}
            {!priorities.length ? <EmptyState icon="flag" title={t('allCaughtUp')} /> : null}
          </div>
        </Card>

        <Card>
          <CardHead
            title={t('activeProjects')}
            action={<button className="btn btn-sm btn-ghost" onClick={() => go('projects')}><Icon name="folder" size={14} /></button>}
          />
          <div className="px-4 pb-4 flex flex-col gap-3">
            {activeProjects.map((p) => {
              const prog = projectProgress(p, data.tasks);
              return (
                <button key={p.id} className="text-start" onClick={() => go('projects')}>
                  <div className="flex items-center justify-between gap-2 mb-1.5">
                    <span className="text-[13px] font-semibold truncate">{p.name}</span>
                    <span className="text-[11.5px] muted tabular-nums">{prog.pct}%</span>
                  </div>
                  <Progress value={prog.pct} height={6} />
                </button>
              );
            })}
            {!activeProjects.length ? <EmptyState icon="folder" title={t('noProjects')} /> : null}
          </div>
        </Card>

        <Card>
          <CardHead
            title={t('deadlines')}
            action={<button className="btn btn-sm btn-ghost" onClick={() => go('reminders')}><Icon name="bell" size={14} /></button>}
          />
          <div className="px-3 pb-3 flex flex-col gap-1">
            {[
              ...reminders.map((r) => ({ title: r.title, at: r.at, page: r.page, tone: r.tone })),
              ...deadlines.map((d) => ({ ...d, tone: 'info' })),
            ]
              .slice(0, 5)
              .map((r, i) => (
                <button key={i} onClick={() => go(r.page)} className="flex items-center gap-2 px-2 py-2 rounded-xl row-hover text-start">
                  <span
                    className="w-1.5 h-1.5 rounded-full shrink-0"
                    style={{ background: r.tone === 'bad' ? 'var(--bad)' : r.tone === 'warn' ? 'var(--accent)' : 'var(--muted)' }}
                  />
                  <span className="text-[12.5px] font-semibold truncate flex-1">{r.title}</span>
                  <span className="text-[11px] muted shrink-0">{r.at ? relativeDay(r.at, lang) : ''}</span>
                </button>
              ))}
            {!reminders.length && !deadlines.length ? <EmptyState icon="bell" title={t('allCaughtUp')} /> : null}
          </div>
        </Card>
      </div>

      <Card>
        <CardHead
          title={t('productivity')}
          sub={t('weeklyStats')}
          action={<button className="btn btn-sm btn-ghost" onClick={() => go('reports')}>{t('reports')}</button>}
        />
        <div className="px-4 pb-4">
          <BarChart data={chartData} height={120} />
        </div>
      </Card>
    </div>
  );
}
