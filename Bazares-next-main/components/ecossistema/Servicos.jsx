'use client';
import Ajuda from '@/components/ecossistema/Ajuda';
import Estatisticas from '@/components/ui/Estatisticas';
import { useContext } from 'react';
import { ConsultaFolha } from '@/lib/consulta-folha';
import { useEffect, useState } from 'react';
import Link from 'next/link';
import Icone from '@/components/Icone';
import { mt } from '@/lib/format';
import { eServico } from '@/lib/categorias';
import { useSession } from '@/lib/session';
import { partilharLigacao } from '@/lib/partilhar';
import { Estado, useDados } from '@/components/servicos/Base';
import { Tela, Pilulas, Titulo, Chips, Procura, semAcentos, temPalavra } from '@/components/mk/Pecas';

import PedirOrcamento from '@/components/servicos/PedirOrcamento';

const TEMAS = { design: 'design|logo|grafic|marca|identidade', tec: 'app|web|suporte|tecn|software|informatica|site|computador' };

function Cartao({ p }) {
  return (
    <article className="mk-caixa">
      <Link href={`/produto/${p.slug || p.id}`} className="mk-link">
        {p.images?.[0]?.url && <img src={p.images[0].url} alt="" loading="lazy" style={{ width: 72, height: 72, flex: 'none', objectFit: 'cover', borderRadius: 10 }} />}
        <span className="mk-cresce" style={{ display: 'flex', flexDirection: 'column', gap: 3 }}>
          <b>{p.name}</b>
          {p.bazar?.name && <span className="mk-sub">{p.bazar.name}</span>}
          {p.ratingCount > 0 && <span className="mk-estrela"><Icone n="star" s={13} /> {Number(p.rating || 0).toFixed(1)} <span>({p.ratingCount} {p.ratingCount === 1 ? 'avaliação' : 'avaliações'})</span></span>}
          <b>A partir de {mt(p.price)}</b>
        </span>
      </Link>
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 12 }}>
        <button type="button" className="mk-perigo" style={{ padding: 0 }} onClick={() => partilharLigacao(p.name, `/produto/${p.slug || p.id}`)}>Partilhar</button>
        <PedirOrcamento p={p} />
        <Link className="btn btn-primary btn-sm" href={`/produto/${p.slug || p.id}`}>Contratar</Link>
      </div>
    </article>
  );
}

function Meus() {
  const { d, erro, carregar } = useDados('/products/mine?limit=100');
  const lista = (d?.products || []).filter((p) => eServico(p.category));
  return (<>
    <Estado d={d} erro={erro} tentar={carregar} />
    {d && !lista.length && <p className="mk-vazio">Ainda não publicou serviços.</p>}
    {lista.length > 0 && <Estatisticas itens={[['Serviços', lista.length], ['Visualizações', lista.reduce((s, p) => s + Number(p.views || 0), 0)], ['Activos', lista.filter((p) => p.active !== false).length]]} />}
    {lista.map((p) => <Cartao key={p.id} p={p} />)}
  </>);
}

export default function Servicos() {
  const consulta = useContext(ConsultaFolha);
  const { logado } = useSession();
  const { d, erro, carregar } = useDados('/products?category=' + encodeURIComponent('Serviços') + '&limit=24');
  const [aba, setAba] = useState('ver');
  const [q, setQ] = useState(''), [tema, setTema] = useState(''), [ordem, setOrdem] = useState('');
  useEffect(() => { const a = new URLSearchParams(consulta ?? location.search).get('aba'); if (a) setAba(a); }, []);
  const lista = (d?.products || []).filter((p) => {
    const texto = `${p.name} ${p.description || ''} ${p.bazar?.name || ''}`;
    if (!semAcentos(texto).includes(semAcentos(q.trim()))) return false;
    if (!tema) return true;
    return tema === 'outro' ? !temPalavra(texto, TEMAS.design) && !temPalavra(texto, TEMAS.tec) : temPalavra(texto, TEMAS[tema]);
  });
  return (
    <Tela>
      <Pilulas itens={[['i', 'Início', '/business'], ['ver', 'Serviços'], ['meus', 'Meus serviços']]} valor={aba} mudar={setAba} />
      <Titulo icone="tools" titulo="Soko Services" frase="Contrate serviços de qualidade." />
      <Ajuda modulo="services" />
      {aba === 'ver' && <>
        <Procura valor={q} mudar={setQ} texto="Pesquisar serviços..." />
        <Chips rotulo="Categoria" opcoes={[['', 'Todos'], ['design', 'Design'], ['tec', 'Tecnologia'], ['outro', 'Outro']]} valor={tema} mudar={setTema} />
        <select className="input" value={ordem} onChange={(e) => setOrdem(e.target.value)} aria-label="Ordenar serviços" style={{ width: '100%', marginBottom: 8 }}><option value="">Ordem original</option><option value="barato">Preço: menor primeiro</option><option value="nota">Melhor avaliados</option></select>
        <Estado d={d} erro={erro} tentar={carregar} />
        {d && !lista.length && <p className="mk-vazio">{d.products?.length ? 'Nenhum serviço encontrado.' : 'Ainda não há serviços.'}</p>}
        {(ordem ? [...lista].sort((a, b) => (ordem === 'barato' ? a.price - b.price : Number(b.rating || 0) - Number(a.rating || 0))) : lista).map((p) => <Cartao key={p.id} p={p} />)}
      </>}
      {aba === 'meus' && <>
        <Link className="mk-btn" href="/servicos/novo"><Icone n="plus" s={17} w={2.4} /> Publicar serviço</Link>
        {logado ? <Meus /> : <p className="mk-vazio"><Link href="/entrar?next=/servicos">Entre</Link> para ver os seus serviços.</p>}
      </>}
    </Tela>
  );
}
