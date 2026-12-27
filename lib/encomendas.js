// Estados e regras de transição (espelha utils/orderStateMachine.js e Mente.encomenda.proximos do vanilla).
export const ESTADOS = { PENDENTE: 'Pendente', ACEITE: 'Aceite', EM_PREPARACAO: 'Em preparação', EM_ENTREGA: 'Em entrega', ENTREGUE: 'Entregue', CANCELADA: 'Cancelada' };
export const CLASSE = { PENDENTE: 'b-amb', ACEITE: 'b-blu', EM_PREPARACAO: 'b-blu', EM_ENTREGA: 'b-dark', ENTREGUE: 'b-grn', CANCELADA: 'b-red' };
export const FLUXO = ['PENDENTE', 'ACEITE', 'EM_PREPARACAO', 'EM_ENTREGA', 'ENTREGUE'];
const TRANSICOES = {
  vendedor: { PENDENTE: ['ACEITE', 'CANCELADA'], ACEITE: ['EM_PREPARACAO', 'CANCELADA'], EM_PREPARACAO: ['EM_ENTREGA', 'CANCELADA'], EM_ENTREGA: ['ENTREGUE', 'CANCELADA'] },
  comprador: { PENDENTE: ['CANCELADA'], ACEITE: ['CANCELADA'], EM_PREPARACAO: ['CANCELADA'], EM_ENTREGA: ['ENTREGUE'] },
};
// Com pagamento a prestações já iniciado, o vendedor não marca "Entregue" (regra do vanilla).
export function proximos(o, papel) {
  const parcial = !!(o.installmentPlan && Number(o.installmentPlan.paidAmount) > 0);
  return (TRANSICOES[papel]?.[o.status] || []).filter((ns) => !(papel === 'vendedor' && parcial && ns === 'ENTREGUE'));
}
export const rotulo = (ns, papel) => (papel === 'comprador' && ns === 'ENTREGUE' ? 'Recebi a encomenda' : { ACEITE: 'Aceitar encomenda', EM_PREPARACAO: 'Em preparação', EM_ENTREGA: 'Saiu para entrega', ENTREGUE: 'Marcar como entregue', CANCELADA: 'Cancelar' }[ns] || ESTADOS[ns]);
