import { useEffect, useState } from 'react';

function fetchJson(url, opts){ return fetch(url, opts).then(r=>r.json()); }

export default function Admin(){
  const [db, setDb] = useState(null);
  const [reload, setReload] = useState(0);

  useEffect(()=>{ fetchJson('/api/admin/all').then(setDb); },[reload]);

  async function toggleRule(id){
    await fetch('/api/admin/toggle-rule', { method:'POST', headers:{'content-type':'application/json'}, body:JSON.stringify({id})});
    setReload(r=>r+1);
  }

  return (
    <div className="container">
      <header className="header"><h1 className="text-2xl font-bold">Admin Dashboard</h1><a href="/" className="btn">Home</a></header>
      {!db ? <div>Loading...</div> : (
        <div className="grid grid-cols-2 gap-4">
          <div className="card">
            <h3 className="font-semibold">Courts</h3>
            {db.courts.map(c=> <div key={c.id} className="mt-2"><strong>{c.name}</strong> — {c.type} • ${c.price}</div>)}
          </div>

          <div className="card">
            <h3 className="font-semibold">Pricing Rules</h3>
            {db.pricingRules.map(r=>(
              <div key={r.id} className="mt-2 p-2 border rounded flex justify-between items-center">
                <div>
                  <div className="font-medium">{r.name}</div>
                  <div className="small">Type: {r.type} • Enabled: {String(r.enabled)}</div>
                </div>
                <div>
                  <button className="btn" onClick={()=>toggleRule(r.id)}>{r.enabled ? 'Disable' : 'Enable'}</button>
                </div>
              </div>
            ))}
          </div>

          <div className="card col-span-2">
            <h3 className="font-semibold">Bookings</h3>
            {db.bookings.length===0 ? <div className="small">No bookings yet</div> : db.bookings.map(b=>(
              <div key={b.id} className="mt-2 p-2 border rounded">
                <div><strong>{b.id}</strong> — {b.user?.name}</div>
                <div className="small">{b.courtId} • {new Date(b.start).toLocaleString()} - {new Date(b.end).toLocaleString()}</div>
                <div className="small">Total: ${b.pricingBreakdown?.total || 'n/a'}</div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
