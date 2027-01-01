'use client';
// Painel do Criador: estrutura do painel do Facebook (dados, conteúdos, grupo, monetizar) com os dados da Sokofy.
import { useState } from 'react';
import Link from 'next/link';
import Icone from '@/components/Icone';
import Grafico from '@/components/ecossistema/Grafico';
import { useSession } from '@/lib/session';
import { mt } from '@/lib/format';
import { Estado, useDados } from '@/components/servicos/Base';
import { Tela, Cabeca } from '@/components/mk/Pecas';

const DIA = 864e5;
// Variação dos últimos 7 dias face aos 7 anteriores; sem base de comparação não se mostra nada.
const variacao = (lista, data, valor) => {
  const soma = (de, ate) => (lista || []).reduce((n, x) => { const i = (Date.now() - Date.parse(x[data])) / DIA; return i >= de && i < ate ? n + (Number(x[valor]) || 0) : n; }, 0);
  const antes = soma(7, 14);
  return antes ? Math.round((soma(0, 7) / antes - 1) * 100) : null;
};
const curto = (n) => (n >= 1000 ? `${(n / 1000).toFixed(1).replace('.0', '')}K` : String(n));

const Metrica = ({ rotulo, valor, delta }) => (
  <div className="mk-metrica">
    <small>{rotulo}</small>
    <div><b>{valor}</b>{delta != null && <span className={`mk-delta${delta < 0 ? ' mau' : ''}`}>{delta < 0 ? '↓' : '↑'} {delta}%</span>}</div>
  </div>
);
const Seccao = ({ id, titulo, href, children }) => (
  <section id={id} className="mk-seccao">
    {href ? <Link className="mk-h" href={href}>{titulo} <Icone n="chevronRight" s={16} w={2.4} /></Link> : <h3 className="mk-h">{titulo}</h3>}
    {children}
  </section>
);

