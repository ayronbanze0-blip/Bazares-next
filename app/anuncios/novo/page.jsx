import TopoCriar from '@/components/criacao/TopoCriar';
import RequireAuth from '@/components/auth/RequireAuth';
import AnuncioEditor from '@/components/forms/AnuncioEditor';
import './vanilla.css';
export const metadata = { title: 'Novo post', robots: { index: false, follow: false } };
export default function Page() { return <RequireAuth><div className="sk-criar pg-an pg-body hm"><TopoCriar tipo="post" titulo="Criar post" texto="Partilhe novidades com quem segue o seu Bazar." /><AnuncioEditor /></div></RequireAuth>; }
