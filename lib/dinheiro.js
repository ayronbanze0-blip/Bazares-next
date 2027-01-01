// Utilitários das operações de dinheiro. O servidor valida tudo (PIN, limites, saldo); aqui só se evita enviar lixo e repetir pedidos.
export const uuid = () => (typeof crypto !== 'undefined' && crypto.randomUUID ? crypto.randomUUID() : 'k' + Date.now().toString(36) + Math.random().toString(36).slice(2, 10));
export const digitos = (v) => String(v || '').replace(/\D/g, '');
export const numero = (v) => { const n = Number(String(v || '').trim().replace(/\s/g, '').replace(',', '.')); return Number.isFinite(n) ? n : NaN; };
// Número moçambicano de 9 dígitos: 84/85 = M-Pesa, 86/87 = e-Mola.
export const metodoDe = (n) => { const d = digitos(n).slice(-9); if (d.length !== 9) return null; return /^8[45]/.test(d) ? 'MPESA' : /^8[67]/.test(d) ? 'EMOLA' : null; };
export const nomeMetodo = (m) => (m === 'MPESA' ? 'M-Pesa' : m === 'EMOLA' ? 'e-Mola' : m || '');
export const dataLonga = (d) => (d ? new Date(d).toLocaleString('pt-MZ', { day: '2-digit', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' }) : '');
export const TX = { CREDITO_DEPOSITO: 'Depósito', DEBITO_LEVANTAMENTO: 'Levantamento', TRANSFERENCIA_ENVIADA: 'Enviado', TRANSFERENCIA_RECEBIDA: 'Recebido', DEBITO_COMISSAO: 'Comissão paga', CREDITO_COMISSAO: 'Comissão recebida', AJUSTE_ADMIN: 'Ajuste', ESTORNO: 'Valor devolvido', SERVICO_RETIDO: 'Serviço retido', SERVICO_REPASSE: 'Serviço entregue' };
export const TX_ESTADO = { PENDENTE: 'Retido', REJEITADA: 'Rejeitada', REVERTIDA: 'Revertida' };
export const DEP_ESTADO = { PENDENTE: 'Em revisão', PROCESSANDO: 'A processar', APROVADO: 'Creditado', REJEITADO: 'Rejeitado', FALHADA: 'Falhou' };
export const LEV_ESTADO = { PENDENTE: 'Pendente', PAGO: 'Pago', PAGA: 'Paga', REJEITADO: 'Rejeitado', REJEITADA: 'Rejeitada', CANCELADO: 'Cancelado', CANCELADA: 'Cancelada', PROCESSANDO: 'A processar' };
