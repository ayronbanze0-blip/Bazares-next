import Fluxo from '@/components/Fluxo';
import Pagina from '@/app/comunidades/nova/page';
export default function Folha(props) { return <Fluxo titulo="Nova comunidade"><div className="fl-rota"><Pagina {...props} /></div></Fluxo>; }
