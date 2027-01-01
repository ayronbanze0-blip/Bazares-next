import ColeccaoPartilhada from '@/components/ColeccaoPartilhada';
export const metadata = { title: 'Colecção partilhada', robots: { index: false, follow: false } };
export default async function Page({ params }) { const { codigo } = await params; return <div className="pg-body"><ColeccaoPartilhada codigo={codigo} /></div>; }
