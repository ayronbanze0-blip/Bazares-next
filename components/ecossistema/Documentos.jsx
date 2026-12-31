'use client';
import { request } from '@/lib/api';
import { useSession } from '@/lib/session';
import { Estado, Campo, Mensagem, useDados, useAccao } from '@/components/servicos/Base';

const NOMES = { IDENTIFICACAO: 'Documento de identificação', FOTOGRAFIA: 'Fotografia', EMPRESA: 'Documento da empresa' };

export default function Documentos() {
  const { user } = useSession();
  const { d, erro, carregar } = useDados('/verification-docs');
  const { ocupado, msg, correr } = useAccao(carregar);
  const enviar = async (e) => { e.preventDefault(); const el = e.currentTarget; if (await correr(() => request('POST', '/verification-docs', { body: new FormData(el), timeout: 60000, tries: 1 }), 'Documento enviado.')) el.reset(); };
  const abrir = async (id) => {
    const r = await request('GET', `/verification-docs/${id}`);
    const { mime, data } = r?.data || {};
    if (!data) return;
    const a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob([Uint8Array.from(atob(data), (c) => c.charCodeAt(0))], { type: mime }));
    a.download = `documento.${mime.split('/')[1]}`; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 1000);
  };
  return (
    <div className="sv-card">
      <h3 className="mk-h">Documentos</h3>
      <form onSubmit={enviar}>
        <Campo rotulo="Tipo" name="tipo" como="select">{Object.entries(NOMES).map(([k, t]) => <option key={k} value={k}>{t}</option>)}</Campo>
        <Campo rotulo="Ficheiro (PDF, JPG ou PNG, até 3 MB)" name="ficheiro" type="file" accept="application/pdf,image/jpeg,image/png" required />
        <button className="mk-btn" disabled={ocupado}>Enviar</button>
      </form>
      <Mensagem m={msg} />
      <Estado d={d} erro={erro} tentar={carregar} />
      {d?.documentos?.map((x) => <p key={x.id}>{NOMES[x.tipo]}{user?.role === 'ADMIN' && <> · {x.userId.slice(0, 8)} <button type="button" className="mk-btn mk-mini" onClick={() => abrir(x.id)}>Abrir</button></>} <button type="button" className="mk-perigo" onClick={() => correr(() => request('DELETE', `/verification-docs/${x.id}`), 'Documento apagado.')}>Apagar</button></p>)}
    </div>
  );
}