export default function Painel() {
  const { user } = useSession();
  const id = encodeURIComponent(user?.id || '');
  const ads = useDados('/ads');
  const boosts = useDados('/boosts');
  const ev = useDados('/events');
  const vendas = useDados('/orders/received?limit=200&status=ENTREGUE');
  const perfil = useDados(`/users/${id}/view`);
  const posts = useDados(`/users/${id}/posts?limit=1`);
  const avisos = useDados('/notifications?limit=20');
  const selo = useDados('/soko-verification/me'); // é a rota que conta os seguidores da minha loja

  const anuncios = ads.d?.mine || [];
  const soma = (l, k) => l.reduce((t, a) => t + (Number(a[k]) || 0), 0);
  const views = soma(anuncios, 'views'), cliques = soma(anuncios, 'clicks');
  const investido = soma(anuncios.filter((a) => !['REJEITADA', 'CANCELADA'].includes(a.status)), 'paid');
  const encomendas = vendas.d?.orders || [];
  const u = perfil.d?.user || perfil.d || {};
  const seguidores = selo.d?.seguidores;
  const p0 = (posts.d?.posts || posts.d?.announcements || [])[0];
  const ultimo = p0?.announcement || p0;
  const notifs = avisos.d?.notifications || [];
  const comentarios = notifs.filter((n) => /coment/i.test(`${n.title} ${n.message}`)).slice(0, 2);

  // Os dias sem registo contam como zero.
  const porDia = new Map((ads.d?.daily || []).map((x) => [x.day, x]));
  const [campo, setCampo] = useState('views');
  const dias = porDia.size ? Array.from({ length: 10 }, (_, i) => {
    const d = new Date(Date.now() - (9 - i) * DIA).toISOString().slice(0, 10);
    return { id: d, nome: `${d.slice(8)}/${d.slice(5, 7)}`, v: porDia.get(d)?.[campo] || 0 };
  }) : [];
  const dv = variacao(ads.d?.daily, 'day', 'views');

  const historico = boosts.d?.boosts || [];
  const servicos = [
    ['Ads', anuncios.length, '#2563eb', 'megaphone'],
    ['Promote', historico.filter((b) => b.paid > 0).length, '#f97316', 'box'],
    ['Pro', historico.filter((b) => !b.paid).length, '#14b8a6', 'sparkle'],
    ['Events', (ev.d?.mine || []).length, '#9333ea', 'clock'],
  ];
  const total = servicos.reduce((n, s) => n + s[1], 0);

  return (
    <Tela>
      <nav className="mk-pilulas" aria-label="Secções do painel">
        {[['dados', 'Análise de dados'], ['conteudos', 'Conteúdos'], ['comunidade', 'Comunidade'], ['monetizar', 'Monetizar']].map(([k, t]) => <a key={k} className="mk-pilula" href={`#${k}`}>{t}</a>)}
      </nav>
      {user?.status && user.status !== 'ACTIVE' && user.status !== 'ACTIVO' && <div className="mk-aviso" role="alert"><Icone n="alertTriangle" s={22} /><span>A sua conta tem restrições. Fale com o suporte.</span></div>}
      <Estado d={ads.d} erro={ads.erro} tentar={ads.carregar} />

      <Seccao id="dados" titulo="Análise de dados">
        {ads.d && <div className="mk-quatro">
          <Metrica rotulo="Visualizações" valor={curto(views)} delta={dv} />
          <Metrica rotulo="Ganhos aproximados" valor={vendas.d ? mt(soma(encomendas, 'total')) : vendas.erro ? '—' : '…'} delta={variacao(encomendas, 'createdAt', 'total')} />
          <Metrica rotulo="Interação (cliques)" valor={curto(cliques)} delta={variacao(ads.d?.daily, 'day', 'clicks')} />
          <Metrica rotulo="Seguidores" valor={seguidores != null ? curto(seguidores) : selo.erro ? '—' : '…'} />
          <Metrica rotulo="CTR" valor={`${views ? ((cliques / views) * 100).toFixed(1) : '0.0'}%`} />
          <Metrica rotulo="Investido" valor={mt(investido)} />
        </div>}
        {dias.length > 0 && <div className="mk-caixa">
          <div className="mk-cabeca"><h3>Resumo do mês</h3>{dv != null && <span className={`mk-delta${dv < 0 ? ' mau' : ''}`}>{dv < 0 ? '↓' : '↑'} {dv}%</span>}</div>
          <Grafico dados={dias} />
          <div className="mk-chips" role="group" aria-label="Métrica">{[['views', 'Visualizações'], ['clicks', 'Cliques']].map(([k, n]) => <button key={k} type="button" aria-pressed={campo === k} onClick={() => setCampo(k)}>{n}</button>)}</div>
        </div>}
        <Cabeca titulo="Desempenho por serviço" href="/business" ver="Ver todos" />
        <div className="mk-caixa">
          {servicos.map(([n, v, cor, ico]) => { const pc = total ? Math.round((v / total) * 100) : 0; return (
            <div key={n} className="mk-barra"><span style={{ background: cor }}><Icone n={ico} s={12} w={2.4} /></span><span>{n}</span><i><b style={{ width: `${pc}%`, background: cor }} /></i><em>{pc}%</em></div>
          ); })}
        </div>
      </Seccao>

      <Seccao id="conteudos" titulo="Conteúdos" href="/anuncios">
        <p className="mk-sub">Publicação mais recente</p>
        {ultimo ? <Link href="/anuncios" className="mk-nota mk-link">{ultimo.title || ultimo.text || ultimo.content || 'Publicação sem texto'}</Link>
          : <p className="mk-nota">{posts.d || posts.erro ? 'Ainda não publicou conteúdos.' : 'A carregar…'}</p>}
      </Seccao>

      <Seccao id="comunidade" titulo="Comunidade" href="/comunidades">
        <p className="mk-sub">Responder aos comentários</p>
        {comentarios.length ? comentarios.map((n) => <Link key={n.id} href="/notificacoes" className="mk-nota mk-link"><b>{n.title}</b><br />{n.message}</Link>)
          : <p className="mk-nota">Sem comentários novos nas notificações.</p>}
      </Seccao>

      <Seccao id="monetizar" titulo="Monetizar">
        <div className="mk-carril">
          {[['/ads', 'megaphone', 'Sokofy Ads', 'Anunciar'], ['/promote', 'box', 'Sokofy Promote', 'Destacar'], ['/pro', 'sparkle', 'Sokofy Pro', 'Ver detalhes'], ['/eventos?aba=meus', 'clock', 'Eventos', 'Vender bilhetes'], ['/aprender?aba=vender', 'clipboard', 'Cursos', 'Ensinar']].map(([href, ico, t, a]) => (
            <Link key={href} href={href} className="mk-opcao"><Icone n={ico} s={22} /><small>{t}</small><b>{a}</b></Link>
          ))}
        </div>
      </Seccao>

      {notifs.length > 0 && <div className="mk-seccao">
        <Cabeca titulo="Notificações recentes" href="/notificacoes" />
        {notifs.slice(0, 3).map((n) => <div key={n.id} className="mk-caixa mk-fila"><Icone n="bell" s={18} /><div className="mk-cresce"><b>{n.title}</b><span className="mk-sub">{new Date(n.createdAt).toLocaleDateString('pt-MZ')}</span></div></div>)}
      </div>}

      <Seccao id="outras" titulo="Outras opções">
        <div className="mk-carril">
          <Link href="/definicoes" className="mk-opcao"><Icone n="settings" s={22} /><small>Conta</small><b>Definições</b></Link>
          <Link href="/suporte" className="mk-opcao"><Icone n="support" s={22} /><small>Ajuda</small><b>Apoio a criadores</b></Link>
        </div>
      </Seccao>
    </Tela>
  );
}
