// Um texto com «/servicos/ID», «/aprender?abrir=ID», «/vagas?abrir=ID» ou «/eventos?abrir=ID» está ligado a um Soko work.
const SOKO = /(^|\s)(\/servicos\/[\w-]+|\/(?:vagas|eventos|aprender)\?abrir=[\w-]+)(?![\w-])/;
const ROTULO = { servicos: 'Contratar', vagas: 'Candidatar-me', eventos: 'Comprar bilhete', aprender: 'Inscrever-me' };

export function lerSoko(bruto) {
  const texto = String(bruto || ''), m = texto.match(SOKO);
  if (!m) return { texto, href: '', rotulo: '' };
  return { texto: texto.replace(SOKO, '$1').trim(), href: m[2], rotulo: ROTULO[m[2].split(/[/?]/)[1]] };
}
export const sokoDoEndereco = () => { const s = new URLSearchParams(window.location.search).get('soko') || ''; return lerSoko(s).href === s ? s : ''; };
