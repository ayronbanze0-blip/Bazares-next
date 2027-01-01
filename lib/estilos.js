// Tipos de actividade do Bazar e a forma como o app fala com cada um.
// As chaves são as mesmas do backend (src/utils/estilos.js).
// oferta: 'produtos' | 'servicos' | 'historias' — decide o que aparece primeiro no perfil e no painel.
const E = (k, ico, t, d, oferta, categoria, exNome, exDesc, pergunta) => ({ k, ico, t, d, oferta, categoria, exNome, exDesc, pergunta });

export const ESTILOS = [
  E('LOJA', 'store', 'Loja ou boutique', 'Vendo num espaço com porta aberta', 'produtos', '', 'Loja da Esquina', 'Temos roupa e calçado. Passe por cá ou mande mensagem.', 'O que chegou hoje à loja'),
  E('BANCA', 'box', 'Banca no mercado', 'Tenho banca no mercado ou na rua', 'produtos', '', 'Banca da Tia Rosa', 'Estou no mercado todos os dias. Produtos frescos.', 'O que há hoje na banca'),
  E('CASA', 'home', 'Vendo a partir de casa', 'Encomendas por mensagem', 'produtos', '', 'Coisas da Ana', 'Faço entregas no meu bairro. Encomende por mensagem.', 'O que tem disponível hoje'),
  E('COMIDA', 'heart', 'Comida e quitutes', 'Restaurante, take-away, bolos', 'produtos', 'Outros', 'Cozinha da Mamã Lu', 'Almoços e bolos por encomenda.', 'Qual é o prato de hoje'),
  E('BELEZA', 'sparkle', 'Salão ou barbearia', 'Cabelo, unhas, maquilhagem', 'servicos', 'Serviços', 'Barbearia do Nelo', 'Cortes e tranças. Marque a sua hora.', 'Que trabalho quer mostrar hoje'),
  E('OFICINA', 'tools', 'Oficina e reparações', 'Carros, motas, telemóveis, frio', 'servicos', 'Serviços', 'Oficina do Sérgio', 'Reparo telemóveis e electrodomésticos.', 'Que reparação fez hoje'),
  E('ATELIER', 'image', 'Costura, arte e artesanato', 'Faço peças à mão', 'produtos', 'Moda', 'Ateliê Capulana', 'Costuro por medida com capulana.', 'O que está a criar'),
  E('MACHAMBA', 'globe', 'Machamba e criação', 'Agricultura, aves, pesca', 'produtos', 'Agricultura', 'Machamba do Mateus', 'Vendo hortícolas directamente da machamba.', 'O que está a colher'),
  E('PROFISSIONAL', 'briefcase', 'Trabalho por conta própria', 'Electricista, designer, motorista…', 'servicos', 'Serviços', 'João Electricista', 'Faço instalações e reparações ao domicílio.', 'Em que está a trabalhar'),
  E('ENSINO', 'book', 'Explicações e formação', 'Aulas, cursos, treinos', 'servicos', 'Serviços', 'Explicações da Marta', 'Dou explicações de Matemática e Física.', 'Que aula quer divulgar'),
  E('ASSOCIACAO', 'users', 'Associação ou projecto', 'Grupo, igreja, causa, clube', 'historias', 'Outros', 'Jovens do Bairro', 'Somos um grupo que organiza actividades no bairro.', 'O que está a acontecer'),
  E('PESSOA', 'user', 'Só quero mostrar o que faço', 'Talento, hobby, ideia', 'historias', 'Outros', 'O meu nome', 'Gosto de partilhar o que faço.', 'O que quer partilhar'),
];

// Bazares antigos não têm estilo: null mantém o comportamento de sempre (loja).
export const estiloDe = (b) => ESTILOS.find((e) => e.k === b?.estilo) || null;
export const ofertaDe = (b) => estiloDe(b)?.oferta || 'produtos';
export const falaEmNomeProprio = (b) => b?.voz === 'EU';
export const primeiroNome = (n) => String(n || '').trim().split(/\s+/)[0] || '';
