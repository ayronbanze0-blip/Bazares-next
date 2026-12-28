import RequireAuth from '@/components/auth/RequireAuth';
import Eventos from '@/components/Eventos';
import '../escrow.css';
export const metadata = { title: 'Sokofy Events' };
export default function Page() { return <RequireAuth><Eventos /></RequireAuth>; }
