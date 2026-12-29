'use client';
// Peças comuns ao bilhete e ao cartaz: escolher cores e imagem, descarregar e partilhar.
import { TEMAS } from '@/lib/bilhete';
import { validarImagem } from '@/lib/imagem';
import { avisar } from '@/lib/avisos';

export const paraFicheiro = (canvas, titulo, tipo = 'image/png') => new Promise((ok) => {
  const ext = tipo === 'image/jpeg' ? 'jpg' : 'png';
  const nome = `${String(titulo).normalize('NFD').replace(/[^\w ]+/g, '').trim().replace(/\s+/g, '-').slice(0, 40) || 'sokofy'}.${ext}`;
  try { canvas.toBlob((b) => ok(b ? new File([b], nome, { type: tipo }) : null), tipo, .92); } catch { ok(null); }
});

export async function exportar(canvas, titulo, partilhar) {
  const ficheiro = await paraFicheiro(canvas, titulo);
  if (!ficheiro) return avisar('Não foi possível gerar a imagem.', 'warn');
  if (partilhar && navigator.canShare?.({ files: [ficheiro] })) { try { await navigator.share({ files: [ficheiro], title: titulo }); } catch {} return; }
  const url = URL.createObjectURL(ficheiro), a = document.createElement('a');
  a.href = url; a.download = ficheiro.name; document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(url), 1000);
  avisar('Imagem descarregada.', 'ok');
}

// Reduz a fotografia no telemóvel para caber no armazenamento do aparelho.
export async function reduzir(ficheiro) {
  const erro = await validarImagem(ficheiro);
  if (erro) { avisar(erro, 'warn'); return ''; }
  try {
    const bmp = await createImageBitmap(ficheiro, { imageOrientation: 'from-image' });
    const k = Math.min(1, 1200 / Math.max(bmp.width, bmp.height)), c = document.createElement('canvas');
    c.width = Math.round(bmp.width * k); c.height = Math.round(bmp.height * k);
    c.getContext('2d').drawImage(bmp, 0, 0, c.width, c.height); bmp.close?.();
    return c.toDataURL('image/jpeg', .84);
  } catch { avisar('Não foi possível abrir essa imagem.', 'warn'); return ''; }
}

export const Cores = ({ valor, mudar }) => <div className="bil-cores">{Object.entries(TEMAS).map(([k, t]) => <button type="button" key={k} aria-pressed={valor === k} onClick={() => mudar(k)}><span style={{ background: `linear-gradient(135deg, ${t.cor}, ${t.cor2})` }} />{t.nome}</button>)}</div>;

export function Imagem({ tem, escolher, retirar }) {
  return <div className="sv-botoes">
    <label className="btn btn-ghost bil-ficheiro">{tem ? 'Trocar imagem' : 'Escolher imagem'}
      <input type="file" accept="image/jpeg,image/png,image/webp" onChange={async (ev) => { const f = ev.target.files?.[0]; ev.target.value = ''; if (f) { const u = await reduzir(f); if (u) escolher(u); } }} />
    </label>
    {tem && retirar && <button type="button" className="btn btn-ghost" onClick={retirar}>Retirar</button>}
  </div>;
}
