import React, { useEffect, useRef } from 'react';
import Icon from './Icon';
import { cls } from '../lib/utils';

export function Card({ className = '', children, ...rest }) {
  return (
    <div className={cls('card', className)} {...rest}>
      {children}
    </div>
  );
}

export function CardHead({ title, action, icon, sub }) {
  return (
    <div className="flex items-center justify-between gap-3 px-4 pt-4 pb-2 md:px-5 md:pt-5">
      <div className="flex items-center gap-2 min-w-0">
        {icon ? <span className="muted">{icon}</span> : null}
        <div className="min-w-0">
          <div className="h-section truncate">{title}</div>
          {sub ? <div className="text-xs muted truncate mt-0.5">{sub}</div> : null}
        </div>
      </div>
      {action}
    </div>
  );
}

export function Field({ label, hint, children, className = '' }) {
  return (
    <label className={cls('block', className)}>
      {label ? <span className="label">{label}</span> : null}
      {children}
      {hint ? <span className="block text-[11.5px] muted mt-1.5">{hint}</span> : null}
    </label>
  );
}

export function Modal({ open, onClose, title, children, footer, size = 'md' }) {
  useEffect(() => {
    if (!open) return;
    const onKey = (e) => {
      if (e.key === 'Escape') onClose();
    };
    document.addEventListener('keydown', onKey);
    document.body.style.overflow = 'hidden';
    return () => {
      document.removeEventListener('keydown', onKey);
      document.body.style.overflow = '';
    };
  }, [open, onClose]);

  if (!open) return null;
  const width = size === 'lg' ? 'md:max-w-2xl' : size === 'sm' ? 'md:max-w-md' : 'md:max-w-xl';
  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center md:items-center">
      <div className="absolute inset-0 bg-black/55 backdrop-blur-[2px]" onClick={onClose} />
      <div
        role="dialog"
        aria-modal="true"
        aria-label={title}
        className={cls(
          'relative w-full md:w-[92%] max-h-[92dvh] overflow-y-auto bg-[var(--surface)] border border-[var(--border)] shadow-2xl',
          'rounded-t-3xl md:rounded-2xl animate-pop',
          width,
        )}
      >
        <div className="sticky top-0 z-10 flex items-center justify-between gap-3 px-4 py-3.5 md:px-5 bg-[var(--surface)] border-b border-[var(--border)]">
          <h2 className="text-[15px] font-bold">{title}</h2>
          <button className="btn btn-ghost btn-icon btn-sm" onClick={onClose} aria-label="close">
            <Icon name="x" size={18} />
          </button>
        </div>
        <div className="px-4 py-4 md:px-5">{children}</div>
        {footer ? (
          <div className="sticky bottom-0 px-4 py-3 md:px-5 bg-[var(--surface)] border-t border-[var(--border)] flex items-center gap-2 justify-end">
            {footer}
          </div>
        ) : null}
      </div>
    </div>
  );
}

export function Sheet({ open, onClose, children, side = 'start' }) {
  useEffect(() => {
    if (!open) return;
    const onKey = (e) => e.key === 'Escape' && onClose();
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [open, onClose]);
  if (!open) return null;
  return (
    <div className="fixed inset-0 z-50 lg:hidden">
      <div className="absolute inset-0 bg-black/55" onClick={onClose} />
      <div
        className={cls(
          'absolute top-0 bottom-0 w-[84%] max-w-[320px] bg-[var(--surface)] border-[var(--border)] p-3 overflow-y-auto',
          side === 'start' ? 'start-0 border-e' : 'end-0 border-s',
        )}
      >
        {children}
      </div>
    </div>
  );
}

export function Progress({ value = 0, tone = 'accent', height = 8, showLabel = false }) {
  const v = Math.max(0, Math.min(100, Math.round(value)));
  const color = tone === 'good' ? 'var(--good)' : tone === 'bad' ? 'var(--bad)' : 'var(--accent)';
  return (
    <div className="w-full">
      <div className="w-full rounded-full bg-[var(--surface-3)] overflow-hidden" style={{ height }}>
        <div
          className="h-full rounded-full transition-[width] duration-500"
          style={{ width: `${v}%`, background: color }}
        />
      </div>
      {showLabel ? <div className="text-[11.5px] muted mt-1 tabular-nums">{v}%</div> : null}
    </div>
  );
}

export function EmptyState({ icon = 'inbox', title, hint, action }) {
  return (
    <div className="flex flex-col items-center justify-center text-center py-10 px-4">
      <div
        className="w-12 h-12 rounded-2xl grid place-items-center mb-3"
        style={{ background: 'var(--surface-2)', border: '1px solid var(--border)', color: 'var(--muted)' }}
      >
        <Icon name={icon} size={22} />
      </div>
      <div className="text-sm font-semibold">{title}</div>
      {hint ? <div className="text-xs muted mt-1 max-w-[260px]">{hint}</div> : null}
      {action ? <div className="mt-4">{action}</div> : null}
    </div>
  );
}

export function Segmented({ options, value, onChange, className = '' }) {
  return (
    <div className={cls('inline-flex p-1 rounded-xl bg-[var(--surface-2)] border border-[var(--border)] gap-1', className)}>
      {options.map((o) => (
        <button
          key={o.value}
          onClick={() => onChange(o.value)}
          className={cls(
            'px-3 h-8 rounded-lg text-[13px] font-semibold transition-colors',
            value === o.value ? 'bg-[var(--surface)] text-[var(--text)] shadow-sm' : 'muted hover:text-[var(--text)]',
          )}
        >
          {o.label}
        </button>
      ))}
    </div>
  );
}

export function Stat({ label, value, sub, tone, icon }) {
  const color = tone === 'good' ? 'var(--good)' : tone === 'bad' ? 'var(--bad)' : 'var(--text)';
  return (
    <div className="card card-pad">
      <div className="flex items-start justify-between gap-2">
        <div className="text-[12.5px] muted font-semibold">{label}</div>
        {icon ? <span className="muted">{icon}</span> : null}
      </div>
      <div className="kpi-num mt-2" style={{ color }}>
        {value}
      </div>
      {sub ? <div className="text-[11.5px] muted mt-1">{sub}</div> : null}
    </div>
  );
}

export function Confirm({ open, onClose, onConfirm, text }) {
  return (
    <Modal
      open={open}
      onClose={onClose}
      title={text || 'تأكيد'}
      size="sm"
      footer={
        <>
          <button className="btn" onClick={onClose}>
            إلغاء
          </button>
          <button className="btn btn-primary" onClick={onConfirm}>
            حذف
          </button>
        </>
      }
    >
      <p className="text-sm muted">مش هينفع ترجّعها بعد الحذف.</p>
    </Modal>
  );
}

export function Toggle({ checked, onChange, label }) {
  return (
    <button onClick={() => onChange(!checked)} className="flex items-center gap-2.5 text-sm font-semibold" type="button">
      <span
        className="relative inline-block w-10 h-6 rounded-full transition-colors"
        style={{ background: checked ? 'var(--accent)' : 'var(--surface-3)', border: '1px solid var(--border)' }}
      >
        <span
          className="absolute top-[3px] w-[16px] h-[16px] rounded-full bg-white transition-all"
          style={{ insetInlineStart: checked ? '22px' : '3px' }}
        />
      </span>
      {label}
    </button>
  );
}
