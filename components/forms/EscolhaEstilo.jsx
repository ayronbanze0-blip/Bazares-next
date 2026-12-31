'use client';
import Icone from '@/components/Icone';
import { ESTILOS } from '@/lib/estilos';

export function GrelhaEstilos({ valor, aoEscolher }) {
  return (
    <div className="es-grelha" role="group" aria-label="O que faz">
      {ESTILOS.map((e) => (
        <button key={e.k} type="button" className={`es-cartao${valor === e.k ? ' on' : ''}`} aria-pressed={valor === e.k} onClick={() => aoEscolher(e.k)}>
          <Icone n={e.ico} s={20} w={2} /><b>{e.t}</b><span>{e.d}</span>
        </button>
      ))}
    </div>
  );
}

export function EscolhaVoz({ valor, aoEscolher, nome, estabelecimento }) {
  const loja = estabelecimento?.trim() || 'o estabelecimento';
  const op = [['MARCA', 'store', `Como ${loja}`, 'As publicações saem com o nome do estabelecimento'], ['EU', 'user', `Como ${nome || 'pessoa'}`, 'As publicações saem com o seu nome, em pessoa']];
  return (
    <div className="es-voz" role="group" aria-label="Quem fala">
      {op.map(([k, ico, t, d]) => (
        <button key={k} type="button" className={`es-cartao${valor === k ? ' on' : ''}`} aria-pressed={valor === k} onClick={() => aoEscolher(k)}>
          <Icone n={ico} s={20} w={2} /><b>{t}</b><span>{d}</span>
        </button>
      ))}
    </div>
  );
}
