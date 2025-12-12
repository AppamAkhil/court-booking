import fs from 'fs';
import path from 'path';
import { nanoid } from 'nanoid';

const DB = path.join(process.cwd(),'data','db.json');

function overlaps(aStart,aEnd,bStart,bEnd){ return (aStart < bEnd && bStart < aEnd); }

export default function handler(req,res){
  if(req.method !== 'POST') return res.status(405).json({message:'only POST'});
  const payload = req.body;
  const db = JSON.parse(fs.readFileSync(DB,'utf-8'));
  const { courtId, start, end, equipment, coachId, user } = payload;
  const s = new Date(start), e = new Date(end);
  // checks
  const courtTaken = db.bookings.some(b=> b.courtId===courtId && b.status==='confirmed' && overlaps(new Date(b.start).getTime(), new Date(b.end).getTime(), s.getTime(), e.getTime()));
  if(courtTaken) return res.status(400).json({message:'court not available'});
  if(coachId){
    const coachTaken = db.bookings.some(b=> b.coachId===coachId && b.status==='confirmed' && overlaps(new Date(b.start).getTime(), new Date(b.end).getTime(), s.getTime(), e.getTime()));
    if(coachTaken) return res.status(400).json({message:'coach not available'});
  }
  // equipment simple check
  if(equipment){
    for(const id in equipment){
      const stock = (db.equipment.find(x=>x.id===id)||{}).stock || 0;
      if(equipment[id] > stock) return res.status(400).json({message:'equipment not available: ' + id});
    }
  }
  // compute pricing using same logic as /api/price
  const court = db.courts.find(c=>c.id===courtId);
  let total = court.price;
  const modifiers=[];
  const hour = s.getHours(); const day = s.getDay();
  db.pricingRules.filter(r=>r.enabled).forEach(r=>{
    if(r.type==='multiplier' && r.hourStart!==undefined){
      if(hour>=r.hourStart && hour<r.hourEnd){ const before=total; total = total * r.multiplier; modifiers.push({name:r.name, type:'multiplier', multiplier:r.multiplier, before, after:total}); }
    } else if(r.type==='surcharge'){
      if(r.days && r.days.includes(day)){ total += r.surcharge; modifiers.push({name:r.name, type:'surcharge', amount:r.surcharge}); }
      else if(r.courtType && r.courtType===court.type){ total += r.surcharge; modifiers.push({name:r.name, type:'surcharge', amount:r.surcharge}); }
    }
  });
  // add equipment & coach fees
  let equipmentFee = 0;
  if(equipment){
    Object.entries(equipment).forEach(([id,qty])=>{
      const eq = db.equipment.find(x=>x.id===id);
      equipmentFee += (eq.unitPrice||0) * qty;
    });
    total += equipmentFee;
  }
  if(coachId){
    const coach = db.coaches.find(x=>x.id===coachId);
    total += (coach.fee||0);
  }
  total = Math.round((total+Number.EPSILON)*100)/100;

  const booking = {
    id: nanoid(),
    user: user || { name: 'Guest' },
    courtId, start: s.toISOString(), end: e.toISOString(),
    coachId: coachId || null, equipment: equipment || {},
    status: 'confirmed',
    pricingBreakdown: { basePrice: court.price, modifiers, equipmentFee, coachFee: coachId ? (db.coaches.find(x=>x.id===coachId)||{}).fee||0 : 0, total }
  };

  db.bookings.push(booking);
  fs.writeFileSync(DB, JSON.stringify(db,null,2));
  res.json(booking);
}
