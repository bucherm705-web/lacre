// Persistencia mínima en un archivo JSON (suficiente para el prototipo).
// La fuente de verdad de propiedad y procedencia es Hedera; esto es solo un índice.
import fs from 'node:fs'
import path from 'node:path'

const DATA_DIR = path.resolve(process.env.LACRE_DATA_DIR || 'data')
const FILE = path.join(DATA_DIR, 'db.json')
const SEED_DIR = path.resolve('seed')
export const UPLOADS_DIR = path.join(DATA_DIR, 'uploads')

fs.mkdirSync(UPLOADS_DIR, { recursive: true })

// En hostings con disco efímero (Render gratis) el índice se borra al reiniciar.
// Si existe una edición de demostración en seed/, se restaura al arrancar.
// El seed no incluye los códigos secretos de las botellas: solo su hash.
if (process.env.LACRE_SEED !== 'off' && !fs.existsSync(FILE) && fs.existsSync(path.join(SEED_DIR, 'db.json'))) {
  fs.copyFileSync(path.join(SEED_DIR, 'db.json'), FILE)
  const seedUploads = path.join(SEED_DIR, 'uploads')
  if (fs.existsSync(seedUploads)) {
    for (const f of fs.readdirSync(seedUploads)) fs.copyFileSync(path.join(seedUploads, f), path.join(UPLOADS_DIR, f))
  }
}

let cache = null

export function db() {
  if (!cache) {
    cache = fs.existsSync(FILE) ? JSON.parse(fs.readFileSync(FILE, 'utf8')) : { works: [] }
  }
  return cache
}

export function save() {
  fs.writeFileSync(FILE, JSON.stringify(cache, null, 2))
}
