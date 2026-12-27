import { cld } from '@/lib/format';

// Peças do chat.html do vanilla: avatar(), fmtChatTime(), fmtMsgDate(), fmtTime(), bzLinkify().
const AV_COLORS = ['#0069B0', '#6D28D9', '#1D4ED8', '#E11D48', '#C2410C', '#0E7490', '#004E86', '#4C1D95'];

// O backend devolve userAId/userA/userB; o outro lado é o que não sou eu (igual ao chat.html).
export const outroDe = (c, meuId) => c?.other || c?.user || c?.participant || (c?.userAId && meuId ? (c.userAId === meuId ? c.userB : c.userA) : null) || null;

export function ChatAvatar({ nome = '?', size = 42, foto = null }) {
  if (foto) return <img loading="lazy" decoding="async" src={cld(foto, size * 2)} alt={nome || ''} className="avatar" style={{ width: size, height: size, borderRadius: '50%', objectFit: 'cover' }} />;
  const seguro = (nome || '?').replace(/[^\p{L}\p{N} ]/gu, '');
  const ini = (seguro || '?').split(' ').filter(Boolean).slice(0, 2).map((w) => w[0]).join('').toUpperCase() || '?';
  let h = 0;
  for (let i = 0; i < (nome || '').length; i++) h = (h + nome.charCodeAt(i) * (i + 1)) % 997;
  return <div className="avatar" style={{ width: size, height: size, background: AV_COLORS[h % AV_COLORS.length], fontSize: Math.round(size * 0.38) }}>{ini}</div>;
}

export const fmtHora = (d) => (d ? new Date(d).toLocaleTimeString('pt-MZ', { hour: '2-digit', minute: '2-digit' }) : '');

export function fmtChatTime(d) {
  if (!d) return '';
  const dt = new Date(d), now = new Date(), diff = now - dt;
  if (diff < 60000) return 'agora';
  if (diff < 3600000) return Math.floor(diff / 60000) + ' min';
  if (dt.toDateString() === now.toDateString()) return fmtHora(d);
  if (diff < 86400000 * 7) return dt.toLocaleDateString('pt-MZ', { weekday: 'short' });
  return dt.toLocaleDateString('pt-MZ', { day: '2-digit', month: '2-digit' });
}

export function fmtMsgDate(d) {
  if (!d) return '';
  const dt = new Date(d), now = new Date();
  if (dt.toDateString() === now.toDateString()) return 'Hoje';
  const ontem = new Date(now); ontem.setDate(now.getDate() - 1);
  if (dt.toDateString() === ontem.toDateString()) return 'Ontem';
  return dt.toLocaleDateString('pt-MZ', { day: '2-digit', month: 'long', year: 'numeric' });
}

// Texto com ligações clicáveis (bzLinkify): React escapa o texto, por isso só se parte nos URLs.
const URL_RE = /(https?:\/\/[^\s<]+[^\s<.,;:!?)\]])/g;
export function Linkify({ texto }) {
  const partes = String(texto || '').split(URL_RE);
  return partes.map((p, i) => (i % 2 ? <a key={i} className="msg-link" href={p} target="_blank" rel="noopener noreferrer">{p.replace(/^https?:\/\//, '')}</a> : p));
}
