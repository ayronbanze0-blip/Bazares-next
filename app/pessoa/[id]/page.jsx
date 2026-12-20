import Link from 'next/link';
import { notFound } from 'next/navigation';
import { request } from '@/lib/api';
import { cld, timeAgo } from '@/lib/format';
import PessoaAccoes from '@/components/perfil/PessoaAccoes';
import SeguidoresPessoa from '@/components/perfil/SeguidoresPessoa';
import AnunciosLista from '@/components/social/AnunciosLista';

async function load(id) {
  try { const r = await request('GET', `/users/${encodeURIComponent(id)}`, { next: { revalidate: 60 } }); return r?.data?.user || r?.data || null; }
  catch (e) { if (e?.status === 404) { try { const r = await request('GET', `/users/username/${encodeURIComponent(id)}`, { next: { revalidate: 60 } }); return r?.data?.user || r?.data || null; } catch {} return null; } throw e; }
}

export async function generateMetadata({ params }) {
  const u = await load((await params).id).catch(() => null);
  if (!u?.name) return { title: 'Perfil não encontrado', robots: { index: false } };
  return { title: u.name, description: (u.bio || `${u.name} na Sokofy.`).slice(0, 160), alternates: { canonical: `/pessoa/${u.username || u.id}` } };
}

const papel = (u) => (u.role === 'ADMIN' ? 'Administrador' : u.role === 'REVENDEDOR' ? 'Revendedor' : u.bazar ? 'Vendedor' : 'Membro');

export default async function Pessoa({ params }) {
  const u = await load((await params).id);
  if (!u?.id) notFound();
  let posts = [];
  try { const r = await request('GET', `/users/${encodeURIComponent(u.id)}/posts`, { params: { limit: 20 }, next: { revalidate: 60 } }); posts = (r?.data?.posts || r?.data?.announcements || []).map((p) => p.announcement || p); } catch {}
  const foto = u.avatarUrl;
  return (
    <div className="nx-wrap" style={{ maxWidth: 640 }}>
      <div className="nx-capa" style={u.coverUrl ? { backgroundImage: `url('${cld(u.coverUrl, 1200).replace(/'/g, '%27')}')` } : undefined} />
      <div className="nx-loja" style={{ marginBottom: 12 }}>
        {foto ? <img loading="lazy" decoding="async" className="nx-av" src={cld(foto, 120)} alt="" width="42" height="42" /> : <span className="nx-av" aria-hidden="true">{(u.name || '?').charAt(0).toUpperCase()}</span>}
        <div style={{ minWidth: 0 }}>
          <h1 className="nx-h" style={{ fontSize: 20 }}>{u.name}{(u.verified || u.isVerified) ? ' ✓' : ''}</h1>
          <div className="u-caption">@{u.username || (u.email || '').split('@')[0] || 'utilizador'} · {papel(u)}{u.isPremium ? ' · Premium' : ''}</div>
          {u.createdAt && <div className="u-caption">No Sokofy {timeAgo(u.createdAt).replace('há ', 'há ')}</div>}
        </div>
      </div>
      {u.bio && <p style={{ whiteSpace: 'pre-line', overflowWrap: 'anywhere' }}>{u.bio}</p>}
      {u.location && <p className="u-caption">{u.location}</p>}
      {u.bazar && <p><Link className="btn btn-outline" href={`/loja/${u.bazar.slug || u.bazar.id}`}>Ver loja{u.bazar.name ? ` — ${u.bazar.name}` : ''}</Link></p>}
      <PessoaAccoes userId={u.id} />
      <p><SeguidoresPessoa userId={u.id} total={u.followerCount ?? u._count?.followers} /></p>
      <h2 className="nx-sec">Publicações</h2>
      {posts.length ? <AnunciosLista lista={posts} /> : <div className="nx-empty"><p>Ainda sem publicações.</p></div>}
    </div>
  );
}
