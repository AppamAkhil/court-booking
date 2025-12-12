const fs = require('fs');
const path = require('path');
const DB_PATH = path.join(process.cwd(), 'data', 'db.json');

function readDb() {
  const raw = fs.readFileSync(DB_PATH, 'utf-8');
  return JSON.parse(raw);
}

function writeDb(json) {
  fs.writeFileSync(DB_PATH, JSON.stringify(json, null, 2), 'utf-8');
}

module.exports = { readDb, writeDb };
