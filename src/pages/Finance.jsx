import React, { useMemo, useState } from 'react';
import Icon from '../components/Icon';
import { BarChart, Donut } from '../components/charts';
import { Card, CardHead, Confirm, EmptyState, Field, Modal, Progress, Segmented, Stat } from '../components/ui';
import { useI18n } from '../lib/i18n';
import { useStore } from '../lib/store';
import { expenseByCategory, financeSummary, totalBalance } from '../lib/derive';
import { MONTHS_AR, MONTHS_EN, cls, fmtDate, fmtMoney, isoDate, monthKey, sum, todayISO } from '../lib/utils';

const PIE = ['#f97316', '#38bdf8', '#a78bfa', '#34d399', '#f472b6', '#fbbf24', '#60a5fa', '#fb7185'];

function TxnEditor({ open, onClose, initial, onSave, settings, projects, t }) {
  const [form, setForm] = useState(initial || {});
  React.useEffect(() => {
    if (!open) return;
    setForm(initial || { type: 'expense', amount: '', category: settings.expenseCategories[0], account: 'cash', date: todayISO(), note: '', recurring: 'none', projectId: '' });
  }, [open, initial, settings]);
  const set = (k, v) => setForm((f) => ({ ...f, [k]: v }));
  const cats = form.type === 'income' ? settings.incomeCategories : settings.expenseCategories;

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={initial?.id ? t('edit') : t('addTxn')}
      footer={
        <>
          <button className="btn" onClick={onClose}>{t('cancel')}</button>
          <button className="btn btn-primary" onClick={() => {
            if (!Number(form.amount)) return;
            onSave({ ...form, amount: Number(form.amount), type: form.type });
            onClose();
          }}>{t('save')}</button>
        </>
      }
    >
      <div className="flex flex-col gap-3.5">
        <div className="grid grid-cols-2 gap-2">
          <button className="btn" style={form.type === 'income' ? { borderColor: 'var(--good)', color: 'var(--good)' } : undefined} onClick={() => set('type', 'income')}>{t('income')}</button>
          <button className="btn" style={form.type === 'expense' ? { borderColor: 'var(--bad)', color: 'var(--bad)' } : undefined} onClick={() => set('type', 'expense')}>{t('expense')}</button>
        </div>
        <Field label={`${t('amount')} (${settings.currency})`}>
          <input className="input text-lg font-bold" type="number" inputMode="decimal" value={form.amount} onChange={(e) => set('amount', e.target.value)} autoFocus />
        </Field>
        <div className="grid grid-cols-2 gap-3">
          <Field label={t('category')}>
            <select className="input" value={form.category} onChange={(e) => set('category', e.target.value)}>
              {cats.map((c) => (<option key={c} value={c}>{c}</option>))}
            </select>
          </Field>
          <Field label={t('account')}>
            <select className="input" value={form.account} onChange={(e) => set('account', e.target.value)}>
              <option value="cash">{t('cash')}</option>
              <option value="bank">{t('bank')}</option>
            </select>
          </Field>
          <Field label={t('date')}>
            <input className="input" type="date" value={form.date} onChange={(e) => set('date', e.target.value)} />
          </Field>
          <Field label={t('recurrence')}>
            <select className="input" value={form.recurring || 'none'} onChange={(e) => set('recurring', e.target.value)}>
              <option value="none">{t('never')}</option>
              <option value="monthly">{t('monthly')}</option>
            </select>
          </Field>
        </div>
        <Field label={t('project')}>
          <select className="input" value={form.projectId || ''} onChange={(e) => set('projectId', e.target.value)}>
            <option value="">—</option>
            {projects.map((p) => (<option key={p.id} value={p.id}>{p.name}</option>))}
          </select>
        </Field>
        <Field label={t('notesField')}>
          <input className="input" value={form.note || ''} onChange={(e) => set('note', e.target.value)} />
        </Field>
      </div>
    </Modal>
  );
}

