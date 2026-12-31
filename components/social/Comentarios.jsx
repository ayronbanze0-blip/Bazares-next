'use client';
import { useCallback, useEffect, useId, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { usePathname } from 'next/navigation';
import { tocar } from '@/lib/sfx';
import TextoRico from './TextoRico';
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
const semMovimento = () => { try { return window.matchMedia('(prefers-reduced-motion:reduce)').matches || document.documentElement.hasAttribute('data-motion-reduced'); } catch { return false; } };
const Esqueleto = () => [[46, 82], [38, 64], [52, 74], [34, 58]].map(([a, b]) => <div key={a} className="cmt-row cmt-skel"><span className="skel cmt-skel-av" /><div className="cmt-skel-body"><span className="skel" style={{ width: `${a}%` }} /><span className="skel" style={{ width: `${b}%` }} /></div></div>);

export default function Comentarios({ tipo, id, aoMudarTotal, fechar, dono = false, minhaReaccao = 0, reaccao }) {
  const { logado, user } = useSession();
  const [lista, setLista] = useState(null), [ordem, setOrdem] = useState('top');
  const [txt, setTxt] = useState(''), [resp, setResp] = useState(null), [edit, setEdit] = useState(null);
  const [busy, setBusy] = useState(false), [falhou, setFalhou] = useState(false), [ocultos, setOcultos] = useState([]);
  const [montado, setMontado] = useState(false), [aFechar, setAFechar] = useState(false);
  const dispensou = useRef(false), temporizador = useRef(null), lst = useRef(null);
  const chave = useId(), campo = useRef(null), folha = useRef(null), sair = useRef(null);
  // Fecho pela pessoa (X, fundo, Esc, arrastar, voltar): 200 ms de saída, como o closeCommentsModal.
  const dispensar = () => {
    if (temporizador.current) return;
    dispensou.current = true; setAFechar(true);
    temporizador.current = setTimeout(() => fechar(), semMovimento() ? 0 : 200);
  };
  sair.current = dispensar;
  useEffect(() => () => clearTimeout(temporizador.current), []);
  const rota = usePathname(), rota0 = useRef(rota);
  useEffect(() => { if (rota0.current !== rota) fechar(); }, [rota]); // eslint-disable-line react-hooks/exhaustive-deps
  const rascunho = `sokofy_cmt:${tipo}:${id}`;
  useEffect(() => { try { setTxt(sessionStorage.getItem(rascunho) || ''); } catch {} }, [rascunho]);
  const escrever = (v) => { setTxt(v); try { v ? sessionStorage.setItem(rascunho, v) : sessionStorage.removeItem(rascunho); } catch {} };
  const propria = useReaccao(tipo, id, minhaReaccao, 0, entrar);
  const { meu, reagir } = reaccao || propria; // vindo do cartão, para o botão por baixo acompanhar
  const base = `/feed/${tipo}/${encodeURIComponent(id)}/comments`;
  const url = (c, fim = '') => `/feed/comments/${encodeURIComponent(c.id)}${fim}`;
  const falha = (e, m) => avisar(e?.message || m, 'err');

  const ler = useCallback(() => { setFalhou(false); return request('GET', base, { params: { limit: 50 } }).then((x) => setLista(x?.data?.comments || [])).catch(() => { setFalhou(true); setLista((l) => l || []); }); }, [base]);
  useEffect(() => { setMontado(true); ler(); }, [ler]);
  useEffect(() => { if (lista && !falhou) aoMudarTotal?.(total); }, [lista]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => { // bloqueio do scroll, Esc e botão "voltar"
    bloquear(); empilhar(chave);
    const largar = registarVoltar(() => sair.current?.());
    const tecla = (e) => { if (e.key === 'Escape' && eTopo(chave)) sair.current?.(); };
    document.addEventListener('keydown', tecla);
    return () => { document.removeEventListener('keydown', tecla); largar(dispensou.current); retirar(chave); libertar(); };
  }, [chave]);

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
    try {
      await request('POST', base, { body: resp ? { text, parentId: resp.id } : { text } });
      tocar('send'); escrever(''); setResp(null); await ler();
      if (ordem === 'recent') lst.current?.scrollTo({ top: 0, behavior: 'smooth' });
    } catch (e) { falha(e, 'Não foi possível comentar.'); } // o texto fica no campo
    setBusy(false);
  }
  const responder = (cid, nome) => { setResp({ id: cid, nome }); campo.current?.focus(); };

  if (!montado) return null;
  const ordenada = ordem === 'recent' ? [...(lista || [])].sort((a, b) => new Date(b.createdAt || 0) - new Date(a.createdAt || 0)) : lista || [];
  return createPortal(
    <div id="cmts-root" className={aFechar ? 'is-closing' : ''} onClick={(e) => e.stopPropagation()}>
      <div className="cmts-bd">
        <div ref={folha} className="cmts-sheet" role="dialog" aria-modal="true" aria-label="Comentários">
          <div className="cmts-grab">
            <span className="cmts-drag" />
            <div className="cmts-hd"><b>Comentários</b><span className="cmts-count-badge" aria-live="polite">{lista && !falhou ? total : '·'}</span><button type="button" className="cmts-close" aria-label="Fechar comentários" onClick={dispensar}><Icone n="close" s={18} w={2.2} /></button></div>
          </div>
          <div className="cmts-tabs" role="tablist" aria-label="Ordenar comentários">
            {[['top', 'Mais relevantes'], ['recent', 'Mais recentes']].map(([k, r]) => <button key={k} type="button" role="tab" aria-selected={ordem === k} className={`cmts-tab${ordem === k ? ' on' : ''}`} onClick={() => setOrdem(k)}>{r}</button>)}
          </div>
          <div ref={lst} className="cmts-list" aria-busy={lista === null}>
            {lista === null ? <Esqueleto />
              : ordenada.length ? ordenada.map((c) => linha(c, c, false))
              : (
                <div className="cmts-empty">
                  <div className="cmts-empty-ico"><Icone n="chat" s={28} w={1.8} /></div>
                  <h3>{falhou ? 'Não foi possível carregar' : 'Ainda sem comentários'}</h3>
                  <p>{falhou ? 'Verifique a ligação e tente outra vez.' : 'Comece a conversa — seja o primeiro a comentar.'}</p>
                  {falhou ? <button type="button" className="btn btn-soft btn-sm" onClick={() => { setLista(null); ler(); }}>Tentar de novo</button>
                    : logado && <button type="button" className="btn btn-soft btn-sm" onClick={() => campo.current?.focus()}>Escrever comentário</button>}
                </div>
              )}
          </div>
          {logado ? (
            <div className="cmts-foot">
              <div className="cmts-quick"><span className="cmts-quick-label">Reagir</span><div className="cmts-quick-row">
                {REACTIONS.map((r) => <button key={r.value} type="button" className={`cmts-qr-btn${meu === r.value ? ' on' : ''}`} style={{ background: `${r.color}1F` }} title={r.label} aria-label={r.label} aria-pressed={meu === r.value} onClick={() => reagir(r.value)}><Glifo valor={r.value} tamanho={19} /></button>)}
              </div></div>
              {resp && <div className="cmts-replyto" style={{ display: 'flex' }}><span>A responder a <strong>{resp.nome}</strong></span><button type="button" aria-label="Cancelar resposta" onClick={() => setResp(null)}><Icone n="close" s={14} w={2.4} /></button></div>}
              <div className="cmts-input-bar">
                <ChatAvatar nome={user?.name} size={34} foto={user?.avatarUrl} />
                <div className="cmts-field">
                  <TextoComMencoes linha inputRef={campo} placeholder={resp ? `Responder a ${resp.nome}…` : 'Escreva um comentário…'} aria-label="Comentário" maxLength={500} enterKeyHint="send" autoComplete="off" disabled={busy} value={txt} onChange={escrever} onKeyDown={(e) => { if (e.key === 'Enter' && !e.nativeEvent.isComposing) { e.preventDefault(); enviar(); } }} />
                  <span className={`cmts-counter${txt.length >= 480 ? ' warn' : ''}`} aria-hidden="true">{txt.length >= 400 ? `${txt.length}/500` : ''}</span>
                </div>
                <button type="button" className={`cmts-send${txt.trim() ? ' ready' : ''}`} title="Enviar" aria-label="Enviar comentário" disabled={busy || !txt.trim()} onClick={enviar}>{busy ? <span className="spinner-inline" /> : <Icone n="send" s={19} w={2.2} />}</button>
              </div>
            </div>
          ) : <div className="cmts-foot cmts-foot--guest"><button type="button" className="btn btn-primary btn-block" onClick={entrar}>Iniciar sessão para comentar</button></div>}
        </div>
      </div>
    </div>, document.body);
}
