'use client';
// Troca rápida entre módulos, igual em todos os ecrãs do ecossistema.
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import Icone from '@/components/Icone';
import { MODULOS } from '@/lib/ecossistema';
import { useFeatures, rotaVisivel } from '@/lib/app-config';
import s from './barra.module.css';

export default function Barra() {
  const aqui = usePathname() || '', feat = useFeatures();
  const lista = [{ href: '/business', ico: 'grid', t: 'Início' }, { href: '/ecossistema/painel', ico: 'pulse', t: 'Painel' }, { href: '/ecossistema/precos', ico: 'wallet', t: 'Preços' }, ...MODULOS.filter((m) => rotaVisivel(feat, m.href.split('?')[0]))];
  return (
    <nav aria-label="Módulos Sokofy" className={s.barra}>
      {lista.map((m) => <Link key={m.href} href={m.href} aria-current={aqui === m.href ? 'page' : undefined} className={`btn btn-sm ${aqui === m.href ? 'btn-primary' : 'btn-ghost'}`}><Icone n={m.ico} s={16} /> {m.t}</Link>)}
    </nav>
  );
}
