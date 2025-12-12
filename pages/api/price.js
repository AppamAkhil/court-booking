import { readFileSync } from 'fs';
import path from 'path';

export default function handler(req,res){
  const { courtId, start } = req.body;
  const p = path.join(process.cwd(),'data','db.json');
  const db = JSON.parse(readFileSync(p,'utf-8'));
  const court = db.courts.find(c=>c.id===courtId);
  if(!court) return res.status(400).json({message:'court not found'});
  const startDate = new Date(start);
  // naive pricing logic same as backend lib
  let total = court.price;
  const modifiers = [];
  // weekend surcharge
  const day = startDate.getDay();
  const hour = startDate.getHours();
  db.pricingRules.filter(r=>r.enabled).forEach(r=>{
    if(r.type==='multiplier' && r.hourStart!==undefined){
      if(hour>=r.hourStart && hour<r.hourEnd){ const before=total; total = total * r.multiplier; modifiers.push({name:r.name, type:'multiplier', multiplier:r.multiplier, before, after:total}); }
    } else if(r.type==='surcharge'){
      if(r.days && r.days.includes(day)){ total += r.surcharge; modifiers.push({name:r.name, type:'surcharge', amount:r.surcharge}); }
      else if(r.courtType && r.courtType===court.type){ total += r.surcharge; modifiers.push({name:r.name, type:'surcharge', amount:r.surcharge}); }
    }
  });
  total = Math.round((total+Number.EPSILON)*100)/100;
  res.json({ basePrice: court.price, modifiers, total });
}
