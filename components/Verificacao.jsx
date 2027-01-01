'use client';
import { useEffect, useState } from 'react';
import Ajuda from '@/components/ecossistema/Ajuda';
import { request } from '@/lib/api';
import { mt } from '@/lib/format';
import { perguntar } from '@/lib/camadas';
import { useSession } from '@/lib/session';
import Icone from '@/components/Icone';
import { Pagina, Estado, Etiqueta, Mensagem, useDados, useAccao, usePagamento } from '@/components/servicos/Base';

function Pedidos() {
  const { d, erro, carregar } = useDados('/verification/pending');
  const { ocupado, msg, correr } = useAccao(carregar);
  const decidir = async (u) => {
    if (await perguntar(`Atribuir já o selo a ${u.name}?`)) correr(() => request('POST', `/verification/${u.id}`, { body: { approve: true } }), 'Atribuído.');
  };
  return (<>
    <h2>Selos a atribuir</h2>
    <Mensagem m={msg} />
    <Estado d={d} erro={erro} tentar={carregar} />
    {d && !d.users?.length && <p className="sv-meta">Não há pedidos.</p>}
    {d?.users?.map((u) => (
      <article key={u.id} className="sv-card">
        <div className="sv-topo"><div><h3>{u.name}</h3><small>{u.email}</small></div></div>
        <div className="sv-botoes">
          <button type="button" className="btn btn-primary" disabled={ocupado} onClick={() => decidir(u)}>Atribuir já</button>
        </div>
      </article>
    ))}
  </>);
}

const NOMES = { NAO_VERIFICADA: 'Sem selo', EM_ANALISE: 'A atribuir', VERIFICADA: 'Verificada', SUSPENSA: 'Suspensa' };
const ACCOES = { VERIFICATION_PAID: 'Pagou a verificação', VERIFICATION_APPROVE: 'Selo atribuído', VERIFICATION_SUSPEND: 'Selo suspenso', VERIFICATION_RESTORE: 'Selo reposto', SOKO_VERIFICATION_PAID: 'Pagou o selo mensal' };

// Procurar uma conta, suspender ou repor o selo e ver o registo. Sem pesquisa mostra as suspensas.
function Gestao() {
  const [q, setQ] = useState(''), [procura, setProcura] = useState(''), [motivo, setMotivo] = useState(''), [hist, setHist] = useState(null);
  const { d, erro, carregar } = useDados(`/verification/admin/search?q=${encodeURIComponent(procura)}`);
  const { ocupado, msg, correr } = useAccao(carregar);
  const ver = async (u) => {
    try { setHist({ id: u.id, linhas: (await request('GET', `/verification/${u.id}/history`)).data.historico }); }
    catch { setHist({ id: u.id, linhas: [] }); }
  };
  return (<>
    <h2>Suspender ou repor selos</h2>
    <form onSubmit={(e) => { e.preventDefault(); setProcura(q.trim()); }}>
      <input type="search" className="input" value={q} onChange={(e) => setQ(e.target.value)} placeholder="Nome ou e-mail" aria-label="Procurar conta" />
      <button className="btn btn-ghost btn-block">Procurar</button>
    </form>
    <Mensagem m={msg} />
    <Estado d={d} erro={erro} tentar={carregar} />
    {d && !d.users?.length && <p className="sv-meta">{procura ? 'Nenhuma conta encontrada.' : 'Não há selos suspensos.'}</p>}
    {d?.users?.map((u) => (
      <article key={u.id} className="sv-card">
        <div className="sv-topo"><div><h3>{u.name}</h3><small>{u.email}</small></div><Etiqueta tom={u.estado === 'SUSPENSA' ? 'mau' : u.estado === 'VERIFICADA' ? 'bom' : 'neutro'}>{NOMES[u.estado]}</Etiqueta></div>
        {u.estado === 'SUSPENSA' && <><p className="sv-meta">Motivo: {u.motivo}</p><button type="button" className="btn btn-primary btn-block" disabled={ocupado} onClick={() => correr(() => request('POST', `/verification/${u.id}/restore`, { body: {} }), 'Selo reposto.')}>Repor selo</button></>}
        {(u.estado === 'VERIFICADA' || u.estado === 'EM_ANALISE') && <>
          <input className="input" aria-label={`Motivo para suspender ${u.name}`} placeholder="Motivo da suspensão" maxLength={200} value={motivo} onChange={(e) => setMotivo(e.target.value)} />
          <button type="button" className="btn btn-ghost btn-block" disabled={ocupado || motivo.trim().length < 3} onClick={async () => { if (await perguntar(`Suspender o selo de ${u.name}?`, { perigo: true })) { await correr(() => request('POST', `/verification/${u.id}/suspend`, { body: { reason: motivo.trim() } }), 'Selo suspenso.'); setMotivo(''); } }}>Suspender selo</button>
        </>}
        <button type="button" className="btn btn-ghost btn-sm" onClick={() => ver(u)}>Ver registo</button>
        {hist?.id === u.id && (hist.linhas.length ? hist.linhas.map((h) => <p key={h.id} className="sv-meta">{new Date(h.createdAt).toLocaleString('pt-MZ')} · {ACCOES[h.action] || h.action}{h.motivo ? ` · ${h.motivo}` : ''}</p>) : <p className="sv-meta">Sem registos.</p>)}
      </article>
    ))}
  </>);
}

