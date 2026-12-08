const mongoose = require('mongoose');
require('dotenv').config();
const Treaty = require('./src/models/treaty');
const Corridor = require('./src/models/corridor');
const { REAL_TREATIES, REAL_CORRIDORS } = require('./src/data/worldTaxData');

async function seed() {
  await mongoose.connect(process.env.MONGO_URI);
  await Treaty.deleteMany({});
  const insertedTreaties = await Treaty.insertMany(REAL_TREATIES);

  await Corridor.deleteMany({});
  const insertedCorridors = await Corridor.insertMany(REAL_CORRIDORS);

  console.log(`✅ Seed Done - ${insertedTreaties.length} real treaties & ${insertedCorridors.length} corridors inserted`);
  process.exit(0);
}

seed().catch(err => {
  console.error('❌ Seed failed:', err.message);
  process.exit(1);
});
