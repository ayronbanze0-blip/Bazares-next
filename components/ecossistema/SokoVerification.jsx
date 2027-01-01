'use client';
import Documentos from '@/components/ecossistema/Documentos';
import Link from 'next/link';
import Icone from '@/components/Icone';
import { request } from '@/lib/api';
import { mt } from '@/lib/format';
import { Estado, useDados, usePagamento } from '@/components/servicos/Base';
import { Tela, Pilulas, Titulo } from '@/components/mk/Pecas';

export default function SokoVerification() {
  const { d, erro, carregar } = useDados('/soko-verification/me');
  const [pagar, folha] = usePagamento();
  const verificada = d && (d.active || d.permanente);
  return (
    <Tela>
      <Pilulas itens={[['i', 'Início', '/business'], ['v', 'Verificação']]} valor="v" />
      <Titulo icone="shield" titulo="Sokofy Verification" frase="Verifique a sua conta e ganhe o selo azul." />
      <Estado d={d} erro={erro} tentar={carregar} />
      {d && <div className="mk-caixa mk-selo-caixa">
        <svg className="mk-selo" width="58" height="58" viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="M12 1l2.6 2.2 3.4-.1.9 3.3 2.8 2-1.2 3.2 1.2 3.2-2.8 2-.9 3.3-3.4-.1L12 23l-2.6-2.2-3.4.1-.9-3.3-2.8-2 1.2-3.2-1.2-3.2 2.8-2 .9-3.3 3.4.1z" /><path d="M7.5 12.3l3 3 6-6.2" fill="none" stroke="#fff" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" /></svg>
        <h3 className="mk-h">{verificada ? 'Selo activo' : d.contaVerificada ? 'Conta verificada, sem selo' : 'Conta não verificada'}</h3>
        <p className="mk-sub">{d.estado === 'SUSPENSO' ? 'O selo desta conta está suspenso.' : d.estado === 'EXPIRADO' ? 'O selo expirou. Renove para o recuperar.' : d.permanente ? 'O seu selo é permanente.' : d.active ? `Activo até ${new Date(d.until).toLocaleDateString('pt-MZ')}.` : 'Mostre que é uma conta oficial e ganhe mais confiança.'}</p>
      </div>}
      {d?.active && !d.permanente && (() => { const n = Math.ceil((new Date(d.until) - Date.now()) / 864e5); return <p className="mk-sub" role="status">{n <= 7 ? `O selo termina em ${Math.max(n, 0)} dia(s). Renove para não o perder.` : `Faltam ${n} dias.`}</p>; })()}
      {d && <Documentos />}
      {d && <><h3 className="mk-h">Como funciona</h3>
      <ol className="mk-sub" style={{ paddingLeft: 18, margin: '0 0 14px' }}><li>{d.contaVerificada ? 'Conta verificada (concluído).' : 'Peça a verificação da conta.'}</li><li>{verificada ? 'Selo activo (concluído).' : 'Active o selo.'}</li></ol>
      <p className="mk-sub">O selo indica que a conta passou a verificação. Não garante a qualidade de cada venda.</p></>}
      <h3 className="mk-h">Benefícios</h3>
      <ul className="mk-beneficios">{['Mais alcance', 'Mais credibilidade', 'Acesso a recursos premium'].map((b) => <li key={b}><span><Icone n="check" s={11} w={3.5} /></span>{b}</li>)}</ul>
      {d && !d.permanente && d.estado !== 'SUSPENSO' && (d.contaVerificada
        ? <button type="button" className="mk-btn" onClick={() => pagar({ titulo: 'Soko Verification', detalhe: '30 dias', preco: d.price, nota: 'Não renova sozinho.', enviar: (pedidoId) => request('POST', '/soko-verification', { body: { pedidoId, preco: d.price }, tries: 1 }), sucesso: 'O seu selo está activo.', depois: carregar })}>{d.active ? 'Renovar' : 'Solicitar verificação'}</button>
        : <Link className="mk-btn" href="/verificacao">Solicitar verificação</Link>)}
      {d && !d.permanente && d.minimo != null && d.seguidores != null && <p className="mk-sub">{mt(d.price)} por 30 dias. Com mais de {d.minimo.toLocaleString('pt-MZ')} seguidores o selo é permanente e grátis (tem {d.seguidores.toLocaleString('pt-MZ')}).</p>}
      {folha}
    </Tela>
  );
}
