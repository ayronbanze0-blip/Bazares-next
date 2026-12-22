import '@/app/styles/vanilla/pages/reembolsos.css';

import { REEMBOLSOS } from '@/lib/legal';
export const metadata = { title: 'Política de Reembolsos', description: 'Como funcionam devoluções e reembolsos na Sokofy.', alternates: { canonical: '/reembolsos' } };
export default function Reembolsos() { return <div dangerouslySetInnerHTML={{ __html: REEMBOLSOS }} />; }
