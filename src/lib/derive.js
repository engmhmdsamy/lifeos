import { addDays, isoDate, monthKey, parseISO, pct, startOfDay, startOfMonth, startOfWeek, sum } from './utils';

export const isTaskDone = (t) => t.status === 'completed';
export const isTaskOverdue = (t) => {
  if (isTaskDone(t) || t.status === 'cancelled') return false;
  if (!t.dueAt) return false;
  return parseISO(t.dueAt) < startOfDay(new Date());
};

export const tasksDueOn = (tasks, dateISO) =>
  tasks.filter((t) => t.dueAt && isoDate(parseISO(t.dueAt)) === dateISO);

export const tasksInRange = (tasks, from, to) =>
  tasks.filter((t) => {
    if (!t.dueAt) return false;
    const d = parseISO(t.dueAt);
    return d >= from && d <= to;
  });

export const completionOf = (tasks) => {
  const relevant = tasks.filter((t) => t.status !== 'cancelled');
  const done = relevant.filter(isTaskDone).length;
  return { done, total: relevant.length, pct: pct(done, relevant.length) };
};

export const lastNDays = (n) => {
  const out = [];
  const today = startOfDay(new Date());
  for (let i = n - 1; i >= 0; i--) out.push(addDays(today, -i));
  return out;
};

export const taskCompletionSeries = (tasks, n = 7) =>
  lastNDays(n).map((d) => {
    const key = isoDate(d);
    const done = tasks.filter((t) => t.completedAt && isoDate(new Date(t.completedAt)) === key).length;
    return { key, done };
  });

export const projectProgress = (project, tasks) => {
  const linked = tasks.filter((t) => t.projectId === project.id && t.status !== 'cancelled');
  const done = linked.filter(isTaskDone).length;
  const milestones = project.milestones || [];
  const msDone = milestones.filter((m) => m.done).length;
  const taskPart = linked.length ? (done / linked.length) * 70 : 0;
  const msPart = milestones.length ? (msDone / milestones.length) * 30 : linked.length ? 30 : 0;
  return {
    linked: linked.length,
    done,
    pending: linked.length - done,
    milestones: milestones.length,
    msDone,
    pct: Math.round(taskPart + msPart),
  };
};

export const goalProgress = (goal) => {
  const steps = goal.steps || [];
  if (!steps.length) return Number(goal.progress) || 0;
  return Math.round((steps.filter((s) => s.done).length / steps.length) * 100);
};

export const financeSummary = (txns, fromISO, toISO) => {
  const inRange = txns.filter((t) => {
    const d = String(t.date || '').slice(0, 10);
    return d >= fromISO && d <= toISO;
  });
  const income = sum(inRange.filter((t) => t.type === 'income'), (t) => t.amount);
  const expense = sum(inRange.filter((t) => t.type === 'expense'), (t) => t.amount);
  return { income, expense, net: income - expense, txns: inRange };
};

export const totalBalance = (txns, settings) => {
  const income = sum(txns.filter((t) => t.type === 'income'), (t) => t.amount);
  const expense = sum(txns.filter((t) => t.type === 'expense'), (t) => t.amount);
  return (Number(settings?.openingCash) || 0) + (Number(settings?.openingBank) || 0) + income - expense;
};

export const expenseByCategory = (txns) => {
  const map = {};
  for (const t of txns) {
    if (t.type !== 'expense') continue;
    map[t.category || '—'] = (map[t.category || '—'] || 0) + Number(t.amount || 0);
  }
  return Object.entries(map)
    .map(([label, value]) => ({ label, value }))
    .sort((a, b) => b.value - a.value);
};

export const habitStreak = (habit) => {
  const log = habit.log || {};
  let streak = 0;
  let d = startOfDay(new Date());
  // allow today not yet checked without breaking the streak
  if (!log[isoDate(d)]) d = addDays(d, -1);
  while (log[isoDate(d)]) {
    streak++;
    d = addDays(d, -1);
  }
  return streak;
};

export const habitLast7 = (habit) =>
  lastNDays(7).map((d) => ({
    on: !!(habit.log || {})[isoDate(d)],
    label: isoDate(d),
  }));

export const upcomingEvents = (events, days = 14) => {
  const now = new Date();
  const until = addDays(startOfDay(now), days);
  return events
    .filter((e) => {
      const d = parseISO(e.startAt);
      return d && d >= startOfDay(now) && d <= until;
    })
    .sort((a, b) => new Date(a.startAt) - new Date(b.startAt));
};

export const remindersDerived = (data) => {
  const out = [];
  const now = new Date();
  for (const t of data.tasks) {
    if (isTaskOverdue(t)) out.push({ id: 'task-' + t.id, kind: 'task', title: t.title, at: t.dueAt, tone: 'bad', page: 'tasks' });
    else if (t.dueAt && !isTaskDone(t)) {
      const d = parseISO(t.dueAt);
      const diff = (d - now) / 36e5;
      if (diff >= 0 && diff <= 48) out.push({ id: 'task-' + t.id, kind: 'task', title: t.title, at: t.dueAt, tone: 'warn', page: 'tasks' });
    }
  }
  for (const e of data.events) {
    const d = parseISO(e.startAt);
    if (!d) continue;
    const diff = (d - now) / 36e5;
    if (diff >= 0 && diff <= 24) out.push({ id: 'event-' + e.id, kind: 'event', title: e.title, at: e.startAt, tone: 'info', page: 'calendar' });
  }
  for (const b of data.debts) {
    if (b.paid) continue;
    if (b.dueAt) {
      const d = parseISO(b.dueAt);
      const diff = (d - now) / 36e5;
      if (diff < 24) out.push({ id: 'debt-' + b.id, kind: 'debt', title: b.person, at: b.dueAt, tone: diff < 0 ? 'bad' : 'warn', page: 'finance' });
    }
  }
  for (const r of data.reminders) {
    if (r.done || !r.at) continue;
    const d = parseISO(r.at);
    const diff = (d - now) / 36e5;
    if (diff <= 24) out.push({ id: 'rem-' + r.id, kind: 'custom', title: r.title, at: r.at, tone: diff < 0 ? 'bad' : 'warn', page: 'reminders' });
  }
  return out.sort((a, b) => new Date(a.at) - new Date(b.at));
};

export const weekRange = (weekStart = 6) => {
  const from = startOfWeek(new Date(), weekStart);
  const to = addDays(from, 6);
  return { from, to };
};

export const monthRange = () => {
  const from = startOfMonth(new Date());
  const to = new Date(from.getFullYear(), from.getMonth() + 1, 0, 23, 59, 59);
  return { from, to };
};

export const plannedVsDone = (tasks, from, to) => {
  const planned = tasksInRange(tasks, from, to).filter((t) => t.status !== 'cancelled');
  const done = planned.filter(isTaskDone);
  return { planned: planned.length, done: done.length, pct: pct(done.length, planned.length) };
};

export const timeTracked = (tasks, from, to) => {
  let minutes = 0;
  for (const t of tasks) {
    if (!t.startAt || !t.dueAt) continue;
    const s = parseISO(t.startAt);
    const e = parseISO(t.dueAt);
    if (s < from || s > to) continue;
    const m = (e - s) / 60000;
    if (m > 0 && m < 24 * 60) minutes += m;
  }
  return minutes;
};
