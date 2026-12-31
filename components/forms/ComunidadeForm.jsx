'use client';
import { useHistorico } from '@/lib/historico';
import { useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import { request } from '@/lib/api';
import { comprimir } from '@/lib/imagem';
import Campo, { Erro } from '@/components/auth/Campo';
import SelectFolha from '@/components/ui/SelectFolha';

export default function ComunidadeForm() {
  const router = useRouter();
  const [f, setF, barraF, baseF] = useHistorico({ name: '', description: '', privacy: 'PUBLIC', joinApproval: 'false', rules: '', category: '' });
  const [capa, setCapa] = useState(null);
  const [erro, setErro] = useState('');
  const [busy, setBusy] = useState(false);
  const unica = useRef(false);
  const set = (k) => (v) => setF((o) => ({ ...o, [k]: v }));
  async function enviar(e) {
    e.preventDefault();
    if (busy || unica.current) return;
    if (f.name.trim().length < 3) return setErro('Dê um nome ao grupo (mínimo 3 letras).');
    setErro(''); setBusy(true); unica.current = true;
    try {
      const fd = new FormData();
      fd.append('name', f.name.trim()); fd.append('description', f.description.trim()); fd.append('privacy', f.privacy); fd.append('joinApproval', f.joinApproval);
      if (f.category.trim()) fd.append('category', f.category.trim());
      if (f.rules.trim()) fd.append('rules', f.rules.trim());
      if (capa) fd.append('cover', await comprimir(capa));
      const r = await request('POST', '/groups', { body: fd });
      const g = r?.data?.group || r?.data;
      router.replace(g?.slug || g?.id ? `/comunidades/${g.slug || g.id}` : '/comunidades');
    } catch (er) { unica.current = false; setBusy(false); setErro(er?.message || 'Não foi possível criar o grupo.'); }
  }
  return (
    <form onSubmit={enviar} noValidate>{barraF}
      <Erro msg={erro} />
      <Campo label="Nome" name="name" value={f.name} onChange={set('name')} maxLength={80} required />
      <div className="fg"><label htmlFor="d">Descrição</label><textarea id="d" className="input" rows={3} maxLength={500} value={f.description} onChange={(e) => set('description')(e.target.value)} /></div>
      <Campo label="Categoria (opcional)" name="category" value={f.category} onChange={set('category')} maxLength={60} />
      <div className="fg"><label htmlFor="p">Privacidade</label><SelectFolha titulo="Privacidade" id="p" value={f.privacy} onChange={(e) => set('privacy')(e.target.value)}><option value="PUBLIC">Pública — qualquer pessoa vê e pode entrar</option><option value="PRIVATE">Privada — só quem tem a ligação vê o conteúdo</option></SelectFolha></div>
      <div className="fg"><label htmlFor="a">Entrada</label><SelectFolha titulo="Entrada" id="a" value={f.joinApproval} onChange={(e) => set('joinApproval')(e.target.value)}><option value="false">Livre — qualquer pessoa entra logo</option><option value="true">Com aprovação — aceita cada pedido</option></SelectFolha></div>
      <div className="fg"><label htmlFor="r">Regras (opcional)</label><textarea id="r" className="input" rows={3} maxLength={1000} value={f.rules} onChange={(e) => set('rules')(e.target.value)} /></div>
      <div className="fg"><label htmlFor="c">Capa (opcional)</label><input id="c" type="file" accept="image/*" onChange={(e) => setCapa(e.target.files?.[0] || null)} /></div>
      <button className="btn btn-primary" type="submit" disabled={busy} style={{ width: '100%' }}>{busy ? 'A criar…' : 'Criar grupo'}</button>
    </form>
  );
}
