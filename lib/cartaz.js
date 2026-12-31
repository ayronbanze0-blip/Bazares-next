// Cartaz em canvas para anúncios, produtos, cupões, vagas, serviços e loja. Usa as cores e o texto do bilhete.
import { TEMAS, quebrar } from '@/lib/bilhete';
import { qrMatriz } from '@/lib/qr';

export const ESTILOS = [['foto', 'Foto em cima'], ['cheio', 'Foto inteira'], ['cor', 'Só cor']];
export const FORMATOS = [['quadrado', 'Quadrado'], ['retrato', 'Publicação'], ['historia', 'História']];
const ALTURAS = { quadrado: 1080, retrato: 1350, historia: 1920 };
export const PADRAO_CARTAZ = { modelo: 'foto', tema: 'oceano', formato: 'retrato' };
const W = 1080, M = 68;

// Só devolve o texto do QR se couber; assim nunca se promete um código que não aparece.
export function qrValido(texto) { try { return texto && qrMatriz(texto) ? texto : ''; } catch { return ''; } }

/** dados: { etiqueta, titulo, destaque, linhas: [], qr, legenda } */
export function desenharCartaz(canvas, dados, d, img) {
  const t = TEMAS[d.tema], H = ALTURAS[d.formato], cheio = d.modelo === 'cheio', cor = d.modelo === 'cor';
  const familia = getComputedStyle(document.body).fontFamily || 'sans-serif';
  canvas.width = W; canvas.height = H;
  const x = canvas.getContext('2d');
  x.textBaseline = 'alphabetic'; x.textAlign = 'left';
  const fonte = (s, p) => { x.font = `${p} ${s}px ${familia}`; };
  const linhasDe = (txt, s, p, max, larg) => { fonte(s, p); return quebrar((v) => x.measureText(v).width, txt, larg, max); };

  const qr = qrValido(dados.qr), rodape = qr ? 310 : 0, largura = W - 2 * M;
  // Encolhe o texto até sobrar espaço para a imagem (formato quadrado com título comprido).
  const medir = (k) => {
    const blocos = [];
    const juntar = (txt, s, p, max, papel, antes) => { const tam = Math.round(s * k); for (const [i, l] of linhasDe(txt, tam, p, max, largura).entries()) blocos.push({ l, tam, p, papel, alt: Math.round(tam * 1.18) + (i ? 0 : antes) }); };
    juntar(dados.etiqueta, 28, 800, 1, 'marca', 0);
    juntar(dados.titulo, 72, 800, d.formato === 'quadrado' ? 2 : 3, 'titulo', 14);
    juntar(dados.destaque, 120, 900, 1, 'destaque', 12);
    (dados.linhas || []).filter(Boolean).slice(0, 4).forEach((v) => juntar(v, 36, 500, 2, 'linha', 8));
    juntar(dados.mensagem, 36, 700, 2, 'marca', 18);
    return { blocos, alt: blocos.reduce((s, b) => s + b.alt, 0) + 96 };
  };
  const minImagem = cor ? 0 : H * .3;
  let k = 1, m = medir(k);
  while (H - rodape - m.alt < minImagem && k > .6) { k -= .05; m = medir(k); }

  const gradiente = (h) => { const g = x.createLinearGradient(0, 0, W, h); g.addColorStop(0, t.cor); g.addColorStop(1, t.cor2); return g; };
  const imagem = (h) => {
    x.fillStyle = gradiente(h); x.fillRect(0, 0, W, h);
    if (img && !cor) {
      const e = Math.max(W / img.width, h / img.height), iw = img.width * e, ih = img.height * e;
      x.save(); x.beginPath(); x.rect(0, 0, W, h); x.clip(); x.drawImage(img, (W - iw) / 2, (h - ih) * ((d.posicao ?? 50) / 100), iw, ih); x.restore();
    } else {
      x.fillStyle = 'rgba(255,255,255,.12)';
      for (const [cx, cy, r] of [[W * .88, h * .14, 210], [W * .08, h * .62, 260], [W * .7, h * .92, 130]]) { x.beginPath(); x.arc(cx, cy, r, 0, 2 * Math.PI); x.fill(); }
    }
  };

  const claro = cheio || cor;
  let y;
  if (cor) { imagem(H); y = Math.max(0, (H - rodape - m.alt) / 2) + 48; }
  else if (cheio) {
    imagem(H);
    const de = Math.max(0, H - rodape - m.alt - 260), g = x.createLinearGradient(0, de, 0, H);
    g.addColorStop(0, 'rgba(0,0,0,0)'); g.addColorStop(.35, 'rgba(0,0,0,.72)'); g.addColorStop(1, 'rgba(0,0,0,.9)');
    x.fillStyle = g; x.fillRect(0, de, W, H - de); y = H - rodape - m.alt + 48;
  } else {
    x.fillStyle = t.fundo; x.fillRect(0, 0, W, H);
    const h = H - rodape - m.alt; imagem(h); y = h + 48;
  }
  const cores = { marca: claro ? '#FFFFFF' : t.cor, titulo: claro ? '#FFFFFF' : t.texto, destaque: claro ? '#FFFFFF' : t.cor, linha: claro ? 'rgba(255,255,255,.86)' : t.suave };
  for (const b of m.blocos) { y += b.alt; fonte(b.tam, b.p); x.fillStyle = cores[b.papel]; x.fillText(b.l, M, y - Math.round(b.tam * .22)); }

  if (qr) {
    const lado = 240, qy = H - rodape + 20;
    x.fillStyle = '#FFFFFF'; x.beginPath(); x.roundRect(M, qy, lado, lado, 20); x.fill();
    if (!claro) { x.strokeStyle = t.cor; x.lineWidth = 4; x.stroke(); }
    const q = qrMatriz(qr), cel = Math.floor((lado - 16) / (q.length + 4)), o = (lado - cel * q.length) / 2;
    x.fillStyle = '#000000';
    q.forEach((linha, r) => linha.forEach((v, c) => { if (v) x.fillRect(M + o + c * cel, qy + o + r * cel, cel, cel); }));
    const esq = M + lado + 40, leg = linhasDe(dados.legenda || 'Leia o código para ver', 40, 700, 3, W - esq - M);
    x.fillStyle = cores.titulo; fonte(40, 700);
    leg.forEach((l, i) => x.fillText(l, esq, qy + lado / 2 - (leg.length - 1) * 26 + i * 52));
    x.fillStyle = cores.linha; fonte(28, 500); x.fillText('Sokofy', esq, qy + lado - 8);
  }
}
