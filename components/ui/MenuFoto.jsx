'use client';
import Camada from './Camada';
import Icone from '@/components/Icone';

// Menu de uma foto = openPhotoMenu do vanilla: "Ver", opções extra, "Trocar" e "Usar a câmara" (só do próprio).
export default function MenuFoto({ tipo = 'avatar', aoVer, aoTrocar, extra = [], fechar }) {
  const nome = tipo === 'capa' ? 'foto de capa' : 'foto de perfil';
  const linhas = [
    aoVer && ['eye', `Ver ${nome}`, aoVer],
    ...extra,
    aoTrocar && ['image', `Trocar ${nome}`, () => aoTrocar()],
    aoTrocar && ['camera', 'Usar a câmara', () => aoTrocar(tipo === 'capa' ? 'environment' : 'user')],
  ].filter(Boolean);
  if (!linhas.length) return null;
  return (
    <Camada rotulo="Opções da foto" fechar={fechar}>
      <div className="sheet-list">
        {linhas.map(([ico, texto, fn]) => <button key={texto} type="button" className="sheet-item" onClick={() => { fechar(); fn(); }}><Icone n={ico} s={22} w={1.8} /> <span className="sheet-item-label">{texto}</span></button>)}
        <button type="button" className="sheet-item" style={{ justifyContent: 'center', color: 'var(--t3)' }} onClick={fechar}>Cancelar</button>
      </div>
    </Camada>
  );
}
