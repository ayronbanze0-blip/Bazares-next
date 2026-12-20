'use client';
import Link from 'next/link';
import { useSession } from '@/lib/session';
import Mente from '@/lib/mente';
import { rotaDe } from '@/lib/mente-rotas';

// Cartão "Loja X% completa" (só o dono da loja o vê): a Mente diz o que falta e o próximo passo.
export default function CompletudeLoja({ bazar }) {
  const { user } = useSession();
  const dono = !!user?.id && (user.id === bazar?.sellerId || user.id === bazar?.seller?.id);
  if (!dono) return null;
  let c; try { c = Mente.completude.calcular('loja', bazar); } catch { return null; }
  if (!c || c.pct >= 100) return null;
  const n = c.proximo, href = n ? rotaDe({ pagina: n.pagina || 'my-bazar.html' }) || '/meu-bazar' : null;
  return (
    <div className="card" style={{ marginBottom: 12, padding: '12px 14px' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 10 }}><b style={{ fontSize: 14 }}>Loja {c.pct}% completa</b>{n && <Link href={href} className="btn btn-primary btn-xs">{n.rotulo}</Link>}</div>
      <div style={{ height: 6, borderRadius: 6, background: 'var(--n-100)', margin: '8px 0' }}><div style={{ height: '100%', width: `${c.pct}%`, borderRadius: 6, background: 'var(--b-500)' }} /></div>
      <div className="u-caption">{(n && n.dica) || c.razao}</div>
    </div>
  );
}
