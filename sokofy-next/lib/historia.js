// Editor de histórias — lógica sem React (porta de public/historia.html, hoje só guardado para vídeo em historia-video.html).
import { fundoPorId } from './post-fundos';

export const MAX_SLIDES = 20;        // igual ao servidor (src/config/uploadLimits.js)
export const MAX_TAGS = 10;
export const MAX_LEGENDA = 500;
export const MAX_FOTO_MB = 10;
export const FOTOS_ACEITES = ['image/jpeg', 'image/jpg', 'image/png', 'image/webp'];
export const POSICOES = [['top', 'Topo'], ['middle', 'Meio'], ['bottom', 'Fundo']];
export const SUGESTOES = ['promoção', 'bazar', 'moda', 'oferta', 'desconto'];
export const MODELOS = [
  { title: 'Promoção relâmpago', desc: 'Urgência + desconto', caption: 'Promoção relâmpago só até hoje! Não percas.', tags: ['promoção', 'oferta'] },
  { title: 'Novo produto', desc: 'Post de chegada', caption: 'Chegou agora à loja — vem ver antes que acabe!', tags: ['novidade', 'bazar'] },
  { title: 'Última oportunidade', desc: 'Stock a acabar', caption: 'Últimas unidades em stock. Garante já a sua.', tags: ['stock', 'oferta'] },
  { title: 'Bastidores', desc: 'Conteúdo pessoal', caption: 'Um pouco do que se passa por aqui hoje.', tags: ['bazar'] },
];

// O backend guarda legenda e hashtags no mesmo campo `text`: "legenda\n\n#tag1 #tag2" (formato do vanilla; não mudar).
export function comporLegenda(legenda, tags = []) {
  const c = String(legenda || '').trim();
  return tags.length ? `${c}\n\n${tags.map((t) => '#' + t).join(' ')}`.trim() : c;
}
export function lerLegenda(raw) {
  const t = String(raw || '').replace(/\r\n?/g, '\n'); // o FormData do browser envia \n como \r\n
  const m = /\n\n(#[^\n]+)$/.exec(t);
  if (!m) return { caption: t.trim(), tags: [] };
  return { caption: t.slice(0, m.index).trim(), tags: m[1].split(/\s+/).map((x) => x.replace(/^#/, '')).filter(Boolean) };
}
export const limparTag = (v) => String(v || '').trim().replace(/^#/, '').replace(/\s+/g, '');

// Rascunho (chave bz_hs_drafts, igual ao vanilla). As fotos não ficam guardadas: só o contagem, para avisar ao retomar.
export function rascunhoDe(s) {
  return { type: s.tipo, caption: s.legenda, tags: s.tags.slice(), bg: s.fundo, capPos: s.posicao, slideCount: s.fotos };
}
export function estadoDeRascunho(d) {
  return {
    tipo: ['photo', 'video', 'text'].includes(d?.type) ? d.type : 'photo',
    legenda: String(d?.caption || '').slice(0, MAX_LEGENDA),
    tags: Array.isArray(d?.tags) ? d.tags.slice(0, MAX_TAGS) : [],
    fundo: typeof d?.bg === 'number' ? d.bg : 1, // rascunhos antigos guardavam a cor em hex: sem id, cai no fundo 1
    posicao: ['top', 'middle', 'bottom'].includes(d?.capPos) ? d.capPos : 'bottom',
  };
}

// Cores de um fundo (os 2 extremos do gradiente de POST_FUNDOS), para o canvas usar sempre o gradiente actual.
export function coresDoFundo(id) {
  const c = String(fundoPorId(id).css).match(/#[0-9a-fA-F]{3,8}/g) || [];
  return [c[0] || '#16A34A', c[1] || c[0] || '#0D7A38'];
}

// Parte o texto em linhas que cabem em `largura` (px). `medir(texto)` devolve a largura; palavras maiores que a linha ficam sozinhas.
export function quebrarLinhas(texto, medir, largura) {
  const linhas = []; let linha = '';
  for (const p of String(texto || '').split(/\s+/).filter(Boolean)) {
    const teste = linha ? `${linha} ${p}` : p;
    if (medir(teste) > largura && linha) { linhas.push(linha); linha = p; } else linha = teste;
  }
  if (linha) linhas.push(linha);
  return linhas;
}
// Primeira linha (px) do bloco de texto conforme a posição escolhida (topo / meio / fundo) num slide de 1080×1920.
export function inicioDoTexto(posicao, nLinhas, altura = 1920, alturaLinha = 78) {
  if (posicao === 'top') return 220;
  if (posicao === 'middle') return altura / 2 - (nLinhas * alturaLinha) / 2 + alturaLinha / 2;
  return altura - 220 - nLinhas * alturaLinha;
}

// Desenha uma história "só texto" (fundo em gradiente + legenda) numa imagem 1080×1920 para reaproveitar o upload de imagem do backend.
export async function desenharSlideTexto({ fundo, legenda, posicao }) {
  const W = 1080, H = 1920, canvas = document.createElement('canvas'); canvas.width = W; canvas.height = H;
  const ctx = canvas.getContext('2d'), [c1, c2] = coresDoFundo(fundo);
  const g = ctx.createLinearGradient(0, 0, W, H); g.addColorStop(0, c1); g.addColorStop(1, c2);
  ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
  if (String(legenda || '').trim()) {
    // next/font dá um nome de família próprio à Sora: lê-se da variável CSS e espera-se que a fonte esteja carregada.
    const fam = (typeof getComputedStyle === 'function' && getComputedStyle(document.documentElement).getPropertyValue('--f-display').trim()) || 'Sora, Inter, sans-serif';
    try { await document.fonts.load(`800 64px ${fam}`); } catch {}
    ctx.fillStyle = '#fff'; ctx.font = `800 64px ${fam}`; ctx.textAlign = 'center';
    const linhas = quebrarLinhas(legenda, (t) => ctx.measureText(t).width, W - 140), alt = 78, y0 = inicioDoTexto(posicao, linhas.length, H, alt);
    linhas.forEach((l, i) => ctx.fillText(l, W / 2, y0 + i * alt));
  }
  const blob = await new Promise((r) => canvas.toBlob(r, 'image/jpeg', 0.92));
  if (!blob) throw new Error('Não foi possível gerar a imagem da história.');
  return new File([blob], 'historia.jpg', { type: 'image/jpeg' });
}
