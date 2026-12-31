'use client';
import { request } from '@/lib/api';
import PerfilEmpresa from '@/components/business/PerfilEmpresa';
import { Estado, Campo, Mensagem, useDados, useAccao } from '@/components/servicos/Base';

const PAPEL = { ADMIN: 'Administrador', EDITOR: 'Editor', PUBLICIDADE: 'Publicidade', RECRUTADOR: 'Recrutador', GESTOR: 'Gestor', VENDEDOR: 'Vendedor' };

export default function Equipa() {
  const { d, erro, carregar } = useDados('/business/team');
  const { ocupado, msg, correr } = useAccao(carregar);
  const convidar = async (e) => { e.preventDefault(); const el = e.currentTarget; if (await correr(() => request('POST', '/business/team', { body: Object.fromEntries(new FormData(el)) }), 'Convite registado.')) el.reset(); };
  const sair = (l) => correr(() => request('DELETE', `/business/team/${l.ownerId}/${l.memberId}`), 'Removido.');
  return (<>
    <details className="sv-card">
      <summary><b>Equipa</b></summary>
      <Estado d={d} erro={erro} tentar={carregar} />
      <form onSubmit={convidar}>
        <Campo rotulo="Nome de utilizador" name="username" required />
        <Campo rotulo="Função" name="role" como="select" ajuda="O administrador edita a empresa, publica, anuncia e recruta. Só o proprietário gere a equipa."><option value="ADMIN">Administrador</option><option value="EDITOR">Editor</option><option value="PUBLICIDADE">Publicidade</option><option value="RECRUTADOR">Recrutador</option></Campo>
        <button className="mk-btn" disabled={ocupado}>Convidar</button>
      </form>
      <Mensagem m={msg} />
      {d?.equipa?.map((l) => <p key={l.memberId}>@{l.nome} · {PAPEL[l.role] || l.role}{l.accepted ? '' : ' · pendente'} <button type="button" className="mk-perigo" onClick={() => sair(l)}>Remover</button></p>)}
      {d?.minhas?.map((l) => <p key={l.ownerId}>Empresa de @{l.nome} · {PAPEL[l.role] || l.role} {!l.accepted && <button type="button" className="mk-btn mk-mini" onClick={() => correr(() => request('POST', `/business/team/${l.ownerId}/accept`, { body: {} }), 'Convite aceite.')}>Aceitar</button>} <button type="button" className="mk-perigo" onClick={() => sair(l)}>Sair</button></p>)}
    </details>
    {d?.minhas?.filter((l) => l.accepted && l.pode?.includes('editarPerfil')).map((l) => <PerfilEmpresa key={l.ownerId} empresa={l.ownerId} nome={l.nome} />)}
  </>);
}
