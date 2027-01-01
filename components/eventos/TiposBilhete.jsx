'use client';
import { Campo } from '@/components/servicos/Base';

export default function TiposBilhete({ tipos, mudar }) {
  const alterar = (i, campo, v) => mudar(tipos.map((t, n) => (n === i ? { ...t, [campo]: v } : t)));
  return (<>
    {tipos.map((t, i) => (
      <fieldset key={i} className="sv-card">
        <legend>Tipo {i + 1}</legend>
        <Campo rotulo="Nome" value={t.name} onChange={(e) => alterar(i, 'name', e.target.value)} required maxLength={30} placeholder="Ex.: VIP" />
        <Campo rotulo="Preço em MT" type="number" inputMode="decimal" min="0" max="100000" step="0.01" value={t.price} onChange={(e) => alterar(i, 'price', e.target.value)} required />
        <Campo rotulo="Lugares" type="number" inputMode="numeric" min="1" max="5000" value={t.capacity} onChange={(e) => alterar(i, 'capacity', e.target.value)} required />
        <button type="button" className="mk-perigo" onClick={() => mudar(tipos.filter((_, n) => n !== i))}>Remover tipo</button>
      </fieldset>
    ))}
    {tipos.length < 5 && <button type="button" className="btn btn-ghost btn-sm" onClick={() => mudar([...tipos, { name: '', price: '', capacity: '' }])}>Adicionar tipo de bilhete (VIP, normal…)</button>}
  </>);
}
