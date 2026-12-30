// Texto do botão de um anúncio. O servidor não tem campo para isto, por isso a escolha viaja no fim do link
// (`#botao=comprar`), que o servidor já guarda e o site de destino ignora. Sem escolha, o texto vem do destino.
export const BOTOES = [['ver', 'Ver mais'], ['comprar', 'Comprar agora'], ['loja', 'Visitar a loja'], ['falar', 'Falar no WhatsApp'], ['pedir', 'Pedir orçamento'], ['bilhete', 'Comprar bilhete'], ['candidatar', 'Candidatar-me']];
export const ROTULOS = Object.fromEntries(BOTOES);
const MARCA = /#botao=([a-z]+)$/;

export function destino(link) {
  if (/^https:\/\/(wa\.me|api\.whatsapp\.com)\//i.test(link)) return 'falar';
  let caminho = '';
  try { caminho = new URL(link).pathname; } catch { return 'ver'; }
  if (/^\/produto\//.test(caminho)) return 'comprar';
  if (/^\/loja\//.test(caminho)) return 'loja';
  if (/^\/eventos\b/.test(caminho)) return 'bilhete';
  if (/^\/vagas\b/.test(caminho)) return 'candidatar';
  if (/^\/servicos\b/.test(caminho)) return 'pedir';
  return 'ver';
}

export function lerBotao(link) {
  const texto = String(link || ''), m = texto.match(MARCA), escolha = m && Object.hasOwn(ROTULOS, m[1]) ? m[1] : '';
  const url = m ? texto.slice(0, m.index) : texto;
  return { url, escolha, rotulo: ROTULOS[escolha || destino(url)] };
}

// Links que já têm "#" ficam como estão: mexer neles podia mudar a página de destino.
export function comBotao(link, escolha) {
  const url = String(link || '').trim();
  return url && !url.includes('#') && Object.hasOwn(ROTULOS, escolha) ? `${url}#botao=${escolha}` : url;
}
