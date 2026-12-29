import RequireAuth from '@/components/auth/RequireAuth';
import SokoVerification from '@/components/ecossistema/SokoVerification';
export const metadata = { title: 'Soko Verification' };
export default function Page() { return <RequireAuth><SokoVerification /></RequireAuth>; }
