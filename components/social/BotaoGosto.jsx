'use client';
import { tocar } from '@/lib/sfx';
import { useRef, useState } from 'react';
import { request } from '@/lib/api';
import { useSession } from '@/lib/session';
import { enfileirar } from '@/lib/fila-acoes';
import { avisar } from '@/lib/avisos';
import Reactores from './Reactores';

const Coracao = ({ on, cor }) => <svg width="24" height="24" viewBox="0 0 24 24" fill={on ? '#FF3B5C' : 'none'} stroke={on ? '#FF3B5C' : cor} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M20.8 4.6a5.5 5.5 0 0 0-7.8 0L12 5.7l-1-1.1a5.5 5.5 0 0 0-7.8 7.8l1 1.1L12 21l7.8-7.5 1-1.1a5.5 5.5 0 0 0 0-7.8z" /></svg>;

// Gosto genérico para qualquer conteúdo do feed (REEL, ANNOUNCEMENT, PRODUCT): POST /feed/:tipo/:id/react com value 1/0.
// Optimista com reposição; toque no número abre a lista de quem reagiu (/reactors). `item` traz o estado inicial vindo da API.
export default function BotaoGosto({ tipo, id, item = {}, cor = 'currentColor', pedirLogin }) {
  const { logado } = useSession();
  const [meu, setMeu] = useState(Number(item.myReaction) || (item.liked || item.likedByMe ? 1 : 0));
  const [n, setN] = useState(Number(item.likeCount ?? item._count?.likes ?? 0));
  const [lista, setLista] = useState(false);
  const ocupado = useRef(false);

  async function alternar() {
    if (!logado) return pedirLogin?.();
    if (ocupado.current) return; ocupado.current = true;
    const antes = [meu, n], novo = meu ? 0 : 1;
    tocar(novo ? 'like' : 'unlike'); setMeu(novo); setN(Math.max(0, n + (novo ? 1 : -1)));
    try { const d = (await request('POST', `/feed/${tipo}/${encodeURIComponent(id)}/react`, { body: { value: novo } }))?.data || {}; if (d.likeCount != null) setN(Number(d.likeCount)); if (d.myReaction != null) setMeu(Number(d.myReaction)); }
    catch (e) {
      if (e?.networkError) { enfileirar(`react:${tipo}-${id}`, 'react', { tipo, id, value: novo }, 'gosto'); avisar('Sem ligação — o gosto vai ser enviado quando a internet voltar.', 'warn', 4000); } // mantém no ecrã e reenvia depois
      else { setMeu(antes[0]); setN(antes[1]); }
    }
    ocupado.current = false;
  }
  const btn = { display: 'inline-flex', alignItems: 'center', gap: 4, background: 'none', border: 0, color: cor, cursor: 'pointer', padding: 6, font: 'inherit' };
  return (
    <>
      <span style={{ display: 'inline-flex', alignItems: 'center' }}>
        <button type="button" style={btn} onClick={alternar} aria-pressed={meu === 1} aria-label={meu ? 'Retirar gosto' : 'Gostar'}><Coracao on={meu === 1} cor={cor} /></button>
        {n > 0 && <button type="button" style={{ ...btn, padding: '6px 4px 6px 0', fontSize: 13 }} onClick={() => setLista(true)} aria-label={`${n} gostos — ver quem gostou`}>{n}</button>}
      </span>
      {lista && <Reactores tipo={tipo} id={id} fechar={() => setLista(false)} />}
    </>
  );
}
