import React, { useRef, useState } from 'react';
import Icon from '../components/Icon';
import { Card, CardHead, Field, Toggle } from '../components/ui';
import { api } from '../lib/api';
import { useI18n } from '../lib/i18n';
import { useStore } from '../lib/store';
import { downloadJSON } from '../lib/utils';

const CAT_KEYS = [
  { key: 'taskCategories', label: 'tasks' },
  { key: 'eventCategories', label: 'calendar' },
  { key: 'noteCategories', label: 'notes' },
  { key: 'incomeCategories', label: 'income' },
  { key: 'expenseCategories', label: 'expense' },
];

export default function SettingsPage() {
  const { t, lang } = useI18n();
  const { data, settings, setModule } = useStore();
  const [newCat, setNewCat] = useState({});
  const [pass, setPass] = useState({ current: '', next: '', confirm: '' });
  const [msg, setMsg] = useState('');
  const fileRef = useRef(null);

  const patch = (p) => setModule('settings', (s) => ({ ...s, ...p }));

  const setLang = (l) => {
    patch({ lang: l });
    window.dispatchEvent(new CustomEvent('lifeos:set-lang', { detail: l }));
  };

  const addCat = (key) => {
    const v = (newCat[key] || '').trim();
    if (!v) return;
    if ((settings[key] || []).includes(v)) return;
    patch({ [key]: [...(settings[key] || []), v] });
    setNewCat((s) => ({ ...s, [key]: '' }));
  };

  const removeCat = (key, value) => patch({ [key]: settings[key].filter((x) => x !== value) });

  const backup = () => downloadJSON({ exportedAt: new Date().toISOString(), docs: data }, `lifeos-backup-${new Date().toISOString().slice(0, 10)}.json`);

  const restore = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const text = await file.text();
      const parsed = JSON.parse(text);
      const docs = parsed.docs || parsed;
      await api.restore(docs);
      setMsg('تم الاسترجاع. أعد تحميل الصفحة.');
      setTimeout(() => location.reload(), 900);
    } catch {
      setMsg('الملف مش صالح');
    }
  };

  const changePasscode = async () => {
    if (pass.next.length < 4) return setMsg(t('passcodeHint'));
    if (pass.next !== pass.confirm) return setMsg(t('wrongPasscode'));
    try {
      await api.passcode(pass.current, pass.next);
      setPass({ current: '', next: '', confirm: '' });
      setMsg(t('saved'));
    } catch {
      setMsg(t('wrongPasscode'));
    }
  };

  return (
    <div className="flex flex-col gap-4 max-w-[760px]">
      <Card>
        <CardHead title={t('profile')} />
        <div className="px-4 pb-4 flex flex-col gap-3.5">
          <Field label={t('name')}>
            <input className="input" value={settings.name || ''} onChange={(e) => patch({ name: e.target.value })} />
          </Field>
          <Field label={t('currency')}>
            <select className="input" value={settings.currency || 'EGP'} onChange={(e) => patch({ currency: e.target.value })}>
              <option value="EGP">EGP — جنيه</option>
              <option value="USD">USD — دولار</option>
              <option value="EUR">EUR — يورو</option>
              <option value="SAR">SAR — ريال</option>
              <option value="AED">AED — درهم</option>
            </select>
          </Field>
        </div>
      </Card>

      <Card>
        <CardHead title={t('appearance')} />
        <div className="px-4 pb-4 flex flex-col gap-3.5">
          <div>
            <span className="label">{t('language')}</span>
            <div className="flex gap-1.5">
              <button className="chip" data-active={lang === 'ar'} onClick={() => setLang('ar')}>العربية</button>
              <button className="chip" data-active={lang === 'en'} onClick={() => setLang('en')}>English</button>
            </div>
          </div>
          <div>
            <span className="label">{t('theme')}</span>
            <div className="flex gap-1.5">
              <button className="chip" data-active={settings.theme !== 'light'} onClick={() => patch({ theme: 'dark' })}>
                <Icon name="moon" size={13} /> {t('dark')}
              </button>
              <button className="chip" data-active={settings.theme === 'light'} onClick={() => patch({ theme: 'light' })}>
                <Icon name="sun" size={13} /> {t('light')}
              </button>
            </div>
          </div>
          <div>
            <span className="label">{t('weekStart')}</span>
            <div className="flex gap-1.5">
              <button className="chip" data-active={settings.weekStart === 6} onClick={() => patch({ weekStart: 6 })}>{t('saturday')}</button>
              <button className="chip" data-active={settings.weekStart === 1} onClick={() => patch({ weekStart: 1 })}>{t('monday')}</button>
            </div>
          </div>
        </div>
      </Card>

      <Card>
        <CardHead title={t('categories')} />
        <div className="px-4 pb-4 flex flex-col gap-4">
          {CAT_KEYS.map(({ key, label }) => (
            <div key={key}>
              <div className="label">{t(label)}</div>
              <div className="flex gap-1.5 flex-wrap mb-2">
                {(settings[key] || []).map((c) => (
                  <button key={c} className="badge" onClick={() => removeCat(key, c)} title={t('delete')}>
                    {c} <Icon name="x" size={10} />
                  </button>
                ))}
              </div>
              <div className="flex gap-1.5">
                <input
                  className="input h-9 text-[13px]"
                  value={newCat[key] || ''}
                  onChange={(e) => setNewCat((s) => ({ ...s, [key]: e.target.value }))}
                  onKeyDown={(e) => e.key === 'Enter' && (e.preventDefault(), addCat(key))}
                  placeholder={t('add')}
                />
                <button className="btn btn-sm btn-icon" onClick={() => addCat(key)}><Icon name="plus" size={14} /></button>
              </div>
            </div>
          ))}
        </div>
      </Card>

      <Card>
        <CardHead title={t('currentBalance')} sub={t('finance')} />
        <div className="px-4 pb-4 grid grid-cols-2 gap-3">
          <Field label={`${t('cash')} (${settings.currency})`}>
            <input className="input" type="number" value={settings.openingCash || 0} onChange={(e) => patch({ openingCash: Number(e.target.value) || 0 })} />
          </Field>
          <Field label={`${t('bank')} (${settings.currency})`}>
            <input className="input" type="number" value={settings.openingBank || 0} onChange={(e) => patch({ openingBank: Number(e.target.value) || 0 })} />
          </Field>
        </div>
      </Card>

      <Card>
        <CardHead title={t('backup')} sub={t('backupNote')} />
        <div className="px-4 pb-4 flex flex-wrap gap-2">
          <button className="btn" onClick={backup}><Icon name="download" size={15} /> {t('downloadBackup')}</button>
          <button className="btn" onClick={() => fileRef.current?.click()}><Icon name="upload" size={15} /> {t('restoreBackup')}</button>
          <input ref={fileRef} type="file" accept="application/json" className="hidden" onChange={restore} />
        </div>
      </Card>

      <Card>
        <CardHead title={t('changePasscode')} />
        <div className="px-4 pb-4 flex flex-col gap-3">
          <Field label={t('currentPasscode')}>
            <input className="input" type="password" value={pass.current} onChange={(e) => setPass({ ...pass, current: e.target.value })} />
          </Field>
          <div className="grid grid-cols-2 gap-3">
            <Field label={t('newPasscode')}>
              <input className="input" type="password" value={pass.next} onChange={(e) => setPass({ ...pass, next: e.target.value })} />
            </Field>
            <Field label={t('newPasscode')}>
              <input className="input" type="password" value={pass.confirm} onChange={(e) => setPass({ ...pass, confirm: e.target.value })} />
            </Field>
          </div>
          <div className="flex items-center gap-2">
            <button className="btn btn-primary btn-sm" onClick={changePasscode}>{t('save')}</button>
            {msg ? <span className="text-[12px] muted">{msg}</span> : null}
          </div>
        </div>
      </Card>

      <Card>
        <CardHead title={t('keyboardShortcuts')} />
        <div className="px-4 pb-4 text-[12.5px] muted">{t('shortcutsNote')}</div>
      </Card>

      <Card>
        <div className="p-4 flex items-center justify-between">
          <div className="text-[12.5px] muted">LIFE OS · v1</div>
          <button
            className="btn btn-sm"
            onClick={async () => {
              await api.logout();
              location.reload();
            }}
          >
            <Icon name="logout" size={15} /> {t('logout')}
          </button>
        </div>
      </Card>
    </div>
  );
}
