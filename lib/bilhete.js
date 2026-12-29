// Bilhete desenhado em canvas: o que se vê no ecrã é exactamente a imagem que se descarrega.
// O desenho fica guardado neste aparelho. Se o servidor passar a devolver `event.ticketDesign`, é usado sem mais mudanças.
import { qrMatriz } from '@/lib/qr';
import { mt } from '@/lib/format';

export const MODELOS = [['classico', 'Clássico'], ['poster', 'Cartaz'], ['simples', 'Simples']];
export const TEMAS = {
  oceano: { nome: 'Oceano', fundo: '#FFFFFF', texto: '#0E1726', suave: '#5B6678', cor: '#0094E0', cor2: '#00355C' },
  noite: { nome: 'Noite', fundo: '#14161F', texto: '#F6F4EE', suave: '#A9ACBA', cor: '#E8B94A', cor2: '#2A2140' },
  rubi: { nome: 'Rubi', fundo: '#FFF8FA', texto: '#2A0714', suave: '#7A5563', cor: '#E0186B', cor2: '#52072A' },
  violeta: { nome: 'Violeta', fundo: '#FBF9FF', texto: '#1E0C3A', suave: '#6C5D86', cor: '#8B3DF0', cor2: '#340F69' },
  floresta: { nome: 'Floresta', fundo: '#F7FBF7', texto: '#0C2417', suave: '#54705F', cor: '#0F8A4B', cor2: '#06331E' },
  sol: { nome: 'Sol', fundo: '#FFFCF0', texto: '#33200A', suave: '#7D6747', cor: '#E8710A', cor2: '#7A2E00' },
};
export const PADRAO = { modelo: 'classico', tema: 'oceano', imagem: '', posicao: 50, mensagem: '', preco: true, nome: true };

const chave = (id) => `sk-bilhete:${id}`;
const ler = (id) => { try { return id ? JSON.parse(localStorage.getItem(chave(id))) : null; } catch { return null; } };
export function guardarDesenho(id, d) { try { localStorage.setItem(chave(id), JSON.stringify(d)); return true; } catch { return false; } }
export function apagarDesenho(id) { try { localStorage.removeItem(chave(id)); } catch {} }
// Só entram valores conhecidos: o desenho vem de fora do código (aparelho ou servidor).
export function limparDesenho(d) {
  const r = { ...PADRAO };
  if (!d || typeof d !== 'object') return r;
  if (MODELOS.some(([k]) => k === d.modelo)) r.modelo = d.modelo;
  if (Object.hasOwn(TEMAS, d.tema)) r.tema = d.tema;
  if (typeof d.imagem === 'string' && /^(data:image\/|https:\/\/)/.test(d.imagem)) r.imagem = d.imagem;
  if (Number.isFinite(d.posicao)) r.posicao = Math.min(100, Math.max(0, d.posicao));
  if (typeof d.mensagem === 'string') r.mensagem = d.mensagem.slice(0, 80);
  if (typeof d.preco === 'boolean') r.preco = d.preco;
  if (typeof d.nome === 'boolean') r.nome = d.nome;
  return r;
}
// Preferência: o desenho do próprio bilhete, depois o do evento (neste aparelho), depois o do servidor.
export const desenhoDe = (evento, id, eventoId) => limparDesenho(ler(id) || ler(eventoId) || evento?.ticketDesign);

export function carregarImagem(src) {
  return new Promise((ok) => {
    if (!src) return ok(null);
    const i = new Image();
    if (!src.startsWith('data:')) i.crossOrigin = 'anonymous'; // sem isto o canvas fica "sujo" e não deixa descarregar
    i.onload = () => ok(i); i.onerror = () => ok(null); i.src = src;
  });
}

// Parte o texto em linhas; a última leva reticências se não couber.
export function quebrar(medir, texto, largura, max) {
  const palavras = String(texto || '').trim().split(/\s+/).filter(Boolean), linhas = [];
  let l = '';
  for (let p of palavras) {
    const junto = l ? `${l} ${p}` : p;
    if (medir(junto) <= largura) { l = junto; continue; }
    if (l) linhas.push(l);
    while (medir(p) > largura && p.length > 1) { let n = p.length - 1; while (n > 1 && medir(p.slice(0, n)) > largura) n--; linhas.push(p.slice(0, n)); p = p.slice(n); }
    l = p;
  }
  if (l) linhas.push(l);
  if (linhas.length <= max) return linhas;
  let fim = linhas[max - 1];
  while (fim && medir(`${fim}…`) > largura) fim = fim.slice(0, -1);
  return [...linhas.slice(0, max - 1), `${fim.trimEnd()}…`];
}

