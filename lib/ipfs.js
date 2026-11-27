// Almacenamiento de imagen + metadata HIP-412.
// Con PINATA_JWT se publica en IPFS (recomendado). Sin él, se sirve desde este servidor.
import fs from 'node:fs'
import path from 'node:path'
import { UPLOADS_DIR } from './store.js'

const JWT = () => process.env.PINATA_JWT
export const usingIpfs = () => Boolean(JWT())

async function pinata(url, init) {
  const res = await fetch(url, {
    ...init,
    headers: { Authorization: `Bearer ${JWT()}`, ...(init.headers || {}) }
  })
  if (!res.ok) throw new Error(`Pinata: ${res.status} ${(await res.text()).slice(0, 200)}`)
  return res.json()
}

export async function storeImage(buffer, filename, mimetype) {
  if (usingIpfs()) {
    const form = new FormData()
    form.append('file', new Blob([new Uint8Array(buffer)], { type: mimetype }), filename)
    form.append('pinataOptions', JSON.stringify({ cidVersion: 1 }))
    const r = await pinata('https://api.pinata.cloud/pinning/pinFileToIPFS', { method: 'POST', body: form })
    return { uri: `ipfs://${r.IpfsHash}`, httpUrl: gateway(r.IpfsHash) }
  }
  fs.writeFileSync(path.join(UPLOADS_DIR, filename), buffer)
  return { uri: `/media/${filename}`, httpUrl: `/media/${filename}` }
}

export async function storeMetadata(json, id, publicUrl) {
  if (usingIpfs()) {
    const r = await pinata('https://api.pinata.cloud/pinning/pinJSONToIPFS', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ pinataContent: json, pinataMetadata: { name: `lacre-${id}` }, pinataOptions: { cidVersion: 1 } })
    })
    return `ipfs://${r.IpfsHash}`
  }
  fs.writeFileSync(path.join(UPLOADS_DIR, `${id}.json`), JSON.stringify(json, null, 2))
  return `${publicUrl.replace(/\/$/, '')}/media/${id}.json`
}

export function gateway(cid) {
  return `https://gateway.pinata.cloud/ipfs/${cid.replace(/^ipfs:\/\//, '')}`
}
