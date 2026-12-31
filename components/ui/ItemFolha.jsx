import Link from 'next/link';
import Icone from '@/components/Icone';

// Linha de folha com a identidade da app: ícone em caixa, título, explicação e seta.
export default function ItemFolha({ ico, titulo, texto, href, perigo, ...p }) {
  const Tag = href ? Link : 'button';
  return (
    <Tag {...(href ? { href } : { type: 'button' })} {...p} style={{ display: 'flex', alignItems: 'center', gap: 12, width: '100%', padding: '12px 2px', background: 'none', border: 0, borderBottom: '1px solid var(--brd)', textAlign: 'left', color: 'inherit', textDecoration: 'none', cursor: 'pointer', opacity: p.disabled ? 0.5 : 1 }}>
      <span className={`wl-ic ${perigo ? 'out' : 'in'}`} aria-hidden="true"><Icone n={ico} s={18} w={2} /></span>
      <span style={{ flex: 1, minWidth: 0 }}><b style={{ display: 'block' }}>{titulo}</b>{texto && <span className="u-caption">{texto}</span>}</span>
      <span aria-hidden="true" style={{ display: 'flex', transform: 'rotate(180deg)', color: 'var(--t4)' }}><Icone n="chevronLeft" s={16} w={2} /></span>
    </Tag>
  );
}
