'use client';
import { useEffect, useState } from 'react';
import { request } from '@/lib/api';
import { cld } from '@/lib/format';
import Icone from '@/components/Icone';
import { ChatAvatar } from '@/components/social/chat-ui';

// bzNotifLeadHtml do vanilla (js/app.js): foto da pessoa ou do produto quando há; senão o ícone do tipo, colorido.
const url = (v) => (typeof v === 'string' ? v : v?.url || v?.imageUrl || '') || '';
const produtoImg = (p) => url(p?.images?.[0]) || url(p?.imageUrl) || url(p?.image);
const TIPOS = [
  [['seguir', 'segue', 'follow', 'seguidor'], 'follow', 'userPlus', 'pessoa'], [['amizade', 'amigo', 'friend'], 'friend', 'users', 'pessoa'],
  [['mensagem', 'message', 'chat'], 'chat', 'chat', 'pessoa'], [['comentou', 'comentário', 'comentario', 'comment', 'respondeu'], 'comment', 'chat', 'pessoa'],
  [['gostou', 'reagiu', 'like', 'reaç', 'reac'], 'like', 'heart', 'pessoa'], [['mencion'], 'mention', 'at', 'pessoa'],
  [['encomenda', 'pedido', 'order', 'compra', 'entrega'], 'order', 'box', 'produto'], [['pagamento', 'levantamento', 'depósito', 'deposito', 'carteira', 'wallet', 'taxa', 'comiss'], 'pay', 'wallet'],
  [['avalia', 'review', 'estrela'], 'review', 'star', 'produto'], [['produto', 'stock', 'preço', 'preco', 'promo', 'oferta', 'destaque'], 'product', 'box', 'produto'],
  [['verific', 'conta', 'segurança', 'seguranca', 'palavra-passe'], 'account', 'shield'],
];
const TAM = 48;

export default function NotifLead({ n }) {
  const d = n.data || n.meta || n.payload || {};
  const s = `${n.type || ''} ${n.title || ''} ${n.message || ''}`.toLowerCase();
  const [, k, ico, alvo] = TIPOS.find(([palavras]) => palavras.some((p) => s.includes(p))) || [[], 'info', 'bell'];
  const a = n.actor || n.sender || n.fromUser || n.from || n.user || d.actor || d.sender || d.fromUser || d.user || null;
  const foto = a?.avatarUrl || a?.photoUrl || url(n.actorAvatarUrl || n.actorAvatar || n.senderAvatar || d.actorAvatarUrl || d.avatarUrl);
  const nome = a?.name || a?.username || n.actorName || n.senderName || d.actorName || d.name || String(n.message || n.title || '').match(/^([^\s,:.]+(?:\s[^\s,:.]+)?)\s+(?:começou|comecou|comentou|gostou|reagiu|enviou|pediu|aceitou|mencionou|respondeu|partilhou|segue|te\s)/i)?.[1] || '';
  const link = String(n.link || d.link || ''), idNoLink = link.match(/[?&]id=([^&#]+)/)?.[1] || '';
  const uid = a?.id || n.actorId || n.senderId || n.fromUserId || d.actorId || d.userId || (/pessoa/i.test(link) ? idNoLink : '');
  const pid = n.productId || d.productId || n.product?.id || (/product/i.test(link) ? idNoLink : '');
  const pimg = produtoImg(n.product) || url(n.productImage || n.productImageUrl || n.imageUrl || n.image || d.productImage || d.productImageUrl || d.imageUrl || d.image) || produtoImg(d.product);

  // Fotos que o servidor não mandou (bzNotifHydrate).
  const [extra, setExtra] = useState('');
  const pessoa = alvo === 'pessoa';
  const pedir = pessoa ? !foto && uid : !pimg && pid;
  useEffect(() => {
    if (!pedir) return undefined;
    let vivo = true;
    request('GET', pessoa ? `/users/${encodeURIComponent(uid)}/view` : `/products/${encodeURIComponent(pid)}`)
      .then((r) => { const x = r?.data || {}; if (vivo) setExtra(pessoa ? (x.user || x).avatarUrl || '' : produtoImg(x.product || x)); }).catch(() => {});
    return () => { vivo = false; };
  }, [pedir, pessoa, uid, pid]);

  const eFoto = pessoa ? foto || extra : pimg || extra;
  const caixa = { width: TAM, height: TAM, borderRadius: pessoa ? '50%' : Math.round(TAM * 0.24) };
  let principal, tipo = false;
  if (eFoto) principal = <span className="bz-th" style={caixa}><img src={cld(eFoto, TAM * 2)} alt="" loading="lazy" decoding="async" /></span>;
  else if (pessoa && (nome || uid)) principal = <ChatAvatar nome={nome || '?'} size={TAM} />;
  else if (!pessoa && pid) principal = <span className="bz-th bz-th--ph" style={caixa}><Icone n="box" s={Math.round(TAM * 0.46)} w={1.8} /></span>;
  else { tipo = true; principal = <span className={`bz-th bz-th--kind bz-k-${k}`} style={{ width: TAM, height: TAM, borderRadius: '50%' }}><Icone n={ico} s={Math.round(TAM * 0.44)} w={2} /></span>; }

  return (
    <span className="nl" style={{ width: TAM, height: TAM }}>
      {principal}
      {k !== 'info' && !tipo ? <span className={`nl-badge bz-k-${k}`}><Icone n={ico} s={11} w={2.4} /></span> : null}
    </span>
  );
}
