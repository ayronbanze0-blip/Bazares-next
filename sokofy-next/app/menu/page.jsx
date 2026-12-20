import MenuView from '@/components/home/MenuView';
export const metadata = { title: 'Menu', robots: { index: false, follow: true } };
export default function Page() { return <div className="nx-wrap" style={{ maxWidth: 560 }}><h1 className="nx-h">Menu</h1><MenuView /></div>; }
