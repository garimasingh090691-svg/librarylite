const fs = require('fs');
const { open, DB_FILE } = require('./db');

if (fs.existsSync(DB_FILE)) fs.unlinkSync(DB_FILE);
open().close();
console.log('Database reset with sample data:', DB_FILE);
