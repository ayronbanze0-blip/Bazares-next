import AbrirConversa from '@/components/social/AbrirConversa';
export const metadata = { title: 'Conversa', robots: { index: false, follow: false } };
export default async function Page({ params }) { const { userId } = await params; return <AbrirConversa userId={userId} />; }
