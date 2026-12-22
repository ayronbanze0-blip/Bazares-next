import '@/app/styles/vanilla/pages/feed.css';
import FeedParaTi from '@/components/social/FeedParaTi';
import Historias from '@/components/social/Historias';
import ErrorBoundary from '@/components/ErrorBoundary';

export const metadata = { title: 'Feed', description: 'Novidades das lojas e pessoas que segue, e sugestões feitas para si na Sokofy.', alternates: { canonical: '/feed' } };

export default function Page() {
  return (
    <div className="nx-wrap">
      <h1 className="nx-h">Feed</h1>
      <ErrorBoundary nome="historias" compacto><Historias /></ErrorBoundary>
      <ErrorBoundary nome="feed"><FeedParaTi /></ErrorBoundary>
    </div>
  );
}