function BudgetEditor({ open, onClose, initial, onSave, settings, t }) {
  const [form, setForm] = useState(initial || {});
  React.useEffect(() => {
    if (!open) return;
    setForm(initial || { category: settings.expenseCategories[0], amount: '', month: monthKey(new Date()) });
  }, [open, initial, settings]);
  return (
    <Modal
      open={open}
      onClose={onClose}
      title={t('addBudget')}
      size="sm"
      footer={
        <>
          <button className="btn" onClick={onClose}>{t('cancel')}</button>
          <button className="btn btn-primary" onClick={() => { if (Number(form.amount)) { onSave({ ...form, amount: Number(form.amount) }); onClose(); } }}>{t('save')}</button>
        </>
      }
    >
      <div className="flex flex-col gap-3.5">
        <Field label={t('category')}>
          <select className="input" value={form.category} onChange={(e) => setForm({ ...form, category: e.target.value })}>
            {settings.expenseCategories.map((c) => (<option key={c} value={c}>{c}</option>))}
          </select>
        </Field>
        <Field label={`${t('amount')} (${settings.currency})`}>
          <input className="input" type="number" inputMode="decimal" value={form.amount} onChange={(e) => setForm({ ...form, amount: e.target.value })} />
        </Field>
      </div>
    </Modal>
  );
}

function DebtEditor({ open, onClose, initial, onSave, settings, t }) {
  const [form, setForm] = useState(initial || {});
  React.useEffect(() => {
    if (!open) return;
    setForm(initial || { person: '', direction: 'they_owe', amount: '', paid: false, note: '', dueAt: '' });
  }, [open, initial]);
  return (
    <Modal
      open={open}
      onClose={onClose}
      title={t('addDebt')}
      size="sm"
      footer={
        <>
          <button className="btn" onClick={onClose}>{t('cancel')}</button>
          <button className="btn btn-primary" onClick={() => { if (form.person?.trim() && Number(form.amount)) { onSave({ ...form, amount: Number(form.amount), person: form.person.trim() }); onClose(); } }}>{t('save')}</button>
        </>
      }
    >
      <div className="flex flex-col gap-3.5">
        <div className="grid grid-cols-2 gap-2">
          <button className="btn" style={form.direction === 'they_owe' ? { borderColor: 'var(--good)', color: 'var(--good)' } : undefined} onClick={() => setForm({ ...form, direction: 'they_owe' })}>{t('theyOwe')}</button>
          <button className="btn" style={form.direction === 'i_owe' ? { borderColor: 'var(--bad)', color: 'var(--bad)' } : undefined} onClick={() => setForm({ ...form, direction: 'i_owe' })}>{t('iOwe')}</button>
        </div>
        <Field label={t('person')}>
          <input className="input" value={form.person} onChange={(e) => setForm({ ...form, person: e.target.value })} autoFocus />
        </Field>
        <Field label={`${t('amount')} (${settings.currency})`}>
          <input className="input" type="number" inputMode="decimal" value={form.amount} onChange={(e) => setForm({ ...form, amount: e.target.value })} />
        </Field>
        <Field label={t('deadline')}>
          <input className="input" type="date" value={form.dueAt || ''} onChange={(e) => setForm({ ...form, dueAt: e.target.value })} />
        </Field>
        <Field label={t('notesField')}>
          <input className="input" value={form.note || ''} onChange={(e) => setForm({ ...form, note: e.target.value })} />
        </Field>
      </div>
    </Modal>
  );
}

