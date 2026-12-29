'use client';
import { useState } from 'react';
import Link from 'next/link';
import { request } from '@/lib/api';
import { useSession } from '@/lib/session';

// Sondagem de um post (POST /polls/:id/vote { optionId }). Resultados só depois de votar ou quando termina; tocar na própria opção desfaz o voto.
export default function Sondagem({ poll: inicial }) {
  const { logado } = useSession();
  const [poll, setPoll] = useState(inicial);
  const [busy, setBusy] = useState(false);
  const [erro, setErro] = useState('');
  if (!poll?.options?.length) return null;
  const fechada = !!poll.isExpired, votou = (poll.myOptionIds || []).length > 0, mostrar = votou || fechada;
  async function votar(optionId) {
    if (busy || fechada) return;
    setBusy(true); setErro('');
    try { const r = await request('POST', `/polls/${encodeURIComponent(poll.id)}/vote`, { body: { optionId } }); if (r?.data?.poll) setPoll(r.data.poll); }
    catch (e) { setErro(e?.message || 'Não foi possível votar.'); } finally { setBusy(false); }
  }
  return (
    <div className="poll-card2">
      {poll.question && <div className="poll2-q"><span>{poll.question}</span></div>}
      <div className="poll2-options">
        {poll.options.map((o) => {
          const meu = (poll.myOptionIds || []).includes(o.id);
          return (
            <button key={o.id} type="button" className={'poll2-opt' + (meu ? ' is-mine' : '') + (mostrar ? ' is-reveal' : '')} disabled={fechada || busy || !logado} onClick={() => votar(o.id)}>
              {mostrar && <span className="poll2-fill" style={{ width: (o.pct || 0) + '%' }} />}
              <span className="poll2-opt-row"><span className="poll2-opt-text">{meu ? '✓ ' : ''}{o.text}</span>{mostrar && <span className="poll2-pct">{o.pct || 0}%</span>}</span>
            </button>
          );
        })}
      </div>
      <div className="poll2-meta">
        <span>{poll.totalVotes || 0} voto{poll.totalVotes === 1 ? '' : 's'}{poll.allowMultiple ? ' · escolha múltipla' : ''}</span>
        <span>{fechada ? 'Sondagem terminada' : poll.expiresAt ? `Termina ${new Date(poll.expiresAt).toLocaleDateString('pt-PT')}` : 'Vota para ver o resultado'}</span>
      </div>
      {!logado && <p className="nx-sub"><Link href="/entrar">Entre</Link> para votar.</p>}
      {erro && <p className="nx-erro" role="alert">{erro}</p>}
    </div>
  );
}
