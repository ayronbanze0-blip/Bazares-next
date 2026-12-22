'use client';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import RequireAuth from '@/components/auth/RequireAuth';
import { useSession } from '@/lib/session';

const LINKS = [['/admin', 'Resumo'], ['/admin/utilizadores', 'Utilizadores'], ['/admin/produtos', 'Produtos'], ['/admin/encomendas', 'Encomendas'], ['/admin/denuncias', 'Denúncias'], ['/admin/disputas', 'Disputas'], ['/admin/carteiras', 'Carteiras'], ['/admin/financas', 'Finanças'], ['/admin/premium', 'Premium'], ['/admin/suporte', 'Suporte'], ['/admin/cupoes', 'Cupões'], ['/admin/banners', 'Banners'], ['/admin/funcionalidades', 'Funcionalidades'], ['/admin/difusao', 'Difusão'], ['/admin/monitorizacao', 'Monitorização'], ['/admin/relatorios', 'Relatórios'], ['/admin/api', 'API'], ['/admin/logs', 'Registos']];
function Corpo({ children }) {
  const { user } = useSession();
  const path = usePathname();
  if (user?.role !== 'ADMIN') return <div className="nx-empty"><h3>Sem permissão</h3><p>Esta área é só para administradores.</p></div>;
  return (
    <div className="nx-wrap">
      <nav className="nx-chips" aria-label="Administração">{LINKS.map(([h, l]) => <Link key={h} href={h} aria-current={path === h}>{l}</Link>)}</nav>
      {children}
    </div>
  );
}
export default function AdminShell({ children }) { return <RequireAuth><Corpo>{children}</Corpo></RequireAuth>; }
