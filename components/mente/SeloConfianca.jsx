import Mente from '@/lib/mente';

// Selo de confiança do vendedor ao lado de "Ver loja" (novo · a crescer · confiança · excelente), com as razões no título.
const COR = { novo: 'var(--t4)', crescimento: 'var(--b-600)', bom: 'var(--grn)', excelente: 'var(--grn)' };
export default function SeloConfianca({ vendedor }) {
  let c; try { c = Mente.confianca.vendedor(vendedor || {}); } catch { return null; }
  if (!c?.rotulo) return null;
  return <span title={(c.razoes || []).join(' ')} style={{ color: COR[c.nivel] || 'var(--t4)', fontWeight: 700 }}>{c.rotulo}</span>;
}
