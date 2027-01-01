'use client';
import { Fragment, useState } from 'react';
import Banca from '@/components/ui/Banca';
// Centro do Sokofy Business: cada linha abre uma folha cheia, e as folhas abrem-se em cadeia (components/business).
import { useCadeia, Grupo, Item, Nada } from '@/components/business/Folhas';
import { SECCOES, ECRAS } from '@/components/business/indice';
import Equipa from '@/components/business/Equipa';
import PainelEmpresa from '@/components/business/PainelEmpresa';
import { useSession } from '@/lib/session';
import { useFeatures, rotaVisivel } from '@/lib/app-config';

const simples = (t) => String(t).normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();

export default function Business() {
  const { user } = useSession();
  const feat = useFeatures();
  const [q, setQ] = useState('');
  const visiveis = SECCOES.map(([t, itens]) => [t, itens.filter((m) => !m[4] || rotaVisivel(feat, m[4]))]);
  // Cadeia presa à conta: sem sessão não há memória nem links directos.
  const [abrir, folhas] = useCadeia(ECRAS, {
    chave: user?.id && `business:${user.id}`,
    links: ['hoje', ...visiveis.flatMap(([, itens]) => itens.map((m) => m[0]))],
  });
  const busca = simples(q.trim());
  const achadas = visiveis.map(([t, itens]) => [t, itens.filter(([, , nome, d]) => simples(`${t} ${nome} ${d}`).includes(busca))]).filter(([, itens]) => itens.length);
  return (
    <div className="pg-body hm fl-hub">
      <header className="fl-banner">
        <div><h1 className="nx-h tb-dup">Sokofy Business</h1><p>Venda, promova e acompanhe o seu negócio num só lugar.</p></div>
        <Banca w={112} />
      </header>
      <input type="search" className="input" value={q} onChange={(e) => setQ(e.target.value)} placeholder="Procurar ferramenta" aria-label="Procurar ferramenta" style={{ width: '100%', marginBottom: 16 }} />
      {/* O Soko Works (a primeira secção) fica no topo, acima dos atalhos. */}
      {achadas.map(([t, itens], i) => (
        <Fragment key={t}>
        <Grupo t={t}>
          {itens.map(([id, ico, nome, d, rota]) => (
            // Sem sessão as folhas não têm dados: leva à página do módulo (ou à entrada).
            <Item key={id} ico={ico} t={nome} d={d} {...(user ? { onClick: () => abrir(id) } : { href: rota || '/entrar' })} />
          ))}
        </Grupo>
        {i === 0 && !busca && <Grupo>
          {user && <Item ico="box" t="Hoje" d="Vendas do dia e encomendas à espera" onClick={() => abrir('hoje')} />}
          {user && <Item ico="pulse" t="O meu painel" d="Análise de dados e monetização" href="/ecossistema/painel" />}
          <Item ico="wallet" t="Preços" d="Quanto custa cada serviço" href="/ecossistema/precos" />
        </Grupo>}
        </Fragment>
      ))}
      {user && !busca && <><PainelEmpresa /><Equipa /></>}
      {busca && !achadas.length && <Nada>Nenhuma ferramenta com esse nome.</Nada>}
      {folhas}
    </div>
  );
}
