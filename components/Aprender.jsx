'use client';
import ProblemaPagamento from '@/components/ProblemaPagamento';
import { juntarCampos } from '@/lib/juntar-campos';
import PublicarComo from '@/components/business/PublicarComo';
import { rascunho } from '@/lib/rascunho-form';
import Ajuda from '@/components/ecossistema/Ajuda';
import { useContext } from 'react';
import { ConsultaFolha } from '@/lib/consulta-folha';
import { useEffect, useState } from 'react';
import { request } from '@/lib/api';
import { mt } from '@/lib/format';
import { perguntar } from '@/lib/camadas';
import { useSession } from '@/lib/session';
import { useAbrirItem } from '@/lib/abrir-item';
import { Estado, Campo, Etiqueta, Mensagem, useDados, useAccao, usePagamento } from '@/components/servicos/Base';
import Denunciar from '@/components/ui/Denunciar';
import Icone from '@/components/Icone';
import { rendimentos } from '@/lib/rendimentos';
import { baixarCsv } from '@/lib/csv';
import Estatisticas from '@/components/ui/Estatisticas';
import Camada from '@/components/ui/Camada';
import { Tela, Pilulas, Titulo, Chips, Procura, temPalavra } from '@/components/mk/Pecas';

const TEMAS = { tec: 'tecnologia|program|web|software|app|informatica|next|dados', neg: 'negocio|gestao|marketing|venda|financa|empreend', idi: 'idioma|ingles|frances|portugues|lingua' };

const TIPOS = { AULA: 'Aula', CURSO: 'Curso', MENTORIA: 'Mentoria', LIVRO: 'Livro digital', OUTRO: 'Outro' };
const hora = (d) => new Date(d).toLocaleString('pt-MZ', { dateStyle: 'medium', timeStyle: 'short' });
// Só links https ficam clicáveis; o resto é texto.
const comLinks = (t) => String(t || '').split(/(https:\/\/\S+)/g).map((x, i) => (i % 2 ? <a key={i} href={x} target="_blank" rel="noopener noreferrer">{x}</a> : x));

// Pagamento de aulas com data: só chega ao criador depois da aula.
const retido = (p) => !!p.releaseAt && !p.releasedAt;
const liquido = (l) => l.reduce((s, p) => s + p.price - p.fee, 0);

// Números por curso, calculados pelo servidor.
function Analise() {
  const { d, erro, carregar } = useDados('/learn/analytics');
  const itens = d?.items || [];
  return (<section aria-label="Análise dos cursos">
    <h3 className="mk-h">Análise</h3>
    <Estado d={d} erro={erro} tentar={carregar} />
    {itens.map((i) => (
      <article key={i.id} className="sv-card">
        <h2>{i.title}</h2>
        <Estatisticas itens={[['Vendas', i.sales], ['Últimos 30 dias', i.sales30], ['Líquido', mt(i.net)], ['Progresso médio', `${i.avgProgress}%`], ['Concluíram', i.sales ? `${i.completed} de ${i.sales}` : '—'], ['Começaram', i.sales ? `${i.started} de ${i.sales}` : '—']]} />
      </article>
    ))}
  </section>);
}

