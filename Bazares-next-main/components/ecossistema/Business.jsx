'use client';
// Página central do ecossistema: uma entrada por serviço, com o estado real de quem tem sessão.
import { useEffect, useState } from 'react';
import Link from 'next/link';
import Icone from '@/components/Icone';
import Barra from '@/components/ecossistema/Barra';
import { request } from '@/lib/api';
import { eServico } from '@/lib/categorias';
import { useSession } from '@/lib/session';
import { useFeatures, rotaVisivel } from '@/lib/app-config';
import s from './business.module.css';

const conta = (n, um, varios) => (n ? `${n} ${n === 1 ? um : varios}` : null);
const SERVICOS = [
  { id: 'ads', href: '/ads', ico: 'megaphone', t: 'Soko Ads', d: 'Alcance mais pessoas através de campanhas.', a: 'Gerir publicidade', api: '/ads',
    estado: (d) => conta(d.mine?.filter((x) => x.status === 'PENDENTE').length, 'anúncio em análise', 'anúncios em análise') },
  { id: 'events', href: '/eventos', ico: 'clock', t: 'Soko Events', d: 'Cria, divulga e gere os teus eventos.', a: 'Explorar eventos', api: '/events',
    estado: (d) => conta(d.mine?.length, 'evento teu', 'eventos teus') },
  { id: 'service', href: '/servicos', ico: 'store', t: 'Soko Service', d: 'Descobre profissionais ou oferece serviços.', a: 'Explorar serviços', api: '/products/mine?limit=100',
    estado: (d) => conta(d.products?.filter((p) => eServico(p.category)).length, 'serviço publicado', 'serviços publicados') },
  { id: 'jobs', href: '/vagas', ico: 'users', t: 'Soko Jobs', d: 'Encontra oportunidades ou recruta talentos.', a: 'Explorar oportunidades', api: '/jobs/mine',
    estado: (d) => conta(d.jobs?.filter((j) => j.status === 'ACTIVA').length, 'vaga activa', 'vagas activas') },
  { id: 'learn', href: '/aprender', ico: 'sparkle', t: 'Soko Learn', d: 'Aprende, evolui e conquista mais.', a: 'Explorar cursos', api: '/learn',
    estado: (d) => conta(d.bought?.length, 'item na biblioteca', 'itens na biblioteca') },
  { id: 'pro', href: '/pro', ico: 'sparkle', t: 'Soko Pro', d: 'Desbloqueia funcionalidades exclusivas.', a: 'Conhecer planos', api: '/pro/me',
    estado: (d) => (d.active ? 'Activo' : null) },
  { id: 'verification', href: '/soko-verification', ico: 'check', t: 'Sokofy Verification', d: 'Confirma a autenticidade da tua conta.', a: 'Verificar conta', api: '/soko-verification/me',
    estado: (d) => (d.active || d.permanente ? 'Selo activo' : null) },
  { id: 'promote', href: '/promote', ico: 'box', t: 'Sokofy Promote', d: 'Aumenta a visibilidade das tuas publicações.', a: 'Promover conteúdo' },
];

export default function Business() {
  const { user } = useSession();
  const feat = useFeatures();
  const [estados, setEstados] = useState({});
  const uid = user?.id;

  useEffect(() => {
    setEstados({});
    if (!uid) return undefined;
    let vivo = true;
    // Cada estado carrega por si: se um falhar, os outros aparecem na mesma.
    SERVICOS.filter((m) => m.api).forEach((m) => request('GET', m.api)
      .then((r) => { const e = m.estado(r?.data || {}); if (vivo && e) setEstados((v) => ({ ...v, [m.id]: e })); })
      .catch(() => {}));
    return () => { vivo = false; };
  }, [uid]);

  return (
    <div className={`pg-body hm ${s.pagina}`}>
      <Barra />
      <header className={s.topo}>
        <h1 className="nx-h">Sokofy Business</h1>
        <p>Todas as ferramentas comerciais do Sokofy num único lugar.</p>
        {uid && <Link className="btn btn-outline btn-sm" href="/ecossistema/painel"><Icone n="pulse" s={16} /> Abrir o meu painel</Link>}
      </header>
      <ul className={s.grelha}>
        {SERVICOS.filter((m) => rotaVisivel(feat, m.href.split('?')[0])).map((m) => (
          <li key={m.id}>
            <Link href={m.href} className={s.item}>
              <span className={s.ico}><Icone n={m.ico} s={22} /></span>
              <span className={s.texto}>
                <b>{m.t}</b>
                <span>{m.d}</span>
                <span className={s.accao}>{m.a}<Icone n="chevronRight" s={14} w={2.4} /></span>
                {estados[m.id] && <em>{estados[m.id]}</em>}
              </span>
            </Link>
          </li>
        ))}
      </ul>
    </div>
  );
}
