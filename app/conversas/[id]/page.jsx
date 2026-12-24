import Conversa from '@/components/social/Conversa';
export const metadata = { title: 'Conversa', robots: { index: false, follow: false } };
export default async function Page({ params }) { const { id } = await params; return <Conversa id={id} />; }
