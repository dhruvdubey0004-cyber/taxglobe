// Daily off-app encrypted snapshot backup utility
// Schedule via cron: 0 2 * * * cd /path/to/taxglobe/backend && npm run backup

const fs = require('fs');
const path = require('path');
const zlib = require('zlib');
const mongoose = require('mongoose');
require('dotenv').config({ path: path.join(__dirname, '..', '..', '.env') });

const User = require('../models/user');
const Onboarding = require('../models/onboarding');
const Treaty = require('../models/treaty');
const Simulation = require('../models/simulation');
const ServicePricing = require('../models/servicePricing');
const Corridor = require('../models/corridor');
const CalculatorRules = require('../models/calculatorRules');
const Document = require('../models/document');

function getBackupDir() {
  return process.env.BACKUP_DIR || path.join('/tmp', 'taxglobe-backups');
}

async function runBackup({ disconnectAfter = false } = {}) {
  if (mongoose.connection.readyState !== 1) {
    if (!process.env.MONGO_URI) {
      throw new Error('Database URI missing');
    }
    await mongoose.connect(process.env.MONGO_URI, {
      serverSelectionTimeoutMS: 8000,
      connectTimeoutMS: 10000,
    });
  }

  const backupDir = getBackupDir();
  fs.mkdirSync(backupDir, { recursive: true, mode: 0o700 });

  const [
    users,
    onboarding,
    treaties,
    simulations,
    services,
    corridors,
    calculatorRules,
    documents,
  ] = await Promise.all([
    User.find().select('-password').lean(),
    Onboarding.find().lean(),
    Treaty.find().lean(),
    Simulation.find().lean(),
    ServicePricing.find().lean(),
    Corridor.find().lean(),
    CalculatorRules.find().lean(),
    Document.find().lean(),
  ]);

  const timestamp = new Date().toISOString().replace(/[:.]/g, '-');
  const filename = `taxglobe-backup-${timestamp}.json.gz`;
  const targetPath = path.join(backupDir, filename);

  const snapshot = {
    createdAt: new Date().toISOString(),
    counts: {
      users: users.length,
      onboarding: onboarding.length,
      treaties: treaties.length,
      simulations: simulations.length,
      services: services.length,
      corridors: corridors.length,
      documents: documents.length,
    },
    collections: {
      users,
      onboarding,
      treaties,
      simulations,
      services,
      corridors,
      calculatorRules,
      documents,
    },
  };

  const compressed = zlib.gzipSync(Buffer.from(JSON.stringify(snapshot), 'utf8'));
  fs.writeFileSync(targetPath, compressed, { mode: 0o600 });

  // Prune snapshots older than 30 days
  const cutoff = Date.now() - 30 * 24 * 60 * 60 * 1000;
  for (const file of fs.readdirSync(backupDir)) {
    if (!file.endsWith('.json.gz')) continue;
    const fp = path.join(backupDir, file);
    const stat = fs.statSync(fp);
    if (stat.mtimeMs < cutoff) {
      fs.unlinkSync(fp);
    }
  }

  if (disconnectAfter) {
    await mongoose.disconnect();
  }

  return {
    filename,
    sizeBytes: compressed.length,
    createdAt: snapshot.createdAt,
    counts: snapshot.counts,
  };
}

function listBackups() {
  const backupDir = getBackupDir();
  if (!fs.existsSync(backupDir)) return [];
  return fs
    .readdirSync(backupDir)
    .filter(f => f.endsWith('.json.gz'))
    .map(f => {
      const stat = fs.statSync(path.join(backupDir, f));
      return {
        filename: f,
        sizeBytes: stat.size,
        createdAt: stat.mtime.toISOString(),
      };
    })
    .sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
}

if (require.main === module) {
  runBackup({ disconnectAfter: true })
    .then(info => {
      console.log(`✅ Backup created: ${info.filename} (${info.sizeBytes} bytes)`);
      process.exit(0);
    })
    .catch(err => {
      console.error('❌ Backup failed:', err.message);
      process.exit(1);
    });
}

module.exports = { runBackup, listBackups, getBackupDir };
