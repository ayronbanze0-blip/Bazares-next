'use client';
// Troca rápida entre módulos, igual em todos os ecrãs do ecossistema.
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import Icone from '@/components/Icone';
import { MODULOS } from '@/lib/ecossistema';
import { useFeatures, rotaVisivel } from '@/lib/app-config';

export default function Barra() {
  const aqui = usePathname() || '', feat = useFeatures();
  const lista = [{ href: '/ecossistema', ico: 'grid', t: 'Início' }, { href: '/ecossistema/painel', ico: 'pulse', t: 'Painel' }, { href: '/ecossistema/precos', ico: 'wallet', t: 'Preços' }, ...MODULOS.filter((m) => rotaVisivel(feat, m.href.split('?')[0]))];
  return (
    <nav aria-label="Módulos Sokofy" style={{ display: 'flex', gap: 8, overflowX: 'auto', paddingBottom: 10 }}>
      {lista.map((m) => <Link key={m.href} href={m.href} aria-current={aqui === m.href ? 'page' : undefined} className={`btn btn-sm ${aqui === m.href ? 'btn-primary' : 'btn-ghost'}`} style={{ flex: '0 0 auto' }}><Icone n={m.ico} s={16} /> {m.t}</Link>)}
    </nav>
  );
}
