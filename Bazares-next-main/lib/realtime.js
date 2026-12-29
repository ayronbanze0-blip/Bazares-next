'use client';
import { useEffect, useRef, useState } from 'react';
import { getAccess, refreshSession } from './api';
import { log } from './log';

// Tempo real por Socket.IO (o mesmo servidor do backend: src/sockets/chatSocket.js). Liga sozinho com a sessão aberta; se a ligação
// falhar, cada componente continua no polling que já tinha. URL: NEXT_PUBLIC_WS_URL ou, por omissão, o host da API (sem /api).
// Eventos do servidor traduzidos para { type, … }:
//   message:new → message · typing:start|stop → typing{on} · messages:read → read · presence:online|offline → presence{online}
//   notification → notification · chat:unread → unread
const URL_IO = (process.env.NEXT_PUBLIC_WS_URL || process.env.NEXT_PUBLIC_API_URL || 'https://bazare-s.onrender.com').replace(/\/(api)?\/?$/, '');
export const temTempoReal = typeof window !== 'undefined';

const TRADUZ = {
  'message:new': (m) => ({ type: 'message', chatId: m?.chatId, message: m }),
  'typing:start': (d) => ({ type: 'typing', chatId: d?.chatId, userId: d?.userId, on: true }),
  'typing:stop': (d) => ({ type: 'typing', chatId: d?.chatId, userId: d?.userId, on: false }),
  'messages:read': (d) => ({ type: 'read', chatId: d?.chatId, userId: d?.readBy }),
  'presence:online': (d) => ({ type: 'presence', userId: d?.userId, online: true }),
  'presence:offline': (d) => ({ type: 'presence', userId: d?.userId, online: false }),
  notification: (d) => ({ type: 'notification', notification: d }),
  'chat:unread': (d) => ({ type: 'unread', chatId: d?.chatId }),
  'app:command': (d) => ({ type: 'app:command', command: d }),
};

let socket = null, carregando = false, usos = 0, salas = new Set();
const extra = new Set(); // eventos que o manifesto (/app/bootstrap) manda ouvir; chegam como { type: 'app:event', nome, data }
const ligarExtra = (nome) => socket?.on(nome, (d) => avisar({ type: 'app:event', nome, data: d }));
export function ouvirEventos(nomes = []) { nomes.forEach((n) => { if (!n || extra.has(n)) return; extra.add(n); ligarExtra(n); }); }
const ouvintes = new Set();
const estado = { ligado: false };
const avisar = (ev) => ouvintes.forEach((f) => { try { f(ev); } catch (e) { log.warn('tempo_real.ouvinte', { erro: e }); } });

async function ligar() {
  if (!temTempoReal || socket || carregando || !getAccess()) return;
  carregando = true;
  try {
    const { io } = await import('socket.io-client');
    if (!usos) return; // o componente saiu enquanto o módulo carregava
    socket = io(URL_IO, { auth: (cb) => cb({ token: getAccess() }), transports: ['websocket', 'polling'], reconnectionDelayMax: 15000 });
    socket.on('connect', () => { estado.ligado = true; salas.forEach((c) => socket.emit('chat:join', { chatId: c })); avisar({ type: '_estado', ligado: true }); });
    socket.on('disconnect', () => { estado.ligado = false; avisar({ type: '_estado', ligado: false }); });
    // Token recusado (expirou): renova e volta a tentar. Falha de rede: o próprio socket.io tenta de novo.
    socket.on('connect_error', async (e) => { log.warn('tempo_real.erro', { mensagem: e?.message }); if (/Token/i.test(e?.message || '') && await refreshSession()) setTimeout(() => socket?.connect(), 500); });
    Object.entries(TRADUZ).forEach(([nome, f]) => socket.on(nome, (d) => avisar(f(d))));
    extra.forEach(ligarExtra);
  } catch (e) { log.warn('tempo_real.abrir', { erro: e }); } finally { carregando = false; }
}

function fechar() { try { socket?.disconnect(); } catch {} socket = null; estado.ligado = false; salas = new Set(); extra.clear(); }

export const emitirTempoReal = (evento, dados) => { if (socket?.connected) { socket.emit(evento, dados); return true; } return false; };
// Entra/sai da sala de uma conversa (o servidor só aceita participantes). Reentra sozinho depois de uma reconexão.
export const entrarSala = (chatId) => { salas.add(chatId); emitirTempoReal('chat:join', { chatId }); };
export const sairSala = (chatId) => { salas.delete(chatId); emitirTempoReal('chat:leave', { chatId }); };

// Subscreve eventos enquanto o componente existe. `ligado` diz se o socket está activo (para espaçar o polling).
export function useTempoReal(aoEvento) {
  const ref = useRef(aoEvento); ref.current = aoEvento;
  const [ligado, setLigado] = useState(estado.ligado);
  useEffect(() => {
    if (!temTempoReal) return;
    const f = (ev) => (ev.type === '_estado' ? setLigado(ev.ligado) : ref.current?.(ev));
    ouvintes.add(f); usos++; setLigado(estado.ligado); ligar();
    return () => { ouvintes.delete(f); usos--; if (!usos) fechar(); };
  }, []);
  return { ligado, temTempoReal };
}
