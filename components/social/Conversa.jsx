'use client';
import { respostasPara } from '@/lib/perguntas';
import { tocar } from '@/lib/sfx';
import Icone from '@/components/Icone';
import { SugerirResposta, RespostasRapidas } from './AssistenteChat';
import Mente from '@/lib/mente';
import { citar, lerOcultas, ocultarMensagem, separarCitacao } from '@/lib/chat-prefs';
import { haptico } from '@/lib/haptico';
import { avisar } from '@/lib/avisos';
import { useCallback, useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { request } from '@/lib/api';
import { useSession } from '@/lib/session';
import { useRequest } from '@/lib/useRequest';
import { emitirTempoReal, entrarSala, sairSala, useTempoReal } from '@/lib/realtime';
import { comprimir, validarImagem } from '@/lib/imagem';
import { cld } from '@/lib/format';
import { ChatAvatar, outroDe, Linkify, fmtHora, fmtMsgDate } from './chat-ui';
import { FolhaBloquear } from './Moderacao';
import { abrirMenuPagina, registarMenuPagina } from '@/lib/menu-pagina';
import { useRouter } from 'next/navigation';
import Camada from '@/components/ui/Camada';
import FolhaEnviar from './FolhaEnviar';
import FolhaConversa from './FolhaConversa';
import Visor from '@/components/ui/Visor';

// Estado da mensagem própria: a enviar → ✓ enviada → ✓✓ entregue → ✓✓ (azul) lida. Lê os campos que o backend enviar (readAt/isRead/status…).
const lida = (m) => !!(m.readAt || m.read === true || m.isRead === true || m.seen || /^(READ|SEEN)$/i.test(m.status || ''));
const entregue = (m) => !!(m.deliveredAt || m.delivered || /^DELIVERED$/i.test(m.status || ''));
function Visto({ m }) {
  const svg = <svg className="ico-inline" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><polyline points="20 6 9 17 4 12" /></svg>;
  if (m.pendente) return <span className="bubble-tick one" role="img" aria-label="A enviar">{svg}{svg}</span>;
  if (lida(m)) return <span className="bubble-tick read" role="img" aria-label="Lida">{svg}{svg}</span>;
  if (entregue(m)) return <span className="bubble-tick" role="img" aria-label="Entregue">{svg}{svg}</span>;
  return <span className="bubble-tick one" role="img" aria-label="Enviada">{svg}{svg}</span>;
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

function Corpo({ m, aoCitacao }) {
  const { citacao, corpo } = separarCitacao(m.text);
  return <>{citacao && <div className="msg-quote" role="button" tabIndex={0} onClick={() => aoCitacao(m, citacao)} onKeyDown={(e) => e.key === 'Enter' && aoCitacao(m, citacao)}><span className="mq-ic" aria-hidden="true">↪</span><span className="mq-tx">{citacao}</span></div>}{corpo && <span className="msg-body"><Linkify texto={corpo} /></span>}</>;
}

export default function Conversa({ id }) {
  const { user } = useSession();
  const [msgs, setMsgs] = useState(null);
  const [txt, setTxt] = useState('');
  const [erro, setErro] = useState('');
  const [escreve, setEscreve] = useState(false);
  const [online, setOnline] = useState(false);
  const [bloqueado, setBloqueado] = useState(false);
  const [foto, setFoto] = useState(null);
  const [detalhes, setDetalhes] = useState(false);
  const [resp, setResp] = useState(''), [enc, setEnc] = useState(null), [menuMsg, setMenuMsg] = useState(null), [ocultas, setOcultas] = useState(() => new Set());
  const toque = useRef(null), desliza = useRef(null);
  // Premir abre o menu; deslizar para a direita responde (como no vanilla).
  const gestosMsg = (m) => {
    const fim = (e) => {
      clearTimeout(toque.current); const a = desliza.current; desliza.current = null; if (!a) return;
      a.el.style.transition = 'transform .18s ease'; a.el.style.transform = ''; a.el.closest('.msg-row')?.classList.remove('msg-reply-hit');
      if (a.hit && m.text && e.type === 'touchend') setResp(citar(m.text));
    };
    return {
      onTouchStart: (e) => { clearTimeout(toque.current); const t = e.touches[0]; desliza.current = { x: t.clientX, y: t.clientY, el: e.currentTarget, modo: '', hit: false }; toque.current = setTimeout(() => { desliza.current = null; haptico('Medium'); setMenuMsg(m); }, 450); },
      onTouchMove: (e) => {
        const a = desliza.current; if (!a) return clearTimeout(toque.current);
        const dx = e.touches[0].clientX - a.x, dy = e.touches[0].clientY - a.y;
        if (!a.modo) { if (Math.abs(dx) < 10 && Math.abs(dy) < 10) return; clearTimeout(toque.current); a.modo = dx > 0 && dx > Math.abs(dy) * 1.3 ? 'lado' : 'scroll'; }
        if (a.modo !== 'lado' || !m.text) return;
        a.el.style.transition = 'none'; a.el.style.transform = `translateX(${Math.max(0, Math.min(dx, 64))}px)`;
        const hit = dx >= 40; if (hit && !a.hit) haptico(); a.hit = hit; a.el.closest('.msg-row')?.classList.toggle('msg-reply-hit', hit);
      },
      onTouchEnd: fim, onTouchCancel: fim,
    };
  };
  useEffect(() => { if (user?.id) setOcultas(lerOcultas(user.id, id)); }, [user?.id, id]);
  const caixa = useRef(null), area = useRef(null), primeira = useRef(true), [abaixo, setAbaixo] = useState(false), [novas, setNovas] = useState(0), [flash, setFlash] = useState(null);
  const tEscreve = useRef(null), ultimoTyping = useRef(0), pararTyping = useRef(null);

  const { dados: chats } = useRequest('/chat', { ttl: 15000, select: (d) => d?.chats || d?.conversations || (Array.isArray(d) ? d : []) });
  const outro = outroDe((chats || []).find((c) => c.id === id), user?.id);
  const outroId = outro?.id || (msgs || []).find((m) => m.senderId && m.senderId !== user?.id)?.senderId;

  // Acções do menu ⋮ para a conversa aberta (PageMenu.register do chat.html).
  const router = useRouter();
  const [aBloquear, setABloquear] = useState(false);
  const loja = outro?.bazar?.slug || outro?.bazar?.id;
  useEffect(() => registarMenuPagina(() => (outroId ? [
    { ico: 'image', label: 'Fotos, ligações e pesquisa', run: () => setDetalhes(true) },
    { ico: 'user', label: 'Ver perfil', run: () => router.push(`/pessoa/${outroId}`) },
    loja && { ico: 'store', label: 'Ver a loja', run: () => router.push(`/loja/${loja}`) },
    { ico: 'slash', label: 'Bloquear', danger: true, run: () => setABloquear(true) },
  ] : [])), [outroId, loja, router]);

  const ler = useCallback(async () => {
    try { const d = (await request('GET', `/chat/${encodeURIComponent(id)}/messages`, { params: { limit: 60 } }))?.data; setMsgs((d?.messages || (Array.isArray(d) ? d : [])).slice().sort((a, b) => new Date(a.createdAt) - new Date(b.createdAt))); setErro(''); }
    catch (e) { setErro(e?.message || 'Não foi possível carregar a conversa.'); setMsgs((m) => m || []); }
  }, [id]);

  const { ligado } = useTempoReal((ev) => {
    if (ev.chatId && ev.chatId !== id) return;
    if (ev.type === 'message' && ev.senderId && ev.senderId !== user?.id) tocar('msg');
    if (ev.type === 'message' || ev.type === 'read') ler();
    else if (ev.type === 'typing' && ev.userId !== user?.id) { clearTimeout(tEscreve.current); setEscreve(!!ev.on); if (ev.on) tEscreve.current = setTimeout(() => setEscreve(false), 5000); }
    else if (ev.type === 'presence' && ev.userId === outroId) setOnline(!!ev.online);
  });

  // Sala do chat (typing e leitura só chegam a quem entrou) e "lidas": avisa o remetente quando há mensagens dele por ler.
  useEffect(() => { entrarSala(id); return () => sairSala(id); }, [id]);
  useEffect(() => { if (ligado && (msgs || []).some((m) => m.senderId !== user?.id && !lida(m))) emitirTempoReal('messages:read', { chatId: id }); }, [ligado, msgs, id, user?.id]);
  useEffect(() => { ler(); const t = setInterval(() => { if (!document.hidden) ler(); }, ligado ? 20000 : 4000); return () => clearInterval(t); }, [ler, ligado]);
  useEffect(() => () => { clearTimeout(tEscreve.current); clearTimeout(pararTyping.current); }, []);
  // Scroll como o vanilla: abre no fim; mensagens novas só descem se já se estava perto do fim (senão, botão "Ir para a última" com contador).
  const perto = () => { const c = caixa.current; return !c || c.scrollHeight - c.scrollTop - c.clientHeight < 140; };
  const nMsgs = msgs?.length || 0, ultimoMeu = (msgs || [])[nMsgs - 1]?.senderId === user?.id;
  const antes = useRef(0);
  useEffect(() => {
    const c = caixa.current; if (!c || msgs === null) return;
    const cresceu = nMsgs - antes.current; antes.current = nMsgs;
    if (primeira.current || ultimoMeu || perto()) { primeira.current = false; c.scrollTop = c.scrollHeight; setNovas(0); }
    else if (cresceu > 0) setNovas((n) => n + cresceu);
  }, [nMsgs, ultimoMeu, msgs === null]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => { primeira.current = true; antes.current = 0; setNovas(0); setAbaixo(false); }, [id]);
  useEffect(() => { if (escreve && perto() && caixa.current) caixa.current.scrollTop = caixa.current.scrollHeight; }, [escreve]);
  function aoRolar() { const c = caixa.current; if (!c) return; const longe = c.scrollHeight - c.scrollTop - c.clientHeight > 200; setAbaixo(longe); if (!longe) setNovas(0); }
  const irAoFim = () => { setNovas(0); caixa.current?.scrollTo({ top: caixa.current.scrollHeight, behavior: 'smooth' }); };
  useEffect(() => { const t = area.current; if (t) { t.style.height = 'auto'; t.style.height = Math.min(t.scrollHeight, 120) + 'px'; } }, [txt]);
  // Toque numa citação: salta para a mensagem original (bzGoQuoted).
  function irParaCitada(m, q) {
    const norm = (x) => String(x || '').replace(/\s+/g, ' ').trim();
    const alvo = norm(q.replace(/…$/, '')), lista = (msgs || []).filter((x) => !ocultas.has(x.id)), i = lista.findIndex((x) => x.id === m.id);
    for (let k = i - 1; k >= 0; k--) {
      if (norm(separarCitacao(lista[k].text).corpo).startsWith(alvo)) {
        document.getElementById(`msg-${lista[k].id}`)?.scrollIntoView({ block: 'center', behavior: 'smooth' });
        setFlash(lista[k].id); setTimeout(() => setFlash(null), 1400); return;
      }
    }
    avisar('A mensagem original não está nesta conversa carregada.');
  }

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
    tocar('send');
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
    try { const fd = new FormData(); fd.append('image', await comprimir(f)); fd.append('clientMessageId', clientMessageId); await request('POST', `/chat/${encodeURIComponent(id)}/messages`, { body: fd }); await ler(); }
    catch (er) { setErro(er?.message || 'Foto não enviada.'); setMsgs((o) => o.filter((x) => x.id !== clientMessageId)); }
    URL.revokeObjectURL(pre);
  }

  const visiveis = (msgs || []).filter((m) => !ocultas.has(m.id));
  const ultima = visiveis[visiveis.length - 1];
  const sugestoes = ultima && ultima.senderId !== user?.id && !outro?.isBazarBot ? respostasPara(ultima.text || '') : [];
  const estado = { data: '', quem: null };
  const nome = outro?.name || 'Utilizador';
  return (
    <>
      <div className="chat-hd">
        <Link href="/conversas" className="btn-icon chat-mob-back" aria-label="Voltar"><Icone n="arrowLeft" s={20} w={2} /></Link>
        <div className="u-relative">
          <ChatAvatar nome={nome} size={40} foto={outro?.avatarUrl || outro?.photoUrl} />
          {online && <div className="ci-online" id="online-dot" role="img" aria-label="Online" />}
        </div>
        <div className="chat-hd-info">
          <div className="chat-hd-name">{outro?.name || (outroId ? 'Utilizador' : 'Conversa')}</div>
          <div className="chat-hd-status" id="hd-status">{online ? <span className="chat-hd-online">online</span> : ''}</div>
        </div>
        <button type="button" className="btn-icon" style={{ marginLeft: 'auto' }} onClick={abrirMenuPagina} aria-label="Mais opções"><svg width="20" height="20" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><circle cx="12" cy="5" r="1.9" /><circle cx="12" cy="12" r="1.9" /><circle cx="12" cy="19" r="1.9" /></svg></button>
      </div>
      {aBloquear && <FolhaBloquear userId={outroId} fechar={() => setABloquear(false)} feito={() => setBloqueado(true)} />}
      {erro && <p className="alert a-err chat-alert" role="alert">{erro}</p>}
      {bloqueado && <p className="alert a-err chat-alert" role="status">Utilizador bloqueado: já não pode trocar mensagens com ele.</p>}
      <div className="chat-msgs" id="chat-msgs" ref={caixa} onScroll={aoRolar} aria-live="polite">
        {msgs === null ? <div style={{ textAlign: 'center', padding: 30 }}><span className="spinner spinner-dark" role="status" aria-label="A carregar mensagens" /></div>
          : !visiveis.length ? <div className="chat-empty-pane" style={{ height: '100%' }}><div className="ico" style={{ fontSize: 36 }}><Icone n="chat" s={36} w={2} /></div><p>Ainda sem mensagens. Diga olá!</p></div>
          : visiveis.map((m) => {
            const meu = m.senderId === user?.id, lado = meu ? 'me' : 'them';
            const dia = fmtMsgDate(m.createdAt), consec = estado.quem === m.senderId && dia === estado.data, sep = dia !== estado.data;
            estado.data = dia; estado.quem = m.senderId;
            const av = !meu ? <div className="msg-av">{!consec && <ChatAvatar nome={m.sender?.name || nome} size={26} foto={m.sender?.avatarUrl || m.sender?.photoUrl || (m.senderId === outroId ? outro?.avatarUrl : null)} />}</div> : <div className="msg-av-spacer" />;
            return (
              <div key={m.id} style={{ display: 'contents' }}>
                {sep && <div className="msg-date-sep"><span>{dia}</span></div>}
                <div id={`msg-${m.id}`} className={`msg-row ${lado}${consec ? ' consec' : ''}${flash === m.id ? ' msg-flash' : ''}`} data-msg-id={m.id}>
                  {!meu && av}
                  <div className={`bubble ${lado}${m.pendente ? ' pend' : ''}`} onContextMenu={(e) => { e.preventDefault(); setMenuMsg(m); }} {...gestosMsg(m)}>
                    {m.imageUrl && <img loading="lazy" decoding="async" src={m.pendente ? m.imageUrl : cld(m.imageUrl, 600)} alt="Imagem enviada" onClick={() => setFoto(m.pendente ? m.imageUrl : cld(m.imageUrl, 1600))} style={{ cursor: 'zoom-in',  maxWidth: 220, borderRadius: 10, display: 'block', marginBottom: m.text ? 6 : 0 }} />}
                    <Corpo m={m} aoCitacao={irParaCitada} />
                    {!meu && <AvisoBurla texto={separarCitacao(m.text).corpo} />}
                    <div className="bubble-meta">
                      <span className="bubble-time">{fmtHora(m.createdAt)}</span>
                      {meu && <Visto m={m} />}
                      {!m.pendente && <button type="button" className="msg-more" aria-label="Opções da mensagem" onClick={() => setMenuMsg(m)}><Icone n="more" s={14} w={2.4} /></button>}
                    </div>
                  </div>
                  {meu && av}
                </div>
              </div>
            );
          })}
      </div>
      <button type="button" className={`chat-down${abaixo ? ' show' : ''}`} id="chat-down" onClick={irAoFim} aria-label="Ir para a última mensagem"><Icone n="chevronDown" s={20} w={2.2} /><span id="chat-down-n">{novas > 0 ? String(novas) : ''}</span></button>
      <div className={`typing-bubble${escreve ? ' show' : ''}`} id="typing-bubble" role="status" aria-label={escreve ? `${nome} está a escrever…` : undefined}>
        <div className="msg-av"><ChatAvatar nome={nome} size={26} foto={outro?.avatarUrl || outro?.photoUrl} /></div>
        <div className="typing-dots"><span /><span /><span /></div>
      </div>
      {resp && <div className="reply-bar" id="reply-bar" role="status"><span className="mq-ic" aria-hidden="true">↪</span><span className="mq-tx">{resp}</span><button type="button" className="btn-icon" aria-label="Cancelar resposta" onClick={() => setResp('')}><Icone n="close" s={16} w={2} /></button></div>}
      {detalhes && <FolhaConversa nome={outro?.name} msgs={(msgs || []).filter((m) => !ocultas.has(m.id))} fechar={() => setDetalhes(false)}
        verFoto={(u) => { setDetalhes(false); setFoto(u); }}
        irPara={(mid) => { setDetalhes(false); setTimeout(() => { document.getElementById(`msg-${mid}`)?.scrollIntoView({ block: 'center', behavior: 'smooth' }); setFlash(mid); setTimeout(() => setFlash(null), 1400); }, 350); }} />}
      {foto && <Visor imagens={[foto]} nome="Imagem enviada" fechar={() => setFoto(null)} />}
      {menuMsg && (() => { const t = separarCitacao(menuMsg.text).corpo; return (
        <Camada variante="sheet" titulo="Mensagem" fechar={() => setMenuMsg(null)}>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 9 }}>
            {t && <button type="button" className="btn btn-ghost btn-block" onClick={() => { setResp(citar(menuMsg.text)); setMenuMsg(null); }}>Responder</button>}
            {t && <button type="button" className="btn btn-ghost btn-block" onClick={async () => { try { await navigator.clipboard.writeText(t); avisar('Mensagem copiada.', 'ok'); } catch { avisar('Não foi possível copiar.', 'err'); } setMenuMsg(null); }}>Copiar mensagem</button>}
            {t && <button type="button" className="btn btn-ghost btn-block" onClick={() => { setEnc(t); setMenuMsg(null); }}>Encaminhar</button>}
            <button type="button" className="btn btn-ghost btn-block" onClick={() => { ocultarMensagem(user?.id, id, menuMsg.id); setOcultas(lerOcultas(user?.id, id)); setMenuMsg(null); avisar('Mensagem apagada só para si, neste telemóvel.', 'ok'); }}>Apagar para mim</button>
          </div></Camada>); })()}
      {enc !== null && <FolhaEnviar encaminhar texto={enc} excluir={id} fechar={() => setEnc(null)} />}
      {!bloqueado && !txt && sugestoes.length > 0 && (
        <div className="chat-sug" role="group" aria-label="Respostas sugeridas">{sugestoes.map((t) => <button key={t} type="button" className="btn btn-ghost btn-sm" onClick={() => { aoEscrever(t); area.current?.focus(); }}>{t}</button>)}</div>
      )}
      <form className="chat-inp-bar" onSubmit={enviar}>
        <label className="btn-icon" aria-label="Anexar imagem" title="Anexar imagem" style={{ cursor: 'pointer' }}><Icone n="camera" s={20} w={2} /><input type="file" id="chat-img-input" accept="image/jpeg,image/png,image/webp" onChange={enviarFoto} hidden disabled={bloqueado} /></label>
        {!outro?.isBazarBot && <SugerirResposta chatId={id} aoSugerir={aoEscrever} desactivado={bloqueado} />}
        {!outro?.isBazarBot && user?.isPremium && <RespostasRapidas aoUsar={aoEscrever} />}
        <textarea id="msg-inp" ref={area} rows={1} value={txt} onChange={(e) => aoEscrever(e.target.value)} onKeyDown={(e) => { if (e.key === 'Enter' && !e.shiftKey && !e.nativeEvent.isComposing) { e.preventDefault(); enviar(e); } }} placeholder={bloqueado ? 'Conversa bloqueada' : 'Escreva uma mensagem...'} aria-label="Mensagem" maxLength={2000} disabled={bloqueado} />
        <button className="send-btn" type="submit" aria-label="Enviar" disabled={!txt.trim() || bloqueado}><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M2.01 21L23 12 2.01 3 2 10l15 2-15 2z" /></svg></button>
      </form>
    </>
  );
}
