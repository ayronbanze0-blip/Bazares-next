'use client';
import { useEffect, useState } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import RequireAuth from '@/components/auth/RequireAuth';
import { useSession } from '@/lib/session';

export const AREAS = [
  ['Operações', [['utilizadores', 'Utilizadores'], ['produtos', 'Produtos'], ['encomendas', 'Encomendas'], ['denuncias', 'Denúncias'], ['disputas', 'Disputas'], ['suporte', 'Suporte']]],
  ['Dinheiro', [['carteiras', 'Carteiras'], ['financas', 'Finanças'], ['premium', 'Premium'], ['precos', 'Preços'], ['cupoes', 'Cupões']]],
  ['Crescimento', [['banners', 'Banners'], ['difusao', 'Difusão'], ['relatorios', 'Relatórios']]],
  ['Sistema', [['funcionalidades', 'Funcionalidades'], ['monitorizacao', 'Monitorização'], ['assistente', 'Assistente'], ['api', 'API'], ['logs', 'Registos']]]
];

function Corpo({ children }) {
  const { user } = useSession();
  const path = usePathname();
  const [menu, setMenu] = useState(false);
  useEffect(() => { setMenu(false); }, [path]);
  useEffect(() => {
    const tecla = (e) => { if (e.key === 'Escape') setMenu(false); };
    window.addEventListener('keydown', tecla);
    return () => window.removeEventListener('keydown', tecla);
  }, []);
  if (user?.role !== 'ADMIN') return <div className="empty"><h3>Sem permissão</h3><p>Esta área é só para administradores.</p></div>;
  const todos = AREAS.flatMap((a) => a[1]);
  const titulo = todos.find(([s]) => path === `/admin/${s}`)?.[1] || 'Centro de controlo';
  const item = (href, l) => <Link key={href} href={href} aria-current={path === href ? 'page' : undefined} onClick={() => setMenu(false)}>{l}</Link>;
  return (
    <div className="adm-app">
      <header className="adm-bar">
        <button type="button" onClick={() => setMenu(true)} aria-label="Abrir menu" aria-expanded={menu}>☰</button>
        <div><small>SOKOFY · CONSOLA</small><h1>{titulo}</h1></div>
        <Link href="/">Sair</Link>
      </header>
      {menu && <>
        <div className="adm-veu" onClick={() => setMenu(false)} />
        <aside className="adm-gaveta" aria-label="Menu de gestão">
          <button type="button" onClick={() => setMenu(false)}>Fechar ✕</button>
          {item('/admin', 'Centro de controlo')}
          {AREAS.map(([a, l]) => <div key={a}><small>{a}</small>{l.map(([s, t]) => item(`/admin/${s}`, t))}</div>)}
        </aside>
      </>}
      <div className="adm-corpo">{children}</div>
      <nav className="adm-doca" aria-label="Atalhos">
        {item('/admin', 'Centro')}{item('/admin/utilizadores', 'Contas')}{item('/admin/carteiras', 'Dinheiro')}{item('/admin/denuncias', 'Moderação')}
        <button type="button" onClick={() => setMenu(true)}>Tudo</button>
      </nav>
    </div>
  );
}
export default function AdminShell({ children }) { return <RequireAuth><Corpo>{children}</Corpo></RequireAuth>; }
