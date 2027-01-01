// Užšifruoja lentos duomenis ir saugo, kad į viešą repozitoriją nepatektų nešifruoti skaičiai.
//
//   node irankiai/uzsifruoti.mjs kelias/iki/data.json   užšifruoja į docs/data.enc.js ir viską patikrina
//   node irankiai/uzsifruoti.mjs --tikrinti             patikrina failus ir ar data.enc.js atsirakina
//   node irankiai/uzsifruoti.mjs --failai               patikrina tik failus (slaptažodžio nereikia; tai leidžia pre-commit)
//
// Šifravimas: gzip, tada AES-256-GCM. Raktas išvedamas iš slaptažodžio (PBKDF2-SHA256, 600 000 kartų).
// Slaptažodis ir druska skaitomi iš failo, kurio šioje repozitorijoje nėra (LENTA_PASSPHRASE, LENTA_SALT).
// Numatytas kelias ~/.secrets/krei-marketingo-lenta.env, kitą nurodo kintamasis ENV_FILE.
// Jei slaptažodžio nėra, įrankis sustoja: atsarginės reikšmės nėra.
import { readFileSync, writeFileSync, readdirSync, statSync, existsSync } from 'node:fs';
import { dirname, join, relative } from 'node:path';
import { homedir } from 'node:os';
import { fileURLToPath } from 'node:url';
import { execFileSync } from 'node:child_process';
import { webcrypto as wc, randomBytes, createHash } from 'node:crypto';
import { gzipSync, gunzipSync } from 'node:zlib';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const DOCS = join(ROOT, 'docs');
const OUT = join(DOCS, 'data.enc.js');
const ENV = process.env.ENV_FILE || join(homedir(), '.secrets', 'krei-marketingo-lenta.env');
const ITER = 600000;
const MIN_PASS = 20;

