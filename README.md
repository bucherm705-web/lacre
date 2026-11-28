# Lacre

**El lacre sellaba el corcho para probar que nadie había abierto la botella. Lacre hace lo mismo en digital, sobre Hedera.**

Ediciones limitadas de vino con etiqueta de artista. Cada botella es un certificado en Hedera: detecta copias del QR y le paga regalías al artista en cada reventa.

- **Demo en vivo (Hedera Testnet):** https://lacre.onrender.com
- **Botella de ejemplo:** https://lacre.onrender.com/botella?t=0.0.11639171&s=5 (sin reclamar) · https://lacre.onrender.com/botella?t=0.0.11639171&s=3 (ya tiene dueño)
- **Colección en HashScan:** https://hashscan.io/testnet/token/0.0.11639171
- **Libro de trazabilidad (HCS):** https://hashscan.io/testnet/topic/0.0.11639170
- **Validación del problema:** [docs/VALIDACION.md](docs/VALIDACION.md)

![Simulación de la botella final: frente con la etiqueta de la artista, dorso con el QR y cuello sellado con lacre](docs/img/botella-final.jpg)

*Simulación del producto final (render 3D): al frente, la etiqueta de la artista; al dorso, el QR para verificar antes de pagar; en el cuello, el lacre que tapa el código para reclamar el certificado.*

> La edición demo (Bodega Los Cerros, etiqueta de Lucía Ferreyra) es ficticia: la creamos para mostrar el flujo completo en Testnet.

| La cava de ediciones | Una botella auténtica, sin reclamar |
| --- | --- |
| ![La cava: ediciones como etiquetas en un estante](docs/img/cava.jpg) | ![Botella auténtica con sello dorado y formulario de reclamo](docs/img/botella-autentica.jpg) |
| **El mismo QR, copiado: "ya tiene dueño"** | **La edición y su libro de trazabilidad (HCS)** |
| ![Sello rojo "Ya tiene dueño" sobre la etiqueta](docs/img/botella-ya-tiene-dueno.jpg) | ![Ficha de la edición con tirada, regalía y trazabilidad](docs/img/edicion.jpg) |

Proyecto del equipo **Lacre** para el **VÉRTICE Hackathon, Track Hedera** (Mendoza, 2026).

| Integrante | Rol |
| --- | --- |
| **Maria Jose Ortiz** | Desarrollo e integración con Hedera: tokens, reclamo único, trazabilidad en HCS y despliegue de la demo. |
| **Victoria Bucher** | Artista gráfica: identidad visual de Lacre y dirección de arte de las etiquetas. También producto, modelo de negocio y pitch. |

> Nota sobre la carga inicial: el servidor gratuito de Render se duerme después de 15 minutos sin visitas. La primera visita puede tardar unos 50 segundos.

## Probalo vos (para el jurado)

