// Compra segura (escrow): estados, passos, acções por papel e formato do QR.
// Porta de js/compra-segura.js do vanilla. Sem imports (testável fora do browser).
// Backend: POST /orders/:id/accept|reject|pay|release · GET /orders/:id/delivery-code · POST /orders/:id/dispute

export const eSegura = (o) => !!o && o.paymentMode === 'SEGURA';

/** { key, label, tom, sub } — o mesmo vocabulário nas listas e no detalhe. tom: ok | info | warn | bad | mute */
export function fase(o) {
  const es = o?.escrowState || null;
  if (o?.status === 'CANCELADA') {
    const reemb = es === 'REEMBOLSADO';
    if (o.closedKind === 'RECUSADO') return { key: 'recusado', label: 'Recusado', tom: 'bad', sub: 'O vendedor recusou o pedido.' };
    if (o.closedKind === 'EXPIRADO') return { key: 'expirado', label: 'Expirado', tom: 'bad', sub: reemb ? 'O prazo terminou e o dinheiro foi devolvido.' : 'O prazo terminou.' };
    return { key: 'cancelado', label: reemb ? 'Reembolsado' : 'Cancelado', tom: 'bad', sub: reemb ? 'O dinheiro voltou à carteira do comprador.' : '' };
  }
  if (o?.status === 'ENTREGUE') return { key: 'concluido', label: 'Concluído', tom: 'ok', sub: 'Código validado. Dinheiro libertado ao vendedor.' };
  if (es === 'CONGELADO') return { key: 'disputa', label: 'Em disputa', tom: 'bad', sub: 'Dinheiro congelado até o Sokofy decidir.' };
  if (es === 'RETIDO') return { key: 'retido', label: 'Pago e retido', tom: 'info', sub: 'O vendedor só recebe com o código de entrega.' };
  if (o?.status === 'ACEITE') return { key: 'por-pagar', label: 'Aceite · por pagar', tom: 'warn', sub: 'À espera do pagamento do comprador.' };
  return { key: 'pendente', label: 'Pendente', tom: 'warn', sub: 'À espera de resposta do vendedor.' };
}

export const PASSOS = [
  { key: 'pendente', label: 'Pedido enviado' },
  { key: 'por-pagar', label: 'Aceite pelo vendedor' },
  { key: 'retido', label: 'Pago e retido' },
  { key: 'concluido', label: 'Concluído com o código' },
];
export function indicePasso(o) {
  const k = fase(o).key;
  return k === 'disputa' ? 2 : Math.max(0, PASSOS.findIndex((s) => s.key === k));
}

/** Acções que fazem sentido AGORA para este papel ('comprador' | 'vendedor'). */
export function acoes(o, papel) {
  const k = fase(o).key, a = [];
  const B = (act, label, tipo = 'o') => a.push({ act, label, tipo });
  if (papel === 'vendedor') {
    if (k === 'pendente') { B('accept', 'Aceitar pedido', 'p'); B('reject', 'Recusar'); }
    if (k === 'por-pagar') B('reject', 'Cancelar pedido');
    if (k === 'retido') { B('release', 'Introduzir código', 'p'); B('dispute', 'Abrir disputa'); B('cancel', 'Cancelar e reembolsar'); }
  } else if (papel === 'comprador') {
    if (k === 'pendente') B('cancel', 'Cancelar pedido');
    if (k === 'por-pagar') { B('pay', 'Pagar', 'p'); B('cancel', 'Cancelar'); }
    if (k === 'retido') { B('code', 'Ver o meu código', 'p'); B('dispute', 'Não corresponde · disputa'); B('cancel', 'Cancelar e reembolsar'); }
    if (k === 'disputa') B('code', 'Ver o meu código');
  }
  return a;
}

export function textoFase(o, papel) {
  const k = fase(o).key, c = papel === 'comprador';
  return ({
    pendente: c ? 'Enviou o pedido. Ainda não paga nada: só paga depois de o vendedor aceitar.' : 'Aceita para o comprador poder pagar. O produto continua em stock.',
    'por-pagar': c ? 'Pedido aceite. Pague dentro da aplicação: o dinheiro fica retido e o vendedor só o recebe na entrega.' : 'À espera de o comprador pagar. Quando pagar, o dinheiro fica retido.',
    retido: c ? 'Confira o produto na mão. Só depois mostre o código ao vendedor: é ele que liberta o dinheiro.' : 'O dinheiro já está retido. Na entrega, o comprador mostra o código de 6 dígitos: introduza-o para receber.',
    disputa: 'Há uma disputa aberta. O dinheiro fica congelado e o Sokofy decide.',
    concluido: c ? 'Compra concluída.' : 'Venda concluída: o dinheiro está na sua carteira.',
  })[k] || fase(o).sub;
}

// QR do código: BZ1|<id da encomenda>|<código>. Gerado no telemóvel, nunca por serviço externo.
export const qrConteudo = (o, codigo) => `BZ1|${o.id}|${codigo}`;
export function lerQr(txt) {
  const m = /^BZ1\|([0-9a-f-]{36})\|(\d{6})$/i.exec(String(txt || '').trim());
  return m ? { orderId: m[1], code: m[2] } : null;
}

/** Chave de idempotência do pagamento: o mesmo pedido repetido (duplo toque, rede lenta) nunca cobra duas vezes. */
export const chaveIdem = () => 'pay-' + Date.now().toString(36) + Math.random().toString(36).slice(2, 10);

export const codigoErro = (e) => e?.code || e?.data?.code || e?.data?.error?.code || '';
/** Erros que mudam o estado da encomenda no servidor: a vista deve recarregar. */
export const mudaEstado = (c) => ['CODE_LOCKED', 'DELIVERY_WINDOW_EXPIRED', 'ORDER_IN_DISPUTE', 'PAY_WINDOW_EXPIRED'].includes(c);

export const MOTIVOS_RECUSA = ['Produto esgotado', 'Já vendi a outra pessoa', 'Não entrego nessa zona', 'Preço ou produto mudou', 'Outro motivo'];
export const MOTIVOS_DISPUTA = [['NOT_AS_DESCRIBED', 'Não é como no anúncio'], ['DAMAGED', 'Está danificado'], ['WRONG_ITEM', 'Produto errado'], ['NOT_RECEIVED', 'A outra pessoa não apareceu'], ['OTHER', 'Outro motivo']];
export const motivosCancelar = (papel) => (papel === 'comprador'
  ? ['O produto não corresponde', 'Mudei de ideias', 'Não consigo encontrar-me com o vendedor', 'Outro motivo']
  : ['Produto esgotado', 'Não consigo encontrar-me com o comprador', 'Comprador não aparece', 'Outro motivo']);