// Vieninteliai failai, kurie gali būti šioje repozitorijoje. Viskas kita laikoma klaida,
// kad duomenų eksportas kitu vardu (pvz. data-2027-01.json, eksportas.csv) nepraslystų.
const ALLOWED = [
  /^\.gitignore$/, /^README\.md$/,
  /^docs\/(index|404)\.html$/, /^docs\/(app|gate|data\.enc)\.js$/, /^docs\/(styles|gate)\.css$/,
  /^docs\/(CNAME|\.nojekyll)$/, /^docs\/assets\/[a-z0-9-]+\.svg$/, /^docs\/assets\/fonts\/[a-z0-9-]+\.woff2$/,
  /^irankiai\/(uzsifruoti\.mjs|pavyzdiniai-duomenys\.py)$/, /^irankiai\/hooks\/pre-commit$/,
];
// Požymiai, kad tekstiniame faile guli nešifruoti lentos duomenys.
const DATA_MARKS = [/\bDEMO\s*=\s*[{[]/, /["']?days["']?\s*:\s*\[/, /spendCents["']?\s*:\s*\d/, /enquiries["']?\s*:\s*\d/];

class Stop extends Error {}
const fail = (message) => { throw new Stop(message); };

function secrets() {
  let text;
  try { text = readFileSync(ENV, 'utf8'); } catch { fail('nerandu slaptažodžio failo (ENV_FILE arba numatytas kelias)'); }
  const env = Object.fromEntries(text.split('\n')
    .filter((line) => line.includes('=') && !line.startsWith('#'))
    .map((line) => [line.slice(0, line.indexOf('=')).trim(), line.slice(line.indexOf('=') + 1).trim()]));
  const pass = env.LENTA_PASSPHRASE;
  if (!pass || pass.length < MIN_PASS) fail(`LENTA_PASSPHRASE nėra arba jis trumpesnis nei ${MIN_PASS} simbolių`);
  const salt = Buffer.from(env.LENTA_SALT || '', 'base64');
  if (salt.length < 16) fail('LENTA_SALT nėra arba ji trumpesnė nei 16 baitų');
  return { pass, salt };
}

async function deriveKey(pass, salt, usage) {
  const material = await wc.subtle.importKey('raw', new TextEncoder().encode(pass), 'PBKDF2', false, ['deriveKey']);
  return wc.subtle.deriveKey({ name: 'PBKDF2', salt, iterations: ITER, hash: 'SHA-256' },
    material, { name: 'AES-GCM', length: 256 }, false, [usage]);
}

function readPayload() {
  let text;
  try { text = readFileSync(OUT, 'utf8'); } catch { fail(`nerandu ${relative(ROOT, OUT)}`); }
  const match = text.match(/^'use strict';\nwindow\.KREI_LENTA=(\{[^\n]*\});\n$/);
  if (!match) fail('docs/data.enc.js ne tokio formato, kokį rašo šis įrankis');
  let payload;
  try { payload = JSON.parse(match[1]); } catch { fail('docs/data.enc.js sugadintas'); }
  const keys = Object.keys(payload).sort().join(',');
  const b64 = /^[A-Za-z0-9+/]+=*$/;
  if (keys !== 'ct,gz,iter,iv,kdf,salt,v' || payload.iter !== ITER || ![payload.ct, payload.iv, payload.salt].every((v) => typeof v === 'string' && b64.test(v))) {
    fail('docs/data.enc.js turi nežinomų laukų arba ne šifruotą turinį');
  }
  return payload;
}

async function decryptPayload(payload, pass) {
  const key = await deriveKey(pass, Buffer.from(payload.salt, 'base64'), 'decrypt');
  const plain = Buffer.from(await wc.subtle.decrypt({ name: 'AES-GCM', iv: Buffer.from(payload.iv, 'base64') },
    key, Buffer.from(payload.ct, 'base64')));
  return payload.gz ? gunzipSync(plain) : plain;
}

// Duomenyse leidžiami tik žinomi laukai ir skaičiai. Laisvo teksto (vardų, įmonių, adresų, telefonų) būti negali:
// vienintelis tekstas yra kanalų pavadinimai.
function validate(data) {
  const errors = [];
  const isDate = (v) => typeof v === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(v);
  const top = ['asOf', 'selectableFrom', 'dataFrom', 'defaultFrom', 'defaultTo', 'sources', 'days'];
  for (const key of Object.keys(data)) if (!top.includes(key)) errors.push(`nežinomas laukas „${key}“`);
  for (const key of top.slice(0, 5)) if (!isDate(data[key])) errors.push(`„${key}“ turi būti data YYYY-MM-DD`);
  if (!Array.isArray(data.sources) || !Array.isArray(data.days)) return errors.concat('trūksta „sources“ arba „days“');
  const ids = new Set();
  for (const source of data.sources) {
    const ok = source && Object.keys(source).sort().join(',') === 'group,id,label'
      && /^[a-z0-9_]{2,30}$/.test(source.id) && /^[a-z_]{2,20}$/.test(source.group)
      && typeof source.label === 'string' && /^[\p{L}\p{N} .·&-]{2,30}$/u.test(source.label);
    if (!ok) errors.push(`netinkamas kanalas ${JSON.stringify(source).slice(0, 60)}`); else ids.add(source.id);
  }
  const numbers = (object, where) => {
    for (const [key, value] of Object.entries(object)) {
      if (!/^[A-Za-z]{2,30}$/.test(key)) errors.push(`${where}: netinkamas lauko vardas „${String(key).slice(0, 30)}“`);
      if (typeof value !== 'number' || !Number.isFinite(value) || value < 0) errors.push(`${where}.${key}: turi būti neneigiamas skaičius`);
    }
  };
  for (const day of data.days) {
    if (errors.length > 8) break;
    if (!day || !isDate(day.date)) { errors.push('diena be datos'); continue; }
    for (const key of Object.keys(day)) if (!['date', 'sources', 'website'].includes(key)) errors.push(`${day.date}: nežinomas laukas „${key}“`);
    if (!day.sources || typeof day.sources !== 'object' || Array.isArray(day.sources)) { errors.push(`${day.date}: nėra „sources“`); continue; }
    for (const [id, row] of Object.entries(day.sources)) {
      if (!ids.has(id)) errors.push(`${day.date}: nežinomas kanalas „${String(id).slice(0, 30)}“`);
      else if (!row || typeof row !== 'object' || Array.isArray(row)) errors.push(`${day.date}.${id}: turi būti skaičių rinkinys`);
      else numbers(row, `${day.date}.${id}`);
    }
    if (day.website !== undefined) {
      if (!day.website || typeof day.website !== 'object' || Array.isArray(day.website)) errors.push(`${day.date}.website: turi būti skaičių rinkinys`);
      else numbers(day.website, `${day.date}.website`);
    }
  }
  return errors;
}

// Failų patikra: repozitorijoje ir docs/ gali būti tik ALLOWED failai, ir nė viename jų negali būti nešifruotų duomenų.
function fileScan() {
  const problems = [];
  const files = new Set();
  const walk = (dir) => {
    for (const name of readdirSync(dir)) {
      const path = join(dir, name);
      if (statSync(path).isDirectory()) walk(path); else files.add(relative(ROOT, path).split('\\').join('/'));
    }
  };
  walk(DOCS);
  // Viskas, ką git įkeltų: jau sekami failai ir nauji, kurių .gitignore nesustabdo.
  if (existsSync(join(ROOT, '.git'))) {
    const listed = execFileSync('git', ['-C', ROOT, 'ls-files', '--cached', '--others', '--exclude-standard', '-z'], { encoding: 'utf8' });
    for (const name of listed.split('\0')) if (name) files.add(name);
  }
  for (const file of [...files].sort()) {
    if (!ALLOWED.some((rule) => rule.test(file))) { problems.push(`${file}: šio failo repozitorijoje būti negali (nėra leidžiamų sąraše)`); continue; }
    if (!/\.(js|mjs|json|html|css|txt|svg|md|py)$/.test(file) || file === 'docs/data.enc.js' || !existsSync(join(ROOT, file))) continue;
    const text = readFileSync(join(ROOT, file), 'utf8');
    if (file !== 'irankiai/uzsifruoti.mjs' && DATA_MARKS.some((mark) => mark.test(text))) problems.push(`${file}: panašu į nešifruotus lentos duomenis`);
  }
  readPayload();
  return problems;
}

async function check(pass, expectedHash) {
  const problems = fileScan();
  if (problems.length) fail('rasta failų, kurių viešinti negalima:\n  ' + problems.join('\n  '));
  const payload = readPayload();
  const plain = await decryptPayload(payload, pass);
  const data = JSON.parse(plain.toString('utf8'));
  const errors = validate(data);
  if (errors.length) fail('iššifruoti duomenys neatitinka sandaros:\n  ' + errors.slice(0, 8).join('\n  '));
  if (expectedHash && createHash('sha256').update(plain).digest('hex') !== expectedHash) fail('iššifruoti duomenys nesutampa su įvestimi');
  let wrongRejected = false;
  try { await decryptPayload(payload, pass + 'x'); } catch { wrongRejected = true; }
  if (!wrongRejected) fail('neteisingas slaptažodis nebuvo atmestas');
  return { days: data.days.length, asOf: data.asOf, kb: Math.round(statSync(OUT).size / 1024) };
}

async function main() {
const arg = process.argv[2];
if (!arg) fail('nurodyk duomenų failą (data.json), --tikrinti arba --failai');

if (arg === '--failai') {
  const problems = fileScan();
  if (problems.length) fail('rasta failų, kurių viešinti negalima:\n  ' + problems.join('\n  '));
  console.log('Gerai: repozitorijoje tik leidžiami failai, nešifruotų duomenų nerasta.');
} else if (arg === '--tikrinti') {
  const result = await check(secrets().pass);
  console.log(`Gerai: tik leidžiami failai, docs/data.enc.js atsirakina (${result.days} d., iki ${result.asOf}, ${result.kb} KB), neteisingas slaptažodis atmetamas.`);
} else {
  const { pass, salt } = secrets();
  const input = readFileSync(arg);
  let data;
  try { data = JSON.parse(input.toString('utf8')); } catch { fail(`${arg} nėra JSON failas`); }
  const errors = validate(data);
  if (errors.length) fail('duomenys neatitinka sandaros (leidžiami tik suvestiniai skaičiai):\n  ' + errors.slice(0, 8).join('\n  '));
  const previous = existsSync(OUT) ? readFileSync(OUT) : null;
  const iv = randomBytes(12);
  const key = await deriveKey(pass, salt, 'encrypt');
  const ct = Buffer.from(await wc.subtle.encrypt({ name: 'AES-GCM', iv }, key, gzipSync(input, { level: 9 })));
  const payload = { v: 1, kdf: 'PBKDF2-SHA256', iter: ITER, salt: salt.toString('base64'), iv: iv.toString('base64'), gz: 1, ct: ct.toString('base64') };
  writeFileSync(OUT, `'use strict';\nwindow.KREI_LENTA=${JSON.stringify(payload)};\n`);
  try {
    const result = await check(pass, createHash('sha256').update(input).digest('hex'));
    console.log(`Užšifruota: ${Math.round(input.length / 1024)} KB duomenų → docs/data.enc.js ${result.kb} KB (${result.days} d., iki ${result.asOf}). Patikra praėjo.`);
  } catch (error) {
    // Nepavykus patikrai grąžinamas ankstesnis failas, kad sugadintas nebūtų įkeltas.
    if (previous) writeFileSync(OUT, previous);
    throw error;
  }
}
}

main().catch((error) => {
  if (!(error instanceof Stop)) throw error;
  console.error('KLAIDA: ' + error.message);
  process.exit(1);
});
