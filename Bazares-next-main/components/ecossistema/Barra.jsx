'use client';
import { useContext } from 'react';
import { ConsultaFolha } from '@/lib/consulta-folha';
// Troca rápida entre módulos, igual em todos os ecrãs do ecossistema.
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import Icone from '@/components/Icone';
import { MODULOS } from '@/lib/ecossistema';
import { useFeatures, rotaVisivel } from '@/lib/app-config';
import s from './barra.module.css';

export default function Barra() {
  const aqui = usePathname() || '', feat = useFeatures();
  if (useContext(ConsultaFolha) !== null) return null; // dentro de uma folha a navegação é a própria cadeia
  const lista = [{ href: '/business', ico: 'grid', t: 'Início' }, { href: '/ecossistema/painel', ico: 'pulse', t: 'Painel' }, { href: '/ecossistema/precos', ico: 'wallet', t: 'Preços' }, ...MODULOS.filter((m) => rotaVisivel(feat, m.href.split('?')[0]))];
  // Como nos mockups: em cada módulo só aparecem Início, o próprio e os atalhos, em pílulas sem ícone.
  const actual = lista.find((m) => m.href === aqui && m.href !== '/business');
  const atalhos = actual && [...new Set([lista[0], lista.find((m) => m.href === '/ecossistema/painel'), actual, lista.find((m) => m.href === '/ads')].filter(Boolean))];
  return (
    <nav aria-label="Módulos Sokofy" className={s.barra}>
      {(atalhos || lista).map((m) => <Link key={m.href} href={m.href} aria-current={aqui === m.href ? 'page' : undefined} className={`btn btn-sm ${aqui === m.href ? 'btn-primary' : 'btn-ghost'}`}>{!atalhos && <Icone n={m.ico} s={16} />} {m.t}</Link>)}
    </nav>
  );
}
