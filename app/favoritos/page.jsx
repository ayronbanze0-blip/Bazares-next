import RequireAuth from '@/components/auth/RequireAuth';
import FavoritosView from '@/components/comercio/FavoritosView';
export const metadata = { title: 'Favoritos', robots: { index: false, follow: false } };

export default function Page() { return <RequireAuth><div className="pg-body hm"><h1 className="nx-h">Favoritos</h1><FavoritosView /></div></RequireAuth>; }
