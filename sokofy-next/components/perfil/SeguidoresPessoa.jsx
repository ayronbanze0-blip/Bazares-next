'use client';
import { useState } from 'react';
import ListaPessoas from '@/components/social/ListaPessoas';

// Lista de seguidores de um utilizador (GET /users/:id/followers).
export default function SeguidoresPessoa({ userId, total }) {
  const [a, setA] = useState(false);
  return (<>
    <button type="button" className="btn btn-outline" onClick={() => setA(true)}>Seguidores{total != null ? ` · ${total}` : ''}</button>
    {a && <ListaPessoas url={`/users/${encodeURIComponent(userId)}/followers`} titulo="Seguidores" vazio="Ainda sem seguidores." fechar={() => setA(false)} />}
  </>);
}
