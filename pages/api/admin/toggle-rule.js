import fs from 'fs';
import path from 'path';
export default function handler(req, res){
  const { id } = req.body;
  const p = path.join(process.cwd(),'data','db.json');
  const db = JSON.parse(fs.readFileSync(p,'utf-8'));
  const r = db.pricingRules.find(x=>x.id===id);
  if(r){ r.enabled = !r.enabled; fs.writeFileSync(p, JSON.stringify(db,null,2)); res.json({ok:true}); }
  else res.status(404).json({ok:false, message:'rule not found'});
}
