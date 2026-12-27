'use client';
import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { Glifo, useReaccao } from './Reaccao';
import Comentarios from './Comentarios';
import PreviaComentarios from './PreviaComentarios';
import Icone from '@/components/Icone';

// Gostar e comentar uma publicação de comunidade (tipo GROUP_POST, como o feedReactionBar do vanilla).
export default function AccoesPost({ p, meu: proprio }) {
  const router = useRouter();
  const { meu, total, reagir } = useReaccao('GROUP_POST', p.id, p.myReaction, p.likeCount, () => router.push('/entrar'));
  const [aberto, setAberto] = useState(false), [n, setN] = useState(p.commentCount || 0), [versao, setVersao] = useState(0);
  return (
    <>
    <div className="fc-react" style={{ display: 'flex', gap: 8, marginBottom: 8 }}>
      <button type="button" className="btn btn-ghost btn-sm" aria-pressed={!!meu} aria-label="Gostar" onClick={() => reagir(meu || 1)}><Glifo valor={meu} tamanho={18} /> {total || 0}</button>
      <button type="button" className="btn btn-ghost btn-sm" aria-label="Comentar" onClick={() => setAberto(true)}><Icone n="chat" s={18} w={2} /> {n}</button>
    </div>
    <PreviaComentarios tipo="GROUP_POST" id={p.id} total={n} versao={versao} abrir={() => setAberto(true)} />
    {aberto && <Comentarios tipo="GROUP_POST" id={p.id} dono={proprio} reaccao={{ meu, reagir }} aoMudarTotal={setN} fechar={() => { setAberto(false); setVersao((v) => v + 1); }} />}
    </>
  );
}
