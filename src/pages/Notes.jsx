import React, { useMemo, useState } from 'react';
import Icon from '../components/Icon';
import { Card, Confirm, EmptyState, Field, Modal } from '../components/ui';
import { useI18n } from '../lib/i18n';
import { useStore } from '../lib/store';
import { cls, fmtDate } from '../lib/utils';

function NoteEditor({ open, onClose, initial, onSave, settings, t }) {
  const [form, setForm] = useState(initial || {});
  const [tagText, setTagText] = useState('');
  React.useEffect(() => {
    if (!open) return;
    setForm(initial || { title: '', body: '', tags: [], category: settings.noteCategories[0], pinned: false });
    setTagText('');
  }, [open, initial, settings]);
  const set = (k, v) => setForm((f) => ({ ...f, [k]: v }));

  const addTag = () => {
    const tag = tagText.trim();
    if (!tag) return;
    set('tags', [...new Set([...(form.tags || []), tag])]);
    setTagText('');
  };

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={initial?.id ? t('edit') : t('addNote')}
      size="lg"
      footer={
        <>
          <button className="btn" onClick={onClose}>{t('cancel')}</button>
          <button className="btn btn-primary" onClick={() => { if (form.title?.trim() || form.body?.trim()) { onSave({ ...form, title: form.title?.trim() || '—' }); onClose(); } }}>{t('save')}</button>
        </>
      }
    >
      <div className="flex flex-col gap-3.5">
        <Field label={t('title')}>
          <input className="input" value={form.title || ''} onChange={(e) => set('title', e.target.value)} autoFocus />
        </Field>
        <Field label={t('notesField')}>
          <textarea className="input" value={form.body || ''} onChange={(e) => set('body', e.target.value)} rows={8} />
        </Field>
        <div className="grid grid-cols-2 gap-3">
          <Field label={t('category')}>
            <select className="input" value={form.category || ''} onChange={(e) => set('category', e.target.value)}>
              {settings.noteCategories.map((c) => (<option key={c} value={c}>{c}</option>))}
            </select>
          </Field>
          <Field label={t('tags')}>
            <div className="flex gap-1.5">
              <input className="input" value={tagText} onChange={(e) => setTagText(e.target.value)} onKeyDown={(e) => e.key === 'Enter' && (e.preventDefault(), addTag())} placeholder="#" />
              <button type="button" className="btn btn-icon" onClick={addTag}><Icon name="plus" size={16} /></button>
            </div>
          </Field>
        </div>
        {form.tags?.length ? (
          <div className="flex gap-1.5 flex-wrap">
            {form.tags.map((tag) => (
              <button key={tag} className="badge" onClick={() => set('tags', form.tags.filter((x) => x !== tag))}>
                #{tag} <Icon name="x" size={10} />
              </button>
            ))}
          </div>
        ) : null}
      </div>
    </Modal>
  );
}

export default function Notes() {
  const { t, lang } = useI18n();
  const { data, settings, add, update, remove } = useStore();
  const [q, setQ] = useState('');
  const [cat, setCat] = useState('all');
  const [open, setOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [toDelete, setToDelete] = useState(null);

  const notes = useMemo(() => {
    let list = [...data.notes];
    if (cat !== 'all') list = list.filter((n) => n.category === cat);
    if (q.trim()) {
      const s = q.trim().toLowerCase();
      list = list.filter((n) => (n.title || '').toLowerCase().includes(s) || (n.body || '').toLowerCase().includes(s) || (n.tags || []).some((x) => x.toLowerCase().includes(s)));
    }
    return list.sort((a, b) => Number(b.pinned) - Number(a.pinned) || new Date(b.createdAt || 0) - new Date(a.createdAt || 0));
  }, [data.notes, q, cat]);

  return (
    <div className="flex flex-col gap-4">
      <Card>
        <div className="p-3 flex flex-col gap-2.5">
          <div className="flex gap-2">
            <div className="flex items-center gap-2 px-3 h-10 rounded-xl bg-[var(--surface-2)] border border-[var(--border)] flex-1 focus-within:border-[var(--accent)]">
              <Icon name="search" size={15} className="muted" />
              <input className="bg-transparent border-0 outline-none flex-1 text-[13.5px]" value={q} onChange={(e) => setQ(e.target.value)} placeholder={t('searchNotes')} />
            </div>
            <button className="btn btn-primary" onClick={() => { setEditing(null); setOpen(true); }}>
              <Icon name="plus" size={16} /> <span className="hidden sm:inline">{t('addNote')}</span>
            </button>
          </div>
          <div className="flex gap-1.5 overflow-x-auto">
            <button className="chip" data-active={cat === 'all'} onClick={() => setCat('all')}>{t('all')}</button>
            {settings.noteCategories.map((c) => (
              <button key={c} className="chip" data-active={cat === c} onClick={() => setCat(c)}>{c}</button>
            ))}
          </div>
        </div>
      </Card>

      <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-3">
        {notes.map((n) => (
          <Card key={n.id} className={cls('group relative cursor-pointer transition-transform hover:-translate-y-0.5')} onClick={() => { setEditing(n); setOpen(true); }}>
            <div className="p-4">
              <div className="flex items-start gap-2">
                <div className="min-w-0 flex-1">
                  <div className="text-[13.5px] font-bold truncate flex items-center gap-1.5">
                    {n.pinned ? <Icon name="pin" size={12} className="text-[var(--accent)]" /> : null}
                    {n.title}
                  </div>
                  <div className="text-[11px] muted mt-0.5">{n.category} · {fmtDate(n.createdAt || n.updatedAt, lang)}</div>
                </div>
                <button
                  className="p-1 opacity-0 group-hover:opacity-100"
                  onClick={(e) => { e.stopPropagation(); setToDelete(n); }}
                >
                  <Icon name="trash" size={13} className="muted" />
                </button>
              </div>
              {n.body ? <div className="text-[12.5px] muted mt-2 line-clamp-4 whitespace-pre-wrap">{n.body}</div> : null}
              {n.tags?.length ? (
                <div className="flex gap-1 flex-wrap mt-2.5">
                  {n.tags.map((tag) => (<span key={tag} className="badge">#{tag}</span>))}
                </div>
              ) : null}
              <button
                className="text-[11px] muted mt-2.5 flex items-center gap-1"
                onClick={(e) => { e.stopPropagation(); update('notes', n.id, { pinned: !n.pinned }); }}
              >
                <Icon name="pin" size={11} /> {n.pinned ? t('unpin') : t('pin')}
              </button>
            </div>
          </Card>
        ))}
      </div>

      {!notes.length ? (
        <Card>
          <EmptyState icon="note" title={t('noNotes')} action={<button className="btn btn-primary" onClick={() => { setEditing(null); setOpen(true); }}><Icon name="plus" size={16} /> {t('addNote')}</button>} />
        </Card>
      ) : null}

      <NoteEditor open={open} onClose={() => setOpen(false)} initial={editing} settings={settings} t={t} onSave={(payload) => (editing?.id ? update('notes', editing.id, payload) : add('notes', payload))} />
      <Confirm open={!!toDelete} onClose={() => setToDelete(null)} onConfirm={() => { remove('notes', toDelete.id); setToDelete(null); }} text={t('confirmDelete')} />
    </div>
  );
}
