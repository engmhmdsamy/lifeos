import React, { useState } from 'react';
import { api } from '../lib/api';
import { useI18n } from '../lib/i18n';
import Icon from '../components/Icon';

export default function Auth({ mode, onDone }) {
  const { t } = useI18n();
  const [name, setName] = useState('');
  const [passcode, setPasscode] = useState('');
  const [confirm, setConfirm] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  const submit = async (e) => {
    e.preventDefault();
    setError('');
    if (mode === 'setup' && passcode !== confirm) {
      setError(t('wrongPasscode'));
      return;
    }
    if (passcode.length < 4) {
      setError(t('passcodeHint'));
      return;
    }
    setBusy(true);
    try {
      if (mode === 'setup') await api.setup(name.trim() || 'Owner', passcode);
      else await api.login(passcode);
      await onDone();
    } catch (err) {
      setError(err.status === 401 || err.body?.error === 'bad_passcode' ? t('wrongPasscode') : 'تعذر الاتصال بالسيرفر');
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="min-h-dvh grid place-items-center px-4 py-10 relative overflow-hidden">
      <div
        className="absolute -top-40 -end-40 w-[420px] h-[420px] rounded-full blur-3xl opacity-25 pointer-events-none"
        style={{ background: 'radial-gradient(circle, var(--accent), transparent 65%)' }}
      />
      <div className="w-full max-w-[380px] relative">
        <div className="flex flex-col items-center mb-7">
          <div
            className="w-14 h-14 rounded-2xl grid place-items-center font-black text-2xl mb-4"
            style={{ background: 'var(--accent)', color: '#1a0f04' }}
          >
            L
          </div>
          <h1 className="text-xl font-extrabold tracking-tight">LIFE OS</h1>
          <p className="text-[13px] muted mt-1 text-center">
            {mode === 'setup' ? t('setupIntro') : t('enterPasscode')}
          </p>
        </div>

        <form onSubmit={submit} className="card card-pad flex flex-col gap-3.5">
          {mode === 'setup' ? (
            <label className="block">
              <span className="label">{t('name')}</span>
              <input
                className="input"
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder={t('namePlaceholder')}
                autoComplete="name"
                autoFocus
              />
            </label>
          ) : null}

          <label className="block">
            <span className="label">{t('passcode')}</span>
            <input
              className="input"
              type="password"
              value={passcode}
              onChange={(e) => setPasscode(e.target.value)}
              placeholder="••••••"
              autoComplete={mode === 'setup' ? 'new-password' : 'current-password'}
              autoFocus={mode !== 'setup'}
            />
          </label>

          {mode === 'setup' ? (
            <label className="block">
              <span className="label">{t('newPasscode')}</span>
              <input
                className="input"
                type="password"
                value={confirm}
                onChange={(e) => setConfirm(e.target.value)}
                placeholder="••••••"
                autoComplete="new-password"
              />
            </label>
          ) : null}

          {error ? (
            <div className="text-[12.5px] font-semibold flex items-center gap-1.5" style={{ color: 'var(--bad)' }}>
              <Icon name="alert" size={14} /> {error}
            </div>
          ) : null}

          <button className="btn btn-primary w-full mt-1" disabled={busy} type="submit">
            {busy ? t('loading') : mode === 'setup' ? t('setupCta') : t('signIn')}
          </button>

          <p className="text-[11.5px] muted flex items-center gap-1.5 justify-center pt-1">
            <Icon name="lock" size={12} />
            {t('passcodeHint')}
          </p>
        </form>
      </div>
    </div>
  );
}
