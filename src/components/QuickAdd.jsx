import React, { useEffect, useState } from 'react';
import Icon from './Icon';
import { useI18n } from '../lib/i18n';
import { useStore } from '../lib/store';
import { todayISO } from '../lib/utils';
import { Field, Modal } from './ui';

const TYPES = [
  { key: 'task', icon: 'checkSquare', label: 'addTask' },
  { key: 'event', icon: 'calendar', label: 'addEvent' },
  { key: 'txn', icon: 'wallet', label: 'addTxn' },
  { key: 'note', icon: 'note', label: 'addNote' },
  { key: 'reminder', icon: 'bell', label: 'addReminder' },
];

export default function QuickAdd({ open, onClose, go }) {
  const { t } = useI18n();
  const { add, settings } = useStore();
  const [type, setType] = useState('task');
  const [title, setTitle] = useState('');
  const [date, setDate] = useState(todayISO());
  const [time, setTime] = useState('');
  const [amount, setAmount] = useState('');
  const [kind, setKind] = useState('expense');

  useEffect(() => {
    if (open) {
      setTitle('');
      setDate(todayISO());
      setTime('');
      setAmount('');
      setType('task');
      setKind('expense');
    }
  }, [open]);

  const submit = (e) => {
    e?.preventDefault();
    if (!title.trim() && !(type === 'txn' && amount)) return;
    const at = time ? `${date}T${time}:00` : null;
    if (type === 'task') {
      add('tasks', {
        title: title.trim(),
        status: 'not_started',
        priority: 'medium',
        category: settings.taskCategories[0] || '',
        dueAt: at || `${date}T23:59:00`,
        startAt: null,
        description: '',
        subtasks: [],
        recurrence: 'none',
      });
      go?.('tasks');
    } else if (type === 'event') {
      add('events', {
        title: title.trim(),
        startAt: at || `${date}T09:00:00`,
        endAt: at || `${date}T10:00:00`,
        category: settings.eventCategories[0] || '',
        description: '',
        allDay: !time,
      });
      go?.('calendar');
    } else if (type === 'txn') {
      add('txns', {
        type: kind,
        amount: Number(amount) || 0,
        category: kind === 'income' ? settings.incomeCategories[0] : settings.expenseCategories[0],
        account: 'cash',
        date,
        note: title.trim(),
        recurring: 'none',
      });
      go?.('finance');
    } else if (type === 'note') {
      add('notes', {
        title: title.trim(),
        body: '',
        tags: [],
        category: settings.noteCategories[0],
        pinned: false,
      });
      go?.('notes');
    } else {
      add('reminders', { title: title.trim(), at, done: false, kind: 'custom' });
      go?.('reminders');
    }
    onClose();
  };

  return (
    <Modal open={open} onClose={onClose} title={t('quickAdd')}>
      <form onSubmit={submit} className="flex flex-col gap-4">
        <div className="grid grid-cols-5 gap-1.5">
          {TYPES.map((x) => (
            <button
              key={x.key}
              type="button"
              onClick={() => setType(x.key)}
              className="flex flex-col items-center gap-1.5 py-2.5 rounded-xl border transition-colors"
              style={{
                borderColor: type === x.key ? 'var(--accent)' : 'var(--border)',
                background: type === x.key ? 'var(--accent-soft)' : 'var(--surface-2)',
                color: type === x.key ? 'var(--accent)' : 'var(--muted)',
              }}
            >
              <Icon name={x.icon} size={18} />
              <span className="text-[10px] font-bold leading-tight text-center px-0.5">{t(x.label)}</span>
            </button>
          ))}
        </div>

        <Field label={type === 'txn' ? t('notesField') : t('title')}>
          <input
            className="input"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder={type === 'task' ? t('quickAddHint') : ''}
            autoFocus
          />
        </Field>

        {type === 'txn' ? (
          <>
            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                className="btn"
                style={kind === 'income' ? { borderColor: 'var(--good)', color: 'var(--good)' } : undefined}
                onClick={() => setKind('income')}
              >
                {t('income')}
              </button>
              <button
                type="button"
                className="btn"
                style={kind === 'expense' ? { borderColor: 'var(--bad)', color: 'var(--bad)' } : undefined}
                onClick={() => setKind('expense')}
              >
                {t('expense')}
              </button>
            </div>
            <Field label={t('amount')}>
              <input
                className="input"
                type="number"
                inputMode="decimal"
                value={amount}
                onChange={(e) => setAmount(e.target.value)}
                placeholder="0"
              />
            </Field>
          </>
        ) : null}

        {type !== 'note' ? (
          <div className="grid grid-cols-2 gap-3">
            <Field label={t('date')}>
              <input className="input" type="date" value={date} onChange={(e) => setDate(e.target.value)} />
            </Field>
            {type !== 'txn' ? (
              <Field label={t('time')}>
                <input className="input" type="time" value={time} onChange={(e) => setTime(e.target.value)} />
              </Field>
            ) : null}
          </div>
        ) : null}

        <div className="flex items-center gap-2 justify-end pt-1">
          <button type="button" className="btn" onClick={onClose}>
            {t('cancel')}
          </button>
          <button type="submit" className="btn btn-primary">
            {t('add')}
          </button>
        </div>
      </form>
    </Modal>
  );
}
