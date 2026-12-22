import '@/app/styles/vanilla/pages/menu.css';

import MenuLista from '@/components/menu/MenuLista';
import RequireAuth from '@/components/auth/RequireAuth';
export const metadata = { title: 'Menu', robots: { index: false, follow: true } };
// Menu = menu.html do www (ronda 208c). Exige sessão, como o original (data-require-auth).
export default function Page() { return <RequireAuth><MenuLista /></RequireAuth>; }
