import '@/app/styles/vanilla/pages/conversas.css';
import RequireAuth from '@/components/auth/RequireAuth';
import Conversas from '@/components/social/Conversas';
export const metadata = { title: 'Mensagens', robots: { index: false, follow: false } };
export default function Page() {
  return <RequireAuth><div className="pg-chat"><div className="chat-root" id="chat-root"><aside className="chat-sidebar mob-show" id="chat-sidebar"><div className="chat-sidebar-hd"><h3>Conversas</h3><span className="u-caption">Mensagens</span></div><Conversas /></aside><section className="chat-pane" id="chat-pane"><div className="chat-empty-pane"><div className="ico" aria-hidden="true">✉</div><p>Seleccione uma conversa para começar</p></div></section></div></div></RequireAuth>;
}
