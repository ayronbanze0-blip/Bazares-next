import Fluxo from '@/components/Fluxo';
import Pagina from '@/app/servicos/novo/page';
export default function Folha(props) { return <Fluxo titulo="Novo serviço"><div className="fl-rota"><Pagina {...props} /></div></Fluxo>; }
