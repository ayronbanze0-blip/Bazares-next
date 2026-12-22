import '@/app/styles/vanilla/pages/perfil.css';

import { Suspense } from 'react';
import RequireAuth from '@/components/auth/RequireAuth';
import PerfilView from '@/components/auth/PerfilView';
export const metadata = { title: 'Perfil', robots: { index: false, follow: true } };
// Perfil = profile.html do www (ronda 208c). Exige sessão.
export default function Page() { return <RequireAuth><Suspense fallback={null}><PerfilView /></Suspense></RequireAuth>; }
