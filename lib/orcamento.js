// Pedido de orçamento (proposta 07.C) enviado como mensagem no chat, e número para WhatsApp.
export function textoOrcamento({ servico, descricao, orcamento, local, prazo, tipo, horario }) {
  return [`Pedido de orçamento: ${servico}`, tipo?.trim() && `Tipo: ${tipo.trim()}`, descricao?.trim(), orcamento && `Orçamento: ${orcamento} MT`, local?.trim() && `Local: ${local.trim()}`, prazo && `Prazo: ${prazo.split('-').reverse().join('/')}`, horario && `Horário: ${horario}`].filter(Boolean).join('\n');
}
export function numeroWa(tel) {
  const n = String(tel || '').replace(/\D/g, '').replace(/^00/, '');
  if (/^8\d{8}$/.test(n)) return `258${n}`;
  return /^2588\d{8}$/.test(n) ? n : '';
}
