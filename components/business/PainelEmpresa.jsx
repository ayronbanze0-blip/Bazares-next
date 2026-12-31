'use client';
import Link from 'next/link';
import { request } from '@/lib/api';
import PerfilEmpresa from '@/components/business/PerfilEmpresa';
import { Estado, Mensagem, useDados, useAccao } from '@/components/servicos/Base';

const ACCOES = [['/anuncios/novo', 'Publicar'], ['/reels/novo', 'Criar reel'], ['/historias/nova', 'Criar história'], ['/ads', 'Anunciar']];
const CAMPOS = ['nome', 'tipo', 'categoria', 'descricao', 'provincia', 'telefone', 'email', 'morada'];

export default function PainelEmpresa() {
  const perfil = useDados('/business/me'), posts = useDados('/business/posts');
  const { ocupado, msg, correr } = useAccao(posts.carregar);
  const p = perfil.d?.perfil;
  const feitos = p ? CAMPOS.filter((k) => p[k]).length : 0;
  return (<>
    <section className="sv-card">
      <h2>{p?.nome || 'Registe a sua empresa'}</h2>
      <p>{p ? [p.tipo, p.provincia].filter(Boolean).join(' · ') : 'Publique e anuncie em nome da empresa. Não precisa de ter um bazar.'}</p>
      <Estado d={perfil.d} erro={perfil.erro} tentar={perfil.carregar} />
      {p && feitos < CAMPOS.length && <><progress value={feitos} max={CAMPOS.length} style={{ width: '100%' }} /><small className="sv-meta">Perfil {Math.round((feitos / CAMPOS.length) * 100)}% completo</small></>}
      <div className="sv-botoes">{ACCOES.map(([href, t]) => <Link key={href} className="btn btn-ghost btn-sm" href={href}>{t}</Link>)}</div>
    </section>
    <PerfilEmpresa aoGuardar={perfil.carregar} />
    {posts.d?.posts?.length > 0 && <details className="sv-card">
      <summary><b>Publicações sem bazar</b></summary>
      <Mensagem m={msg} />
      {posts.d.posts.map((x) => <p key={x.id}>{x.publisherName}: {String(x.text || x.tipo).slice(0, 60)} <button type="button" className="mk-perigo" disabled={ocupado} onClick={() => correr(() => request('DELETE', `/business/posts/${x.tipo}/${x.id}`), 'Publicação apagada.')}>Apagar</button></p>)}
    </details>}
  </>);
}
