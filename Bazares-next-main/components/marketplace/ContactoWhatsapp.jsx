'use client';
import { request } from '@/lib/api';
import { useSession } from '@/lib/session';
import Icone from '@/components/Icone';

// Contacto directo por WhatsApp: só lojas Premium com telefone, e nunca para o próprio dono.
// O clique é registado para a estatística de contactos (fire-and-forget: nunca atrasa a abertura do WhatsApp).
export const numeroWhatsapp = (tel) => { const d = String(tel || '').replace(/\D/g, '').slice(-9); return d.length === 9 ? d : ''; };

export default function ContactoWhatsapp({ bazarId, telefone, donoId, premium }) {
  const { user } = useSession();
  const n = numeroWhatsapp(telefone);
  if (!premium || !n || (user?.id && donoId && user.id === donoId)) return null;
  return (
    <a className="btn btn-outline" href={`https://wa.me/258${n}`} target="_blank" rel="noopener noreferrer"
      onClick={() => { request('POST', `/bazars/${encodeURIComponent(bazarId)}/whatsapp-click`, { body: {} }).catch(() => {}); }}>
      <Icone n="chat" s={14} w={1.8} /> WhatsApp
    </a>
  );
}
