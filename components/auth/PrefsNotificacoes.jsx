'use client';
import { useEffect, useState } from 'react';
import { request } from '@/lib/api';

// O servidor é a fonte de verdade (GET/PUT /notifications/preferences, aplicado em notificationPolicy); o localStorage fica só como cópia offline.
const PREFS = [
  ['notif_orders', 'orderNotifications', 'Novas encomendas e alterações de estado', true],
  ['notif_chat', 'messageNotifications', 'Novas mensagens no chat', true],
  ['notif_promo', 'marketingNotifications', 'Novidades e promoções do Sokofy', false],
];
const ler = (k, def) => { try { const v = localStorage.getItem(k); return v === null ? def : v === '1'; } catch { return def; } };
const gravar = (k, v) => { try { localStorage.setItem(k, v ? '1' : '0'); } catch { /* sem armazenamento */ } };

export default function PrefsNotificacoes() {
  const [v, setV] = useState(() => Object.fromEntries(PREFS.map(([k, , , d]) => [k, d])));
  const [erro, setErro] = useState('');
  useEffect(() => {
    setV(Object.fromEntries(PREFS.map(([k, , , d]) => [k, ler(k, d)]))); // cópia local enquanto o servidor responde
    let vivo = true;
    request('GET', '/notifications/preferences').then((r) => {
      const p = r?.data?.preferences; if (!p || !vivo) return;
      const n = {}; PREFS.forEach(([k, f, , d]) => { n[k] = typeof p[f] === 'boolean' ? p[f] : ler(k, d); if (typeof p[f] === 'boolean') gravar(k, p[f]); });
      setV(n);
    }).catch(() => { /* sem sessão ou offline: fica a cópia local */ });
    return () => { vivo = false; };
  }, []);
  async function mudar(k, f) {
    const antes = v[k], depois = !antes;
    setErro(''); setV((x) => ({ ...x, [k]: depois })); gravar(k, depois);
    try { await request('PUT', '/notifications/preferences', { body: { [f]: depois } }); }
    catch (e) { setV((x) => ({ ...x, [k]: antes })); gravar(k, antes); setErro(e?.message || 'Não foi possível guardar.'); }
  }
  return (
    <section style={{ margin: '16px 0' }} aria-label="Preferências de notificações">
      <h2 className="nx-sec">Notificações</h2>
      <div style={{ display: 'grid', gap: 8 }}>
        {PREFS.map(([k, f, rotulo]) => (
          <div key={k} className="nx-loja" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 10 }}>
            <span className="u-label-sm">{rotulo}</span>
            <label className="switch"><input type="checkbox" checked={!!v[k]} onChange={() => mudar(k, f)} aria-label={rotulo} /><span className="switch__track" /><span className="switch__thumb" /></label>
          </div>
        ))}
      </div>
      {erro && <p className="alert a-err" role="alert">{erro}</p>}
    </section>
  );
}
