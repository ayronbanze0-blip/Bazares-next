'use client';
import { useEffect, useState } from 'react';
import Link from 'next/link';
import { request } from '@/lib/api';
import { mt } from '@/lib/format';
import { juntarCampos } from '@/lib/juntar-campos';
import { useSession } from '@/lib/session';
import { Campo, Estado, useDados } from '@/components/servicos/Base';
import { Tela, Titulo } from '@/components/mk/Pecas';

export default function Candidatar({ id }) {
  const { user } = useSession();
  const { d, erro, carregar } = useDados('/jobs');
  const [ocupado, setOcupado] = useState(false), [falha, setFalha] = useState(''), [feito, setFeito] = useState(false);
  const j = d?.jobs?.find((x) => String(x.id) === id);
  // Conta a visita à vaga; o servidor não conta o dono nem repetições.
  useEffect(() => { request('POST', `/jobs/${id}/view`, { body: {} }).catch(() => {}); }, [id]);
  const enviar = async (e) => {
    e.preventDefault(); setFalha('');
    const { formacao, experiencia, competencias, certificados, cv, ...v } = Object.fromEntries(new FormData(e.currentTarget));
    v.message = juntarCampos(v.message, [['Formação', formacao], ['Experiência', experiencia], ['Competências', competencias], ['Certificados', certificados]]);
    if (v.message.length > 1000) return setFalha('A candidatura passa das 1000 letras. Encurte um pouco.');
    if (cv?.size && (cv.type !== 'application/pdf' || cv.size > 3 * 1024 * 1024)) return setFalha('O CV tem de ser um PDF até 3 MB.');
    setOcupado(true);
    try { await request('POST', `/jobs/${j.id}/apply`, { body: v });
      if (cv?.size) {
        const corpo = new FormData(); corpo.append('cv', cv);
        await request('POST', `/jobs/${j.id}/cv`, { body: corpo }).catch(() => { throw new Error('A candidatura foi enviada, mas o CV não. Junte um link ou contacte o empregador.'); });
      }
      setFeito(true); }
    catch (x) { setFalha(x?.message || 'Não foi possível enviar a candidatura.'); }
    setOcupado(false);
  };
  return (
    <Tela>
      <Titulo icone="tools" titulo="Candidatar-me" frase={j ? `${j.title} · ${j.company}` : 'Soko Jobs'} />
      <Estado d={d} erro={erro} tentar={carregar} />
      {d && !j && <div className="mk-caixa"><b>Vaga indisponível</b><Link className="mk-btn" href="/vagas">Ver vagas</Link></div>}
      {j && j.employerId === user?.id && <p className="mk-caixa">Esta vaga é sua.</p>}
      {j && j.employerId !== user?.id && (feito ? (
        <div className="mk-caixa">
          <b>Candidatura enviada</b>
          <p>Acompanhe o estado em «As minhas», na página de vagas.</p>
          <Link className="mk-btn" href="/vagas">Voltar às vagas</Link>
        </div>
      ) : (<>
        <div className="mk-caixa">
          <b>{j.title}</b>
          <span className="mk-sub">{j.zone} · {j.contract}</span>
          {j.salaryMin != null && <span className="mk-sub">Desde {mt(j.salaryMin)}</span>}
          <details><summary>Ver descrição</summary><p style={{ whiteSpace: 'pre-wrap' }}>{j.description}</p></details>
        </div>
        <form className="mk-caixa" onSubmit={enviar}>
          <Campo rotulo="O seu nome" name="name" required maxLength={80} defaultValue={user?.name || ''} />
          <Campo rotulo="Telefone" name="phone" type="tel" required maxLength={20} defaultValue={user?.phone || ''} />
          <Campo rotulo="Porque é a pessoa certa?" name="message" como="textarea" rows={4} required maxLength={1000} />
          <Campo rotulo="Formação (opcional)" name="formacao" maxLength={100} />
          <Campo rotulo="Experiência (opcional)" name="experiencia" maxLength={200} />
          <Campo rotulo="Competências (opcional)" name="competencias" maxLength={150} />
          <Campo rotulo="Link dos certificados (opcional)" name="certificados" type="url" maxLength={200} />
          <Campo rotulo="Link do CV (opcional)" name="cvUrl" type="url" placeholder="https://" />
          <label className="u-caption">CV em PDF, até 3 MB (opcional)<input className="input" name="cv" type="file" accept="application/pdf" /></label>
          {falha && <p className="alert a-err" role="alert">{falha}</p>}
          <button className="mk-btn" disabled={ocupado}>{ocupado ? 'A enviar…' : 'Enviar candidatura'}</button>
        </form>
      </>))}
    </Tela>
  );
}
