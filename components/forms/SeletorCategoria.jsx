'use client';
import { useState } from 'react';
import { CATS } from '@/lib/categorias';
import Camada from '@/components/ui/Camada';
import Icone from '@/components/Icone';

// Categoria e subcategoria numa folha de 2 níveis (Bazares.CategoryPicker).
const nomeSub = (x) => (typeof x === 'string' ? x : x.l);

export default function SeletorCategoria({ id, categoria, subcategoria, aoEscolher }) {
  const [passo, setPasso] = useState(null); // null = fechada · '' = categorias · nome = subcategorias
  const escolher = (c, s = '') => { setPasso(null); aoEscolher(c, s); };
  const actual = passo ? CATS.find((c) => c.l === passo) : null;
  return (
    <>
      <button type="button" id={id} className="cat-picker-btn" onClick={() => setPasso('')}>
        <span>{categoria ? `${categoria}${subcategoria ? ` › ${subcategoria}` : ''}` : 'Escolha uma categoria'}</span><Icone n="chevronDown" s={16} w={2} />
      </button>
      {passo === '' && (
        <Camada titulo="Escolha a categoria" fechar={() => setPasso((p) => (p === '' ? null : p))}>
          <div className="sheet-list">
            {CATS.map((c) => (
              <button key={c.l} type="button" className={`sheet-item${c.l === categoria ? ' on' : ''}`} onClick={() => (c.subs?.length ? setPasso(c.l) : escolher(c.l))}>
                <span className="sheet-item-ico" style={{ color: c.color }} dangerouslySetInnerHTML={{ __html: c.ico || '' }} />
                <span className="sheet-item-label">{c.l}</span>
                {c.subs?.length ? <Icone n="chevronRight" s={16} w={2} /> : null}
              </button>
            ))}
          </div>
        </Camada>
      )}
      {actual && (
        <Camada titulo={actual.l} fechar={() => setPasso(null)}>
          <div className="sheet-list">
            <button type="button" className="sheet-item" onClick={() => setPasso('')}><Icone n="chevronLeft" s={18} w={2} /> <span className="sheet-item-label">Voltar às categorias</span></button>
            <button type="button" className="sheet-item" onClick={() => escolher(actual.l)}><span className="sheet-item-label" style={{ color: 'var(--t3)' }}>Nenhuma em particular</span></button>
            {actual.subs.map((s) => <button key={nomeSub(s)} type="button" className={`sheet-item${nomeSub(s) === subcategoria ? ' on' : ''}`} onClick={() => escolher(actual.l, nomeSub(s))}><span className="sheet-item-label">{nomeSub(s)}</span></button>)}
          </div>
        </Camada>
      )}
    </>
  );
}
