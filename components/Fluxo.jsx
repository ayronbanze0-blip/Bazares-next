'use client';
// Fluxo encadeado: a página seguinte abre numa folha por cima. Cada nível é uma entrada do histórico,
// por isso o "voltar" do telemóvel recua uma folha; o X volta ao ecrã onde o fluxo começou.
import { useEffect } from 'react';
import { usePathname, useRouter } from 'next/navigation';
import Icone from '@/components/Icone';
import { bloquear, libertar } from '@/lib/scroll-lock';

let pilha = [];
export function FimDoFluxo() { const p = usePathname(); useEffect(() => { pilha = []; }, [p]); return null; }

export default function Fluxo({ titulo, children }) {
  const rota = usePathname(), router = useRouter();
  useEffect(() => { const i = pilha.indexOf(rota); pilha = i < 0 ? [...pilha, rota] : pilha.slice(0, i + 1); }, [rota]);
  useEffect(() => { bloquear(); return () => libertar(); }, []);
  const fechar = () => { const n = pilha.length || 1; pilha = []; window.history.go(-n); };
  return (
    <div className="sheet-bd">
      <div className="sheet-panel sheet-panel--cheia mdl" role="dialog" aria-modal="true" aria-label={titulo}>
        <div className="modal-hd">
          <button type="button" className="modal-x modal-voltar" onClick={() => router.back()} aria-label="Voltar"><Icone n="chevronLeft" s={20} w={2.2} /></button>
          <h3>{titulo}</h3>
          <button type="button" className="modal-x" onClick={fechar} aria-label="Fechar"><Icone n="close" s={18} w={2} /></button>
        </div>
        <div className="mdl-body"><div className="fl-rota">{children}</div></div>
      </div>
    </div>
  );
}
