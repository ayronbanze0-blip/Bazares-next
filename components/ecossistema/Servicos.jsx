'use client';
import { CATEGORIAS_SERVICO } from '@/lib/servico-categorias';
import Ajuda from '@/components/ecossistema/Ajuda';
import Estatisticas from '@/components/ui/Estatisticas';
import { useContext } from 'react';
import { ConsultaFolha } from '@/lib/consulta-folha';
import { useEffect, useState } from 'react';
import Link from 'next/link';
import Icone from '@/components/Icone';
import { mt } from '@/lib/format';
import { useSession } from '@/lib/session';
import { partilharLigacao } from '@/lib/partilhar';
import { Estado, useDados } from '@/components/servicos/Base';
import { Tela, Pilulas, Titulo, Chips, Procura, semAcentos } from '@/components/mk/Pecas';

import { GerirServico } from '@/components/FolhasGerir';
import PedirOrcamento from '@/components/servicos/PedirOrcamento';


function Cartao({ p, gerir }) {
  return (
    <article className="mk-caixa">
      <Link href={`/servicos/${p.id}`} className="mk-link">
        {p.images?.[0]?.url && <img src={p.images[0].url} alt="" loading="lazy" style={{ width: 72, height: 72, flex: 'none', objectFit: 'cover', borderRadius: 10 }} />}
        <span className="mk-cresce" style={{ display: 'flex', flexDirection: 'column', gap: 3 }}>
          <b>{p.name}</b>
          {p.provider && <span className="mk-sub">{p.provider}</span>}
          {p.active === false && <span className="mk-estado">Retirado</span>}
          <b>A partir de {mt(p.price)}</b>
        </span>
      </Link>
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 12 }}>
        <button type="button" className="mk-perigo" style={{ padding: 0 }} onClick={() => partilharLigacao(p.name, `/servicos/${p.id}`)}>Partilhar</button>
        {gerir ? <GerirServico p={p} aoMudar={gerir} /> : <><PedirOrcamento p={p} />
        <Link className="btn btn-primary btn-sm" href={`/servicos/${p.id}`}>Contratar</Link></>}
      </div>
    </article>
  );
}

function Meus() {
  const { d, erro, carregar } = useDados('/services/mine');
  const lista = d?.services || [];
  return (<>
    <Estado d={d} erro={erro} tentar={carregar} />
    {d && !lista.length && <p className="mk-vazio">Ainda não publicou serviços.</p>}
    {lista.length > 0 && <Estatisticas itens={[['Serviços', lista.length], ['Visualizações', lista.reduce((s, p) => s + Number(p.views || 0), 0)], ['Activos', lista.filter((p) => p.active !== false).length]]} />}
    {lista.map((p) => <Cartao key={p.id} p={p} gerir={carregar} />)}
  </>);
}

export default function Servicos() {
  const consulta = useContext(ConsultaFolha);
  const { logado } = useSession();
  const { d, erro, carregar } = useDados('/services');
  const [aba, setAba] = useState('ver');
  const [q, setQ] = useState(''), [tema, setTema] = useState(''), [ordem, setOrdem] = useState(''), [zona, setZona] = useState('');
  useEffect(() => { const a = new URLSearchParams(consulta ?? location.search).get('aba'); if (a) setAba(a); }, []);
  const lista = (d?.services || []).filter((p) => {
    const texto = `${p.name} ${p.description || ''} ${p.provider || ''}`;
    if (!semAcentos(texto).includes(semAcentos(q.trim()))) return false;
    if (zona.trim() && !semAcentos(p.zone || '').includes(semAcentos(zona.trim()))) return false;
    return !tema || p.category === tema;
  });
  return (
    <Tela>
      <Pilulas itens={[['i', 'Início', '/business'], ['ver', 'Serviços'], ['meus', 'Meus serviços']]} valor={aba} mudar={setAba} />
      <Titulo icone="tools" titulo="Soko Services" frase="Contrate serviços de qualidade." />
      <Ajuda modulo="services" />
      {aba === 'ver' && <>
        <Procura valor={q} mudar={setQ} texto="Pesquisar serviços..." />
        <Chips rotulo="Categoria" opcoes={[['', 'Todos'], ...CATEGORIAS_SERVICO.map((c) => [c, c])]} valor={tema} mudar={setTema} />
        <input className="input" value={zona} onChange={(e) => setZona(e.target.value)} placeholder="Cidade ou zona" aria-label="Filtrar por zona" />
        <select className="input" value={ordem} onChange={(e) => setOrdem(e.target.value)} aria-label="Ordenar serviços" style={{ width: '100%', marginBottom: 8 }}><option value="">Ordem original</option><option value="barato">Preço: menor primeiro</option></select>
        <Estado d={d} erro={erro} tentar={carregar} />
        {d && !lista.length && <p className="mk-vazio">{d.services?.length ? 'Nenhum serviço encontrado.' : 'Ainda não há serviços.'}</p>}
        {(ordem ? [...lista].sort((a, b) => a.price - b.price) : lista).map((p) => <Cartao key={p.id} p={p} />)}
      </>}
      {aba === 'meus' && <>
        <Link className="mk-btn" href="/servicos/novo"><Icone n="plus" s={17} w={2.4} /> Publicar serviço</Link>
        {logado ? <Meus /> : <p className="mk-vazio"><Link href="/entrar?next=/servicos">Entre</Link> para ver os seus serviços.</p>}
      </>}
    </Tela>
  );
}
