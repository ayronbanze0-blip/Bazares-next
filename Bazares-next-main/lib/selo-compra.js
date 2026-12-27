// Selo partilhável "Compre Feliz" (shareHappyBuyBadge): gerado no aparelho depois de uma avaliação de 5 estrelas.
import { avisar } from './avisos';

const carregar = (src) => new Promise((res, rej) => { const i = new Image(); i.crossOrigin = 'anonymous'; i.onload = () => res(i); i.onerror = rej; i.src = src; });
function cobrir(ctx, img, x, y, w, h) {
  const ir = img.width / img.height, tr = w / h;
  let sw = img.width, sh = img.height, sx = 0, sy = 0;
  if (ir > tr) { sw = img.height * tr; sx = (img.width - sw) / 2; } else { sh = img.width / tr; sy = (img.height - sh) / 2; }
  ctx.drawImage(img, sx, sy, sw, sh, x, y, w, h);
}
function escrever(ctx, texto, x, y, largura, altura) {
  let linha = ''; const linhas = [];
  for (const p of String(texto).split(' ')) { const t = `${linha}${p} `; if (ctx.measureText(t).width > largura && linha) { linhas.push(linha); linha = `${p} `; } else linha = t; }
  linhas.push(linha);
  linhas.slice(0, 2).forEach((l, i, a) => ctx.fillText(l.trim(), x, y - ((a.length - 1) * altura) / 2 + i * altura));
}

export async function partilharSelo({ nome, estrelas = 5, imagem }) {
  try {
    const W = 1000, H = 1250, canvas = document.createElement('canvas');
    canvas.width = W; canvas.height = H;
    const ctx = canvas.getContext('2d'), cs = getComputedStyle(document.documentElement);
    const g = ctx.createLinearGradient(0, 0, W, H);
    g.addColorStop(0, cs.getPropertyValue('--b-600').trim() || '#0094E0'); g.addColorStop(1, cs.getPropertyValue('--b-800').trim() || '#004E86');
    ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
    if (imagem) {
      try {
        const img = await carregar(imagem), lado = 760, x = (W - lado) / 2, y = 140, r = 28;
        ctx.save(); ctx.beginPath();
        ctx.moveTo(x + r, y); ctx.arcTo(x + lado, y, x + lado, y + lado, r); ctx.arcTo(x + lado, y + lado, x, y + lado, r); ctx.arcTo(x, y + lado, x, y, r); ctx.arcTo(x, y, x + lado, y, r);
        ctx.closePath(); ctx.clip(); cobrir(ctx, img, x, y, lado, lado); ctx.restore();
      } catch {}
    }
    ctx.textAlign = 'center';
    ctx.fillStyle = '#F59E0B'; ctx.font = 'bold 64px sans-serif'; ctx.fillText('★'.repeat(Math.max(1, Math.min(5, estrelas))), W / 2, 990);
    ctx.fillStyle = '#fff'; ctx.font = 'bold 46px sans-serif'; escrever(ctx, nome || '', W / 2, 1060, 860, 54);
    ctx.font = '600 32px sans-serif'; ctx.fillStyle = 'rgba(255,255,255,.92)'; ctx.fillText('Comprei na Sokofy', W / 2, H - 55);
    const blob = await new Promise((res) => canvas.toBlob(res, 'image/png'));
    if (!blob) throw new Error('sem imagem');
    const ficheiro = new File([blob], 'compra-feliz-sokofy.png', { type: 'image/png' });
    if (navigator.canShare?.({ files: [ficheiro] })) {
      try { await navigator.share({ files: [ficheiro], title: 'Compre Feliz no Sokofy', text: 'Comprei no Sokofy!' }); return; } catch (e) { if (e?.name === 'AbortError') return; }
    }
    const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = ficheiro.name; a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 4000);
    avisar('Imagem guardada — partilhe no seu WhatsApp Status.', 'ok');
  } catch { avisar('Não foi possível gerar o selo agora.', 'err'); }
}
