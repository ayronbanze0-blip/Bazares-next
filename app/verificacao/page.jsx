import RequireAuth from '@/components/auth/RequireAuth';
import Verificacao from '@/components/Verificacao';
export const metadata = { title: 'Verificação de conta' };
export default function Page() { return <RequireAuth><Verificacao /></RequireAuth>; }
