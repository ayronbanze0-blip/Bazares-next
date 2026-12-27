'use client';
import { fundoPorId } from '@/lib/post-fundos';
import { parseAnuncio, textoDe } from '@/lib/anuncio-texto';
import Sondagem from './Sondagem';
import TextoRico, { ChipsHashtags } from './TextoRico';

// Texto de um post: etiquetas rápidas, corpo (ou cartão de fundo colorido quando não há fotos) e sondagem.
export default function ConteudoPost({ c, semImagens }) {
  const { quick, body, tags } = parseAnuncio(textoDe(c));
  const fundo = c?.backgroundId && semImagens ? fundoPorId(c.backgroundId) : null;
  return (
    <>
      {quick.length > 0 && <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6, margin: '4px 0' }}>{quick.map((t) => <span key={t} className="hashtag-chip" style={{ fontSize: 11, padding: '3px 8px' }}>{t}</span>)}</div>}
      {fundo ? (
        <div className="post-bg-card" style={{ background: fundo.css, minHeight: 160, display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '28px 22px', textAlign: 'center', borderRadius: 12 }}>
          <p style={{ color: '#fff', fontWeight: 700, fontSize: 'clamp(18px,5vw,26px)', lineHeight: 1.35, whiteSpace: 'pre-wrap', overflowWrap: 'anywhere', margin: 0, textShadow: '0 1px 3px rgba(0,0,0,.25)' }}>{body}</p>
        </div>
      ) : body ? <p style={{ whiteSpace: 'pre-line', overflowWrap: 'anywhere', margin: '4px 0' }}><TextoRico texto={body} /></p> : null}
      <ChipsHashtags tags={tags.map((t) => '#' + t)} />
      {c?.poll && <Sondagem poll={c.poll} />}
    </>
  );
}
