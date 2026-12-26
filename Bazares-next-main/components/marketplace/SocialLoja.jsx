'use client';
import { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { request } from '@/lib/api';
import { useSession } from '@/lib/session';
import { avisar } from '@/lib/avisos';
import ListaPessoas from '@/components/social/ListaPessoas';

// Seguir a loja (POST /bazars/:id/follow, alterna), contagem de seguidores com lista (GET /bazars/:id/followers)
// e recomendação do vendedor (POST /users/:id/thumb { thumb: 'up' | 'down' }). Porta de bazar.html.
export function SeguirLoja({ bazarId, slug, donoId, seguidores = 0 }) {
  const { pronto, logado, user } = useSession();
  const [seg, setSeg] = useState(false), [n, setN] = useState(Number(seguidores) || 0), [lista, setLista] = useState(false), [erro, setErro] = useState('');
  const ocupado = useRef(false);
  const meu = !!user?.id && user.id === donoId;
  useEffect(() => {
    if (!pronto) return;
    request('GET', `/bazars/${encodeURIComponent(bazarId)}/follow-status`).then((r) => { const d = r?.data || {}; setSeg(!!(d.following ?? d.isFollowing)); if (d.followerCount != null) setN(Number(d.followerCount)); }).catch(() => {});
  }, [pronto, logado, bazarId]);
  async function alternar() {
    if (ocupado.current) return; ocupado.current = true; setErro('');
    const antes = [seg, n], novo = !seg;
    setSeg(novo); setN(Math.max(0, n + (novo ? 1 : -1)));
    try { const d = (await request('POST', `/bazars/${encodeURIComponent(bazarId)}/follow`, { body: {} }))?.data || {}; if (d.following != null) setSeg(!!d.following); if (d.followerCount != null) setN(Number(d.followerCount)); avisar(d.following ? 'A seguir esta loja.' : 'Deixou de seguir esta loja.', 'ok'); }
    catch (e) { setSeg(antes[0]); setN(antes[1]); if (e?.networkError) avisar('Sem ligação — tente novamente quando a internet voltar.', 'warn', 4000); else setErro(e?.message || 'Não foi possível concluir.'); }
    ocupado.current = false;
  }
  return (
    <>
      <p style={{ display: 'flex', gap: 8, flexWrap: 'wrap', alignItems: 'center' }}>
        {!meu && (logado ? <button type="button" className={seg ? 'btn btn-outline' : 'btn btn-primary'} aria-pressed={seg} onClick={alternar}>{seg ? 'A seguir' : 'Seguir loja'}</button> : pronto && <Link className="btn btn-primary" href={`/entrar?next=${encodeURIComponent('/loja/' + (slug || bazarId))}`}>Entrar para seguir</Link>)}
        <button type="button" className="btn btn-outline" onClick={() => setLista(true)} aria-label={`${n} seguidores — ver lista`}>{n} {n === 1 ? 'seguidor' : 'seguidores'}</button>
      </p>
      {erro && <p className="alert a-err" role="alert">{erro}</p>}
      {lista && <ListaPessoas url={`/bazars/${encodeURIComponent(slug || bazarId)}/followers`} titulo="Seguidores" vazio="Ainda sem seguidores. Seja o primeiro a seguir." fechar={() => setLista(false)} />}
    </>
  );
}

export function RecomendarVendedor({ vendedorId, positivos = 0, negativos = 0 }) {
  const { logado, user } = useSession();
  const [c, setC] = useState({ up: Number(positivos) || 0, down: Number(negativos) || 0 }), [meu, setMeu] = useState(null), [busy, setBusy] = useState(false);
  if (!vendedorId || (user?.id && user.id === vendedorId)) return (c.up || c.down) ? <span className="u-caption">{c.up} recomendam · {c.down} não recomendam</span> : null;
  async function votar(thumb) {
    if (!logado) return avisar('Entre para recomendar esta loja.', 'warn');
    if (busy) return; setBusy(true);
    try { const d = (await request('POST', `/users/${encodeURIComponent(vendedorId)}/thumb`, { body: { thumb } }))?.data || {}; setC({ up: Number(d.thumbsUp ?? c.up), down: Number(d.thumbsDown ?? c.down) }); setMeu(thumb); avisar(thumb === 'up' ? 'Obrigado pelo feedback.' : 'Feedback registado.', 'ok'); }
    catch (e) { avisar(e?.message || 'Não foi possível registar.', 'err'); }
    setBusy(false);
  }
  const b = (on) => ({ fontWeight: on ? 700 : 400 });
  return (
    <span style={{ display: 'inline-flex', gap: 8, alignItems: 'center' }}>
      <button type="button" className="btn btn-outline" style={b(meu === 'up')} aria-pressed={meu === 'up'} disabled={busy} onClick={() => votar('up')} aria-label="Recomendar loja">Recomendo {c.up}</button>
      <button type="button" className="btn btn-outline" style={b(meu === 'down')} aria-pressed={meu === 'down'} disabled={busy} onClick={() => votar('down')} aria-label="Não recomendar loja">Não recomendo {c.down}</button>
    </span>
  );
}
