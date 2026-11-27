# Pitch: Lacre

**El lacre sellaba el corcho para probar que nadie había abierto la botella. Lacre hace lo mismo en digital, sobre Hedera.**

## 1. Gancho
En abril de 2025, alguien compró un Enemigo Malbec 2022 en un supermercado. Era falso. Lo descubrió por una letra: la contraetiqueta decía "Adianna" en vez de "Adrianna". ¿Y si la contraetiqueta pudiera decirlo sola?

## 2. Tres usuarios, tres dolores
- **Quien compra** paga un vino de alta gama sin poder comprobar qué hay adentro. Necesita verificar antes de pagar, con el celular.
- **La bodega** vende por distribuidores y vinotecas: no sabe quién toma su vino ni dónde aparecen las copias.
- **El artista** cobra una vez por la etiqueta, aunque su obra circula en miles de botellas y se revende.

## 3. Señales de mercado
- Estimaciones de la industria hablan de cerca del 20 % de vino fraudulento en el mundo (definición amplia, incluye reetiquetado).
- 1.900 botellas que se vendían como alta gama fueron decomisadas en la frontera con Brasil (2022).
- Mendoza tiene 876 bodegas inscriptas, el 70 % del país (INV, 2024).

## 4. La solución
Cada botella de una edición limitada es un certificado en Hedera. La etiqueta es una obra numerada, la regalía del artista vive en el token y cada botella se reclama una sola vez.

## 5. Cómo funciona en la práctica
1. **Diseño**: la bodega carga vino, artista, etiqueta y tirada. Nace la colección.
2. **Embotellado**: se imprime la hoja con un QR para la contraetiqueta y un código secreto bajo la cápsula.
3. **Distribución**: despacho y llegada a la vinoteca quedan sellados en el registro de la edición.
4. **Góndola**: quien compra escanea antes de pagar y ve si es auténtica y su recorrido.
5. **Reclamo**: en casa abre la botella, ingresa el código y el certificado llega a su billetera.
6. **Después**: si revende la pieza, el artista cobra. La bodega ve dónde se reclamó.

## 6. Demo
1. La edición en HashScan, con la regalía visible.
2. Escaneo de la botella 3: "auténtica, sin reclamar". Se reclama con el código de la cápsula.
3. Escaneo del mismo QR otra vez: "Esta botella ya tiene dueño". Así se ve una copia.
4. El libro de trazabilidad: edición creada, embotellado, despacho, reclamo.

## 7. Por qué el reclamo único delata la copia
El QR es público, pero el código está bajo la cápsula. Cada botella se reclama una sola vez; después, cualquier escaneo muestra cuándo y por quién. Límite: una copia escaneada antes del primer reclamo se ve auténtica hasta que alguien reclama. Siguiente paso: NFC con firma criptográfica.

## 8. Integración con Hedera
| Servicio | Qué hace | Por qué en Hedera |
| --- | --- | --- |
| Token Service | Un NFT por botella; tope = tirada | Nadie puede emitir la botella 25 de 24 |
| Royalty fee | Regalía del artista | La cobra la red en cada reventa |
| Airdrop | Entrega a quien reclama | El consumidor no paga comisiones |
| Consensus Service | Embotellado, despacho, reclamos | Fecha y orden que nadie reescribe |
| Mirror Node | Verificación pública | Se verifica sin confiar en nuestro servidor |
| IPFS | Arte y metadata | La etiqueta sobrevive aunque la plataforma cierre |

## 9. Costos reales
≈ USD 0,12 por botella reclamada (mint 0,02 + entrega 0,10) más ≈ USD 2 por edición. Cobramos USD 0,30–0,50 por botella. Tarifas de docs.hedera.com/networks/fees, fijadas en USD y pagadas en HBAR.

## 10. La necesidad ya está probada
Rutini ya verifica sus botellas con QR y blockchain; el INTI desarrolla trazabilidad con blockchain; Matic Market sumó bodegas boutique; Cimarrón, Ánimal Organic y Marantiqua lanzan etiquetas de artistas.

## 11. Lo que solo hacemos nosotros
Reclamo único que delata copias, regalía al artista grabada en el token y un servicio para cualquier bodega boutique, sin desarrollo propio.

## 12. Modelo de negocio
Paga la bodega (USD 0,30–0,50 por botella o plan anual), gana datos y un club de fidelización; el artista no paga y cobra regalías. Hipótesis del primer año: 30 bodegas × 2 ediciones × 1.500 botellas × USD 0,40 = USD 36.000.

## 13. Lo que sigue
NFC firmado, reclamo sin billetera (con email), panel del artista con regalías en USDC y un agente (Hedera Agent Kit) que detecta escaneos sospechosos.

## 14. Cierre
Cada botella firmada. Cada copia, descubierta.