const W = 1080, M = 72;
/** dados: { titulo, inicio, local, nome, preco, codigo, qr, legenda, usado } */
export function desenharBilhete(canvas, dados, desenho, img) {
  const t = TEMAS[desenho.tema], modelo = desenho.modelo, cartaz = modelo === 'poster', simples = modelo === 'simples';
  const familia = getComputedStyle(document.body).fontFamily || 'sans-serif';
  const x = canvas.getContext('2d');
  const fonte = (s, p = 500) => { x.font = `${p} ${s}px ${familia}`; };
  const linhasDe = (txt, s, p, max, larg = W - 2 * M) => { fonte(s, p); return quebrar((v) => x.measureText(v).width, txt, larg, max); };
  const escrever = (ls, s, p, cor, y, alt) => { fonte(s, p); x.fillStyle = cor; for (const l of ls) { x.fillText(l, M, y); y += alt; } return y; };

  // Primeiro medir, para a altura acompanhar o texto.
  const titulo = linhasDe(dados.titulo, 76, 800, 3);
  const local = linhasDe(dados.local, 38, 500, 2);
  const msg = desenho.mensagem ? linhasDe(desenho.mensagem, 36, 500, 2) : [];
  const extra = [desenho.nome && dados.nome ? 112 : 0, desenho.preco && dados.preco != null ? 112 : 0].reduce((a, b) => a + b, 0);
  const corpo = 324 + titulo.length * 86 + local.length * 48 + extra + (msg.length ? msg.length * 46 + 24 : 0); // 324: folgas fixas entre os blocos
  const topo = cartaz ? 620 : simples ? 150 : 600;
  const talao = 640;
  const H = topo + 70 + corpo + 40 + talao;
  canvas.width = W; canvas.height = H;
  x.textBaseline = 'alphabetic'; x.textAlign = 'left';

  x.save(); x.beginPath(); x.roundRect(0, 0, W, H, 48); x.clip();
  x.fillStyle = t.fundo; x.fillRect(0, 0, W, H);

  const gradiente = (y, h) => { const g = x.createLinearGradient(0, y, W, y + h); g.addColorStop(0, t.cor); g.addColorStop(1, t.cor2); return g; };
  const capa = (h) => {
    x.fillStyle = gradiente(0, h); x.fillRect(0, 0, W, h);
    if (img) {
      const k = Math.max(W / img.width, h / img.height), iw = img.width * k, ih = img.height * k;
      x.save(); x.beginPath(); x.rect(0, 0, W, h); x.clip();
      x.drawImage(img, (W - iw) / 2, (h - ih) * (desenho.posicao / 100), iw, ih); x.restore();
    } else {
      x.fillStyle = 'rgba(255,255,255,.12)';
      for (const [cx, cy, r] of [[W * .86, h * .18, 190], [W * .12, h * .82, 250], [W * .66, h * .92, 120]]) { x.beginPath(); x.arc(cx, cy, r, 0, 2 * Math.PI); x.fill(); }
    }
  };

  // No cartaz a imagem vai por trás de tudo até ao talão, escurecida para o texto se ler.
  let texto = t.texto, suave = t.suave, marca = t.cor, y;
  if (cartaz) {
    const h = H - talao; capa(h);
    const g = x.createLinearGradient(0, 0, 0, h); g.addColorStop(0, 'rgba(0,0,0,.08)'); g.addColorStop(.3, 'rgba(0,0,0,.35)'); g.addColorStop(.55, 'rgba(0,0,0,.78)'); g.addColorStop(1, 'rgba(0,0,0,.88)');
    x.fillStyle = g; x.fillRect(0, 0, W, h);
    texto = '#FFFFFF'; suave = 'rgba(255,255,255,.75)'; marca = '#FFFFFF';
    y = H - talao - corpo - 10;
  } else if (simples) {
    x.fillStyle = gradiente(0, topo); x.fillRect(0, 0, W, topo);
    fonte(52, 800); x.fillStyle = '#fff'; x.fillText(dados.qr && dados.legenda ? 'CONVITE' : 'BILHETE', M, 96);
    fonte(30, 600); x.textAlign = 'right'; x.fillText('SOKO EVENTS', W - M, 92); x.textAlign = 'left';
    y = topo + 70;
  } else {
    capa(topo); y = topo + 70;
  }

  fonte(28, 700); x.fillStyle = marca; x.fillText('SOKO EVENTS', M, y);
  y = escrever(titulo, 76, 800, texto, y + 96, 86) + 14;

  const d = new Date(dados.inicio), valida = !Number.isNaN(d.getTime());
  const rotulo = (r, v, cx, cy) => { fonte(26, 700); x.fillStyle = suave; x.fillText(r, cx, cy); fonte(44, 700); x.fillStyle = texto; x.fillText(v, cx, cy + 52); };
  rotulo('DATA', valida ? d.toLocaleDateString('pt-MZ', { day: 'numeric', month: 'long', year: 'numeric' }) : '—', M, y);
  rotulo('HORA', valida ? d.toLocaleTimeString('pt-MZ', { hour: '2-digit', minute: '2-digit' }) : '—', W * .64, y);
  y += 126;
  fonte(26, 700); x.fillStyle = suave; x.fillText('LOCAL', M, y);
  y = escrever(local, 38, 600, texto, y + 48, 48) + 40;
  const curto = (v) => linhasDe(v, 44, 700, 1)[0] || '';
  if (desenho.nome && dados.nome) { const v = curto(dados.nome); rotulo('NOME', v, M, y); y += 112; }
  if (desenho.preco && dados.preco != null) { rotulo('PREÇO', Number(dados.preco) > 0 ? mt(dados.preco) : 'Grátis', M, y); y += 112; }
  if (msg.length) escrever(msg, 36, 500, marca, y + 6, 46);

  // Talão destacável: sempre claro por trás do QR, para qualquer câmara o ler.
  const ty = H - talao;
  if (cartaz) { x.fillStyle = t.fundo; x.fillRect(0, ty, W, talao); }
  x.strokeStyle = t.suave; x.lineWidth = 4; x.setLineDash([16, 16]); x.beginPath(); x.moveTo(60, ty); x.lineTo(W - 60, ty); x.stroke(); x.setLineDash([]);
  const lado = 400, qx = (W - lado) / 2, qy = ty + 56;
  x.fillStyle = '#FFFFFF'; x.beginPath(); x.roundRect(qx, qy, lado, lado, 28); x.fill();
  x.strokeStyle = t.cor; x.lineWidth = 6; x.stroke();
  if (dados.qr) {
    try {
      const m = qrMatriz(dados.qr), cel = Math.floor((lado - 24) / (m.length + 8)), o = qx + (lado - cel * m.length) / 2, oy = qy + (lado - cel * m.length) / 2;
      x.fillStyle = '#000000';
      m.forEach((linha, r) => linha.forEach((v, c) => { if (v) x.fillRect(o + c * cel, oy + r * cel, cel, cel); }));
    } catch {}
  }
  x.textAlign = 'center';
  if (dados.codigo) { fonte(38, 800); x.fillStyle = t.texto; x.fillText(String(dados.codigo).toUpperCase(), W / 2, qy + lado + 62); }
  fonte(28, 500); x.fillStyle = t.suave;
  x.fillText(dados.legenda || 'Mostre este código na entrada', W / 2, qy + lado + (dados.codigo ? 114 : 70));
  x.textAlign = 'left';

  if (dados.usado) {
    x.save(); x.translate(W / 2, qy + lado / 2); x.rotate(-.22);
    x.fillStyle = '#C81E1E'; x.fillRect(-300, -66, 600, 132); fonte(84, 800); x.fillStyle = '#fff'; x.textAlign = 'center'; x.fillText('USADO', 0, 30); x.restore();
  }
  x.restore();
  // Meias-luas do picotado.
  x.save(); x.globalCompositeOperation = 'destination-out';
  for (const cx of [0, W]) { x.beginPath(); x.arc(cx, ty, 34, 0, 2 * Math.PI); x.fill(); }
  x.restore();
}
