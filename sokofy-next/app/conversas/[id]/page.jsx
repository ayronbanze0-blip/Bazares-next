import '@/app/styles/vanilla/pages/conversas__id.css';
import RequireAuth from '@/components/auth/RequireAuth';
import Conversa from '@/components/social/Conversa';
export const metadata = { title: 'Conversa', robots: { index: false, follow: false } };
export default async function Page({ params }) {
  const { id } = await params;
  return <RequireAuth><div className="pg-chat pg-chat-thread"><div className="chat-root chat-thread-root"><section className="chat-pane mob-show" id="chat-pane"><Conversa id={id} /></section></div></div></RequireAuth>;
}
