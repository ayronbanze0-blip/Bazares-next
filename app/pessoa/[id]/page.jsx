import '@/app/styles/vanilla/pages/pessoa__id.css';

import PessoaView from '@/components/perfil/PessoaView';
import { notFound } from 'next/navigation';
import { request } from '@/lib/api';

async function load(id) {
  try { const r = await request('GET', `/users/${encodeURIComponent(id)}`, { next: { revalidate: 60 } }); return r?.data?.user || r?.data || null; }
  catch (e) { if (e?.status === 404) { try { const r = await request('GET', `/users/username/${encodeURIComponent(id)}`, { next: { revalidate: 60 } }); return r?.data?.user || r?.data || null; } catch {} return null; } throw e; }
}

export async function generateMetadata({ params }) {
  const u = await load((await params).id).catch(() => null);
  if (!u?.name) return { title: 'Perfil não encontrado', robots: { index: false } };
  return { title: u.name, description: (u.bio || `${u.name} na Sokofy.`).slice(0, 160), alternates: { canonical: `/pessoa/${u.username || u.id}` } };
}

export default async function Pessoa({ params }) {
  const u = await load((await params).id);
  if (!u?.id) notFound();
  let posts = [];
  try { const r = await request('GET', `/users/${encodeURIComponent(u.id)}/posts`, { params: { limit: 20 }, next: { revalidate: 60 } }); posts = (r?.data?.posts || r?.data?.announcements || []).map((p) => p.announcement || p); } catch {}
  return <PessoaView u={u} posts={posts} />;
}
