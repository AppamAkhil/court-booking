const { readDb } = require('./db');

function applyRules(basePrice, court, bookingStart) {
  const db = readDb();
  const rules = db.pricingRules.filter(r=>r.enabled);
  let breakdown = { basePrice: basePrice, modifiers: [], total: basePrice };
  const hour = bookingStart.getHours();
  const day = bookingStart.getDay();

  for (const r of rules) {
    if (r.type === 'multiplier' && typeof r.hourStart === 'number') {
      if (hour >= r.hourStart && hour < r.hourEnd) {
        const prev = breakdown.total;
        breakdown.total = breakdown.total * r.multiplier;
        breakdown.modifiers.push({id:r.id, name:r.name, type:'multiplier', multiplier:r.multiplier, before:prev, after:breakdown.total});
      }
    } else if (r.type === 'surcharge') {
      if (r.days && r.days.includes(day)) {
        breakdown.total += r.surcharge;
        breakdown.modifiers.push({id:r.id, name:r.name, type:'surcharge', amount:r.surcharge});
      } else if (r.courtType && court.type === r.courtType) {
        breakdown.total += r.surcharge;
        breakdown.modifiers.push({id:r.id, name:r.name, type:'surcharge', amount:r.surcharge});
      }
    }
  }

  // round to 2 decimals
  breakdown.total = Math.round((breakdown.total + Number.EPSILON) * 100) / 100;
  return breakdown;
}

module.exports = { applyRules };
