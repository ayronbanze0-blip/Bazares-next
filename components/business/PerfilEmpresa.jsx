'use client';
import { request } from '@/lib/api';
import { Estado, Campo, Mensagem, useDados, useAccao } from '@/components/servicos/Base';

export default function PerfilEmpresa({ empresa = '', nome = '', aoGuardar }) {
  const rota = empresa ? `/business/me?empresa=${encodeURIComponent(empresa)}` : '/business/me';
  const { d, erro, carregar } = useDados(rota);
  const { ocupado, msg, correr } = useAccao(() => Promise.all([carregar(), aoGuardar?.()]));
  const p = d?.perfil || {};
  const guardar = (e) => { e.preventDefault(); const body = Object.fromEntries(new FormData(e.currentTarget)); correr(() => request('PUT', rota, { body }), 'Dados da empresa guardados.'); };
  return (
    <details className="sv-card">
      <summary><b>{nome ? `Empresa de @${nome}` : 'Dados da empresa'}</b></summary>
      <Estado d={d} erro={erro} tentar={carregar} />
      {d && <form onSubmit={guardar}>
        <h3 className="mk-h">Identidade</h3>
        <Campo rotulo="Nome comercial" name="nome" defaultValue={p.nome || ''} required />
        <Campo rotulo="Nome legal" name="nomeLegal" defaultValue={p.nomeLegal || ''}  />
        <Campo rotulo="Tipo de negócio" name="tipo" defaultValue={p.tipo || ''}  />
        <Campo rotulo="Categoria" name="categoria" defaultValue={p.categoria || ''}  />
        <Campo rotulo="Descrição" name="descricao" defaultValue={p.descricao || ''}  />
        <h3 className="mk-h">Localização e contactos</h3>
        <Campo rotulo="Província" name="provincia" defaultValue={p.provincia || ''}  />
        <Campo rotulo="Morada" name="morada" defaultValue={p.morada || ''}  />
        <Campo rotulo="Telefone" name="telefone" defaultValue={p.telefone || ''} inputMode="tel" />
        <Campo rotulo="Email" name="email" defaultValue={p.email || ''} type="email" />
        <Campo rotulo="Website" name="website" defaultValue={p.website || ''} type="url" />
        <Campo rotulo="NUIT" name="nuit" defaultValue={p.nuit || ''} inputMode="numeric" />
        <Mensagem m={msg} />
        <button className="mk-btn" disabled={ocupado}>Guardar</button>
      </form>}
    </details>
  );
}
