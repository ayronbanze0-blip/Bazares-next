'use client';
import Link from 'next/link';
import { useRequest } from '@/lib/useRequest';
import { cld } from '@/lib/format';
import { SkLista } from '@/components/Skeleton';
import Camada from '@/components/ui/Camada';

// Quem reagiu a um conteúdo (GET /feed/:tipo/:id/reactors → { reactors, counts, meta }).
export default function Reactores({ tipo, id, fechar }) {
  const { dados, erro, carregando } = useRequest(`/feed/${tipo}/${encodeURIComponent(id)}/reactors`, { params: { limit: 30 }, select: (d) => d?.reactors || [] });
  return (
    <Camada variante="sheet" titulo="Gostos" fechar={fechar}>
      <div style={{ display: 'grid', gap: 10 }}>
        {carregando ? <SkLista n={4} /> : erro ? <p className="alert a-err" role="alert">{erro}</p> : !dados?.length ? <p className="u-caption">Ainda ninguém reagiu.</p> : dados.map((r, i) => {
          const u = r.user || r;
          return <Link key={u.id || i} href={`/pessoa/${u.id}`} style={{ display: 'flex', gap: 10, alignItems: 'center' }}>{u.avatarUrl ? <img loading="lazy" decoding="async" className="nx-av" src={cld(u.avatarUrl, 96)} alt="" width="36" height="36" /> : <span className="nx-av" aria-hidden="true">{(u.name || '?').charAt(0).toUpperCase()}</span>}<span>{u.name || 'Utilizador'}</span></Link>;
        })}
      </div>
    </Camada>
  );
}
