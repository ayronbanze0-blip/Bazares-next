'use client';
import Icone from '@/components/Icone';
import Link from 'next/link';
import { request } from '@/lib/api';
import { mt } from '@/lib/format';
import { Pagina, Estado, useDados, usePagamento } from '@/components/servicos/Base';

export default function SokoVerification() {
  const { d, erro, carregar } = useDados('/soko-verification/me');
  const [pagar, folha] = usePagamento();
  return (
    <Pagina icone="check" titulo="Sokofy Verification" frase="Verifique a sua conta e ganhe o selo azul." preco={d ? `${mt(d.price)} por 30 dias` : ''}>
      <Estado d={d} erro={erro} tentar={carregar} />
      {d && <div className="sv-card sv-estado">
        <span className="sv-hero-ico"><Icone n="check" s={28} w={2.6} /></span>
        <h2>{d.active || d.permanente ? 'Selo activo' : d.contaVerificada ? 'Conta verificada, sem selo' : 'Conta não verificada'}</h2>
        <p>{d.permanente ? 'O seu selo é permanente.' : d.active ? `Activo até ${new Date(d.until).toLocaleDateString('pt-MZ')}.` : 'Mostre que é uma conta oficial e ganhe mais confiança.'}</p>
      </div>}
      <div className="sv-card">
        <h2>Benefícios</h2>
        <ul className="sv-lista">{['Selo azul ao lado do nome', 'Mais credibilidade', 'Fácil de reconhecer nas publicações'].map((b) => <li key={b}><Icone n="check" s={18} /> {b}</li>)}</ul>
      </div>
      {d && !d.permanente && <p className="sv-card">Com mais de {d.minimo.toLocaleString('pt-MZ')} seguidores o selo é permanente e grátis. Tem {d.seguidores.toLocaleString('pt-MZ')}.</p>}
      {d && !d.permanente && (d.contaVerificada
        ? <button type="button" className="btn btn-primary btn-block" onClick={() => pagar({ titulo: 'Soko Verification', detalhe: '30 dias', preco: d.price, nota: 'Não renova sozinho.', enviar: (pedidoId) => request('POST', '/soko-verification', { body: { pedidoId }, tries: 1 }), sucesso: 'O seu selo está activo.', depois: carregar })}>{d.active ? 'Renovar' : 'Obter o selo'}</button>
        : <Link className="btn btn-primary btn-block" href="/verificacao">Primeiro, verificar a conta</Link>)}
      <div className="sv-card">
        <h2>Perguntas frequentes</h2>
        <details><summary>Pagar dá o selo automaticamente?</summary><p>Não basta pagar: primeiro a conta tem de estar verificada.</p></details>
        <details><summary>O selo renova sozinho?</summary><p>Não. A subscrição dura 30 dias.</p></details>
        <details><summary>Pode ser grátis?</summary><p>Sim. Acima do número de seguidores indicado nesta página, o selo é permanente.</p></details>
      </div>
      {folha}
    </Pagina>
  );
}
