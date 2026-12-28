'use client';
// Fluxo encadeado: a página seguinte abre numa folha por cima. Cada nível é uma entrada do histórico,
// por isso o "voltar" do telemóvel recua uma folha; o X volta ao ecrã onde o fluxo começou.
import { useEffect } from 'react';
import { usePathname, useRouter } from 'next/navigation';
import { MolduraRota } from '@/components/ui/Camada';

let pilha = [];
export function FimDoFluxo() { const p = usePathname(); useEffect(() => { pilha = []; }, [p]); return null; }

export default function Fluxo({ titulo, children }) {
  const rota = usePathname(), router = useRouter();
  useEffect(() => { const i = pilha.indexOf(rota); pilha = i < 0 ? [...pilha, rota] : pilha.slice(0, i + 1); }, [rota]);
  const fechar = () => { const n = pilha.length || 1; pilha = []; window.history.go(-n); };
  return <MolduraRota titulo={titulo} voltar={() => router.back()} fechar={fechar}>{children}</MolduraRota>;
}
