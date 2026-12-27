'use client';
import { useCallback, useEffect, useState } from 'react';
import { request } from '@/lib/api';
import { perguntar } from '@/lib/camadas';
import { useSession } from '@/lib/session';

const card = { border: '1px solid #8884', borderRadius: 12, padding: 12, display: 'grid', gap: 8 };
const campo = { padding: 10, borderRadius: 8, border: '1px solid #8886', background: 'transparent', color: 'inherit', font: 'inherit', width: '100%' };
const TIPOS = { AULA: 'Aula', CURSO: 'Curso', MENTORIA: 'Mentoria', LIVRO: 'Livro digital', OUTRO: 'Outro' };
const data = (d) => new Date(d).toLocaleString('pt-MZ', { dateStyle: 'medium', timeStyle: 'short' });

export default function Aprender() {
  const { user } = useSession();
  const [d, setD] = useState(null);
  const [tab, setTab] = useState('ver');
  const [msg, setMsg] = useState('');
  const [busy, setBusy] = useState(false);
  const load = useCallback(() => request('GET', '/learn').then((r) => setD(r.data)).catch((e) => setMsg(e.message)), []);
  useEffect(() => { load(); }, [load]);
  const act = async (method, path, body, done) => {
    setBusy(true); setMsg('');
    let ok = false;
    try { await request(method, path, { body }); setMsg(done); ok = true; await load(); }
    catch (e) { setMsg(e.message); }
    setBusy(false);
    return ok;
  };
  const Botao = (p) => <button type="button" className="btn btn-ghost btn-block" disabled={busy} {...p} />;

  return (
    <main style={{ maxWidth: 640, margin: '0 auto', padding: '16px 16px 96px', display: 'grid', gap: 12 }}>
      <h1>Soko Learn</h1>
      <nav style={{ display: 'flex', gap: 8 }}>
        {[['ver', 'Explorar'], ['compras', 'Biblioteca'], ['vender', 'Ensinar']].map(([k, t]) => <Botao key={k} onClick={() => { setTab(k); setMsg(''); }}>{t}</Botao>)}
      </nav>
      <p role="status">{msg}</p>

      {tab === 'ver' && d?.items.map((i) => (
        <article key={i.id} style={card}>
          <strong>{i.title}</strong>
          <small>{TIPOS[i.type]} · {i.price > 0 ? `${i.price} MT` : 'Grátis'}{i.startsAt ? ` · ${data(i.startsAt)}` : ''}{i.seats ? ` · ${Math.max(0, i.seats - i.sold)} vagas` : ''}</small>
          <p style={{ whiteSpace: 'pre-wrap' }}>{i.description}</p>
          {i.sellerId !== user?.id && <Botao onClick={async () => await perguntar(i.price > 0 ? `Pagar ${i.price} MT da carteira?` : 'Obter grátis?') && act('POST', `/learn/${i.id}/buy`, {}, 'Guardado na tua Biblioteca.')}>Comprar</Botao>}
          {user?.role === 'ADMIN' && <Botao onClick={async () => await perguntar('Retirar da venda?', { perigo: true }) && act('DELETE', `/learn/${i.id}`, undefined, 'Retirado.')}>Retirar (admin)</Botao>}
        </article>
      ))}

      {tab === 'compras' && d?.bought.map((p) => (
        <article key={p.id} style={card}>
          <strong>{p.item.title}</strong>
          {p.item.startsAt && <small>{data(p.item.startsAt)}</small>}
          <p style={{ whiteSpace: 'pre-wrap', overflowWrap: 'anywhere' }}>{p.item.content}</p>
        </article>
      ))}

      {tab === 'vender' && d && (<>
        <form style={card} onSubmit={async (e) => { e.preventDefault(); const el = e.currentTarget; const v = Object.fromEntries(new FormData(el)); if (await act('POST', '/learn', { ...v, direitos: !!v.direitos, startsAt: v.startsAt ? new Date(v.startsAt).toISOString() : null }, 'Publicado.')) el.reset(); }}>
          <label>Tipo<select name="type" style={campo}>{Object.entries(TIPOS).map(([k, t]) => <option key={k} value={k}>{t}</option>)}</select></label>
          <label>Título<input name="title" required style={campo} /></label>
          <label>Descrição (inclui uma amostra)<textarea name="description" required rows={4} style={campo} /></label>
          <label>Conteúdo para quem comprar (link ou instruções)<textarea name="content" required rows={3} style={campo} /></label>
          <label>Preço em MT<input name="price" type="number" min="0" required style={campo} /></label>
          <label>Data e hora (aulas e mentorias)<input name="startsAt" type="datetime-local" style={campo} /></label>
          <label>Vagas (vazio = sem limite)<input name="seats" type="number" min="1" style={campo} /></label>
          <label><input type="checkbox" name="direitos" required /> Tenho os direitos sobre este conteúdo</label>
          <small>Comissão: {d.feePct}% por venda.</small>
          <button className="btn btn-primary btn-block" disabled={busy}>Publicar</button>
        </form>
        {d.mine.map((i) => (
          <article key={i.id} style={card}>
            <strong>{i.title}</strong>
            <small>{i.sold} vendas · recebeste {i.purchases.reduce((s, p) => s + p.price - p.fee, 0).toFixed(2)} MT{i.active ? '' : ' · retirado'}</small>
            {i.active && <Botao onClick={async () => await perguntar('Retirar da venda?', { perigo: true }) && act('DELETE', `/learn/${i.id}`, undefined, 'Retirado.')}>Retirar</Botao>}
          </article>
        ))}
      </>)}
    </main>
  );
}
