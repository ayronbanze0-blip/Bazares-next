import { CLASSE, ESTADOS } from '@/lib/encomendas';
import { eSegura, fase } from '@/lib/escrow';

const TOM = { ok: 'b-grn', info: 'b-blu', warn: 'b-amb', bad: 'b-red', mute: 'b-gray' };
// Com `ordem` de compra segura mostra a fase do escrow (pago e retido, em disputa…); senão, o estado normal.
export default function EstadoBadge({ status, ordem }) {
  if (eSegura(ordem)) { const f = fase(ordem); return <span className={`badge ${TOM[f.tom] || 'b-gray'}`}>{f.label}</span>; }
  return <span className={`badge ${CLASSE[status] || 'b-gray'}`}>{ESTADOS[status] || status}</span>;
}
