// Integración real con Hedera Testnet: HTS (NFT + regalías), HCS (procedencia) y Mirror Node (verificación).
import {
  AccountId,
  Client,
  CustomRoyaltyFee,
  Hbar,
  PrivateKey,
  TokenAirdropTransaction,
  TokenCreateTransaction,
  TokenMintTransaction,
  TokenSupplyType,
  TokenType,
  TopicCreateTransaction,
  TopicMessageSubmitTransaction
} from '@hiero-ledger/sdk'

const MIRROR = process.env.MIRROR_NODE_URL || 'https://testnet.mirrornode.hedera.com'

let client = null
let operatorKey = null

export const mode = 'testnet'

export async function init() {
  const id = process.env.OPERATOR_ID
  const key = process.env.OPERATOR_KEY
  if (!id || !key) throw new Error('Faltan OPERATOR_ID u OPERATOR_KEY en .env')
  operatorKey = PrivateKey.fromString(key)
  client = Client.forTestnet()
  client.setOperator(AccountId.fromString(id), operatorKey)
  return { operatorId: id }
}

const operatorId = () => process.env.OPERATOR_ID

// HCS: un topic por edición = trazabilidad de la cadena (embotellado, despacho, vinoteca, reclamos). Solo la plataforma (submit key) puede escribir.
export async function createProvenanceTopic(memo) {
  const tx = await new TopicCreateTransaction()
    .setTopicMemo(memo.slice(0, 100))
    .setAdminKey(operatorKey.publicKey)
    .setSubmitKey(operatorKey.publicKey)
    .execute(client)
  const receipt = await tx.getReceipt(client)
  return { topicId: receipt.topicId.toString(), transactionId: tx.transactionId.toString() }
}

// HTS: una colección NFT por edición (un serial por botella) con regalía nativa para el artista de la etiqueta.
export async function createEditionToken({ name, symbol, memo, maxSupply, royaltyPct, collectorId }) {
  const build = (collector) => {
    const royalty = new CustomRoyaltyFee()
      .setNumerator(Math.round(royaltyPct * 100))
      .setDenominator(10000)
      .setFeeCollectorAccountId(AccountId.fromString(collector))
    // Sin fallback fee a propósito: los airdrops (HIP-904) no admiten NFTs con fallback royalty,
    // y la entrega al comprador usa airdrop. La regalía se cobra en toda reventa con pago en HBAR o tokens.
    return new TokenCreateTransaction()
      .setTokenName(name.slice(0, 100))
      .setTokenSymbol(symbol)
      .setTokenType(TokenType.NonFungibleUnique)
      .setSupplyType(TokenSupplyType.Finite)
      .setMaxSupply(maxSupply)
      .setDecimals(0)
      .setInitialSupply(0)
      .setTreasuryAccountId(AccountId.fromString(operatorId()))
      .setAdminKey(operatorKey.publicKey)
      .setSupplyKey(operatorKey.publicKey)
      .setTokenMemo(memo.slice(0, 100))
      .setCustomFees([royalty])
      .setMaxTransactionFee(new Hbar(50))
  }

  const tryCreate = async (collector) => {
    const tx = await build(collector).execute(client)
    const receipt = await tx.getReceipt(client)
    return { tokenId: receipt.tokenId.toString(), transactionId: tx.transactionId.toString(), royaltyCollector: collector }
  }

  const collector = collectorId || operatorId()
  try {
    return await tryCreate(collector)
  } catch (err) {
    if (collector === operatorId()) throw err
    // Si la cuenta del artista no se puede usar como recaudadora, la plataforma recauda en custodia.
    console.warn('[hedera] Recaudador del artista rechazado, uso la cuenta operadora:', err.message)
    const res = await tryCreate(operatorId())
    return { ...res, royaltyFallback: true }
  }
}

