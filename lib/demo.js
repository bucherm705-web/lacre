// Modo simulado: misma interfaz que lib/hedera.js pero sin red. Sirve para diseñar y ensayar el pitch
// sin conexión. La entrega del hackathon DEBE correr en modo testnet (OPERATOR_ID/OPERATOR_KEY en .env).
import { db, save } from './store.js'

export const mode = 'simulado'
const OPERATOR = '0.0.1000'
const ledger = () => (db().demoLedger ||= { topics: {}, tokens: {}, counter: 7000 })
const nextId = () => `0.0.${++ledger().counter}`
const txId = () => `${OPERATOR}@${(Date.now() / 1000).toFixed(9)}`

export async function init() {
  return { operatorId: OPERATOR }
}

export async function createProvenanceTopic(memo) {
  const topicId = nextId()
  ledger().topics[topicId] = { memo, messages: [] }
  save()
  return { topicId, transactionId: txId() }
}

export async function createEditionToken({ name, memo, royaltyPct, collectorId }) {
  const tokenId = nextId()
  ledger().tokens[tokenId] = { name, memo, owners: {}, royalty: { pct: royaltyPct, collector: collectorId || OPERATOR } }
  save()
  return { tokenId, transactionId: txId(), royaltyCollector: collectorId || OPERATOR }
}

export async function mintBottles(tokenId, _uri, count) {
  const serials = Array.from({ length: count }, (_, i) => i + 1)
  for (const s of serials) ledger().tokens[tokenId].owners[s] = OPERATOR
  save()
  return serials
}

export async function submitEvent(topicId, payload) {
  const t = ledger().topics[topicId]
  const sequenceNumber = t.messages.length + 1
  t.messages.push({ sequenceNumber, consensusTimestamp: (Date.now() / 1000).toFixed(9), data: payload })
  save()
  return { sequenceNumber, transactionId: txId() }
}

export async function transferToBuyer(tokenId, serial, buyerId) {
  ledger().tokens[tokenId].owners[serial] = buyerId
  save()
  return { transactionId: txId(), pending: false }
}

export async function getProvenance(topicId) {
  return ledger().topics[topicId]?.messages || []
}

export async function getOwner(tokenId, serial) {
  return ledger().tokens[tokenId]?.owners[serial] || null
}

export async function getOwners(tokenId) {
  return { ...(ledger().tokens[tokenId]?.owners || {}) }
}

export async function getTokenInfo(tokenId) {
  const t = ledger().tokens[tokenId]
  if (!t) return null
  return { name: t.name, memo: t.memo, treasury: OPERATOR, totalSupply: String(Object.keys(t.owners).length), royalty: t.royalty }
}

export const explorer = { token: () => null, topic: () => null, account: () => null, tx: () => null }
