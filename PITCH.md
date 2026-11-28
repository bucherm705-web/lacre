# Pitch: Lacre

**El lacre sellaba el corcho para probar que nadie había abierto la botella. Lacre hace lo mismo en digital, sobre Hedera.**

## 1. Gancho
En abril de 2025, alguien compró un Enemigo Malbec 2022 en un supermercado. Era falso. Lo descubrió por una letra: la contraetiqueta decía "Adianna" en vez de "Adrianna". ¿Y si la contraetiqueta pudiera decirlo sola?

## 2. El problema: tres usuarios, tres dolores
- **Quien compra** paga un vino de alta gama sin poder comprobar qué hay adentro. Necesita verificar antes de pagar, con el celular.
- **La bodega** vende por distribuidores y vinotecas: no sabe quién toma su vino ni dónde aparecen las copias.
- **El artista** cobra una vez por la etiqueta, aunque su obra circula en miles de botellas y se revende.

## 3. Evidencia de validación
Durante la hackatón no hicimos entrevistas formales: validamos el problema con fuentes públicas (detalle y enlaces en [docs/VALIDACION.md](docs/VALIDACION.md)).
- **La falsificación es real:** estimaciones de la industria hablan de cerca del 20 % de vino fraudulento en el mundo (definición amplia, incluye reetiquetado). En 2022 se decomisaron 1.900 botellas que se vendían como alta gama en la frontera con Brasil.
- **El mercado inicial está en Mendoza:** 876 bodegas inscriptas, el 70 % del país (INV, 2024).
- **Las bodegas ya invierten en esto:** Rutini verifica sus botellas con QR y blockchain; el INTI desarrolla trazabilidad con blockchain; Matic Market sumó bodegas boutique.
- **La etiqueta de artista ya tiene valor:** Cimarrón, Ánimal Organic y Marantiqua lanzan etiquetas de artistas.

**Qué falta validar:** que las bodegas boutique paguen USD 0,30–0,50 por botella, que quien compra escanee antes de pagar y que los artistas acepten participar por regalías. Lo vamos a medir con un piloto en una bodega boutique de Mendoza.

## 4. La solución
Cada botella de una edición limitada es un certificado en Hedera. La etiqueta es una obra numerada, la regalía del artista vive en el token y cada botella se reclama una sola vez.

## 5. Cómo funciona en la práctica
1. **Diseño**: la bodega carga vino, artista, etiqueta y tirada. Nace la colección.
2. **Embotellado**: se imprime la hoja con un QR para la contraetiqueta y un código secreto bajo la cápsula.
3. **Distribución**: despacho y llegada a la vinoteca quedan sellados en el registro de la edición.
4. **Góndola**: quien compra escanea antes de pagar y ve si es auténtica y su recorrido.
5. **Reclamo**: en casa abre la botella, ingresa el código y el certificado llega a su billetera.
6. **Después**: si revende la pieza, el artista cobra. La bodega ve dónde se reclamó.

## 6. La botella terminada
![Simulación de la botella final](docs/img/botella-final.jpg)

Así llega a la góndola. Al frente, la etiqueta numerada del artista. Al dorso, el QR: quien compra lo escanea antes de pagar y ve si es auténtica. En el cuello, el lacre de cera tapa el código secreto: solo quien abre la botella puede reclamar el certificado.

## 7. Demo
1. La edición en HashScan, con la regalía visible.
2. Escaneo de la botella 3: "auténtica, sin reclamar". Se reclama con el código de la cápsula.
3. Escaneo del mismo QR otra vez: "Esta botella ya tiene dueño". Así se ve una copia.
4. El libro de trazabilidad: edición creada, embotellado, despacho, reclamo.

## 8. Por qué blockchain
Una base de datos de la bodega no alcanza: quien la controla puede editarla, y quien compra tiene que confiar en ella. En Hedera, la red garantiza el tope de la tirada, el dueño de cada botella y la regalía del artista. Nadie, ni nosotros, puede emitir botellas de más, borrar un reclamo o saltearse la regalía. Cualquiera lo verifica en HashScan sin pedirnos permiso.

