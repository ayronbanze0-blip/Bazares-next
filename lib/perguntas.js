// Perguntas prontas ao vendedor, conforme a categoria, e respostas sugeridas para quem as recebe.
const BASE = ['Ainda está disponível?', 'Qual é o último preço?'];
const FINAL = 'Faz entregas? Quanto custa?';
const GRUPOS = [
  [/telem|electr[oó]nic|smartphone|computador|tv|consola/i, ['Funciona tudo? Tem algum defeito?', 'Tem garantia ou factura?']],
  [/moda|cal[cç]ado|roupa|sapat/i, ['Que tamanhos tem?', 'Posso trocar se não servir?']],
  [/autom|moto|carro/i, ['Os documentos estão em ordem?', 'Quantos quilómetros tem?']],
  [/im[oó]ve(l|is)|arrendamento|terreno/i, ['Quando posso visitar?', 'Que documentos tem?']],
  [/m[oó]veis|casa|jardim|electrodom/i, ['Quais são as medidas?', 'Tem marcas ou defeitos?']],
  [/servi[cç]/i, ['Que dias tem livres?', 'O preço inclui o material?']],
  [/agric/i, ['Qual é a quantidade mínima?', 'Quando foi colhido ou produzido?']],
  [/sa[uú]de|beleza/i, ['É original?', 'Qual é a validade?']],
];
export function perguntasPara(categoria = '') {
  const g = GRUPOS.find(([re]) => re.test(categoria));
  const meio = g ? g[1] : ['Pode enviar mais fotos?'];
  const fim = /servi|im[oó]ve|autom|moto/i.test(categoria) ? 'Onde posso ver?' : FINAL;
  return [...BASE, ...meio, fim];
}
const RESPOSTAS = [
  [/dispon[ií]vel|ainda tem/i, ['Sim, ainda está disponível.', 'Já foi vendido, obrigado.']],
  [/pre[cç]o|desconto|negoci/i, ['O preço é o que está no anúncio.', 'Podemos conversar sobre o preço. Quanto propõe?']],
  [/entrega|levantar|onde posso/i, ['Faço entregas. Em que bairro está?', 'Só levantamento em mão.']],
];
export const respostasPara = (texto = '') => RESPOSTAS.filter(([re]) => re.test(texto)).flatMap(([, r]) => r);
