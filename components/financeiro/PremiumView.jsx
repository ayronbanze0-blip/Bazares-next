'use client';
import { useEffect, useRef, useState } from 'react';
import { request } from '@/lib/api';
import { mt } from '@/lib/format';
import { digitos, metodoDe, dataLonga } from '@/lib/dinheiro';
import PremiumAnalytics from './PremiumAnalytics';
import { perguntar } from '@/lib/camadas';
import Camada from '@/components/ui/Camada';
import Icone from '@/components/Icone';
import { useSession } from '@/lib/session';

const Erro = ({ t }) => (t ? <p className="alert a-err" role="alert">{t}</p> : null);

// Conta Premium: estado, assinatura por STK push (com espera e cancelamento) e resgate de código.
export default function PremiumView() {
  const { user } = useSession();
  const [modal, setModal] = useState(''), [s, setS] = useState(null), [erro, setErro] = useState(''), [msg, setMsg] = useState(''), [tel, setTel] = useState(''), [cod, setCod] = useState(''), [ocupado, setOcupado] = useState(false), [sub, setSub] = useState(null);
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
  const [anual, setAnual] = useState(false);
  const assinar = async (ev) => { ev.preventDefault(); if (!metodoDe(tel)) return setErro('Use um número M-Pesa (84/85) ou e-Mola (86/87).'); if (!await perguntar(`Pagar ${mt(anual ? s.annualPrice : s.price)} pela Conta Premium (${anual ? '1 ano' : '1 mês'})?`)) return; correr(async () => { const r = await request('POST', '/premium/subscribe', { body: { plan: anual ? 'anual' : 'mensal', msisdn: digitos(tel), preco: anual ? s.annualPrice : s.price } }); setSub(r?.data?.id || true); setMsg(r?.message || 'Pedido enviado para o telemóvel.'); esperar(); }); };
  const cancelar = () => correr(async () => { if (typeof sub === 'string') await request('POST', `/premium/subscriptions/${encodeURIComponent(sub)}/cancel`); parar.current = true; setSub(null); setMsg('Pedido cancelado.'); });
  const resgatar = (ev) => { ev.preventDefault(); if (!cod.trim()) return; correr(async () => { const r = await request('POST', '/premium/redeem', { body: { code: cod.trim() } }); setCod(''); setMsg(r?.message || 'Código resgatado!'); await ler(); }); };
  if (!s) return <div id="view" className="pg-body hm"><div className="loading-state-lg"><span className="spinner spinner-dark" /></div></div>;
  const ativo = !!s.isPremium, taxa = s.feeRate === 0 ? '0%' : `${s.feeRate ?? 0}%`;
  const B = [
    'Selo azul de verificado enquanto o Premium durar', 'Produtos e bazar em destaque no topo da pesquisa',
    s.feeRate === 0 ? 'Isenção total da taxa de comissão (0%)' : `Comissão por venda: ${s.feeRate ?? 2}%`,
    'Dashboard de analytics avançado (vendas por dia, top produtos)', 'Banner promocional personalizado no seu bazar', 'Selo de Loja Verificada atribuído automaticamente',
    '"Destaque do dia" — fixe 1 produto no topo do bazar por 24h', 'Botão de contacto directo por WhatsApp na página do bazar', 'Exportação de relatórios de vendas e inventário em CSV',
    'Respostas rápidas personalizadas no chat', 'Assistente de IA: geração de descrições de produtos', 'Melhorador de fotografias com IA', 'Assistente de preços com IA', 'Assistente de atendimento ao cliente com IA no chat',
    '30 dias de Sokofy Promote grátis em cada 30 dias', '5 anúncios Soko Ads de 3 dias grátis em cada 30 dias',
  ];
  const GRUPOS = [['Visibilidade e confiança', [0, 1, 5]], ['Mais vendas', [14, 15, 2, 4, 6, 7]], ['Gestão e análise', [3, 8, 9]], ['Assistente de IA', [10, 11, 12, 13]]];
  const fecharModal = () => { if (!ocupado) { setModal(''); setErro(''); } };
  return (
    <div id="view" className="pg-body hm">
      <div className="hm-page pm2">
        {msg && <p className="alert a-ok" role="status">{msg}</p>}
        {erro && !modal ? <p className="alert a-err" role="alert">{erro}</p> : null}
        <section className="pm2-hero">
          <span className="pm2-pill"><Icone n="check" s={13} w={2.4} /> {ativo ? 'Conta ativa' : 'Premium'}</span>
          <h1>{ativo ? 'A sua conta Premium está ativa' : 'Venda mais, pague menos'}</h1>
          <p>{ativo ? `Válida até ${dataLonga(s.premiumExpiresAt)}. Obrigado por apoiar a plataforma.` : 'Selo de confiança, destaque na pesquisa e ferramentas de vendedor, por um valor fixo mensal.'}</p>
          {!ativo && <div className="pm2-price"><b>{mt(s.price ?? 2499)}</b><span>por mês</span></div>}
          <div className="pm2-cta">
            {sub ? <><span className="pm2-btn pm2-btn--ghost" role="status" aria-live="polite">A aguardar confirmação no telemóvel…</span>{typeof sub === 'string' && <button type="button" className="pm2-btn pm2-btn--ghost" disabled={ocupado} onClick={cancelar}>Cancelar pedido</button>}</>
              : ativo ? <button type="button" className="pm2-btn pm2-btn--solid" onClick={() => setModal('pagar')}>Renovar</button>
                : <><button type="button" className="pm2-btn pm2-btn--solid" onClick={() => setModal('pagar')}>Pagar com M-Pesa ou e-Mola</button><button type="button" className="pm2-btn pm2-btn--ghost" onClick={() => setModal('codigo')}>Tenho um código</button></>}
          </div>
          {ativo && s.premiumSince ? <div className="pm2-since">Premium desde {dataLonga(s.premiumSince)}</div> : null}
        </section>
        <div className="pm2-hl"><div><b>{taxa}</b><span>comissão</span></div><div><b>Topo</b><span>da pesquisa</span></div><div><b>Selo</b><span>verificado</span></div></div>
        {GRUPOS.map(([t, idx]) => (
          <section key={t} className="hm-card pm2-group">
            <div className="hm-card-hd"><h2>{t}</h2><span className="hm-card-meta">{idx.length} vantagens</span></div>
            <ul className="pm2-list">{idx.map((i) => <li key={i}><span className="pm2-tick"><Icone n="check" s={13} w={2.6} /></span><span>{B[i]}</span></li>)}</ul>
          </section>
        ))}
      </div>
      {ativo && user?.bazar ? <PremiumAnalytics /> : null}

      {modal === 'pagar' && (
        <Camada fechar={fecharModal} titulo={`${ativo ? 'Renovar' : 'Assinar'} Conta Premium`} sub={anual ? `${mt(s.annualPrice)} / ano via M-Pesa ou e-Mola` : `${mt(s.price ?? 2499)} / mês via M-Pesa ou e-Mola`}>
          <form onSubmit={async (e) => { e.preventDefault(); const ok = metodoDe(tel); if (!ok) return setErro('Use um número M-Pesa (84/85) ou e-Mola (86/87).'); await assinar(e); setModal(''); }}>
            <Erro t={erro} />
            <p style={{ fontSize: 13, color: 'var(--t2)', lineHeight: 1.75, marginBottom: 16 }}>Confirme o seu número abaixo e enviamos um pedido de pagamento directamente para o seu telemóvel. Basta introduzir o seu PIN pessoal para activar a Conta Premium por 30 dias.</p>
            {s.annualPrice > 0 && <label className="fg"><input type="checkbox" checked={anual} onChange={(e) => setAnual(e.target.checked)} /> Plano anual: {mt(s.annualPrice)} (2 meses grátis)</label>}
            <div className="fg"><label htmlFor="prem-msisdn">Número de telefone *</label><input id="prem-msisdn" inputMode="tel" placeholder="84xxxxxxx ou 86xxxxxxx" value={tel} onChange={(e) => setTel(e.target.value)} /></div>
            <button className="btn btn-terra btn-block" type="submit" disabled={ocupado}><Icone n="wallet" s={18} w={2} /> Confirmar e enviar pedido</button>
            <p style={{ fontSize: 11, color: 'var(--t4)', textAlign: 'center', marginTop: 10 }}>Pagamento processado com segurança. O Sokofy nunca vê nem guarda o seu PIN.</p>
          </form>
        </Camada>
      )}
      {modal === 'codigo' && (
        <Camada fechar={fecharModal} titulo="Resgatar código Premium" sub="Recebeu um código da equipa Sokofy ou de uma parceria?">
          <form onSubmit={async (e) => { await resgatar(e); setModal(''); }}>
            <div className="fg"><label htmlFor="prem-code">Código Premium *</label><input id="prem-code" placeholder="BAZ-XXXX-XXXX" maxLength={14} autoCapitalize="characters" style={{ textTransform: 'uppercase', letterSpacing: '.03em', fontWeight: 700 }} value={cod} onChange={(e) => setCod(e.target.value.toUpperCase())} /></div>
            <button className="btn btn-primary btn-block" type="submit" disabled={ocupado} style={{ background: 'var(--g-green)' }}><Icone n="check" s={18} w={2} /> Resgatar código</button>
          </form>
        </Camada>
      )}
    </div>
  );
}