¿Por qué Hedera? Comisiones fijas en USD de centavos por botella, confirmación en segundos y regalías nativas en el token, sin escribir contratos propios.

## 9. Por qué el reclamo único delata la copia
El QR es público, pero el código está bajo la cápsula. Cada botella se reclama una sola vez; después, cualquier escaneo muestra cuándo y por quién. Límite: una copia escaneada antes del primer reclamo se ve auténtica hasta que alguien reclama. Siguiente paso: NFC con firma criptográfica.

## 10. Integración con Hedera
| Servicio | Qué hace | Por qué en Hedera |
| --- | --- | --- |
| Token Service | Un NFT por botella; tope = tirada | Nadie puede emitir la botella 25 de 24 |
| Royalty fee | Regalía del artista | La cobra la red en cada reventa |
| Airdrop | Entrega a quien reclama | El consumidor no paga comisiones |
| Consensus Service | Embotellado, despacho, reclamos | Fecha y orden que nadie reescribe |
| Mirror Node | Verificación pública | Se verifica sin confiar en nuestro servidor |
| IPFS (opcional) | Arte y metadata | Con IPFS activado, la etiqueta sobrevive aunque la plataforma cierre. En la demo, el arte se sirve desde nuestro servidor |

## 11. Stack tecnológico
- **Blockchain:** Hedera Testnet con el Hedera SDK (`@hiero-ledger/sdk`): Token Service (NFT, regalías, airdrop), Consensus Service y Mirror Node.
- **Backend:** Node.js 20 y Express; QR generados con `qrcode`.
- **Frontend:** HTML, CSS y JavaScript, sin frameworks, pensado para el celular.
- **Almacenamiento:** metadata con el estándar HIP-412. Publicación en IPFS vía Pinata ya integrada pero opcional; en la demo, el arte se sirve desde nuestro servidor.
- **Despliegue y pruebas:** Render, con una tarea de GitHub Actions que mantiene la demo despierta; pruebas de flujo con `node --test`.

## 12. Costos reales
≈ USD 0,12 por botella reclamada (mint 0,02 + entrega 0,10) más ≈ USD 2 por edición. Cobramos USD 0,30–0,50 por botella. Tarifas de docs.hedera.com/networks/fees, fijadas en USD y pagadas en HBAR.

## 13. Lo que solo hacemos nosotros
Reclamo único que delata copias, regalía al artista grabada en el token y un servicio para cualquier bodega boutique, sin desarrollo propio.

## 14. Modelo de negocio
Paga la bodega (USD 0,30–0,50 por botella o plan anual), gana datos y un club de fidelización; el artista no paga y cobra regalías. Hipótesis del primer año: 30 bodegas × 2 ediciones × 1.500 botellas × USD 0,40 = USD 36.000.

## 15. Roadmap
1. **Piloto:** una edición limitada con una bodega boutique de Mendoza y un artista local, para validar precio, escaneos y regalías.
2. **Más fácil para quien compra:** reclamo sin billetera, solo con email.
3. **Más seguro:** etiqueta NFC con firma criptográfica, que no se puede copiar como un QR.
4. **Para el artista y la bodega:** panel del artista con regalías en USDC y un agente (Hedera Agent Kit) que detecta escaneos sospechosos.
5. **Escala:** paso a mainnet y servicio abierto a cualquier bodega boutique.

## 16. El equipo
- **Maria Jose Ortiz**: desarrollo e integración con Hedera (tokens, reclamo único, trazabilidad en HCS, demo en vivo).
- **Victoria Bucher**: artista gráfica, a cargo de la identidad visual y la dirección de arte de las etiquetas; también producto, modelo de negocio y pitch.

## 17. Cierre
Cada botella firmada. Cada copia, descubierta.
