'use client';
import Link from 'next/link';
import Icone from '@/components/Icone';
import { MODULOS } from '@/lib/ecossistema';
import { useFeatures, rotaVisivel } from '@/lib/app-config';

export default function Ecossistema({ compacto }) {
  const feat = useFeatures();
  const lista = MODULOS.filter((m) => rotaVisivel(feat, m.href.split('?')[0]));
  if (compacto) return (
    <nav aria-label="Ecossistema Sokofy">
      <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 8 }}><b>Sokofy para si</b><Link href="/ecossistema">Ver tudo</Link></div>
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8, marginBottom: 12 }}>
        <Link href="/ads" className="btn btn-primary"><Icone n="megaphone" s={18} /> Anunciar</Link>
        <Link href="/servicos/novo" className="btn btn-primary"><Icone n="store" s={18} /> Publicar serviço</Link>
      </div>
      <div style={{ display: 'flex', gap: 8, overflowX: 'auto', paddingBottom: 4 }}>
        {lista.map((m) => <Link key={m.href} href={m.href} className="btn btn-ghost btn-sm" style={{ flex: '0 0 auto' }}><Icone n={m.ico} s={16} /> {m.t}</Link>)}
      </div>
    </nav>
  );
  return [<div key="accoes"><div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8, marginBottom: 12 }}>
        <Link href="/ads" className="btn btn-primary"><Icone n="megaphone" s={18} /> Anunciar</Link>
        <Link href="/servicos/novo" className="btn btn-primary"><Icone n="store" s={18} /> Publicar serviço</Link>
      </div></div>, ...[...new Set(lista.map((m) => m.g))].map((g) => (
    <section key={g} style={{ marginBottom: 20 }}>
      <h2 className="nx-h" style={{ fontSize: 17 }}>{g}</h2>
      {lista.filter((m) => m.g === g).map((m) => (
        <Link key={m.href} href={m.href} className="nx-lin" style={{ textDecoration: 'none', color: 'inherit', justifyContent: 'flex-start', flexWrap: 'nowrap', gap: 12 }}>
          <span className="nx-av" style={{ borderRadius: 12 }}><Icone n={m.ico} s={20} /></span>
          <span><b style={{ display: 'block' }}>Sokofy {m.t}</b><small style={{ opacity: .7 }}>{m.d}</small></span>
        </Link>
      ))}
    </section>
  ))];
}
