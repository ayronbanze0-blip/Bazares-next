'use client';
import { useEffect } from 'react';
import { Campo, useDados } from '@/components/servicos/Base';

// `nomear`: para vagas e eventos, escreve o nome escolhido no campo de empresa ou organizador.
export default function PublicarComo({ valor, mudar, nomear, name, vazio, para = 'publicar' }) {
  const { d } = useDados('/business/identities');
  const lista = (d?.identidades || []).filter((i) => !i.pode || i.pode.includes(para));
  const chave = `bz_publicar_${para}`;
  let guardada = '';
  try { const k = localStorage.getItem(chave); if (lista.some((i) => i.key === k)) guardada = k; } catch {}
  const lembrar = (k) => { try { localStorage.setItem(chave, k); } catch {} };
  useEffect(() => { if (guardada && !nomear && !name) mudar?.(guardada); }, [guardada]); // eslint-disable-line react-hooks/exhaustive-deps
  if (lista.length < 2) return null;
  const tipo = (k) => (k === 'pessoa' ? 'Pessoal' : k === 'bazar' ? 'O meu Bazar' : 'Empresa');
  return (
    <Campo rotulo="Publicar como" como="select" name={name} {...(nomear || name ? { defaultValue: nomear ? '' : guardada } : { value: valor })} onChange={(e) => (lembrar(e.target.value), nomear ? nomear(e.target.form, lista.find((i) => i.key === e.target.value)?.nome || '') : mudar?.(e.target.value))}>
      {(nomear || vazio) && <option value="">{vazio || 'Escrever o nome'}</option>}
      {lista.map((i) => <option key={i.key} value={i.key}>{i.nome} · {tipo(i.key)}</option>)}
    </Campo>
  );
}