Reservamos las botellas **6 a 12** de la edición demo para que el jurado pruebe el reclamo único en Hedera Testnet. Necesitás una cuenta de Testnet propia (por ejemplo, de https://portal.hedera.com o de HashPack en Testnet).

1. Abrí la botella, por ejemplo la 7: https://lacre.onrender.com/botella?t=0.0.11639171&s=7. Debe decir **"Botella auténtica, sin reclamar"**.
2. En "Reclamar mi botella", ingresá el código de la tabla y tu cuenta de Testnet. El NFT pasa a tu cuenta: verificalo en `https://hashscan.io/testnet/account/<tu cuenta>`.
3. Recargá la página o intentá reclamarla de nuevo con otra cuenta: ahora dice **"Esta botella ya tiene dueño"**. Así se ve una copia.

| Botella | Código bajo la cápsula |
| --- | --- |
| 6 | `J9VCZR` |
| 7 | `LTHEQ6` |
| 8 | `5J2LMA` |
| 9 | `JM5ULH` |
| 10 | `YPTK6H` |
| 11 | `FZSKVR` |
| 12 | `QS3XEH` |

En una edición real, estos códigos solo se ven al abrir la botella; los publicamos acá únicamente para la demo. Si alguna ya fue reclamada, probá con la siguiente.

## El problema

- **Quien compra** paga un vino de alta gama sin poder comprobar qué hay adentro. Hoy la falsificación se descubre por errores de imprenta (caso Enemigo Malbec, 2025). Un QR común se copia en segundos.
- **La bodega** vende por distribuidores y vinotecas: no sabe quién toma su vino ni dónde aparecen las copias.
- **El artista** que diseña la etiqueta cobra una vez, aunque su obra circula en miles de botellas y se revende.

## La solución

| Actor | Qué hace en Lacre |
| --- | --- |
| Bodega | Lanza la edición (vino, artista, etiqueta y tirada), imprime la hoja con QR y códigos, y registra embotellado, despachos y llegada a vinotecas. |
| Artista | Su regalía queda grabada en el token. Cobra en cada reventa de la botella o de su certificado. |
| Quien compra | Escanea el QR antes de pagar y ve si es auténtica y su recorrido. Al abrirla, reclama el certificado con el código bajo la cápsula. |

**Reclamo único**: el código secreto solo se ve al abrir la botella y se guarda como hash. Cada botella se reclama una sola vez. Un QR copiado muestra cuándo y por quién se reclamó la original. Después de 8 intentos fallidos, la botella se bloquea.

## Por qué blockchain y por qué Hedera

| Servicio | Uso en Lacre | Por qué en Hedera y no en una base de datos | Código |
| --- | --- | --- | --- |
| **Hedera SDK** (`@hiero-ledger/sdk`) | Todas las transacciones | — | `lib/hedera.js` |
| **Token Service (HTS)** | Una colección NFT por edición; supply máximo = tirada | Nadie puede emitir la botella 25 de una tirada de 24 | `createEditionToken`, `mintBottles` |
| **Custom Royalty Fee (HTS)** | Regalía del artista grabada en el token | La cobra la red en cada reventa, sin depender de un marketplace | `createEditionToken` |
| **Airdrop (HIP-904)** | Entrega del NFT a quien reclama | El consumidor no paga comisiones | `transferToBuyer` |
| **Consensus Service (HCS)** | Un topic por edición: creación, embotellado, despachos y reclamos | Fecha y orden por consenso: nadie reescribe la historia, ni nosotros | `createProvenanceTopic`, `submitEvent` |
| **Mirror Node** | La página pública lee trazabilidad, dueños y regalía desde la red | Cualquiera verifica sin confiar en nuestro servidor. Si el servidor pierde su índice, el estado de los reclamos se reconstruye desde HCS | `getProvenance`, `getOwner`, `getTokenInfo` |
| **IPFS (Pinata)** | Arte de la etiqueta y metadata HIP-412 (opcional, con `PINATA_JWT`) | La etiqueta sobrevive aunque la plataforma cierre | `lib/ipfs.js` |

**Costos en Hedera** (tarifas publicadas en USD, se pagan en HBAR): ≈ USD 2 por edición (colección con regalía) y ≈ USD 0,12 por botella reclamada (emisión 0,02 + entrega 0,10). Fuente: https://docs.hedera.com/networks/fees

## Stack tecnológico

- **Backend:** Node.js 20+, Express, `@hiero-ledger/sdk` (Hedera SDK), Multer (subida de imágenes), `qrcode`.
- **Frontend:** HTML, CSS y JavaScript sin framework (ES modules), mobile first.
- **Red:** Hedera Testnet (HTS, HCS, Mirror Node REST API). IPFS opcional vía Pinata.
- **Persistencia:** índice JSON local (`data/db.json`). La fuente de verdad de propiedad y trazabilidad es Hedera.
- **Deploy:** Render (plan gratuito), con despliegue automático desde `main`.
- **Tests:** `node:test` (sin dependencias extra).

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

## Instalación

Requisitos: Node 20 o superior y una cuenta de **Hedera Testnet** con HBAR de prueba.

1. Creá una cuenta de Testnet en https://portal.hedera.com (te da el Account ID y la clave privada en formato DER, con 1.000 HBAR de prueba). Alternativa: una cuenta de Testnet en [HashPack](https://www.hashpack.app) y la clave obtenida con [`seed-to-der.js`](https://github.com/henrytongv/hedera-cli-basics/blob/main/seed-to-der.js) (valor *Legacy Ed25519 DER*).
2. Instalá y configurá:

```bash
git clone https://github.com/bucherm705-web/lacre.git
cd lacre
npm install
cp .env.sample .env      # completá OPERATOR_ID y OPERATOR_KEY
npm start                # http://localhost:3001
```

**Nunca subas el `.env` al repo** (ya está en `.gitignore`). Sin `OPERATOR_ID`/`OPERATOR_KEY`, la app arranca en **modo simulado** y nada sale a la red.

Variables de entorno (`.env.sample`):

| Variable | Para qué |
| --- | --- |
| `OPERATOR_ID` | Cuenta de Hedera Testnet que paga las transacciones (`0.0.xxxxxx`) |
| `OPERATOR_KEY` | Clave privada de esa cuenta, en formato DER (ED25519 o ECDSA) |
| `PUBLIC_URL` | URL pública de la app; los QR y la metadata apuntan ahí |
| `ADMIN_PASSWORD` | Opcional: clave de la bodega para crear ediciones y registrar movimientos |
| `PINATA_JWT` | Opcional: publica el arte y la metadata en IPFS |

## Despliegue (Render)

1. En https://dashboard.render.com: **New › Web Service** y conectá este repositorio.
2. Runtime **Node**, Build Command `npm install`, Start Command `npm start`, instancia **Free**.
3. Variables de entorno: `OPERATOR_ID`, `OPERATOR_KEY`, `ADMIN_PASSWORD` y `PUBLIC_URL` (la URL que asigna Render, por ejemplo `https://lacre.onrender.com`).
4. **Deploy**. Cada push a `main` vuelve a desplegar.

El disco del plan gratuito se borra en cada reinicio. Por eso:
- La edición de demostración vive en `seed/` (sin los códigos secretos, solo su hash) y se restaura al arrancar.
- El estado de los reclamos se reconstruye desde los mensajes HCS de cada edición.

## Testing

### Pruebas automáticas

```bash
npm test
```

Levantan el servidor en **modo simulado** con datos temporales (no usan la red ni tu `.env`) y verifican el flujo completo:

1. La app arranca en modo simulado.
2. La bodega lanza una edición con regalía; los datos incompletos se rechazan.
3. Un movimiento queda en el libro de trazabilidad.
4. La hoja de impresión trae un QR y un código por botella.
5. Una botella nueva figura auténtica y sin reclamar.
6. Un código equivocado no reclama la botella.
7. El código correcto entrega la botella y registra el reclamo.
8. **Un segundo reclamo (QR copiado) es rechazado.**
9. Una botella inexistente devuelve 404.

### Prueba manual en Testnet

1. Con el `.env` completo, `npm start` y abrí http://localhost:3001.
2. **Lanzar una edición**: completá la ficha y subí la imagen de la etiqueta. Verificá en HashScan el token (supply = tirada) y su *royalty fee*.
3. **Imprimir QR y códigos** desde la página de la edición.
4. **Registrar un movimiento** (por ejemplo, Embotellado) y verificalo en el topic HCS en HashScan.
5. Abrí el QR de una botella: debe decir **"Botella auténtica, sin reclamar"**.
6. Reclamala con su código y una cuenta de Testnet: el NFT pasa a esa cuenta (verificalo en HashScan).
7. Volvé a abrir el mismo QR: debe decir **"Esta botella ya tiene dueño"**, y un nuevo reclamo debe ser rechazado.

## Modelo de negocio

- **Bodega**: USD 0,30–0,50 por botella certificada (costo en Hedera ≈ USD 0,12) o plan anual por bodega.
- **Datos y fidelización**: panel con quién reclamó, dónde y cuándo; beneficios para quienes tienen el certificado (preventa, visitas, catas).
- **Comisión** en reventas del mercado secundario.
- **Artista**: no paga. Cobra su honorario de la bodega más regalías.
- Hipótesis del primer año: 30 bodegas × 2 ediciones × 1.500 botellas × USD 0,40 = USD 36.000.

## Roadmap

- Chip NFC con firma criptográfica bajo la cápsula, además del QR.
- Reclamo sin billetera (cuenta creada a partir del email).
- Panel del artista con regalías en USDC.
- Agente con Hedera Agent Kit que detecta escaneos sospechosos (el mismo QR en varias ciudades).
- Firma de los movimientos con la billetera de cada actor (distribuidor, vinoteca).

## Licencia

MIT
