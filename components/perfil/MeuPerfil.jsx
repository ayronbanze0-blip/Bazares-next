'use client';
import { useEffect, useState } from 'react';
import { request } from '@/lib/api';
import { useSession } from '@/lib/session';
import PessoaView from './PessoaView';

// /perfil = o próprio perfil (no www o profile.html passou a ser a pessoa.html).
export default function MeuPerfil() {
  const { user } = useSession();
  const [dados, setDados] = useState(null), [posts, setPosts] = useState([]);
  const id = user?.id;
  useEffect(() => {
    if (!id) return;
    request('GET', `/users/${encodeURIComponent(id)}/view`).then((r) => setDados(r?.data?.user || r?.data || null)).catch(() => {});
    request('GET', `/users/${encodeURIComponent(id)}/posts`, { params: { limit: 20 } }).then((r) => setPosts((r?.data?.posts || r?.data?.announcements || []).map((p) => p.announcement || p))).catch(() => {});
  }, [id]);
  if (!user) return null;
  return <PessoaView u={{ ...(dados?.id === id ? dados : {}), ...user }} posts={posts} />;
}
