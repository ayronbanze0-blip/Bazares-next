'use client';
import { useCallback, useEffect, useId, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { request } from '@/lib/api';
import { useSession } from '@/lib/session';
import { timeAgo } from '@/lib/format';
import { avisar } from '@/lib/avisos';
import { bloquear, libertar } from '@/lib/scroll-lock';
import { empilhar, retirar, eTopo } from '@/lib/camadas';
import { registarVoltar } from '@/lib/voltar';
import { REACTIONS } from '@/lib/reacoes';
import { Glifo, useReaccao } from './Reaccao';
import { ChatAvatar } from './chat-ui';
import Icone from '@/components/Icone';
import TextoComMencoes from '@/components/forms/TextoComMencoes';

// Folha de comentários do vanilla (openCommentsModal): mesmo DOM .cmts-* de legacy.css.
const entrar = () => window.location.assign(`/entrar?next=${encodeURIComponent(window.location.pathname)}`);

export default function Comentarios({ tipo, id, aoMudarTotal, fechar, dono = false, minhaReaccao = 0, pagina = false }) {
  const { logado, user } = useSession();
  const [lista, setLista] = useState(null), [ordem, setOrdem] = useState('top');
  const [txt, setTxt] = useState(''), [resp, setResp] = useState(null), [edit, setEdit] = useState(null);
  const [busy, setBusy] = useState(false), [falhou, setFalhou] = useState(false), [ocultos, setOcultos] = useState([]);
  const [montado, setMontado] = useState(false);
  const chave = useId(), campo = useRef(null), folha = useRef(null), arrasto = useRef(null), sair = useRef(fechar);
  sair.current = fechar;
  const rascunho = `sokofy_cmt:${tipo}:${id}`;
  useEffect(() => { try { setTxt(sessionStorage.getItem(rascunho) || ''); } catch {} }, [rascunho]);
  const escrever = (v) => { setTxt(v); try { v ? sessionStorage.setItem(rascunho, v) : sessionStorage.removeItem(rascunho); } catch {} };
  const { meu, reagir } = useReaccao(tipo, id, minhaReaccao, 0, entrar);
  const base = `/feed/${tipo}/${encodeURIComponent(id)}/comments`;
  const url = (c, fim = '') => `/feed/comments/${encodeURIComponent(c.id)}${fim}`;
  const falha = (e, m) => avisar(e?.message || m, 'err');

  const ler = useCallback(() => { setFalhou(false); return request('GET', base, { params: { limit: 50 } }).then((x) => setLista(x?.data?.comments || [])).catch(() => { setFalhou(true); setLista((l) => l || []); }); }, [base]);
  useEffect(() => { setMontado(true); ler(); }, [ler]);
  useEffect(() => { if (lista && !falhou) aoMudarTotal?.(total); }, [lista]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => { // bloqueio do scroll, Esc e botão "voltar"
    if (pagina) return;
    bloquear(); empilhar(chave);
    const largar = registarVoltar(() => sair.current?.());
    const tecla = (e) => { if (e.key === 'Escape' && eTopo(chave)) sair.current?.(); };
    document.addEventListener('keydown', tecla);
    return () => { document.removeEventListener('keydown', tecla); largar(true); retirar(chave); libertar(); };
  }, [chave, pagina]);

  const total = (lista || []).reduce((s, c) => s + 1 + (c.replyCount || 0), 0);
  const mudar = (cid, f) => setLista((l) => (l || []).map((c) => (c.id === cid ? f(c) : { ...c, replies: (c.replies || []).map((r) => (r.id === cid ? f(r) : r)) })));

  async function gostar(c) {
    if (!logado) return entrar();
    const antes = { likedByMe: !!c.likedByMe, likeCount: c.likeCount || 0 };
    mudar(c.id, (x) => ({ ...x, likedByMe: !antes.likedByMe, likeCount: Math.max(0, antes.likeCount + (antes.likedByMe ? -1 : 1)) }));
    try { const d = (await request('POST', url(c, '/like'), { body: {} }))?.data || {}; mudar(c.id, (x) => ({ ...x, likedByMe: d.liked ?? x.likedByMe, likeCount: d.likeCount ?? x.likeCount })); }
    catch { mudar(c.id, (x) => ({ ...x, ...antes })); }
  }
  async function verMais(c) {
    try { const r = (await request('GET', url(c, '/replies'), { params: { limit: 50 } }))?.data?.replies || []; mudar(c.id, (x) => ({ ...x, replies: r, replyCount: r.length })); }
    catch (e) { falha(e, 'Não foi possível carregar as respostas.'); }
  }
  function apagar(c) { // com "Anular", como o Undo do vanilla
    setOcultos((o) => [...o, c.id]);
    const repor = () => setOcultos((o) => o.filter((x) => x !== c.id));
    const t = setTimeout(() => request('DELETE', url(c)).then(ler).catch((e) => falha(e, 'Não foi possível apagar.')).finally(repor), 6200);
    avisar('Comentário removido.', 'ok', 6000, { acao: { rotulo: 'Anular', aoClicar: () => { clearTimeout(t); repor(); } } });
  }
  async function guardar(c) {
    const text = edit.text.trim();
    if (!text) return avisar('Escreva um comentário.', 'warn');
    try { await request('PUT', url(c), { body: { text } }); setEdit(null); await ler(); avisar('Comentário actualizado.', 'ok'); }
    catch (e) { falha(e, 'Não foi possível guardar.'); }
  }
  async function enviar() {
    const text = txt.trim();
    if (!text || busy) return;
    setBusy(true);
    try { await request('POST', base, { body: resp ? { text, parentId: resp.id } : { text } }); escrever(''); setResp(null); await ler(); }
    catch (e) { falha(e, 'Não foi possível comentar.'); } // o texto fica no campo
    setBusy(false);
  }

  // Arrastar o cabeçalho para baixo fecha.
  const toqueIni = (e) => { arrasto.current = { y: e.touches[0].clientY, d: 0, t: Date.now() }; folha.current.style.transition = 'none'; };
  const toqueMov = (e) => { const a = arrasto.current; if (!a) return; a.d = Math.max(0, e.touches[0].clientY - a.y); folha.current.style.transform = `translateY(${a.d}px)`; };
  const toqueFim = () => { const a = arrasto.current; arrasto.current = null; if (!a) return; folha.current.style.transition = ''; folha.current.style.transform = ''; if (a.d > 110 || (a.d > 40 && Date.now() - a.t < 220)) fechar(); };

  const linha = (c, raiz, resposta) => {
    if (ocultos.includes(c.id)) return null;
    const nome = c.user?.name || c.author?.name || 'Utilizador';
    const eu = !!user?.id && String(c.userId ?? c.user?.id) === String(user.id);
    const rs = c.replies || [], mais = (c.replyCount || 0) - rs.length;
    return (
      <div key={c.id} className={`cmt-row${resposta ? ' is-reply' : ''}`}>
        <div className="cmt-avatar"><ChatAvatar nome={nome} size={resposta ? 28 : 36} foto={c.user?.avatarUrl} /></div>
        <div className="cmt-body">
          <div className="cmt-bubble">
            <div className="cmt-name-line"><span className="cmt-name">{nome}</span>{['SELLER', 'BUYER'].includes(c.user?.role) && <span className={`cmt-role-badge cmt-role-badge--${c.user.role.toLowerCase()}`}>{c.user.role === 'SELLER' ? 'Vendedor' : 'Comprador'}</span>}</div>
            {edit?.id === c.id ? (
              <>
                <textarea className="input" rows={2} maxLength={500} autoFocus aria-label="Editar comentário" value={edit.text} onChange={(e) => setEdit({ id: c.id, text: e.target.value })} />
                <div style={{ display: 'flex', gap: 8, marginTop: 6 }}><button type="button" className="btn btn-primary btn-xs" onClick={() => guardar(c)}>Guardar</button><button type="button" className="btn btn-ghost btn-xs" onClick={() => setEdit(null)}>Cancelar</button></div>
              </>
            ) : <p className="cmt-text" style={{ whiteSpace: 'pre-wrap' }}>{c.text || c.content}{c.editedAt && <span className="u-caption"> (editado)</span>}</p>}
          </div>
          <div className="cmt-meta">
            <span>{c.createdAt ? timeAgo(c.createdAt) : ''}</span>
            {logado && <button type="button" onClick={() => { setResp({ id: raiz.id, nome }); campo.current?.querySelector('textarea')?.focus(); }}>Responder</button>}
            {eu && <button type="button" onClick={() => setEdit({ id: c.id, text: c.text || c.content || '' })}>Editar</button>}
            {(eu || (dono && logado)) && <button type="button" onClick={() => apagar(c)}>Apagar</button>}
          </div>
          {!resposta && rs.length > 0 && <div className="cmt-replies">{rs.map((r) => linha(r, c, true))}</div>}
          {!resposta && mais > 0 && <button type="button" className="cmt-replies-toggle" onClick={() => verMais(c)}>Ver mais {mais} resposta{mais === 1 ? '' : 's'}</button>}
        </div>
        <button type="button" className={`cmt-like${c.likedByMe ? ' liked' : ''}`} aria-pressed={!!c.likedByMe} aria-label="Gostar do comentário" onClick={() => gostar(c)}>
          <Icone n="heart" s={15} w={2} fill={c.likedByMe ? 'currentColor' : 'none'} /><span>{c.likeCount || ''}</span>
        </button>
      </div>
    );
  };

  if (!montado) return null;
  const ordenada = ordem === 'recent' ? [...(lista || [])].sort((a, b) => new Date(b.createdAt || 0) - new Date(a.createdAt || 0)) : lista || [];
  const painel = (
      <div ref={folha} className="cmts-sheet" role={pagina ? undefined : 'dialog'} aria-modal={pagina ? undefined : true} aria-label="Comentários">
        <div className="cmts-grab" {...(pagina ? {} : { onTouchStart: toqueIni, onTouchMove: toqueMov, onTouchEnd: toqueFim, onTouchCancel: toqueFim })}>
          {!pagina && <span className="cmts-drag" />}
          <div className="cmts-hd"><b>Comentários</b><span className="cmts-count-badge">{lista && !falhou ? total : '·'}</span><button type="button" className="cmts-close" aria-label={pagina ? 'Voltar' : 'Fechar comentários'} onClick={fechar}><Icone n={pagina ? 'chevronLeft' : 'close'} s={18} w={2.2} /></button></div>
        </div>
        <div className="cmts-tabs" role="tablist" aria-label="Ordenar comentários">
          {[['top', 'Mais relevantes'], ['recent', 'Mais recentes']].map(([k, r]) => <button key={k} type="button" role="tab" aria-selected={ordem === k} className={`cmts-tab${ordem === k ? ' on' : ''}`} onClick={() => setOrdem(k)}>{r}</button>)}
        </div>
        <div className="cmts-list" aria-busy={lista === null}>
          {lista === null ? [0, 1, 2].map((i) => <div key={i} className="cmt-skel"><span className="cmt-skel-av" /><span className="cmt-skel-body" /></div>)
            : ordenada.length ? ordenada.map((c) => linha(c, c, false))
            : <div className="cmts-empty"><div className="cmts-empty-ico"><Icone n="chat" s={28} w={1.8} /></div><h3>{falhou ? 'Não foi possível carregar' : 'Ainda sem comentários'}</h3><p>{falhou ? 'Verifique a ligação e tente outra vez.' : 'Comece a conversa — seja o primeiro a comentar.'}</p>{falhou && <button type="button" className="btn btn-soft btn-sm" onClick={ler}>Tentar de novo</button>}</div>}
        </div>
        {logado ? (
          <div className="cmts-foot">
            <div className="cmts-quick"><span className="cmts-quick-label">Reagir</span><div className="cmts-quick-row">
              {REACTIONS.map((r) => <button key={r.value} type="button" className={`cmts-qr-btn${meu === r.value ? ' on' : ''}`} style={{ background: `${r.color}1F` }} title={r.label} aria-label={r.label} aria-pressed={meu === r.value} onClick={() => reagir(r.value)}><Glifo valor={r.value} tamanho={19} /></button>)}
            </div></div>
            {resp && <div className="cmts-replyto"><span>A responder a <b>{resp.nome}</b></span><button type="button" className="nx-link" onClick={() => setResp(null)}>Cancelar</button></div>}
            <div className="cmts-input-bar">
              <ChatAvatar nome={user?.name} size={34} foto={user?.avatarUrl} />
              <div className="cmts-field">
                <div ref={campo} style={{ flex: 1, minWidth: 0 }}><TextoComMencoes className="input" rows={1} placeholder="Escreva um comentário…" aria-label="Comentário" maxLength={500} value={txt} onChange={escrever} /></div>
                <span className={`cmts-counter${txt.length >= 480 ? ' warn' : ''}`} aria-hidden="true">{txt.length >= 400 ? `${txt.length}/500` : ''}</span>
              </div>
              <button type="button" className={`cmts-send${txt.trim() ? ' ready' : ''}`} aria-label="Enviar comentário" disabled={busy || !txt.trim()} onClick={enviar}><Icone n="send" s={19} w={2.2} /></button>
            </div>
          </div>
        ) : <div className="cmts-foot cmts-foot--guest"><button type="button" className="btn btn-primary btn-block" onClick={entrar}>Iniciar sessão para comentar</button></div>}
      </div>
  );
  return pagina ? painel : createPortal(<div className="cmts-bd" onClick={(e) => e.target === e.currentTarget && fechar()}>{painel}</div>, document.body);
}
