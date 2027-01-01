'use client';
import Link from 'next/link';
import Icone from '@/components/Icone';

// Secções da pesquisa vindas de GET /search (serviços, trabalhos, eventos, grupos, empresas).
const mt = (v) => (Number(v) > 0 ? `${Number(v).toLocaleString('pt-MZ')} MT` : 'Grátis');
const junta = (...l) => l.filter(Boolean).join(' · ');
const SECCOES = [
  ['services', 'Serviços', 'tools', (x) => [`/servicos/${x.id}`, x.name, junta(`A partir de ${mt(x.price)}`, x.category, x.zone)]],
  ['jobs', 'Trabalhos', 'briefcase', (x) => [`/vagas?abrir=${x.id}`, x.title, junta(x.company, x.zone)]],
  ['events', 'Eventos', 'calendar', (x) => [`/eventos?abrir=${x.id}`, x.title, junta(new Date(x.startsAt).toLocaleDateString('pt-MZ'), x.place, mt(x.price))]],
  ['communities', 'Grupos', 'users', (x) => [`/comunidades/${x.slug || x.id}`, x.name, x.category || 'Grupo']],
  ['businesses', 'Empresas', 'store', (x) => [`/empresas/${x.ownerId}`, x.nome, junta(x.categoria, x.provincia)]],
];
export const MODULOS_PESQUISA = SECCOES.map(([k]) => k);
export const contarModulos = (d) => MODULOS_PESQUISA.reduce((s, k) => s + (d?.[k]?.length || 0), 0);

export default function ResultadosModulos({ dados }) {
  return SECCOES.map(([k, titulo, ico, ver]) => !dados?.[k]?.length ? null : (
    <section key={k}>
      <div className="srch-sec-title">{titulo}</div>
      {dados[k].map((x) => { const [href, nome, sub] = ver(x); return (
        <Link key={x.id || x.ownerId} href={href} className="person-row">
          <Icone n={ico} s={20} />
          <div className="u-flex1-min0"><div style={{ fontWeight: 700, fontSize: 14 }}>{nome}</div><div style={{ fontSize: 12, color: 'var(--t4)' }}>{sub}</div></div>
        </Link>); })}
    </section>
  ));
}
