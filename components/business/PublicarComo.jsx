'use client';
import { Campo, useDados } from '@/components/servicos/Base';

// `nomear`: para vagas e eventos, escreve o nome escolhido no campo de empresa ou organizador.
export default function PublicarComo({ valor, mudar, nomear, name, vazio, para = 'publicar' }) {
  const { d } = useDados('/business/identities');
  const lista = (d?.identidades || []).filter((i) => !i.pode || i.pode.includes(para));
  if (lista.length < 2) return null;
  const tipo = (k) => (k === 'pessoa' ? 'Pessoal' : k === 'bazar' ? 'O meu Bazar' : 'Empresa');
  return (
    <Campo rotulo="Publicar como" como="select" name={name} {...(nomear || name ? { defaultValue: '' } : { value: valor })} onChange={(e) => (nomear ? nomear(e.target.form, lista.find((i) => i.key === e.target.value)?.nome || '') : mudar?.(e.target.value))}>
      {(nomear || vazio) && <option value="">{vazio || 'Escrever o nome'}</option>}
      {lista.map((i) => <option key={i.key} value={i.key}>{i.nome} · {tipo(i.key)}</option>)}
    </Campo>
  );
}
