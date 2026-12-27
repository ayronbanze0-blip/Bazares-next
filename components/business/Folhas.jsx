'use client';
// Folhas em cadeia: cada ecrã é uma folha cheia; `abrir(id, p)` empilha outra por cima. Voltar fecha uma, X fecha todas.
// Um ecrã = { titulo: texto | (p) => texto, C: componente({ p, abrir }) }.
import { useState } from 'react';
import Link from 'next/link';
import Camada from '@/components/ui/Camada';
import Icone from '@/components/Icone';
import { useDados } from '@/components/servicos/Base';

export function useCadeia(ecras) {
  const [pilha, setPilha] = useState([]);
  const abrir = (id, p = {}) => { if (ecras[id]) setPilha((v) => [...v, { id, p, chave: `${id}-${v.length}` }]); };
  const folhas = pilha.map((n, i) => {
    const { titulo, C } = ecras[n.id];
    return (
      <Camada key={n.chave} cheia titulo={typeof titulo === 'function' ? titulo(n.p) : titulo}
        fechar={() => setPilha((v) => v.slice(0, i))} fecharTudo={i ? () => setPilha([]) : undefined}>
        <C p={n.p} abrir={abrir} />
      </Camada>
    );
  });
  return [abrir, folhas];
}

export const Grupo = ({ t, children }) => <section className="fl-grupo">{t && <h4>{t}</h4>}<div className="fl-lista">{children}</div></section>;

export function Item({ ico, img, t, d, v, onClick, href }) {
  const dentro = <>
    {(ico || img) && <span className="fl-ico">{img ? <img src={img} alt="" loading="lazy" /> : <Icone n={ico} s={18} />}</span>}
    <span className="fl-txt"><b>{t}</b>{d && <small>{d}</small>}</span>
    {v != null && <span className="fl-v">{v}</span>}
    {(onClick || href) && <Icone n="chevronRight" s={15} w={2.4} />}
  </>;
  if (href) return <Link className="fl-item" href={href}>{dentro}</Link>;
  if (onClick) return <button type="button" className="fl-item" onClick={onClick}>{dentro}</button>;
  return <div className="fl-item">{dentro}</div>;
}

export const Numeros = ({ n }) => <div className="fl-nums">{n.map(([v, l]) => <div className="fl-num" key={l}><b>{v}</b><span>{l}</span></div>)}</div>;
export const Texto = ({ children }) => <p className="fl-texto">{children}</p>;
export const Nada = ({ children }) => <p className="fl-vazio">{children}</p>;
export const Botoes = ({ children }) => <div className="fl-botoes">{children}</div>;
export const Chips = ({ opcoes, valor, mudar }) => <div className="fl-chips">{opcoes.map(([k, t]) => <button type="button" key={k} aria-pressed={valor === k} onClick={() => mudar(k)}>{t}</button>)}</div>;
export const Num = ({ rotulo, valor, mudar, min = 0 }) => <label className="fl-campo">{rotulo}<input type="number" inputMode="decimal" min={min} value={valor} onChange={(e) => mudar(e.target.value)} /></label>;

// Carrega um endpoint e só desenha quando há dados; o erro aparece com "Tentar de novo".
export function Dados({ de, children }) {
  const { d, erro, carregar } = useDados(de);
  if (erro) return <><Nada>{erro}</Nada><Botoes><button type="button" className="btn btn-ghost" onClick={carregar}>Tentar de novo</button></Botoes></>;
  if (!d) return <Nada>A carregar…</Nada>;
  return children(d, carregar);
}
