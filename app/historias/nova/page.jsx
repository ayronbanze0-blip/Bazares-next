import TopoCriar from '@/components/criacao/TopoCriar';
import Link from 'next/link';
import Icone from '@/components/Icone';
import RequireAuth from '@/components/auth/RequireAuth';
import HistoriaEditor from '@/components/forms/HistoriaEditor';
export const metadata = { title: 'Nova história', robots: { index: false, follow: false } };
export default function Page() { return <RequireAuth><div className="sk-criar pg-body hm" style={{ maxWidth: 920 }}><TopoCriar tipo="historia" titulo="Nova história" texto="Fica visível durante 24 horas." /><header className="hm-head hm-head--row"><div className="hm-head-main"><h1 style={{ position: 'absolute', width: 1, height: 1, overflow: 'hidden', clipPath: 'inset(50%)' }}>Criar História</h1><p>Fica visível 24 horas e depois desaparece automaticamente</p></div><Link href="/rascunhos" className="btn btn-ghost btn-sm hm-head-act"><Icone n="folder" s={14} w={2} /> Rascunhos</Link></header><HistoriaEditor /></div></RequireAuth>; }
