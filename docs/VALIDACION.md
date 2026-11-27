# Validación del problema

Durante la hackatón no hicimos entrevistas formales. Validamos el problema con **investigación de fuentes públicas**: casos reales, datos oficiales del sector y empresas que ya invierten en partes de la solución. Este documento resume qué encontramos y qué falta validar.

## 1. La falsificación de vino es real, también en Argentina

| Hallazgo | Fuente |
| --- | --- |
| En abril de 2025, un consumidor de La Plata compró un Enemigo Malbec 2022 falso en un supermercado. Lo detectó por un error en la contraetiqueta ("Adianna" en vez de "Adrianna"). | [Los Andes](https://www.losandes.com.ar/sociedad/compro-un-super-chino-un-vino-premium-mendocino-pero-era-trucho-lo-delato-el-sabor-y-un-sutil-error-etiqueta-n5946280), [El Economista](https://eleconomista.com.ar/actualidad/alerta-vinos-truchos-una-famosa-marca-multipremiada-n84294) |
| En 2022 se decomisaron 1.900 botellas que se vendían como alta gama en la frontera con Brasil. | [Canal 26](https://www.canal26.com/general/2025/04/28/alerta-por-vinos-truchos-denuncian-la-venta-de-botellas-falsas-de-una-reconocida-marca-argentina/) |
| Estimaciones de la industria hablan de hasta un 20 % de vino fraudulento en el mundo (definición amplia, incluye reetiquetado). No hay una medición precisa. | [Wine Spectator](https://www.winespectator.com/articles/who-are-they-fooling-a-lot-of-folks-49295), [The Drinks Business](https://www.thedrinksbusiness.com/2016/12/how-much-fake-fine-wine-is-in-the-market/) |
| La mayor parte del vino falsificado es de consumo diario, no de lujo: certificar tiene que costar centavos por botella. | [Recorded Future](https://www.recordedfuture.com/blog/counterfeit-wine-spirits-cheese) |

**Qué descubrimos:** hoy la autenticidad depende de que el falsificador cometa un error visible. Un QR común no resuelve el problema porque se copia.

## 2. El mercado inicial está en Mendoza

| Hallazgo | Fuente |
| --- | --- |
| Mendoza tiene 876 bodegas inscriptas, cerca del 70 % del país (INV, 2024). | [Gobierno de Mendoza, dossier Vendimia 2025](https://www.mendoza.gov.ar/wp-content/uploads/sites/5/2025/03/DOSSIER-ECONOMI%CC%81A_Vendimia-2025-2.pdf) |

## 3. Las bodegas ya invierten en autenticidad y trazabilidad

| Hallazgo | Fuente |
| --- | --- |
| Rutini verifica sus propias botellas con QR y blockchain. | [iProUP](https://www.iproup.com/innovacion/52303-rutini-usa-tecnologia-cripto-para-garantizar-la-autenticidad-de-sus-botellas) |
| El proyecto TRACEWINDU, con participación del INTI, desarrolla trazabilidad del vino con blockchain. | [CORDIS (Unión Europea)](https://www.cordis.europa.eu/article/id/458251-is-your-wine-fake/es), [Diario de Cuyo](https://www.diariodecuyo.com.ar/columnasdeopinion/investigando-desde-los-vinedos-al-vino-1716313.html) |
| Matic Market sumó bodegas y productores boutique (por ejemplo, Flores de Fuego, Valle de Uco) a su plataforma de vino tokenizado. | [La Nación](https://www.lanacion.com.ar/economia/negocios/la-nueva-manera-de-comprar-vinos-que-puede-darle-un-giro-al-sector-nid19012024/), [Ámbito](https://www.ambito.com/finanzas/vinos-tokenizados-lanzan-nuevas-plataformas-armar-cavas-virtuales-n5915611) |
| El INV ya permite verificar una botella con el número de análisis de la contraetiqueta: existe el hábito de verificar. | [El Economista](https://eleconomista.com.ar/actualidad/alerta-vinos-truchos-una-famosa-marca-multipremiada-n84294) |

**Qué descubrimos:** la necesidad está probada, pero las soluciones existentes son propias de una gran bodega (Rutini) o tratan el NFT como inversión (Matic Market). Ninguna combina reclamo único de la botella física, regalías para el artista y un servicio accesible para bodegas boutique.

## 4. La etiqueta de artista ya tiene valor

| Hallazgo | Fuente |
| --- | --- |
| Cimarrón (etiquetas de Osvaldo Chiavazza), Ánimal Organic (Inés Fraschina, etiquetas coleccionables) y Marantiqua (Clara Rival) lanzan etiquetas de artistas. | [Vinetur](https://www.vinetur.com/20260903106605/cimarron-limita-cada-etiqueta-a-menos-de-10000-botellas-para-priorizar-la-identidad-de-cada-cosecha.html), [iProfesional](https://www.iprofesional.com/contenido-brandeado/460542-vino-mendocino-se-vende-con-etiquetas-que-se-despegan-y-coleccionan), [Forbes Argentina](https://www.forbesargentina.com/lifestyle/25-nuevos-vinos-argentinos-del-2025-n84001) |

## 5. Hipótesis pendientes y cómo las vamos a validar

| Hipótesis | Cómo la validamos |
| --- | --- |
| Las bodegas boutique pagan USD 0,30–0,50 por botella certificada. | Piloto con una bodega boutique de Mendoza en una edición limitada. |
| Quien compra escanea el QR antes de pagar. | Medir escaneos por botella vendida en una vinoteca durante el piloto. |
| Los artistas aceptan participar a cambio de regalías. | Convocar a un artista mendocino para la primera edición. |
