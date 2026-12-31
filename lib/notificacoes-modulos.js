// Centro de notificações (proposta 12): o módulo sai do destino da notificação.
export const MODULOS = [['ads', 'Ads', /^\/ads\b/], ['jobs', 'Jobs', /^\/vagas\b/], ['events', 'Events', /^\/eventos\b/], ['learn', 'Learn', /^\/aprender\b/],
  ['verificacao', 'Verificação', /^\/(verificacao|soko-verification)\b/], ['pro', 'Pro', /^\/pro(\?|#|\/|$)/], ['promote', 'Promote', /^\/promote\b/], ['carteira', 'Carteira', /^\/carteira\b/]];
export const moduloDe = (caminho) => MODULOS.find(([, , re]) => re.test(String(caminho || '')))?.[0] || '';
