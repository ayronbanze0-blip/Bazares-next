'use client';
import { useState } from 'react';
import Camada from '@/components/ui/Camada';

// Porta de Bazares.enhanceSelect (app.js): o <select> continua real (mesmo value, mesmas <option>, mesmo onChange), mas o toque abre
// uma folha com a identidade do Sokofy (.sheet-list / .sheet-item) em vez da lista cinzenta do sistema.
// Uso: <SelectFolha id="cat" titulo="Categoria" value={v} onChange={(e) => setV(e.target.value)}><option …/></SelectFolha>
// (aceita as mesmas props de um <select>; `titulo` é obrigatório porque nem todos os selects têm um <label> antes).
import { Children, isValidElement } from 'react';

const opcoesDe = (children) => {
  const out = [];
  Children.forEach(children, (c) => {
    if (!isValidElement(c)) return;
    if (c.type === 'option') out.push({ value: String(c.props.value ?? (typeof c.props.children === 'string' ? c.props.children : '')), label: Children.toArray(c.props.children).join(''), disabled: !!c.props.disabled });
    else if (c.props?.children) out.push(...opcoesDe(c.props.children)); // <optgroup>
  });
  return out;
};

export default function SelectFolha({ titulo, children, onChange, onMouseDown, onKeyDown, value, disabled, ...resto }) {
  const [aberto, setAberto] = useState(false);
  const [busca, setBusca] = useState('');
  const opcoes = opcoesDe(children);
  const simples = (t) => String(t).normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
  const longa = opcoes.length > 8; // listas longas (categorias, distritos) ganham pesquisa
  const visiveis = longa ? opcoes.filter((o) => simples(o.label).includes(simples(busca.trim()))) : opcoes;
  const abrir = (e) => { e.preventDefault(); if (!disabled) { setBusca(''); setAberto(true); } };
  const escolher = (v) => { setAberto(false); onChange?.({ target: { value: v, name: resto.name, id: resto.id }, currentTarget: { value: v } }); };
  return (
    <>
      <select {...resto} value={value} disabled={disabled} onChange={onChange}
        onMouseDown={(e) => { onMouseDown?.(e); abrir(e); }}
        onKeyDown={(e) => { onKeyDown?.(e); if (e.key === 'Enter' || e.key === ' ') abrir(e); }}>{children}</select>
      {aberto && (
        <Camada variante="sheet" titulo={titulo} fechar={() => setAberto(false)}>
          {longa && <input type="search" className="input" value={busca} onChange={(e) => setBusca(e.target.value)} placeholder="Pesquisar" aria-label={`Pesquisar em ${titulo}`} style={{ width: '100%', marginBottom: 10 }} />}
          {longa && !visiveis.length && <p className="u-caption" role="status">Nenhuma opção com esse nome.</p>}
          <div className="sheet-list">
            {visiveis.map((o) => (
              <button key={o.value} type="button" disabled={o.disabled} className={`sheet-item${String(o.value) === String(value ?? '') ? ' on' : ''}`} onClick={() => escolher(o.value)}>
                <span className="sheet-item-label">{o.label}</span>
              </button>
            ))}
          </div>
        </Camada>
      )}
    </>
  );
}
