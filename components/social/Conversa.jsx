'use client';
import Icone from '@/components/Icone';
import { SugerirResposta, RespostasRapidas } from './AssistenteChat';
import Mente from '@/lib/mente';
import { citar, lerOcultas, ocultarMensagem, separarCitacao } from '@/lib/chat-prefs';
import { avisar } from '@/lib/avisos';
import { useCallback, useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { request } from '@/lib/api';
import { useSession } from '@/lib/session';
import { useRequest } from '@/lib/useRequest';
import { emitirTempoReal, entrarSala, sairSala, useTempoReal } from '@/lib/realtime';
import { comprimir, validarImagem } from '@/lib/imagem';
import { cld, timeAgo } from '@/lib/format';
import { SkLista } from '@/components/Skeleton';
import AccoesUtilizador from './AccoesUtilizador';
import Camada from '@/components/ui/Camada';

// Estado da mensagem própria: a enviar → ✓ enviada → ✓✓ entregue → ✓✓ (azul) lida. Lê os campos que o backend enviar (readAt/isRead/status…).
const lida = (m) => !!(m.readAt || m.read === true || m.isRead === true || m.seen || /^(READ|SEEN)$/i.test(m.status || ''));
const entregue = (m) => !!(m.deliveredAt || m.delivered || /^DELIVERED$/i.test(m.status || ''));
function Visto({ m }) {
  if (m.pendente) return <span aria-label="A enviar">…</span>;
  if (lida(m)) return <span aria-label="Lida" style={{ color: '#7CE0FF' }}>✓✓</span>;
  if (entregue(m)) return <span aria-label="Entregue">✓✓</span>;
  return <span aria-label="Enviada">✓</span>;
}

// Chat: com Socket.IO ligado recebe mensagens, "a escrever…", leitura e presença em tempo real (polling só de segurança, 20 s);
// sem ligação continua no polling de 4 s. Envio por REST (com foto opcional) e clientMessageId evita duplicados.
// Aviso de burla (Mente.risco): só em mensagens RECEBIDAS; nunca bloqueia nada, só avisa.
function AvisoBurla({ texto }) {
  let r = null; try { r = Mente.risco.mensagem(texto || ''); } catch {}
  if (!r || r.nivel === 'ok') return null;
  const alto = r.nivel === 'alto';
  return <div role="note" style={{ marginTop: 6, padding: '7px 9px', borderRadius: 10, background: alto ? 'var(--red-bg)' : 'var(--amb-bg)', color: alto ? 'var(--red)' : 'var(--amb)', fontSize: 12, lineHeight: 1.35, fontWeight: 600 }}>⚠ {r.motivos?.[0] || 'Cuidado com esta mensagem.'} {r.dica}</div>;
}

function Corpo({ m }) {
  const { citacao, corpo } = separarCitacao(m.text);
  return <>{citacao && <div style={{ display: 'flex', gap: 6, margin: '0 0 6px', padding: '6px 8px', borderRadius: 8, background: 'rgba(0,0,0,.07)', fontSize: 12, opacity: 0.9 }}><span aria-hidden="true">↪</span><span style={{ overflowWrap: 'anywhere' }}>{citacao}</span></div>}{corpo}</>;
}

export default function Conversa({ id }) {
  const { user } = useSession();
  const [msgs, setMsgs] = useState(null);
  const [txt, setTxt] = useState('');
  const [erro, setErro] = useState('');
  const [escreve, setEscreve] = useState(false);
  const [online, setOnline] = useState(false);
  const [bloqueado, setBloqueado] = useState(false);
  const [resp, setResp] = useState(''), [enc, setEnc] = useState(null), [menuMsg, setMenuMsg] = useState(null), [ocultas, setOcultas] = useState(() => new Set());
  const toque = useRef(null);
  useEffect(() => { if (user?.id) setOcultas(lerOcultas(user.id, id)); }, [user?.id, id]);
  const fim = useRef(null), tEscreve = useRef(null), ultimoTyping = useRef(0), pararTyping = useRef(null);

  const { dados: chats } = useRequest('/chat', { ttl: 15000, select: (d) => d?.chats || d?.conversations || (Array.isArray(d) ? d : []) });
  const outro = (chats || []).map((c) => c.id === id && (c.other || c.user || c.participant)).find(Boolean) || null;
  const outroId = outro?.id || (msgs || []).find((m) => m.senderId && m.senderId !== user?.id)?.senderId;

  const ler = useCallback(async () => {
    try { const d = (await request('GET', `/chat/${encodeURIComponent(id)}/messages`, { params: { limit: 60 } }))?.data; setMsgs((d?.messages || (Array.isArray(d) ? d : [])).slice().sort((a, b) => new Date(a.createdAt) - new Date(b.createdAt))); setErro(''); }
    catch (e) { setErro(e?.message || 'Não foi possível carregar a conversa.'); setMsgs((m) => m || []); }
  }, [id]);

  const { ligado } = useTempoReal((ev) => {
    if (ev.chatId && ev.chatId !== id) return;
    if (ev.type === 'message' || ev.type === 'read') ler();
    else if (ev.type === 'typing' && ev.userId !== user?.id) { clearTimeout(tEscreve.current); setEscreve(!!ev.on); if (ev.on) tEscreve.current = setTimeout(() => setEscreve(false), 5000); }
    else if (ev.type === 'presence' && ev.userId === outroId) setOnline(!!ev.online);
  });

  // Sala do chat (typing e leitura só chegam a quem entrou) e "lidas": avisa o remetente quando há mensagens dele por ler.
  useEffect(() => { entrarSala(id); return () => sairSala(id); }, [id]);
  useEffect(() => { if (ligado && (msgs || []).some((m) => m.senderId !== user?.id && !lida(m))) emitirTempoReal('messages:read', { chatId: id }); }, [ligado, msgs, id, user?.id]);
  useEffect(() => { ler(); const t = setInterval(() => { if (!document.hidden) ler(); }, ligado ? 20000 : 4000); return () => clearInterval(t); }, [ler, ligado]);
  useEffect(() => () => { clearTimeout(tEscreve.current); clearTimeout(pararTyping.current); }, []);
  useEffect(() => { fim.current?.scrollIntoView({ block: 'end' }); }, [msgs?.length, escreve]);

  // Presença (online) por polling de 30 s; com WebSocket os eventos 'presence' actualizam logo.
  useEffect(() => {
    if (!outroId) return;
    let vivo = true;
    const p = () => request('GET', '/users/presence', { params: { ids: outroId } }).then((r) => vivo && setOnline(!!r?.data?.online?.[outroId])).catch(() => {});
    p(); const t = setInterval(() => { if (!document.hidden) p(); }, 30000);
    return () => { vivo = false; clearInterval(t); };
  }, [outroId]);

  // "A escrever…": por Socket.IO (typing:start/stop). No máximo 1 aviso a cada 2,5 s; "parou" após 4 s de pausa.
  function aoEscrever(v) {
    setTxt(v);
    if (!ligado) return;
    const agora = Date.now();
    if (v && agora - ultimoTyping.current > 2500) { ultimoTyping.current = agora; emitirTempoReal('typing:start', { chatId: id }); }
    clearTimeout(pararTyping.current); pararTyping.current = setTimeout(() => { ultimoTyping.current = 0; emitirTempoReal('typing:stop', { chatId: id }); }, 4000);
  }

  async function enviar(e) {
    e.preventDefault();
    const escrito = txt.trim(); if (!escrito || bloqueado) return;
    const text = resp ? `↪ ${resp}\n${escrito}` : escrito; setResp('');
    const clientMessageId = (crypto.randomUUID?.() || String(Date.now()) + Math.random());
    setTxt(''); ultimoTyping.current = 0; ligado && emitirTempoReal('typing:stop', { chatId: id });
    setMsgs((m) => [...(m || []), { id: clientMessageId, text, senderId: user?.id, createdAt: new Date().toISOString(), pendente: true }]);
    try { await request('POST', `/chat/${encodeURIComponent(id)}/messages`, { body: { text, clientMessageId } }); await ler(); }
    catch (er) { setErro(er?.message || 'Mensagem não enviada.'); setMsgs((m) => m.filter((x) => x.id !== clientMessageId)); setTxt(text); }
  }

  // Foto: multipart no campo "image" (o backend aceita 1 imagem por mensagem, com texto opcional).
  async function enviarFoto(e) {
    const f = e.target.files?.[0]; e.target.value = '';
    if (!f || bloqueado) return;
    const m = await validarImagem(f, 10); if (m) return setErro(m);
    const clientMessageId = (crypto.randomUUID?.() || String(Date.now()) + Math.random());
    const pre = URL.createObjectURL(f);
    setErro(''); setMsgs((o) => [...(o || []), { id: clientMessageId, text: '', imageUrl: pre, senderId: user?.id, createdAt: new Date().toISOString(), pendente: true }]);
    try { const fd = new FormData(); fd.append('image', await comprimir(f, 1600)); fd.append('clientMessageId', clientMessageId); await request('POST', `/chat/${encodeURIComponent(id)}/messages`, { body: fd }); await ler(); }
    catch (er) { setErro(er?.message || 'Foto não enviada.'); setMsgs((o) => o.filter((x) => x.id !== clientMessageId)); }
    URL.revokeObjectURL(pre);
  }

  return (
    <div style={{ display: 'flex', flexDirection: 'column', minHeight: '70dvh' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
        <Link href="/conversas">‹ Conversas</Link>
        <span style={{ fontWeight: 700 }}>{outro?.name && <>{outro.name} </>}{outroId && <span className={`nx-ponto${online ? ' on' : ''}`} role="img" aria-label={online ? 'Online' : 'Offline'} />}{outroId && <span className="u-caption"> {online ? 'online' : ''}</span>}</span>
        {outroId && <AccoesUtilizador userId={outroId} aoBloquear={() => setBloqueado(true)} />}
      </div>
      {erro && <p className="alert a-err" role="alert">{erro}</p>}
      {bloqueado && <p className="alert a-err" role="status">Utilizador bloqueado: já não pode trocar mensagens com ele.</p>}
      <div style={{ flex: 1, display: 'grid', gap: 6, alignContent: 'start', marginTop: 8 }} aria-live="polite">
        {msgs === null ? <SkLista n={4} /> : msgs.filter((m) => !ocultas.has(m.id)).map((m) => {
          const meu = m.senderId === user?.id;
          return <div key={m.id} onContextMenu={(e) => { e.preventDefault(); setMenuMsg(m); }} onTouchStart={() => { clearTimeout(toque.current); toque.current = setTimeout(() => setMenuMsg(m), 450); }} onTouchEnd={() => clearTimeout(toque.current)} onTouchMove={() => clearTimeout(toque.current)} style={{ justifySelf: meu ? 'end' : 'start', maxWidth: '82%', padding: '8px 12px', borderRadius: 14, background: meu ? 'var(--b-500,#00B4FF)' : 'var(--surf)', color: meu ? '#fff' : 'inherit', border: meu ? 0 : '1px solid var(--brd)', opacity: m.pendente ? 0.6 : 1, overflowWrap: 'anywhere', whiteSpace: 'pre-wrap' }}>{m.imageUrl && <img loading="lazy" decoding="async" src={m.pendente ? m.imageUrl : cld(m.imageUrl, 600)} alt="Foto enviada" style={{ maxWidth: '100%', borderRadius: 10, display: 'block' }} />}<Corpo m={m} />{!meu && <AvisoBurla texto={separarCitacao(m.text).corpo} />}<div style={{ fontSize: 10, opacity: 0.8 }}>{timeAgo(m.createdAt)} {meu && <Visto m={m} />} {!m.pendente && <button type="button" aria-label="Opções da mensagem" onClick={() => setMenuMsg(m)} style={{ background: 'none', border: 0, color: 'inherit', opacity: 0.7, cursor: 'pointer', padding: '0 2px', font: 'inherit' }}>⋯</button>}</div></div>;
        })}
        {escreve && <div className="u-caption" role="status">{outro?.name || 'O outro utilizador'} está a escrever…</div>}
        <div ref={fim} />
      </div>
      {resp && <div role="status" style={{ display: 'flex', gap: 8, alignItems: 'center', padding: '6px 10px', borderLeft: '3px solid var(--b-500)', background: 'var(--surf2, #f3f4f6)', borderRadius: 8, fontSize: 12 }}><span style={{ flex: 1, minWidth: 0, overflowWrap: 'anywhere' }}>↪ {resp}</span><button type="button" aria-label="Cancelar resposta" onClick={() => setResp('')} style={{ background: 'none', border: 0, cursor: 'pointer', fontSize: 16 }}>×</button></div>}
      {menuMsg && (() => { const t = separarCitacao(menuMsg.text).corpo; return (
        <Camada variante="sheet" titulo="Mensagem" fechar={() => setMenuMsg(null)}>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 9 }}>
            {t && <button type="button" className="btn btn-ghost btn-block" onClick={() => { setResp(citar(menuMsg.text)); setMenuMsg(null); }}>Responder</button>}
            {t && <button type="button" className="btn btn-ghost btn-block" onClick={async () => { try { await navigator.clipboard.writeText(t); avisar('Mensagem copiada.', 'ok'); } catch { avisar('Não foi possível copiar.', 'err'); } setMenuMsg(null); }}>Copiar mensagem</button>}
            {t && <button type="button" className="btn btn-ghost btn-block" onClick={() => { setEnc(t); setMenuMsg(null); }}>Encaminhar</button>}
            <button type="button" className="btn btn-ghost btn-block" onClick={() => { ocultarMensagem(user?.id, id, menuMsg.id); setOcultas(lerOcultas(user?.id, id)); setMenuMsg(null); avisar('Mensagem apagada só para si, neste telemóvel.', 'ok'); }}>Apagar para mim</button>
          </div></Camada>); })()}
      {enc !== null && (
        <Camada variante="sheet" titulo="Encaminhar para…" fechar={() => setEnc(null)}>
          <p className="u-caption" style={{ overflowWrap: 'anywhere' }}>{enc.length > 120 ? enc.slice(0, 120) + '…' : enc}</p>
          <div style={{ display: 'grid', gap: 8, maxHeight: 320, overflow: 'auto' }}>
            {(chats || []).filter((c) => c.id !== id).map((c) => { const o = c.other || c.user || c.participant || {}; return <button key={c.id} type="button" className="btn btn-ghost btn-block" style={{ justifyContent: 'flex-start' }} onClick={async () => { const texto = enc; setEnc(null); try { await request('POST', `/chat/${encodeURIComponent(c.id)}/messages`, { body: { text: texto, clientMessageId: crypto.randomUUID?.() || String(Date.now()) + Math.random() } }); avisar(`Mensagem encaminhada para ${o.name || 'a conversa'}.`, 'ok'); } catch (er) { avisar(er?.message || 'Não foi possível encaminhar.', 'err'); } }}>{o.name || c.title || 'Conversa'}</button>; })}
            {!(chats || []).some((c) => c.id !== id) && <p className="u-caption">Ainda não tem outras conversas.</p>}
          </div></Camada>
      )}
      <form onSubmit={enviar} style={{ display: 'flex', gap: 8, position: 'sticky', bottom: 0, padding: '8px 0', background: 'var(--bg, #fff)' }}>
        <label className="btn btn-outline" aria-label="Enviar foto" style={{ cursor: 'pointer', flex: 'none' }}><Icone n="camera" s={18} w={2} /><input type="file" accept="image/jpeg,image/png,image/webp" onChange={enviarFoto} hidden disabled={bloqueado} /></label>
        {!outro?.isBazarBot && <SugerirResposta chatId={id} aoSugerir={aoEscrever} desactivado={bloqueado} />}
        {!outro?.isBazarBot && user?.isPremium && <RespostasRapidas aoUsar={aoEscrever} />}
        <input className="input" value={txt} onChange={(e) => aoEscrever(e.target.value)} placeholder={bloqueado ? 'Conversa bloqueada' : 'Escreva uma mensagem'} aria-label="Mensagem" maxLength={2000} disabled={bloqueado} style={{ flex: 1, minWidth: 0 }} />
        <button className="btn btn-primary" type="submit" disabled={!txt.trim() || bloqueado}>Enviar</button>
      </form>
    </div>
  );
}