export default function Aprender() {
  const consulta = useContext(ConsultaFolha);
  const { user } = useSession();
  const { d, erro, carregar } = useDados('/learn');
  const { ocupado, msg, correr, limpar } = useAccao(carregar);
  const [pagar, folha] = usePagamento();
  const [aba, setAba] = useState('ver');
  const [tipo, setTipo] = useState(''), [busca, setBusca] = useState('');
  const [aberto, setAberto] = useState(null), [limite, setLimite] = useState(3);
  useEffect(() => { const a = new URLSearchParams(consulta ?? location.search).get('aba'); if (a) setAba(a); }, []);
  const [preco, setPreco] = useState('');
  const admin = user?.role === 'ADMIN';
  const lista = (d?.items || []).filter((i) => (!tipo || temPalavra(`${i.title} ${i.description}`, TEMAS[tipo])) && String(i.title).toLowerCase().includes(busca.trim().toLowerCase()));
  const tidos = new Set((d?.bought || []).map((p) => p.itemId || p.item?.id));

  const comprar = (i) => pagar({
    titulo: i.title, detalhe: TIPOS[i.type], preco: i.price,
    enviar: () => request('POST', `/learn/${i.id}/buy`, { body: {} }), sucesso: 'Guardado na sua Biblioteca.', depois: () => { carregar(); setAba('compras'); },
  });
  useAbrirItem(d?.items, (i) => { if (i.sellerId !== user?.id && !tidos.has(i.id) && !(i.seats && i.sold >= i.seats)) comprar(i); });
  const retirar = async (i) => { if (await perguntar(`Retirar "${i.title}" da venda?`, { perigo: true })) correr(() => request('DELETE', `/learn/${i.id}`), 'Retirado da venda.'); };
  const [inscritos, setInscritos] = useState(null); // { item, lista }
  const verInscritos = async (i) => {
    setInscritos({ item: i, lista: null });
    try { const r = await request('GET', `/learn/${i.id}/buyers`); setInscritos({ item: i, lista: r.data.buyers }); }
    catch (e) { setInscritos({ item: i, lista: [], erro: e?.message || 'Não foi possível carregar.' }); }
  };
  const reembolsar = async (p) => {
    const i = inscritos.item;
    setInscritos(null);
    if (await perguntar(`Devolver ${mt(p.price)} a ${p.name}? Deixa de ter acesso.`, { perigo: true })) correr(() => request('POST', `/learn/purchases/${p.id}/refund`, { body: {} }), 'Reembolsado.');
  };
  const publicar = async (e) => {
    e.preventDefault(); const el = e.currentTarget, v = Object.fromEntries(new FormData(el));
    if (await correr(() => request('POST', '/learn', { body: { ...v, description: juntarCampos(v.description, [['Nível', v.nivel], ['Para quem', v.publico], ['Requisitos', v.requisitos], ['Duração', v.duracao]]), direitos: !!v.direitos, startsAt: v.startsAt ? new Date(v.startsAt).toISOString() : null } }), 'Publicado.')) { el.reset(); setPreco(''); }
  };
  const recebe = Number(preco) > 0 && d ? Math.round(Number(preco) * (100 - d.feePct)) / 100 : 0;

  const acao = (i) => (i.sellerId === user?.id ? <Etiqueta>Publicado por si</Etiqueta>
    : tidos.has(i.id) ? <button type="button" className="mk-btn mk-btn--linha" onClick={() => { setAberto(null); setAba('compras'); }}>Já tem · abrir Biblioteca</button>
      : i.seats && i.sold >= i.seats ? <Etiqueta tom="mau">Sem vagas</Etiqueta>
        : <button type="button" className="mk-btn" onClick={() => { setAberto(null); comprar(i); }}>{i.price > 0 ? `Comprar · ${mt(i.price)}` : 'Obter grátis'}</button>);
  return (
    <Tela>
      <Pilulas itens={[['i', 'Início', '/business'], ['ver', 'Cursos'], ['compras', 'Biblioteca']]} valor={aba} mudar={(k) => { setAba(k); limpar(); }} />
      <Titulo icone="book" titulo="Soko Learn" frase="Aprenda, evolua e conquiste mais." />
      <Ajuda modulo="learn" />
      <Mensagem m={msg} />
      <Estado d={d} erro={erro} tentar={carregar} />

      {d && aba === 'ver' && (<>
        <Procura valor={busca} mudar={setBusca} texto="Pesquisar cursos..." />
        <Chips rotulo="Tema" opcoes={[['', 'Todos'], ['tec', 'Tecnologia'], ['neg', 'Negócios'], ['idi', 'Idiomas']]} valor={tipo} mudar={setTipo} />
        {!lista.length && <p className="mk-vazio">Ainda não há cursos aqui.</p>}
        {lista.slice(0, limite).map((i) => (
          <button key={i.id} type="button" className="mk-curso" onClick={() => setAberto(i)}>
            {i.imageUrl || i.coverUrl ? <img className="mk-miniatura" src={i.imageUrl || i.coverUrl} alt="" loading="lazy" /> : <span className="mk-miniatura"><Icone n="clipboard" s={24} /></span>}
            <span className="mk-fila mk-cresce" style={{ flexDirection: 'column', alignItems: 'flex-start', gap: 4 }}>
              <b>{i.title}</b>
              {i.publisherName && <span className="mk-sub">Por {i.publisherName}</span>}
              {i.rating > 0 ? <span className="mk-estrela"><Icone n="star" s={13} /> {Number(i.rating).toFixed(1)}{i.ratingCount > 0 && <span>({i.ratingCount})</span>}</span> : <span className="mk-sub">{TIPOS[i.type]}{i.startsAt ? ` · ${hora(i.startsAt)}` : ''}</span>}
              {i.progress > 0 && <span className="mk-progresso"><b style={{ width: `${i.progress}%` }} /></span>}
              <span className={`mk-estado mk-preco ${i.price > 0 ? 'mk-estado--azul' : 'mk-estado--bom'}`}>{i.price > 0 ? mt(i.price) : 'Gratuito'}</span>
            </span>
          </button>
        ))}
        {lista.length > limite && <button type="button" className="mk-btn mk-btn--suave" onClick={() => setLimite((n) => n + 10)}>Ver mais cursos <Icone n="arrowRight" s={16} /></button>}
      </>)}

      {aberto && <Camada titulo={aberto.title} sub={TIPOS[aberto.type]} fechar={() => setAberto(null)}>
        {aberto.publisherName && <p className="u-meta">Por {aberto.publisherName}</p>}
        <p style={{ whiteSpace: 'pre-wrap', marginBottom: 12 }}>{aberto.description}</p>
        {aberto.seats > 0 && <p className="u-meta">{Math.max(0, aberto.seats - aberto.sold)} vagas</p>}
        <div className="mk" style={{ padding: 0, minHeight: 0 }}>{acao(aberto)}
          {aberto.sellerId !== user?.id && <Denunciar tipo="LEARN" id={aberto.id} />}
          {admin && <button type="button" className="mk-perigo" disabled={ocupado} onClick={() => { const i = aberto; setAberto(null); retirar(i); }}>Retirar (admin)</button>}
        </div>
      </Camada>}

      {d && aba === 'compras' && <button type="button" className="mk-btn mk-btn--suave" onClick={() => setAba('vender')}>Ensinar / os meus cursos</button>}
      {d && aba === 'compras' && (d.bought?.length ? d.bought.map((p) => (
        <article key={p.id} className="sv-card">
          <div className="sv-topo"><div><h2>{p.item.title}</h2>{p.item.startsAt && <small>{hora(p.item.startsAt)}</small>}</div><Etiqueta tom="bom">Seu</Etiqueta></div>
          <p>{comLinks(p.item.content)}</p>
          {p.price > 0 && <ProblemaPagamento tipo="LEARN" id={p.id} titulo={p.item.title} />}
          <span className="mk-progresso"><b style={{ width: `${p.progress || 0}%` }} /></span>
          <Campo rotulo="Progresso" como="select" value={p.progress || 0} disabled={ocupado} onChange={(ev) => correr(() => request('PATCH', `/learn/purchases/${p.id}`, { body: { progress: Number(ev.target.value) } }), 'Progresso guardado.')}>
            {[0, 25, 50, 75, 100].map((n) => <option key={n} value={n}>{n === 100 ? 'Concluído' : `${n}%`}</option>)}
          </Campo>
        </article>
      )) : <p className="mk-vazio">A Biblioteca está vazia. O que comprar fica guardado aqui.</p>)}

      {d && aba === 'vender' && (<>
        <form className="sv-card" onSubmit={publicar} {...rascunho(`curso_${user?.id || 'anon'}`)}>
          <h2>Publicar para vender</h2>
          <Campo rotulo="O que é" name="type" como="select">{Object.entries(TIPOS).map(([k, t]) => <option key={k} value={k}>{t}</option>)}</Campo>
          <PublicarComo name="publishAs" />
          <Campo rotulo="Título" name="title" required />
          <Campo rotulo="Descrição (mostre uma amostra)" name="description" como="textarea" rows={4} required />
          <Campo rotulo="Nível (opcional)" name="nivel" como="select"><option value="">Não indicar</option><option>Iniciante</option><option>Intermédio</option><option>Avançado</option></Campo>
          <Campo rotulo="Para quem é (opcional)" name="publico" maxLength={100} />
          <Campo rotulo="Requisitos (opcional)" name="requisitos" maxLength={200} />
          <Campo rotulo="Duração (opcional)" name="duracao" maxLength={60} />
          <Campo rotulo="Conteúdo para quem comprar" name="content" como="textarea" rows={3} required ajuda="Só quem comprar vê. Ex.: o link https do curso ou as instruções." />
          <Campo rotulo="Preço em MT (0 = grátis)" name="price" type="number" inputMode="decimal" min="0" required value={preco} onChange={(e) => setPreco(e.target.value)} ajuda={recebe ? `Recebe ${mt(recebe)} por venda (comissão ${d.feePct}%). Com data marcada, o dinheiro chega 24 horas depois da aula.` : `Comissão de ${d.feePct}% por venda.`} />
          <Campo rotulo="Data e hora (aulas e mentorias)" name="startsAt" type="datetime-local" />
          <Campo rotulo="Vagas (vazio = sem limite)" name="seats" type="number" inputMode="numeric" min="1" />
          <label><input type="checkbox" name="direitos" required /> Tenho os direitos sobre este conteúdo</label>
          <button className="btn btn-primary btn-block" disabled={ocupado}>{ocupado ? 'A publicar…' : 'Publicar'}</button>
        </form>
        {d.mine?.length > 0 && (() => {
          const r = rendimentos(d.mine);
          return (<>
            <Estatisticas itens={[['Vendas', r.vendas.length], ['Bruto', mt(r.bruto)], ['Comissão', mt(r.comissao)], ['Líquido', mt(r.liquido)]]} />
            {r.vendas.length > 0 && <button type="button" className="btn btn-ghost btn-sm" onClick={() => baixarCsv('vendas-cursos.csv', [['Curso', 'Data', 'Preço', 'Comissão'], ...r.vendas.map((v) => [v.titulo, v.data, v.bruto, v.comissao])])}>Exportar vendas (CSV)</button>}
          </>);
        })()}
        {d.mine?.length > 0 && <Analise />}
        {d.mine?.map((i) => (
          <article key={i.id} className="sv-card">
            <div className="sv-topo"><div><h2>{i.title}</h2><small>{i.sold} vendas · recebeu {mt(liquido(i.purchases.filter((p) => !retido(p))))}{i.purchases.some(retido) ? ` · ${mt(liquido(i.purchases.filter(retido)))} retidos até depois da aula` : ''}</small></div>{!i.active && <Etiqueta>Retirado</Etiqueta>}</div>
            {i.sold > 0 && <button type="button" className="btn btn-ghost btn-block" disabled={ocupado} onClick={() => verInscritos(i)}>Ver inscritos e reembolsar</button>}
            {i.active && <button type="button" className="btn btn-ghost btn-block" disabled={ocupado} onClick={() => retirar(i)}>Retirar da venda</button>}
          </article>
        ))}
      </>)}
      {inscritos && <Camada titulo="Inscritos" sub={inscritos.item.title} fechar={() => setInscritos(null)}>
        {!inscritos.lista && <p className="u-caption" aria-busy="true">A carregar…</p>}
        {inscritos.erro && <p className="alert a-err" role="alert">{inscritos.erro}</p>}
        {inscritos.lista && !inscritos.erro && !inscritos.lista.length && <p className="u-caption">Ninguém inscrito.</p>}
        {inscritos.lista?.map((p) => (
          <div key={p.id} style={{ display: 'flex', alignItems: 'center', gap: 8, padding: '8px 0', borderBottom: '1px solid var(--surf2)' }}>
            <span style={{ flex: 1, overflowWrap: 'anywhere' }}>{p.name}<br /><small className="u-caption">{p.price > 0 ? mt(p.price) : 'Grátis'} · {hora(p.createdAt)}</small></span>
            <button type="button" className="btn btn-ghost btn-sm" disabled={ocupado} onClick={() => reembolsar(p)}>{p.price > 0 ? 'Reembolsar' : 'Remover'}</button>
          </div>
        ))}
      </Camada>}
      {folha}
    </Tela>
  );
}
