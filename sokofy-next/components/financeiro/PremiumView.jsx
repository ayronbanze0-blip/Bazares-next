'use client';
import { useEffect, useRef, useState } from 'react';
import { request } from '@/lib/api';
import { mt } from '@/lib/format';
import { digitos, metodoDe, dataLonga } from '@/lib/dinheiro';
import PremiumAnalytics from './PremiumAnalytics';
import { perguntar } from '@/lib/camadas';

const Erro = ({ t }) => (t ? <p className="alert a-err" role="alert">{t}</p> : null);

// Conta Premium: estado, assinatura por STK push (com espera e cancelamento) e resgate de código.
export default function PremiumView() {
  const [s, setS] = useState(null), [erro, setErro] = useState(''), [msg, setMsg] = useState(''), [tel, setTel] = useState(''), [cod, setCod] = useState(''), [ocupado, setOcupado] = useState(false), [sub, setSub] = useState(null);
  const vivo = useRef(true), parar = useRef(false);
  const ler = () => request('GET', '/premium/me').then((r) => { setS(r?.data || {}); return r?.data; }).catch((e) => { setS((o) => o || {}); setErro(e?.message || 'Não foi possível carregar.'); });
  useEffect(() => { vivo.current = true; ler(); return () => { vivo.current = false; }; }, []);
  // Depois do STK push, vigia o estado até a conta ficar Premium (ou 6 min).
  async function esperar() {
    const t0 = Date.now(); parar.current = false;
    while (vivo.current && !parar.current && Date.now() - t0 < 6 * 60 * 1000) {
      await new Promise((r) => setTimeout(r, 4000));
      const d = await ler(); if (d?.isPremium) { setSub(null); setMsg('Conta Premium ativa!'); return; }
    }
    if (vivo.current && !parar.current) { setSub(null); setErro('Sem confirmação do operador. Se já pagou, a conta ativa-se sozinha quando chegar.'); }
  }
  async function correr(fn) { if (ocupado) return; setOcupado(true); setErro(''); setMsg(''); try { await fn(); } catch (e) { setErro(e?.message || 'Não foi possível concluir.'); } setOcupado(false); }
  const assinar = async (ev) => { ev.preventDefault(); if (!metodoDe(tel)) return setErro('Use um número M-Pesa (84/85) ou e-Mola (86/87).'); if (!await perguntar(`Pagar ${mt(s.price)} pela Conta Premium?`)) return; correr(async () => { const r = await request('POST', '/premium/subscribe', { body: { msisdn: digitos(tel) } }); setSub(r?.data?.id || true); setMsg(r?.message || 'Pedido enviado para o telemóvel.'); esperar(); }); };
  const cancelar = () => correr(async () => { if (typeof sub === 'string') await request('POST', `/premium/subscriptions/${encodeURIComponent(sub)}/cancel`); parar.current = true; setSub(null); setMsg('Pedido cancelado.'); });
  const resgatar = (ev) => { ev.preventDefault(); if (!cod.trim()) return; correr(async () => { const r = await request('POST', '/premium/redeem', { body: { code: cod.trim() } }); setCod(''); setMsg(r?.message || 'Código resgatado!'); await ler(); }); };
  if (!s) return <div className="nx-empty" aria-busy="true">A carregar…</div>;
  return (
    <>
      <Erro t={erro} />{msg && <p className="alert a-ok" role="status">{msg}</p>}
      <div className="cart-summary">
        <div className="u-caption">Estado</div><div className="nx-price">{s.isPremium ? 'Premium ativo' : 'Conta gratuita'}</div>
        {s.isPremium && s.premiumExpiresAt && <div className="u-caption">Válido até {dataLonga(s.premiumExpiresAt)}</div>}
        {s.feeRate != null && <div className="u-caption">Taxa Premium: {s.feeRate}%</div>}
      </div>
      <h2 className="nx-sec">{s.isPremium ? 'Renovar' : 'Subscrever'} · {mt(s.price)}</h2>
      {sub ? <div className="nx-fee" role="status"><p style={{ margin: 0 }}>A aguardar confirmação no telemóvel…</p>{typeof sub === 'string' && <button className="btn btn-outline" type="button" disabled={ocupado} onClick={cancelar} style={{ marginTop: 8 }}>Cancelar pedido</button>}</div>
        : <form className="nx-filtros" onSubmit={assinar}><input inputMode="tel" value={tel} onChange={(e) => setTel(e.target.value)} placeholder="Número M-Pesa ou e-Mola" aria-label="Número M-Pesa ou e-Mola" /><button className="btn btn-primary" type="submit" disabled={ocupado}>{ocupado ? 'A enviar…' : 'Pagar por telemóvel'}</button></form>}
      <h2 className="nx-sec">Tem um código?</h2>
      <form className="nx-filtros" onSubmit={resgatar}><input value={cod} onChange={(e) => setCod(e.target.value.toUpperCase())} placeholder="Código Premium" aria-label="Código Premium" autoCapitalize="characters" /><button className="btn btn-outline" type="submit" disabled={ocupado || !cod.trim()}>Resgatar</button></form>
      {s.isPremium && <PremiumAnalytics />}
    </>
  );
}
