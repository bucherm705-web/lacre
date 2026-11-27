# Lacre

**El lacre sellaba el corcho para probar que nadie había abierto la botella. Lacre hace lo mismo en digital. Ediciones limitadas de vino con etiqueta de artista. Cada botella tiene su certificado en Hedera, detecta copias y le paga regalías al artista.**

Una bodega mendocina invita a un artista local a diseñar la etiqueta de una edición numerada. Cada botella es un NFT de la colección. El QR de la contraetiqueta muestra la historia de la botella, y el código oculto bajo la cápsula permite que quien la compró la **reclame una sola vez**. Si alguien copia el QR en una botella falsa, la página lo delata.

Proyecto para el **VÉRTICE Hackathon, Track Hedera** (Mendoza, 2026).

## El problema

- **Falsificación**: los vinos premium y de edición limitada se rellenan o se reetiquetan. Un QR común no alcanza: se copia en segundos.
- **Bodegas sin datos**: venden a través de distribuidores y vinotecas, y no saben quién toma su vino.
- **Artistas sin ingresos recurrentes**: diseñan una etiqueta, cobran una vez, y la obra circula en miles de botellas sin volver a pagarles.

Lo que ya existe (Matic Market, OpenVino, Drinksify, BlockBar) usa el NFT como **inversión o preventa**: comprás el token y después pedís la botella. Lacre va al revés: el NFT nace de la botella física, protege al consumidor y pone al artista en el centro.

## Cómo funciona

| Actor | Qué hace |
| --- | --- |
| Bodega | Lanza la edición: sube la etiqueta, elige cuántas botellas e imprime la hoja de QR y códigos. Registra embotellado, despachos y llegada a vinotecas. |
| Artista | Su regalía queda grabada en el token. Cobra en cada reventa de la botella o de su certificado. |
| Consumidor | Escanea el QR. Ve "auténtica, sin reclamar" o "esta botella ya tiene dueño". Con el código bajo la cápsula, reclama el NFT a su billetera. |

**Antifalsificación por reclamo único**: el código secreto solo se ve al abrir la botella y se guarda como hash. Cada botella puede reclamarse una sola vez. Un QR clonado muestra a quién y cuándo se reclamó la original. Después de 8 intentos fallidos la botella se bloquea.

## Uso de Hedera

| Servicio | Uso | Dónde |
| --- | --- | --- |
| **Hedera SDK** (`@hiero-ledger/sdk`) | Todas las transacciones | `lib/hedera.js` |
| **Hedera Token Service** | Una colección NFT por edición, supply finito = cantidad de botellas | `createEditionToken` |
| **HTS Custom Royalty Fee** | Regalía del artista grabada en el token. La cobra la red en toda reventa con pago | `createEditionToken` |
| **HTS Mint por lotes** | Un serial por botella (lotes de 10), metadata HIP-412 | `mintBottles` |
| **HTS Airdrop (HIP-904)** | Entrega del NFT al consumidor que reclama | `transferToBuyer` |
| **Hedera Consensus Service** | Topic de trazabilidad por edición: creación, embotellado, despachos, cada reclamo | `createProvenanceTopic`, `submitEvent` |
| **Mirror Node** | La página pública lee la trazabilidad, los dueños y la regalía desde la red | `getProvenance`, `getOwner`, `getTokenInfo` |
| **IPFS (Pinata)** | Arte de la etiqueta y metadata (opcional, con `PINATA_JWT`) | `lib/ipfs.js` |

## Arquitectura

```mermaid
flowchart LR
  B[Bodega] --> FE[Frontend HTML]
  K[Consumidor escanea QR] --> FE
  FE --> BE[Backend Node + Express]
  BE -->|SDK| HTS[HTS: colección + regalía + airdrop]
  BE -->|SDK| HCS[HCS: topic de trazabilidad]
  BE -->|REST| MN[Mirror Node]
  BE --> IPFS[IPFS / Pinata]
```

## Cómo correrlo

Requisitos: Node 20 o superior y una cuenta de Hedera Testnet con HBAR de prueba.

1. Creá una cuenta de Testnet en [HashPack](https://www.hashpack.app) y cargale HBAR desde el [faucet](https://portal.hedera.com/faucet).
2. Obtené la clave DER con [`seed-to-der.js`](https://github.com/henrytongv/hedera-cli-basics/blob/main/seed-to-der.js) (valor *Legacy Ed25519 DER*). **Solo cuentas de prueba, nunca subas la clave al repo.**
3. Configurá y arrancá:

```bash
npm install
cp .env.sample .env      # completá OPERATOR_ID y OPERATOR_KEY
npm start                # http://localhost:3001
```

Sin `OPERATOR_ID`/`OPERATOR_KEY` la app arranca en **modo simulado** (nada sale a la red).

### Desplegar (Render o Railway)

- Build: `npm install`. Start: `npm start`.
- Variables: las del `.env` más `PUBLIC_URL` con la URL del deploy (los QR apuntan ahí).
- `data/db.json` es local y en un plan gratuito se borra al redeployar. Para la demo, creá la edición después del último deploy.

## Flujo de demo (3 minutos)

1. **Lanzar una edición** de 12 botellas con la etiqueta de un artista. Mostrá en HashScan la colección y su *royalty fee*.
2. **Imprimir QR y códigos**: la hoja que la bodega pega en cada botella.
3. **Registrar un paso**: "Embotellado" y "Llegada a punto de venta".
4. Con el celular, escaneá el QR de la botella 3: **"Botella auténtica, sin reclamar"**. Reclamala con su código y tu cuenta de HashPack. El NFT llega a tu billetera.
5. Escaneá el mismo QR otra vez, como si fuera una copia: **"Esta botella ya tiene dueño"**. Ese es el momento del pitch.

## Modelo de negocio

- **Bodega**: USD 0,20–0,50 por botella certificada (el costo en Hedera es de centavos) o plan anual por bodega.
- **Datos y fidelización**: panel con quién reclamó, dónde y cuándo. Beneficios para dueños de NFT (preventa de la próxima edición, visitas, catas).
- **Comisión** en reventas del mercado secundario.
- **Artista**: no paga. Cobra su honorario de la bodega más regalías.

## Próximos pasos

- Etiqueta NFC con firma criptográfica además del QR.
- Reclamo sin billetera (cuenta creada por email con alias de Hedera).
- Pagos de regalías en USDC y panel para el artista.
- Agente (Hedera Agent Kit) que detecta patrones de escaneo sospechosos (mismo QR en varias ciudades).

## Licencia

MIT
