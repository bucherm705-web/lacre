// Persistencia mínima en un archivo JSON (suficiente para el prototipo).
// La fuente de verdad de propiedad y procedencia es Hedera; esto es solo un índice.
import fs from 'node:fs'
import path from 'node:path'

const DATA_DIR = path.resolve('data')
const FILE = path.join(DATA_DIR, 'db.json')
export const UPLOADS_DIR = path.join(DATA_DIR, 'uploads')

fs.mkdirSync(UPLOADS_DIR, { recursive: true })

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
