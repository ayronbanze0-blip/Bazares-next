'use client';
// Índice único do Business: ecrãs e entradas do centro. Cada id só pode existir num grupo (tests/business.test.js).
import { GESTAO } from './gestao';
import { CRESCER } from './crescer';
import { OPORTUNIDADES } from './oportunidades';
import { LOCAIS_ECRAS } from './locais';
import { PEDIDOS } from './Pedidos';
import { VENDEDOR } from './Vendedor';
import { CENTRO } from './centro';

export const ECRAS = { ...GESTAO, ...CRESCER, ...OPORTUNIDADES, ...LOCAIS_ECRAS, ...VENDEDOR, ...PEDIDOS, ...CENTRO };

// [ecrã, ícone, nome, descrição, rota do módulo (some se estiver desligado) ou página pública para quem não tem sessão]
export const SECCOES = [
  ['Gerir o negócio', [['desempenho', 'pulse', 'Desempenho', 'Vendas, clientes e alcance'], ['encomendas', 'box', 'Encomendas', 'Recebidas, por estado'], ['pedidos', 'clipboard', 'Reservas e orçamentos', 'Pedidos de serviços, feitos e recebidos'], ['disputas', 'alertTriangle', 'Disputas', 'Responder a reclamações'], ['clientes', 'users', 'Clientes', 'Quem compra e quem voltou'], ['catalogo', 'grid', 'Catálogo', 'Produtos, stock e visibilidade'], ['loja', 'store', 'A minha loja', 'Perfil, avaliações e divulgação']]],
  ['Vender melhor', [['cupoes', 'sparkle', 'Cupões', 'Códigos de desconto da loja'], ['precos-promocionais', 'arrowUpRight', 'Preços promocionais', 'Desconto por tempo limitado'], ['zonas', 'pin', 'Zonas de entrega', 'Taxas e prazos no checkout'], ['prestacoes', 'calendar', 'Venda em prestações', 'Regras e planos recebidos'], ['painel-loja', 'bars', 'Painel da loja', 'Resumo calculado pelo servidor'], ['saude', 'check', 'Saúde dos produtos', 'O que melhorar em cada um'], ['visitas', 'pulse', 'Visitas', 'Últimos 30 dias']]],
  ['Dinheiro', [['carteira', 'wallet', 'Carteira', 'Saldo, depósitos e levantamentos'], ['financas', 'bars', 'Finanças', 'Vendas, saldo e investimento'], ['relatorio-financeiro', 'clipboard', 'Relatório financeiro', 'Entradas e saídas por mês'], ['relatorio-vendas', 'bars', 'Relatório de vendas', 'Por mês, mais vendidos e CSV'], ['relatorio', 'clipboard', 'Relatório do mês', 'Vendas, loja física e despesas'], ['comissoes', 'briefcase', 'Comissões', 'Contribuição da plataforma'], ['gastos', 'box', 'Subscrições e gastos', 'Pro, selo, anúncios e recibos']]],
  ['Ferramentas', [['venda', 'cart', 'Ponto de venda', 'Vendas na loja física'], ['caixa', 'wallet', 'Caixa', 'Entradas e despesas do dia'], ['alertas', 'alertTriangle', 'Alertas de stock', 'O que está a acabar'], ['orcamentos', 'clipboard', 'Orçamentos', 'Criar e enviar ao cliente'], ['preencomendas', 'clipboard', 'Pré-encomendas', 'Reservas e sinais'], ['alugueres', 'calendar', 'Alugueres', 'Datas e cauções'], ['fidelidade', 'trophy', 'Fidelidade', 'Cartão de carimbos'], ['segmentos', 'users', 'Segmentos', 'Novos, recorrentes e inactivos'], ['atacado', 'box', 'Preços por quantidade', 'Para vender a grosso'], ['pacotes', 'grid', 'Pacotes', 'Vários produtos, um preço'], ['tarifas', 'pin', 'Tarifas de entrega', 'Lista para enviar ao cliente'], ['entregadores', 'users', 'Entregadores', 'Contactos e horas livres'], ['recolha', 'pin', 'Pontos de recolha', 'Locais e horários'], ['fornecedores', 'briefcase', 'Fornecedores', 'Contactos de quem lhe vende'], ['exportar', 'download', 'Exportar', 'Encomendas e produtos em CSV'], ['copia', 'download', 'Cópia de segurança', 'Guardar e repor os seus dados']]],
  ['Crescer', [['ads', 'megaphone', 'Soko Ads', 'Campanhas e resultados', '/ads'], ['promocoes', 'arrowUpRight', 'Sokofy Promote', 'Destacar produtos', '/promote'], ['pro', 'sparkle', 'Soko Pro', 'Vantagens da subscrição', '/pro'], ['verificacao', 'check', 'Sokofy Verification', 'Selo da conta', '/soko-verification']]],
  ['Oportunidades', [['servicos', 'tools', 'Soko Service', 'Os seus serviços', '/servicos'], ['vagas', 'briefcase', 'Soko Jobs', 'Vagas e candidaturas', '/vagas'], ['eventos', 'calendar', 'Soko Events', 'Eventos e bilhetes', '/eventos'], ['aprender', 'book', 'Soko Learn', 'Cursos e biblioteca', '/aprender']]],
];
