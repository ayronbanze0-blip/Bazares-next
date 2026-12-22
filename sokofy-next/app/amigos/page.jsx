import '@/app/styles/vanilla/pages/amigos.css';

import RequireAuth from '@/components/auth/RequireAuth';
import Amigos from '@/components/social/Amigos';
export const metadata = { title: 'Amigos', robots: { index: false, follow: false } };
// Amigos = amigos.html do www (ronda 208c). Exige sessão.
export default function Page() { return <RequireAuth><Amigos /></RequireAuth>; }
