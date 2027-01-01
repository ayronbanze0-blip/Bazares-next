import RequireAuth from '@/components/auth/RequireAuth';
import Link from 'next/link';
import AnunciosView from '@/components/AnunciosView';
export const metadata = { title: 'Os meus posts', robots: { index: false, follow: false } };
export default function Anuncios() { return <RequireAuth><div className="pg-body hm" style={{ maxWidth: 640 }}><h1 className="nx-h">Posts da loja</h1><p><Link className="btn btn-primary" href="/anuncios/novo">+ Novo post</Link></p><AnunciosView /></div></RequireAuth>; }
