import '@/app/styles/vanilla/pages/anuncios__novo.css';
import RequireAuth from '@/components/auth/RequireAuth';
import AnuncioEditor from '@/components/forms/AnuncioEditor';

export const metadata = { title: 'Novo post', robots: { index: false, follow: false } };
export default function Page() { return <RequireAuth><div className="pg-an nx-wrap"><h1 className="nx-h">Criar post</h1><p className="nx-sub">Uma publicação no feed — texto, várias fotos e etiquetas, para os seus seguidores verem.</p><AnuncioEditor /></div></RequireAuth>; }
