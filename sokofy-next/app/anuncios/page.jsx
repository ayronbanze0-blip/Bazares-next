import '@/app/styles/vanilla/pages/anuncios.css';
import RequireAuth from '@/components/auth/RequireAuth';
import Link from 'next/link';
import AnunciosView from '@/components/AnunciosView';
export const metadata = { title: 'Os meus anúncios', robots: { index: false, follow: false } };
export default function Anuncios() { return <RequireAuth><div className="nx-wrap" style={{ maxWidth: 640 }}><h1 className="nx-h">Anúncios da loja</h1><p><Link className="btn btn-primary" href="/anuncios/novo">+ Novo anúncio</Link></p><AnunciosView /></div></RequireAuth>; }
