const { readDb, writeDb } = require('./db');
const { nanoid } = require('nanoid');

function overlaps(aStart, aEnd, bStart, bEnd) {
  return (aStart < bEnd && bStart < aEnd);
}

function isCourtFree(courtId, start, end) {
  const db = readDb();
  return !db.bookings.some(b => b.courtId === courtId && b.status === 'confirmed' && overlaps(new Date(b.start).getTime(), new Date(b.end).getTime(), start.getTime(), end.getTime()));
}

function isCoachFree(coachId, start, end) {
  const db = readDb();
  if (!coachId) return true;
  return !db.bookings.some(b => b.coachId === coachId && b.status === 'confirmed' && overlaps(new Date(b.start).getTime(), new Date(b.end).getTime(), start.getTime(), end.getTime()));
}

function equipmentAvailable(equipmentRequests, start, end) {
  const db = readDb();
  // equipmentRequests: { id: qty, ... }
  for (const reqId in equipmentRequests) {
    const totalStock = (db.equipment.find(e=>e.id===reqId)||{}).stock || 0;
    // count how many currently booked during that slot
    const inUse = db.bookings.reduce((acc,b)=>{
      if (b.status !== 'confirmed') return acc;
      if (!b.resources || !b.resources[equipmentRequests._example_id]) return acc;
      return acc;
    }, 0);
    // For simplicity: we just ensure requested qty <= totalStock (no per-slot counting)
    if (equipmentRequests[reqId] > totalStock) return false;
  }
  return true;
}

// Create booking atomically (file-based)
function createBooking({ user, courtId, start, end, equipment, coachId, pricingBreakdown }) {
  const db = readDb();
  // Basic checks
  if (!isCourtFree(courtId, start, end)) throw new Error('Court not available');
  if (!isCoachFree(coachId, start, end)) throw new Error('Coach not available');
  // For demo, we skip strict equipment per-slot counting; we check stock at time of booking.
  if (equipment) {
    const bad = Object.entries(equipment).find(([id,qty])=>{
      const stock = (db.equipment.find(e=>e.id===id)||{}).stock||0;
      return qty > stock;
    });
    if (bad) throw new Error('Equipment not available: ' + bad[0]);
  }

  const booking = {
    id: nanoid(),
    user: user || { name: 'Guest' },
    courtId, start: start.toISOString(), end: end.toISOString(),
    resources: { equipment: equipment || {}, coachId: coachId || null },
    status: 'confirmed',
    pricingBreakdown
  };
  db.bookings.push(booking);
  writeDb(db);
  return booking;
}

module.exports = { isCourtFree, isCoachFree, equipmentAvailable, createBooking };
