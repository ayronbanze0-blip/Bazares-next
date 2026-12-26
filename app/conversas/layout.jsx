import RequireAuth from '@/components/auth/RequireAuth';
import ChatShell from '@/components/social/ChatShell';
import './vanilla.css';

// Duas colunas como o chat.html: lista à esquerda (sempre montada) e a conversa à direita (children).
export default function Layout({ children }) { return <RequireAuth><ChatShell>{children}</ChatShell></RequireAuth>; }
