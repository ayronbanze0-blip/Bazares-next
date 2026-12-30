'use client';
import { Campo } from '@/components/servicos/Base';
import { request } from '@/lib/api';

// Valor para datetime-local no fuso do aparelho.
const local = (d) => (d ? new Date(new Date(d) - new Date(d).getTimezoneOffset() * 60000).toISOString().slice(0, 16) : '');

export default function Entrevista({ c, ocupado, correr }) {
  const guardar = (e) => {
    e.preventDefault(); const v = Object.fromEntries(new FormData(e.currentTarget));
    correr(() => request('PUT', `/jobs/applications/${c.id}/interview`, { body: { at: v.at ? new Date(v.at).toISOString() : '', note: v.note } }), v.at ? 'Entrevista guardada.' : 'Entrevista desmarcada.');
  };
  return (
    <details>
      <summary>{c.interviewAt ? `Entrevista: ${new Date(c.interviewAt).toLocaleString('pt-MZ')}` : 'Marcar entrevista'}</summary>
      <form key={c.interviewAt || ''} onSubmit={guardar}>
        <Campo rotulo="Data e hora (vazio desmarca)" name="at" type="datetime-local" defaultValue={local(c.interviewAt)} />
        <Campo rotulo="Local ou ligação" name="note" maxLength={200} defaultValue={c.interviewNote || ''} />
        <button className="mk-btn mk-mini" disabled={ocupado}>Guardar</button>
      </form>
    </details>
  );
}
