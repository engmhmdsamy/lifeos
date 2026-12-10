import React, { useMemo, useState } from 'react';
import Icon from '../components/Icon';
import { BarChart, Donut, LineChart, Ring } from '../components/charts';
import { Card, CardHead, EmptyState, Progress, Segmented, Stat } from '../components/ui';
import { useI18n } from '../lib/i18n';
import { useStore } from '../lib/store';
import {
  completionOf, expenseByCategory, financeSummary, goalProgress, projectProgress,
  taskCompletionSeries, timeTracked,
} from '../lib/derive';
import {
  MONTHS_AR, MONTHS_EN, WEEKDAYS_AR, WEEKDAYS_EN, addDays, fmtMoney, isoDate, monthKey, parseISO,
  startOfMonth, startOfWeek,
} from '../lib/utils';

const PIE = ['#f97316', '#38bdf8', '#a78bfa', '#34d399', '#f472b6', '#fbbf24', '#60a5fa', '#fb7185'];

export default function Reports() {
  const { t, lang } = useI18n();
  const { data, settings } = useStore();
  const [period, setPeriod] = useState('week');

  const now = new Date();
  const range = useMemo(() => {
    if (period === 'week') {
      const from = startOfWeek(now, settings.weekStart);
      return { from, to: addDays(from, 6) };
    }
    if (period === 'month') {
      const from = startOfMonth(now);
      return { from, to: new Date(from.getFullYear(), from.getMonth() + 1, 0) };
    }
    const from = new Date(now.getFullYear(), 0, 1);
    return { from, to: new Date(now.getFullYear(), 11, 31) };
  }, [period, settings.weekStart]);

  const inRange = data.tasks.filter((x) => {
    if (!x.dueAt) return false;
    const d = parseISO(x.dueAt);
    return d >= range.from && d <= range.to;
  });
  const comp = completionOf(inRange);
  const fin = financeSummary(data.txns, isoDate(range.from), isoDate(range.to));
  const byCat = expenseByCategory(fin.txns);
  const minutes = timeTracked(data.tasks, range.from, range.to);

  const categoryStats = useMemo(() => {
    const map = {};
    for (const task of inRange) {
      const c = task.category || '—';
      map[c] = map[c] || { total: 0, done: 0 };
      map[c].total++;
      if (task.status === 'completed') map[c].done++;
    }
    return Object.entries(map).map(([label, v]) => ({ label, ...v, pct: Math.round((v.done / v.total) * 100) }));
  }, [inRange]);

  const series = useMemo(() => {
    if (period === 'week') {
      const names = lang === 'ar' ? WEEKDAYS_AR : WEEKDAYS_EN;
      return Array.from({ length: 7 }, (_, i) => {
        const d = addDays(range.from, i);
        const key = isoDate(d);
        const done = data.tasks.filter((x) => x.completedAt && isoDate(new Date(x.completedAt)) === key).length;
        return { label: names[(d.getDay() + 1) % 7].slice(0, 3), value: done };
      });
    }
    if (period === 'month') {
      return Array.from({ length: 4 }, (_, i) => {
        const from = addDays(range.from, i * 7);
        const to = addDays(from, 6);
        const done = data.tasks.filter((x) => x.completedAt && new Date(x.completedAt) >= from && new Date(x.completedAt) <= to).length;
        return { label: `${i + 1}`, value: done };
      });
    }
    const months = lang === 'ar' ? MONTHS_AR : MONTHS_EN;
    return Array.from({ length: 12 }, (_, i) => {
      const k = `${now.getFullYear()}-${String(i + 1).padStart(2, '0')}`;
      const done = data.tasks.filter((x) => x.completedAt && String(x.completedAt).slice(0, 7) === k).length;
      return { label: months[i].slice(0, 3), value: done };
    });
  }, [period, range, data.tasks, lang, now]);

  return (
    <div className="flex flex-col gap-4">
      <Segmented
        value={period}
        onChange={setPeriod}
        options={[
          { value: 'week', label: t('thisWeek') },
          { value: 'month', label: t('thisMonth') },
          { value: 'year', label: t('thisYear') },
        ]}
      />

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        <Stat label={t('completionRate')} value={`${comp.pct}%`} sub={`${comp.done}/${comp.total}`} icon={<Icon name="checkSquare" size={16} />} />
        <Stat label={t('timeSpent')} value={`${Math.round(minutes / 60)} ${t('hours')}`} sub={`${Math.round(minutes % 60)} ${t('minutes')}`} icon={<Icon name="clock" size={16} />} />
        <Stat label={t('netThisMonth')} value={fmtMoney(fin.net, settings.currency, lang)} tone={fin.net >= 0 ? 'good' : 'bad'} icon={<Icon name="wallet" size={16} />} />
        <Stat label={t('totalExpense')} value={fmtMoney(fin.expense, settings.currency, lang)} tone="bad" icon={<Icon name="arrowUp" size={16} />} />
      </div>

      <div className="grid lg:grid-cols-2 gap-4">
        <Card>
          <CardHead title={t('productivity')} sub={t(period === 'week' ? 'thisWeek' : period === 'month' ? 'thisMonth' : 'thisYear')} />
          <div className="px-4 pb-4">
            <LineChart data={series} height={140} />
          </div>
        </Card>
        <Card>
          <CardHead title={t('completionRate')} />
          <div className="px-4 pb-4 flex items-center gap-5">
            <Ring value={comp.pct} size={92} thickness={9} />
            <div className="flex-1">
              <div className="text-[12.5px] flex justify-between py-1"><span className="muted">{t('doneTasks')}</span><b>{comp.done}</b></div>
              <div className="text-[12.5px] flex justify-between py-1"><span className="muted">{t('left')}</span><b>{comp.total - comp.done}</b></div>
            </div>
          </div>
        </Card>
      </div>

      <div className="grid lg:grid-cols-2 gap-4">
        <Card>
          <CardHead title={t('byCategory')} />
          <div className="px-4 pb-4 flex flex-col gap-3">
            {categoryStats.map((c) => (
              <div key={c.label}>
                <div className="flex justify-between text-[12px] mb-1">
                  <span className="font-semibold">{c.label}</span>
                  <span className="muted tabular-nums">{c.done}/{c.total}</span>
                </div>
                <Progress value={c.pct} height={6} />
              </div>
            ))}
            {!categoryStats.length ? <EmptyState icon="chart" title={t('empty')} /> : null}
          </div>
        </Card>
        <Card>
          <CardHead title={t('financialPerformance')} />
          <div className="px-4 pb-4">
            {byCat.length ? (
              <Donut segments={byCat.slice(0, 6).map((c, i) => ({ label: c.label, value: fmtMoney(c.value, settings.currency, lang), color: PIE[i % PIE.length] }))} centerValue={fmtMoney(fin.expense, settings.currency, lang)} centerLabel={t('total')} />
            ) : (
              <EmptyState icon="wallet" title={t('noTxns')} />
            )}
          </div>
        </Card>
      </div>

      <div className="grid lg:grid-cols-2 gap-4">
        <Card>
          <CardHead title={t('goalAchievement')} />
          <div className="px-4 pb-4 flex flex-col gap-3">
            {data.goals.slice(0, 6).map((g) => (
              <div key={g.id}>
                <div className="flex justify-between text-[12px] mb-1">
                  <span className="font-semibold truncate">{g.title}</span>
                  <span className="muted tabular-nums">{goalProgress(g)}%</span>
                </div>
                <Progress value={goalProgress(g)} height={6} />
              </div>
            ))}
            {!data.goals.length ? <EmptyState icon="target" title={t('noGoals')} /> : null}
          </div>
        </Card>
        <Card>
          <CardHead title={t('projectProgress')} />
          <div className="px-4 pb-4 flex flex-col gap-3">
            {data.projects.slice(0, 6).map((p) => {
              const prog = projectProgress(p, data.tasks);
              return (
                <div key={p.id}>
                  <div className="flex justify-between text-[12px] mb-1">
                    <span className="font-semibold truncate">{p.name}</span>
                    <span className="muted tabular-nums">{prog.pct}%</span>
                  </div>
                  <Progress value={prog.pct} height={6} />
                </div>
              );
            })}
            {!data.projects.length ? <EmptyState icon="folder" title={t('noProjects')} /> : null}
          </div>
        </Card>
      </div>
    </div>
  );
}
