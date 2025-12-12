import { useEffect, useState } from 'react';
import { format, addMinutes } from 'date-fns';

function fetchJson(url, opts){ return fetch(url, opts).then(r=>r.json()); }

export default function Home(){
  const [date, setDate] = useState(() => new Date().toISOString().slice(0,10));
  const [courts, setCourts] = useState([]);
  const [coaches, setCoaches] = useState([]);
  const [equipment, setEquipment] = useState([]);
  const [slots, setSlots] = useState([]);
  const [selected, setSelected] = useState(null);
  const [selectedEquip, setSelectedEquip] = useState({});
  const [selectedCoach, setSelectedCoach] = useState('');
  const [priceBreakdown, setPriceBreakdown] = useState(null);

  useEffect(()=>{ fetchJson('/api/courts').then(setCourts); fetchJson('/api/coaches').then(setCoaches); fetchJson('/api/equipment').then(setEquipment); }, []);

  useEffect(()=>{ // generate simple hourly slots 8am-10pm
    const d = new Date(date);
    const arr=[];
    for(let h=8; h<22; h++){
      const start = new Date(d); start.setHours(h,0,0,0);
      const end = new Date(d); end.setHours(h+1,0,0,0);
      arr.push({start,end,label: format(start,'hh:00 a') + ' - ' + format(end,'hh:00 a')});
    }
    setSlots(arr);
  },[date]);

  useEffect(() => {
  if (!selected) return;

  if (!selected.start) return; // prevent undefined errors
  const startDate = new Date(selected.start);

  if (isNaN(startDate.getTime())) {
    console.warn("Invalid start date:", selected.start);
    return; // prevent runtime crash
  }

  const payload = {
    courtId: selected.courtId,
    start: startDate.toISOString()
  };

  fetch('/api/price', {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify(payload)
  })
    .then(r => r.json())
    .then(setPriceBreakdown);
}, [selected, selectedEquip, selectedCoach]);

 function chooseSlot(slot, court) {
  const start = new Date(slot.start);
  const end = new Date(slot.end);

  setSelected({
    courtId: court.id,
    court,
    start,
    end,
    label: slot.label
  });

  setSelectedEquip({});
  setSelectedCoach('');
}

  async function confirm(){
    if(!selected) return alert('pick slot + court');
    // build equipment map
    const equipMap = {};
    Object.keys(selectedEquip).forEach(id=>{
      const q = Number(selectedEquip[id]||0);
      if(q>0) equipMap[id]=q;
    });
    const payload = {
      user: { name: 'Guest' },
      courtId: selected.courtId,
      start: new Date(selected.start).toISOString(),
      end: new Date(selected.end).toISOString(),
      equipment: equipMap,
      coachId: selectedCoach || null
    };
    const res = await fetch('/api/bookings', { method:'POST', headers:{'content-type':'application/json'}, body:JSON.stringify(payload) });
    const data = await res.json();
    if(res.ok) { alert('Booked! id: ' + data.id); window.location.reload(); } else alert('Error: ' + data.message);
  }

  return (
    <div className="container">
      <header className="header">
        <h1 className="text-2xl font-bold">Acorn Globus — Court Booking</h1>
        <a href="/admin" className="btn btn-primary">Admin</a>
      </header>

      <div className="grid grid-cols-3 gap-4">
        <div className="card">
          <label className="block small">Select date</label>
          <input type="date" value={date} onChange={e=>setDate(e.target.value)} className="mt-2 p-2 border rounded w-full"/>
          <div className="mt-4">
            <h3 className="font-semibold">Courts</h3>
            {courts.map(c=>(
              <div key={c.id} className="mt-2 p-2 border rounded flex justify-between items-center">
                <div>
                  <div className="font-medium">{c.name}</div>
                  <div className="small">{c.type} • Base ${c.price}/hr</div>
                </div>
                <div>
                  <button className="btn btn-primary" onClick={()=>setSelected({...selected, courtId:c.id, court:c})}>Pick</button>
                </div>
              </div>
            ))}
          </div>
        </div>

        <div className="card col-span-2">
          <h3 className="font-semibold">Time slots</h3>
          <div className="grid grid-cols-3 gap-3 mt-3">
            {slots.map(slot=>(
              <div key={slot.label} className="p-2 border rounded">
                <div className="font-medium">{slot.label}</div>
                <div className="small mt-1">Pick court to see price / availability</div>
                <div className="mt-2 space-x-2">
                  {courts.map(c=>(
                    <button key={c.id} className="btn small" onClick={()=>chooseSlot(slot,c)}>{c.name}</button>
                  ))}
                </div>
              </div>
            ))}
          </div>

          {selected && (
            <div className="mt-4 p-3 border rounded">
              <div className="flex justify-between">
                <div>
                  <div className="font-semibold">Selected</div>
                  <div className="small">{selected.courtId} — {selected.label} on {date}</div>
                </div>
                <div>
                  <button className="btn" onClick={()=>setSelected(null)}>Clear</button>
                </div>
              </div>

              <div className="mt-3">
                <h4 className="font-medium">Add Equipment</h4>
                <div className="grid grid-cols-2 gap-2 mt-2">
                  {equipment.map(eq=>(
                    <div key={eq.id} className="p-2 border rounded">
                      <div className="font-medium">{eq.name} (${eq.unitPrice}) • stock {eq.stock}</div>
                      <input type="number" min="0" max={eq.stock} value={selectedEquip[eq.id]||0} onChange={e=>setSelectedEquip({...selectedEquip, [eq.id]: e.target.value})} className="mt-2 p-1 border rounded w-full"/>
                    </div>
                  ))}
                </div>
              </div>

              <div className="mt-3">
                <h4 className="font-medium">Add Coach</h4>
                <select value={selectedCoach} onChange={e=>setSelectedCoach(e.target.value)} className="mt-2 p-2 border rounded w-full">
                  <option value="">No Coach</option>
                  {coaches.map(c=> <option key={c.id} value={c.id}>{c.name} — ${c.fee}</option>)}
                </select>
              </div>

              <div className="mt-3">
                <h4 className="font-medium">Live Price</h4>
                {priceBreakdown ? (
                  <div className="p-2 border rounded">
                    <div>Base: ${priceBreakdown.basePrice}</div>
                    <div className="small">Modifiers:</div>
                    <ul className="small">
                      {priceBreakdown.modifiers.map((m,idx)=>(<li key={idx}>{m.name} {m.type==='multiplier'?`x${m.multiplier}`: `+ $${m.amount||''}`}</li>))}
                    </ul>
                    <div className="font-semibold mt-2">Total: ${priceBreakdown.total}</div>
                  </div>
                ) : <div className="small">Pick a court & slot to calculate price</div>}
              </div>

              <div className="mt-4">
                <button className="btn btn-primary" onClick={confirm}>Confirm Booking</button>
              </div>
            </div>
          )}

        </div>
      </div>
    </div>
  );
}