export default function Verificacao() {
  const { user } = useSession();
  const { d: s, erro, carregar } = useDados('/verification/me');
  const [pagar, folha] = usePagamento();
  const minutos = s?.minutes || 10;
  // Enquanto se espera, o ecrã actualiza-se sozinho.
  useEffect(() => { if (!s?.pending) return; const t = setInterval(carregar, 30000); return () => clearInterval(t); }, [s?.pending, carregar]);
  const pedir = () => pagar({
    titulo: 'Verificação da conta', detalhe: 'Pagamento único', preco: s.price,
    nota: `O selo é atribuído automaticamente cerca de ${minutos} minutos depois do pagamento.`,
    enviar: () => request('POST', '/verification', { body: { preco: s.price } }), sucesso: `Pagamento recebido. O selo aparece dentro de cerca de ${minutos} minutos.`, depois: carregar,
  });
  return (
    <Pagina icone="shield" titulo="Conta verificada, mais confiança" frase="Os clientes vêem o selo de vendedor verificado." preco={s && !s.verified ? `Verificação: ${mt(s.price)}` : null}
      passos={['Pague a verificação', 'Aguarde cerca de 10 minutos', 'Recebe o selo']}>
      <Estado d={s} erro={erro} tentar={carregar} />
      {s && (
        <div className="sv-card">
          {s.estado === 'SUSPENSA' ? <><Etiqueta tom="mau">Suspensa</Etiqueta><p>O selo desta conta foi suspenso. Motivo: {s.motivo}</p><a className="btn btn-ghost btn-block" href="/suporte">Falar com o suporte</a></>
            : s.verified ? <><Etiqueta tom="bom"><Icone n="check" s={13} w={2.6} /> Verificada</Etiqueta><p>A sua conta está verificada.</p></>
            : s.pending ? <><Etiqueta tom="aviso">A atribuir</Etiqueta><p>Pagamento recebido. O selo aparece dentro de cerca de {minutos} minutos.</p></>
              : <><p>O selo é atribuído automaticamente cerca de {minutos} minutos depois do pagamento.</p><button type="button" className="btn btn-primary btn-block" onClick={pedir}>Pedir verificação · {mt(s.price)}</button></>}
        </div>
      )}
      {user?.role === 'ADMIN' && <><Pedidos /><Gestao /></>}
      <Ajuda modulo="verificacao" />
      {folha}
    </Pagina>
  );
}
