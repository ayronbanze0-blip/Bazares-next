import FeedParaTi from '@/components/social/FeedParaTi';
import HomeSwitch from '@/components/home/HomeSwitch';
import ErrorBoundary from '@/components/ErrorBoundary';

export const metadata = { title: 'Feed', description: 'Novidades das lojas e pessoas que segue, e sugestões feitas para si na Sokofy.', alternates: { canonical: '/feed' } };

// Com sessão é o mesmo ecrã do home.html do vanilla (carteira, compositor, histórias, atalhos e feed); visitante vê o feed público.
export default function Page() {
  return <HomeSwitch landing={<div className="pg-body hm"><h1 className="sr-only">Feed</h1><ErrorBoundary nome="feed"><FeedParaTi /></ErrorBoundary></div>} />;
}