// Mintea un serial por botella, en tandas de 10 (límite de metadata por transacción).
export async function mintBottles(tokenId, metadataUri, count) {
  const bytes = new TextEncoder().encode(metadataUri)
  if (bytes.length > 100) throw new Error('La URI de metadata supera 100 bytes')
  const serials = []
  for (let done = 0; done < count; done += 10) {
    const tx = new TokenMintTransaction().setTokenId(tokenId).setMaxTransactionFee(new Hbar(20))
    for (let i = 0; i < Math.min(10, count - done); i++) tx.addMetadata(bytes)
    const res = await tx.execute(client)
    const receipt = await res.getReceipt(client)
    serials.push(...receipt.serials.map((x) => Number(x.toString())))
  }
  return serials.sort((a, b) => a - b)
}

export async function submitEvent(topicId, payload) {
  const tx = await new TopicMessageSubmitTransaction()
    .setTopicId(topicId)
    .setMessage(JSON.stringify(payload))
    .execute(client)
  const receipt = await tx.getReceipt(client)
  return {
    sequenceNumber: Number(receipt.topicSequenceNumber.toString()),
    transactionId: tx.transactionId.toString()
  }
}

// Reclamo: la bodega (tesorería) entrega el NFT de la botella a quien la compró (HIP-904). Si no tiene auto-asociación,
// queda como airdrop pendiente y lo acepta desde HashPack.
export async function transferToBuyer(tokenId, serial, buyerId) {
  const tx = await new TokenAirdropTransaction()
    .addNftTransfer(tokenId, serial, operatorId(), buyerId)
    .setTransactionMemo('lacre-reclamo')
    .setMaxTransactionFee(new Hbar(5))
    .execute(client)
  const record = await tx.getRecord(client).catch(() => null)
  return {
    transactionId: tx.transactionId.toString(),
    pending: (record?.newPendingAirdrops?.length || 0) > 0
  }
}

async function mirror(path) {
  const res = await fetch(`${MIRROR}${path}`, { headers: { accept: 'application/json' } })
  if (!res.ok) return null
  return res.json()
}

// Mirror Node: la verificación pública lee directo de la red, no de nuestra base de datos.
export async function getProvenance(topicId) {
  const body = await mirror(`/api/v1/topics/${topicId}/messages?limit=100&order=asc`)
  return (body?.messages || []).map((m) => {
    let data = null
    try {
      data = JSON.parse(Buffer.from(m.message, 'base64').toString('utf8'))
    } catch {
      data = { type: 'DESCONOCIDO', raw: m.message }
    }
    return { sequenceNumber: m.sequence_number, consensusTimestamp: m.consensus_timestamp, data }
  })
}

export async function getOwner(tokenId, serial) {
  const body = await mirror(`/api/v1/tokens/${tokenId}/nfts/${serial}`)
  return body?.account_id || null
}

export async function getOwners(tokenId) {
  const body = await mirror(`/api/v1/tokens/${tokenId}/nfts?limit=100&order=asc`)
  return Object.fromEntries((body?.nfts || []).map((n) => [n.serial_number, n.account_id]))
}

export async function getTokenInfo(tokenId) {
  const body = await mirror(`/api/v1/tokens/${tokenId}`)
  if (!body) return null
  const fee = body.custom_fees?.royalty_fees?.[0]
  return {
    name: body.name,
    memo: body.memo,
    treasury: body.treasury_account_id,
    totalSupply: body.total_supply,
    royalty: fee
      ? {
          pct: (Number(fee.amount.numerator) / Number(fee.amount.denominator)) * 100,
          collector: fee.collector_account_id
        }
      : null
  }
}

export const explorer = {
  token: (id) => `https://hashscan.io/testnet/token/${id}`,
  topic: (id) => `https://hashscan.io/testnet/topic/${id}`,
  account: (id) => `https://hashscan.io/testnet/account/${id}`,
  tx: (id) => `https://hashscan.io/testnet/transaction/${encodeURIComponent(id)}`
}
