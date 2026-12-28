import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const DATA = path.join(ROOT, 'data');
const vendors = [
  ['Cirrus Logic', 'cirrus.json', 'digest-cirrus.json', 'cirrus-index-manifest.json'],
  ['Silicon Labs', 'silabs.json', 'digest-silabs.json', 'silabs-index-manifest.json'],
  ['TE Connectivity', 'te-connectivity.json', 'digest-te-connectivity.json', 'te-connectivity-index-manifest.json'],
  ['Molex', 'molex.json', 'digest-molex.json', 'molex-index-manifest.json'],
  ['AMD Xilinx', 'xilinx.json', 'digest-xilinx.json', 'xilinx-index-manifest.json'],
  ['Intel Altera', 'altera.json', 'digest-altera.json', 'altera-index-manifest.json'],
  ['TDK', 'tdk.json', 'digest-tdk.json', 'tdk-index-manifest.json'],
  ['Murata', 'murata.json', 'digest-murata.json', 'murata-index-manifest.json'],
  ['Vishay', 'vishay.json', 'digest-vishay.json', 'vishay-index-manifest.json'],
  ['ADI (Maxim)', 'adi-maxim.json', 'digest-adi-maxim.json', 'adi-maxim-index-manifest.json']
];
let failed = false;
let total = 0;

for (const [label, dataFile, digestFile, manifestFile] of vendors) {
  try {
    const data = JSON.parse(fs.readFileSync(path.join(DATA, dataFile), 'utf8'));
    const digest = JSON.parse(fs.readFileSync(path.join(DATA, digestFile), 'utf8'));
    const manifest = JSON.parse(fs.readFileSync(path.join(DATA, manifestFile), 'utf8'));
    if (!Array.isArray(data.docs) || !data.docs.length) throw new Error('docs empty');
    const ids = new Set();
    for (const doc of data.docs) {
      if (!doc.id || ids.has(doc.id)) throw new Error(`duplicate or empty id: ${doc.id}`);
      ids.add(doc.id);
      if (!doc.title || !doc.url) throw new Error(`${doc.id} missing title/url`);
      if (!/^https?:\/\//i.test(doc.url)) throw new Error(`${doc.id} invalid url`);
      if (!digest[doc.id]) throw new Error(`${doc.id} missing digest`);
      const d = digest[doc.id];
      if (!d.summary || !Array.isArray(d.points) || !d.points.length) throw new Error(`${doc.id} incomplete digest`);
    }
    if (!manifest || typeof manifest !== 'object') throw new Error('manifest invalid');
    total += data.docs.length;
    console.log(`OK ${label}: ${data.docs.length} docs`);
  } catch (e) {
    console.error(`FAIL ${label}: ${e.message}`);
    failed = true;
  }
}

console.log(`TOTAL ${total}`);
if (failed) process.exit(1);
