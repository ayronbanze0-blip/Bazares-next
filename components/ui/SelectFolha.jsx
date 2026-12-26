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
  const opcoes = opcoesDe(children);
  const abrir = (e) => { e.preventDefault(); if (!disabled) setAberto(true); };
  const escolher = (v) => { setAberto(false); onChange?.({ target: { value: v, name: resto.name, id: resto.id }, currentTarget: { value: v } }); };
  return (
    <>
      <select {...resto} value={value} disabled={disabled} onChange={onChange}
        onMouseDown={(e) => { onMouseDown?.(e); abrir(e); }}
        onKeyDown={(e) => { onKeyDown?.(e); if (e.key === 'Enter' || e.key === ' ') abrir(e); }}>{children}</select>
      {aberto && (
        <Camada variante="sheet" titulo={titulo} fechar={() => setAberto(false)}>
          <div className="sheet-list">
            {opcoes.map((o) => (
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
