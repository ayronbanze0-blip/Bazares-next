'use client';
import { useState } from 'react';
import { request } from '@/lib/api';
import { mt } from '@/lib/format';
import { perguntar } from '@/lib/camadas';
import { useSession } from '@/lib/session';
import { useAbrirItem } from '@/lib/abrir-item';
import { Pagina, Abas, Estado, Vazio, Campo, Etiqueta, Mensagem, useDados, useAccao, usePagamento } from '@/components/servicos/Base';

const TIPOS = { AULA: 'Aula', CURSO: 'Curso', MENTORIA: 'Mentoria', LIVRO: 'Livro digital', OUTRO: 'Outro' };
const hora = (d) => new Date(d).toLocaleString('pt-MZ', { dateStyle: 'medium', timeStyle: 'short' });
// Só links https ficam clicáveis; o resto é texto.
const comLinks = (t) => String(t || '').split(/(https:\/\/\S+)/g).map((x, i) => (i % 2 ? <a key={i} href={x} target="_blank" rel="noopener noreferrer">{x}</a> : x));

export default function Aprender() {
  const { user } = useSession();
  const { d, erro, carregar } = useDados('/learn');
  const { ocupado, msg, correr, limpar } = useAccao(carregar);
  const [pagar, folha] = usePagamento();
  const [aba, setAba] = useState('ver');
  const [tipo, setTipo] = useState(''), [busca, setBusca] = useState('');
  const [preco, setPreco] = useState('');
  const admin = user?.role === 'ADMIN';
  const lista = (d?.items || []).filter((i) => (!tipo || i.type === tipo) && String(i.title).toLowerCase().includes(busca.trim().toLowerCase()));
  const tidos = new Set((d?.bought || []).map((p) => p.itemId || p.item?.id));

  const comprar = (i) => pagar({
    titulo: i.title, detalhe: TIPOS[i.type], preco: i.price,
    enviar: () => request('POST', `/learn/${i.id}/buy`, { body: {} }), sucesso: 'Guardado na sua Biblioteca.', depois: () => { carregar(); setAba('compras'); },
  });
  useAbrirItem(d?.items, (i) => { if (i.sellerId !== user?.id && !tidos.has(i.id) && !(i.seats && i.sold >= i.seats)) comprar(i); });
  const retirar = async (i) => { if (await perguntar(`Retirar "${i.title}" da venda?`, { perigo: true })) correr(() => request('DELETE', `/learn/${i.id}`), 'Retirado da venda.'); };
  const publicar = async (e) => {
    e.preventDefault(); const el = e.currentTarget, v = Object.fromEntries(new FormData(el));
    if (await correr(() => request('POST', '/learn', { body: { ...v, direitos: !!v.direitos, startsAt: v.startsAt ? new Date(v.startsAt).toISOString() : null } }), 'Publicado.')) { el.reset(); setPreco(''); }
  };
  const recebe = Number(preco) > 0 && d ? Math.round(Number(preco) * (100 - d.feePct)) / 100 : 0;

  return (
    <Pagina icone="sparkle" titulo="Soko Learn" frase="Aprenda, evolua e conquiste mais.">
      <Abas opcoes={[['ver', 'Explorar'], ['compras', 'Biblioteca'], ['vender', 'Ensinar']]} valor={aba} mudar={(k) => { setAba(k); limpar(); }} />
      <Mensagem m={msg} />
      <Estado d={d} erro={erro} tentar={carregar} />

      {d && aba === 'ver' && (<>
        {d.items?.length > 0 && <Campo rotulo="Pesquisar cursos" type="search" value={busca} onChange={(e) => setBusca(e.target.value)} />}
        {d.items?.length > 0 && <div className="sv-chips sv-chips--linha">{[['', 'Tudo'], ...Object.entries(TIPOS)].map(([k, t]) => <button key={k} type="button" aria-pressed={tipo === k} onClick={() => setTipo(k)}>{t}</button>)}</div>}
        {!lista.length && <Vazio icone="sparkle" titulo="Ainda não há nada aqui" texto="Sabe ensinar alguma coisa? Publique."><button type="button" className="btn btn-primary" onClick={() => setAba('vender')}>Ensinar</button></Vazio>}
        {lista.map((i) => {
          const vagas = i.seats ? Math.max(0, i.seats - i.sold) : null;
          return (
            <article key={i.id} className="sv-card">
              <div className="sv-topo"><div><h2>{i.title}</h2><small>{TIPOS[i.type]}{i.startsAt ? ` · ${hora(i.startsAt)}` : ''}</small></div><span className="sv-valor">{i.price > 0 ? mt(i.price) : 'Grátis'}</span></div>
              <p>{i.description}</p>
              {vagas !== null && <small className="sv-meta">{vagas} vagas</small>}
              {i.sellerId === user?.id ? <Etiqueta>Publicado por si</Etiqueta>
                : tidos.has(i.id) ? <button type="button" className="btn btn-ghost btn-block" onClick={() => setAba('compras')}>Já tem · abrir Biblioteca</button>
                  : vagas === 0 ? <Etiqueta tom="mau">Sem vagas</Etiqueta>
                    : <button type="button" className="btn btn-primary btn-block" onClick={() => comprar(i)}>{i.price > 0 ? 'Comprar' : 'Obter grátis'}</button>}
              {admin && <button type="button" className="btn btn-ghost btn-sm" disabled={ocupado} onClick={() => retirar(i)}>Retirar (admin)</button>}
            </article>
          );
        })}
      </>)}

      {d && aba === 'compras' && (d.bought?.length ? d.bought.map((p) => (
        <article key={p.id} className="sv-card">
          <div className="sv-topo"><div><h2>{p.item.title}</h2>{p.item.startsAt && <small>{hora(p.item.startsAt)}</small>}</div><Etiqueta tom="bom">Seu</Etiqueta></div>
          <p>{comLinks(p.item.content)}</p>
        </article>
      )) : <Vazio icone="sparkle" titulo="A Biblioteca está vazia" texto="O que comprar fica guardado aqui." />)}

      {d && aba === 'vender' && (<>
        <form className="sv-card" onSubmit={publicar}>
          <h2>Publicar para vender</h2>
          <Campo rotulo="O que é" name="type" como="select">{Object.entries(TIPOS).map(([k, t]) => <option key={k} value={k}>{t}</option>)}</Campo>
          <Campo rotulo="Título" name="title" required />
          <Campo rotulo="Descrição (mostre uma amostra)" name="description" como="textarea" rows={4} required />
          <Campo rotulo="Conteúdo para quem comprar" name="content" como="textarea" rows={3} required ajuda="Só quem comprar vê. Ex.: o link https do curso ou as instruções." />
          <Campo rotulo="Preço em MT (0 = grátis)" name="price" type="number" inputMode="decimal" min="0" required value={preco} onChange={(e) => setPreco(e.target.value)} ajuda={recebe ? `Recebe ${mt(recebe)} por venda (comissão ${d.feePct}%).` : `Comissão de ${d.feePct}% por venda.`} />
          <Campo rotulo="Data e hora (aulas e mentorias)" name="startsAt" type="datetime-local" />
          <Campo rotulo="Vagas (vazio = sem limite)" name="seats" type="number" inputMode="numeric" min="1" />
          <label><input type="checkbox" name="direitos" required /> Tenho os direitos sobre este conteúdo</label>
          <button className="btn btn-primary btn-block" disabled={ocupado}>{ocupado ? 'A publicar…' : 'Publicar'}</button>
        </form>
        {d.mine?.map((i) => (
          <article key={i.id} className="sv-card">
            <div className="sv-topo"><div><h2>{i.title}</h2><small>{i.sold} vendas · recebeu {mt(i.purchases.reduce((s, p) => s + p.price - p.fee, 0))}</small></div>{!i.active && <Etiqueta>Retirado</Etiqueta>}</div>
            {i.active && <button type="button" className="btn btn-ghost btn-block" disabled={ocupado} onClick={() => retirar(i)}>Retirar da venda</button>}
          </article>
        ))}
      </>)}
      {folha}
    </Pagina>
  );
}
