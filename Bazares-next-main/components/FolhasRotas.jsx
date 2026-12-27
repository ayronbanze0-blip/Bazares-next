'use client';
// Os módulos do ecossistema abrem como folhas em cadeia, por cima do ecrã onde a pessoa está.
// O endereço directo (/ads, /pro…) continua a abrir a página normal.
import { useEffect, useState } from 'react';
import { usePathname } from 'next/navigation';
import dynamic from 'next/dynamic';
import Camada from '@/components/ui/Camada';
import RequireAuth from '@/components/auth/RequireAuth';
import { ConsultaFolha } from '@/lib/consulta-folha';

const aCarregar = () => <p className="u-caption" role="status">A carregar…</p>;
const d = (f) => dynamic(f, { ssr: false, loading: aCarregar });
// rota: [título, componente, exige sessão]
const ROTAS = {
  '/business': ['Sokofy Business', d(() => import('@/components/ecossistema/Business'))],
  '/ads': ['Sokofy Ads', d(() => import('@/components/Ads')), true],
  '/promote': ['Sokofy Promote', d(() => import('@/components/Promote')), true],
  '/pro': ['Sokofy Pro', d(() => import('@/components/Pro')), true],
  '/eventos': ['Sokofy Events', d(() => import('@/components/Eventos')), true],
  '/vagas': ['Sokofy Jobs', d(() => import('@/components/Vagas')), true],
  '/servicos': ['Sokofy Services', d(() => import('@/components/ecossistema/Servicos'))],
  '/aprender': ['Soko Learn', d(() => import('@/components/Aprender')), true],
  '/verificacao': ['Verificação de conta', d(() => import('@/components/Verificacao')), true],
  '/soko-verification': ['Soko Verification', d(() => import('@/components/ecossistema/SokoVerification')), true],
};

export default function FolhasRotas() {
  const [pilha, setPilha] = useState([]);
  const aqui = usePathname();
  useEffect(() => setPilha([]), [aqui]); // saiu para outra página: a cadeia fecha

  useEffect(() => {
    const clique = (e) => {
      if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
      const a = e.target.closest?.('a[href]');
      if (!a || a.target === '_blank' || a.hasAttribute('download')) return;
      const u = new URL(a.href, location.href);
      if (u.origin !== location.origin || u.hash || !ROTAS[u.pathname] || u.pathname === location.pathname) return;
      e.preventDefault(); // o <Link> do Next respeita isto e não navega
      setPilha((v) => {
        const i = v.findIndex((n) => n.rota === u.pathname); // já está na cadeia: volta até lá
        return [...(i < 0 ? v : v.slice(0, i)), { rota: u.pathname, consulta: u.search }];
      });
    };
    document.addEventListener('click', clique, true);
    return () => document.removeEventListener('click', clique, true);
  }, []);

  return pilha.map((n, i) => {
    const [titulo, C, sessao] = ROTAS[n.rota];
    return (
      <Camada key={n.rota} cheia titulo={titulo} fechar={() => setPilha((v) => v.slice(0, i))} fecharTudo={i ? () => setPilha([]) : undefined}>
        <ConsultaFolha.Provider value={n.consulta}>
          <div className="fl-rota">{sessao ? <RequireAuth><C /></RequireAuth> : <C />}</div>
        </ConsultaFolha.Provider>
      </Camada>
    );
  });
}