export default function Finance() {
  const { t, lang } = useI18n();
  const { data, settings, add, update, remove } = useStore();
  const [tab, setTab] = useState('txns');
  const [cursor, setCursor] = useState(new Date());
  const [txnModal, setTxnModal] = useState({ open: false, item: null });
  const [budgetModal, setBudgetModal] = useState({ open: false, item: null });
  const [debtModal, setDebtModal] = useState({ open: false, item: null });
  const [toDelete, setToDelete] = useState(null);

  const months = lang === 'ar' ? MONTHS_AR : MONTHS_EN;
  const mk = monthKey(cursor);
  const from = `${mk}-01`;
  const to = isoDate(new Date(cursor.getFullYear(), cursor.getMonth() + 1, 0));
  const fin = useMemo(() => financeSummary(data.txns, from, to), [data.txns, from, to]);
  const balance = totalBalance(data.txns, settings);
  const byCat = expenseByCategory(fin.txns);

  const last6 = useMemo(() => {
    const out = [];
    for (let i = 5; i >= 0; i--) {
      const d = new Date(cursor.getFullYear(), cursor.getMonth() - i, 1);
      const k = monthKey(d);
      const s = financeSummary(data.txns, `${k}-01`, isoDate(new Date(d.getFullYear(), d.getMonth() + 1, 0)));
      out.push({ label: months[d.getMonth()].slice(0, 3), income: s.income, value: s.expense });
    }
    return out;
  }, [data.txns, cursor, months]);

  const budgets = data.budgets;
  const spentByCat = Object.fromEntries(byCat.map((c) => [c.label, c.value]));
  const debtTotals = useMemo(() => {
    const open = data.debts.filter((d) => !d.paid);
    return {
      theyOwe: sum(open.filter((d) => d.direction === 'they_owe'), (d) => d.amount),
      iOwe: sum(open.filter((d) => d.direction === 'i_owe'), (d) => d.amount),
    };
  }, [data.debts]);

  const txnsSorted = [...fin.txns].sort((a, b) => String(b.date).localeCompare(String(a.date)));

  return (
    <div className="flex flex-col gap-4">
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        <Stat label={t('totalIncome')} value={fmtMoney(fin.income, settings.currency, lang)} tone="good" icon={<Icon name="arrowDown" size={16} />} sub={`${months[cursor.getMonth()]} ${cursor.getFullYear()}`} />
        <Stat label={t('totalExpense')} value={fmtMoney(fin.expense, settings.currency, lang)} tone="bad" icon={<Icon name="arrowUp" size={16} />} />
        <Stat label={t('savings')} value={fmtMoney(fin.net, settings.currency, lang)} tone={fin.net >= 0 ? 'good' : 'bad'} icon={<Icon name="wallet" size={16} />} />
        <Stat label={t('currentBalance')} value={fmtMoney(balance, settings.currency, lang)} icon={<Icon name="creditCard" size={16} />} />
      </div>

      <div className="flex items-center gap-2 flex-wrap">
        <div className="flex items-center gap-1">
          <button className="btn btn-ghost btn-icon btn-sm" onClick={() => setCursor(new Date(cursor.getFullYear(), cursor.getMonth() - 1, 1))}>
            <Icon name="chevronLeft" size={17} className={lang === 'ar' ? 'rotate-180' : ''} />
          </button>
          <span className="text-[13px] font-bold min-w-[110px] text-center">{months[cursor.getMonth()]} {cursor.getFullYear()}</span>
          <button className="btn btn-ghost btn-icon btn-sm" onClick={() => setCursor(new Date(cursor.getFullYear(), cursor.getMonth() + 1, 1))}>
            <Icon name="chevronRight" size={17} className={lang === 'ar' ? 'rotate-180' : ''} />
          </button>
        </div>
        <button className="btn btn-primary btn-sm ms-auto" onClick={() => setTxnModal({ open: true, item: null })}>
          <Icon name="plus" size={15} /> {t('addTxn')}
        </button>
        <div className="order-3 w-full sm:order-none sm:w-auto overflow-x-auto">
          <Segmented
            value={tab}
            onChange={setTab}
            options={[
              { value: 'txns', label: t('transactions') },
              { value: 'budgets', label: t('budgets') },
              { value: 'debts', label: t('debts') },
              { value: 'charts', label: t('reports') },
            ]}
          />
        </div>
      </div>

      {tab === 'txns' ? (
        <Card>
          <CardHead title={t('transactions')} sub={`${txnsSorted.length} ${t('count')}`} />
          <div className="px-2 pb-3">
            {txnsSorted.map((x) => (
              <div key={x.id} className="flex items-center gap-2.5 px-2 py-2.5 rounded-xl row-hover group">
                <div
                  className="w-8 h-8 rounded-xl grid place-items-center shrink-0"
                  style={{ background: x.type === 'income' ? 'rgba(52,211,153,.14)' : 'rgba(248,113,113,.14)', color: x.type === 'income' ? 'var(--good)' : 'var(--bad)' }}
                >
                  <Icon name={x.type === 'income' ? 'arrowDown' : 'arrowUp'} size={15} />
                </div>
                <button className="flex-1 min-w-0 text-start" onClick={() => setTxnModal({ open: true, item: x })}>
                  <div className="text-[13px] font-semibold truncate">{x.note || x.category}</div>
                  <div className="text-[11px] muted mt-0.5 flex items-center gap-1.5">
                    <span>{x.category}</span>
                    <span>·</span>
                    <span>{t(x.account || 'cash')}</span>
                    <span>·</span>
                    <span>{fmtDate(x.date, lang)}</span>
                    {x.recurring === 'monthly' ? <Icon name="repeat" size={11} /> : null}
                  </div>
                </button>
                <div className="text-[13.5px] font-bold tabular-nums shrink-0" style={{ color: x.type === 'income' ? 'var(--good)' : 'var(--text)' }}>
                  {x.type === 'income' ? '+' : '−'}{fmtMoney(x.amount, settings.currency, lang)}
                </div>
                <button className="opacity-0 group-hover:opacity-100 p-1.5" onClick={() => setToDelete({ module: 'txns', item: x })}>
                  <Icon name="trash" size={13} className="muted" />
                </button>
              </div>
            ))}
            {!txnsSorted.length ? <EmptyState icon="wallet" title={t('noTxns')} /> : null}
          </div>
        </Card>
      ) : null}

      {tab === 'budgets' ? (
        <Card>
          <CardHead title={t('budgets')} sub={`${months[cursor.getMonth()]} ${cursor.getFullYear()}`} action={<button className="btn btn-sm" onClick={() => setBudgetModal({ open: true, item: null })}><Icon name="plus" size={14} /></button>} />
          <div className="px-4 pb-4 flex flex-col gap-3">
            {budgets.map((b) => {
              const spent = spentByCat[b.category] || 0;
              const p = Math.min(100, (spent / b.amount) * 100);
              const over = spent > b.amount;
              return (
                <div key={b.id}>
                  <div className="flex items-center justify-between text-[12.5px] mb-1.5">
                    <span className="font-semibold">{b.category}</span>
                    <span className="tabular-nums muted">
                      {fmtMoney(spent, settings.currency, lang)} / {fmtMoney(b.amount, settings.currency, lang)}
                    </span>
                  </div>
                  <Progress value={p} height={7} tone={over ? 'bad' : 'good'} />
                  <div className="flex items-center justify-between mt-1">
                    <span className="text-[11px]" style={{ color: over ? 'var(--bad)' : 'var(--muted)' }}>
                      {over ? `${t('overspent')} ${fmtMoney(spent - b.amount, settings.currency, lang)}` : `${t('remaining')}: ${fmtMoney(b.amount - spent, settings.currency, lang)}`}
                    </span>
                    <button className="text-[11px] muted" onClick={() => setToDelete({ module: 'budgets', item: b })}>{t('delete')}</button>
                  </div>
                </div>
              );
            })}
            {!budgets.length ? <EmptyState icon="wallet" title={t('addBudget')} action={<button className="btn btn-primary btn-sm" onClick={() => setBudgetModal({ open: true, item: null })}><Icon name="plus" size={14} /> {t('addBudget')}</button>} /> : null}
          </div>
        </Card>
      ) : null}

      {tab === 'debts' ? (
        <Card>
          <CardHead
            title={t('debts')}
            sub={`${t('theyOwe')}: ${fmtMoney(debtTotals.theyOwe, settings.currency, lang)} · ${t('iOwe')}: ${fmtMoney(debtTotals.iOwe, settings.currency, lang)}`}
            action={<button className="btn btn-sm" onClick={() => setDebtModal({ open: true, item: null })}><Icon name="plus" size={14} /></button>}
          />
          <div className="px-3 pb-4 flex flex-col gap-1.5">
            {data.debts.map((d) => (
              <div key={d.id} className="flex items-center gap-2.5 px-2 py-2 rounded-xl row-hover">
                <button
                  className="w-[18px] h-[18px] rounded-md border grid place-items-center shrink-0"
                  style={{ borderColor: d.paid ? 'var(--good)' : 'var(--border-strong)', background: d.paid ? 'var(--good)' : 'transparent', color: '#fff' }}
                  onClick={() => update('debts', d.id, { paid: !d.paid })}
                >
                  {d.paid ? <Icon name="check" size={12} strokeWidth={3} /> : null}
                </button>
                <button className="flex-1 min-w-0 text-start" onClick={() => setDebtModal({ open: true, item: d })}>
                  <div className={cls('text-[13px] font-semibold truncate', d.paid && 'line-through opacity-55')}>{d.person}</div>
                  <div className="text-[11px] muted mt-0.5">
                    {t(d.direction === 'they_owe' ? 'theyOwe' : 'iOwe')}
                    {d.dueAt ? ` · ${fmtDate(d.dueAt, lang)}` : ''}
                    {d.note ? ` · ${d.note}` : ''}
                  </div>
                </button>
                <div className="text-[13px] font-bold tabular-nums" style={{ color: d.direction === 'they_owe' ? 'var(--good)' : 'var(--bad)' }}>
                  {fmtMoney(d.amount, settings.currency, lang)}
                </div>
                <button className="p-1.5" onClick={() => setToDelete({ module: 'debts', item: d })}>
                  <Icon name="trash" size={13} className="muted" />
                </button>
              </div>
            ))}
            {!data.debts.length ? <EmptyState icon="wallet" title={t('addDebt')} action={<button className="btn btn-primary btn-sm" onClick={() => setDebtModal({ open: true, item: null })}><Icon name="plus" size={14} /> {t('addDebt')}</button>} /> : null}
          </div>
        </Card>
      ) : null}

      {tab === 'charts' ? (
        <div className="grid lg:grid-cols-2 gap-4">
          <Card>
            <CardHead title={t('incomeVsExpense')} sub={t('thisMonth')} />
            <div className="px-4 pb-4">
              <BarChart data={last6} series={['income', 'value']} height={150} />
              <div className="flex items-center gap-3 mt-3 text-[11.5px] muted">
                <span className="flex items-center gap-1.5"><span className="w-2.5 h-2.5 rounded-sm" style={{ background: 'var(--accent)' }} />{t('expense')}</span>
                <span className="flex items-center gap-1.5"><span className="w-2.5 h-2.5 rounded-sm" style={{ background: 'var(--surface-3)', border: '1px solid var(--border-strong)' }} />{t('income')}</span>
              </div>
            </div>
          </Card>
          <Card>
            <CardHead title={t('byCategory')} />
            <div className="px-4 pb-4">
              {byCat.length ? (
                <Donut
                  segments={byCat.slice(0, 6).map((c, i) => ({ label: c.label, value: fmtMoney(c.value, settings.currency, lang), color: PIE[i % PIE.length] }))}
                  centerValue={fmtMoney(fin.expense, settings.currency, lang)}
                  centerLabel={t('total')}
                />
              ) : (
                <EmptyState icon="chart" title={t('noTxns')} />
              )}
            </div>
          </Card>
        </div>
      ) : null}

      <TxnEditor open={txnModal.open} onClose={() => setTxnModal({ open: false, item: null })} initial={txnModal.item} settings={settings} projects={data.projects} t={t} onSave={(payload) => (txnModal.item?.id ? update('txns', txnModal.item.id, payload) : add('txns', payload))} />
      <BudgetEditor open={budgetModal.open} onClose={() => setBudgetModal({ open: false, item: null })} initial={budgetModal.item} settings={settings} t={t} onSave={(payload) => (budgetModal.item?.id ? update('budgets', budgetModal.item.id, payload) : add('budgets', payload))} />
      <DebtEditor open={debtModal.open} onClose={() => setDebtModal({ open: false, item: null })} initial={debtModal.item} settings={settings} t={t} onSave={(payload) => (debtModal.item?.id ? update('debts', debtModal.item.id, payload) : add('debts', payload))} />
      <Confirm open={!!toDelete} onClose={() => setToDelete(null)} onConfirm={() => { remove(toDelete.module, toDelete.item.id); setToDelete(null); }} text={t('confirmDelete')} />
    </div>
  );
}
