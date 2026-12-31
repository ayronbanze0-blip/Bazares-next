'use client';
import { useState } from 'react';
import { request } from '@/lib/api';
import { perguntar } from '@/lib/camadas';
import { Estado, Campo, Mensagem, useDados, useAccao } from '@/components/servicos/Base';

function Procurar() {
  const { d, erro, carregar } = useDados('/jobs/talent');
  return (<>
    <Estado d={d} erro={erro} tentar={carregar} />
    {d?.talents && !d.talents.length && <p className="mk-vazio">Ainda não há candidatos na base.</p>}
    {d?.talents?.map((t) => (
      <article key={t.userId} className="sv-card">
        <h3>{t.name}</h3><small>{t.title} · {t.zone}</small>
        <p>{t.skills}</p>
        <a className="btn btn-ghost btn-sm" href={`tel:${t.phone}`}>Ligar {t.phone}</a>
      </article>
    ))}
  </>);
}

export default function Talentos({ user }) {
  const { d, erro, carregar } = useDados('/jobs/talent/me');
  const { ocupado, msg, correr } = useAccao(carregar);
  const [ver, setVer] = useState(false);
  const p = d?.profile;
  const guardar = (e) => {
    e.preventDefault(); const v = Object.fromEntries(new FormData(e.currentTarget));
    correr(() => request('PUT', '/jobs/talent', { body: { ...v, consent: !!v.consent } }), 'O seu perfil está na base de talentos.');
  };
  const sair = async () => { if (await perguntar('Sair da base de talentos?', { perigo: true })) correr(() => request('DELETE', '/jobs/talent'), 'O seu perfil foi apagado da base.'); };
  return (<>
    <Estado d={d} erro={erro} tentar={carregar} />
    <Mensagem m={msg} />
    {d && (
      <form key={p?.consentAt || 'novo'} className="sv-card" onSubmit={guardar}>
        <h3 className="mk-h">{p ? 'O meu perfil de talento' : 'Entrar na base de talentos'}</h3>
        <Campo rotulo="Nome" name="name" required maxLength={80} defaultValue={p?.name || user?.name || ''} />
        <Campo rotulo="Profissão" name="title" required maxLength={100} defaultValue={p?.title || ''} />
        <Campo rotulo="Zona" name="zone" required maxLength={60} defaultValue={p?.zone || ''} />
        <Campo rotulo="Competências" name="skills" como="textarea" rows={3} required maxLength={300} defaultValue={p?.skills || ''} />
        <Campo rotulo="Telefone" name="phone" inputMode="tel" required maxLength={20} defaultValue={p?.phone || user?.phone || ''} />
        <label><input type="checkbox" name="consent" required defaultChecked={!!p} /> Autorizo que quem tem vagas activas veja estes dados, incluindo o telefone.</label>
        <button className="mk-btn" disabled={ocupado}>Guardar</button>
        {p && <button type="button" className="mk-perigo" disabled={ocupado} onClick={sair}>Sair da base</button>}
      </form>
    )}
    <button type="button" className="btn btn-ghost btn-sm" onClick={() => setVer(!ver)}>{ver ? 'Fechar a lista' : 'Procurar candidatos (tenho uma vaga)'}</button>
    {ver && <Procurar />}
  </>);
}
