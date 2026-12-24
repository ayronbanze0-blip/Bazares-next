export default function Loading() {
  return (
    <div className="pg-pp"><div className="pg-body hm pp-page" id="pp-view" aria-busy="true">
      <div id="pp-grid" className="p-grid pp-grid">
        {[0, 1, 2, 3].map((i) => <div key={i} className="skel-card"><div className="skel skel-img" /><div style={{ padding: '10px 0 4px' }}><div className="skel skel-text" style={{ width: '55%' }} /><div className="skel skel-title" style={{ width: '80%' }} /><div className="skel skel-text" style={{ width: '40%' }} /></div></div>)}
      </div>
    </div></div>
  );
}
