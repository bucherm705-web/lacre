// Utilidades compartidas.

export const esc = (s) =>
  String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c])

let cfgP = null
export const config = () => (cfgP ||= fetch('/api/config').then((r) => r.json()))

export async function chrome(active) {
  const top = document.createElement('header')
  top.className = 'top'
  top.innerHTML = `
    <div class="top-line">
      <span>Ediciones de autor <span aria-hidden="true">·</span> Mendoza</span>
      <span class="net" id="net">Conectando</span>
    </div>
    <div class="top-bar">
      <a class="mark" href="/" aria-label="Lacre, inicio">
        <span class="mark-no" aria-hidden="true">N<span class="o">o</span></span>
        <span class="mark-word">Lacre</span>
      </a>
      <nav aria-label="Principal">
        <a href="/" ${active === 'cava' ? 'aria-current="page"' : ''}>Ediciones</a>
        <a href="/nueva" ${active === 'nueva' ? 'aria-current="page"' : ''}>Lanzar una edición</a>
      </nav>
    </div>`
  document.body.prepend(top)
  const pie = document.createElement('footer')
  pie.className = 'pie'
  pie.innerHTML = `
    <div class="pie-in">
      <p><span class="sc">Lacre</span>El sello digital del vino de autor. Cada botella numerada es un certificado sobre Hedera, con la regalía del artista grabada en el token.</p>
      <p><span class="sc">Registro</span><span id="op"></span></p>
      <p class="colofon"><span class="sc">Colofón</span>Compuesto en Bodoni Moda y Libre Caslon. Impreso en Mendoza, sobre papel y sobre consenso.</p>
    </div>`
  document.body.append(pie)
  const cfg = await config()
  const net = document.getElementById('net')
  net.textContent = cfg.network
  net.classList.toggle('live', cfg.mode === 'testnet')
  document.getElementById('op').innerHTML = cfg.operatorLink
    ? `Cuenta de la plataforma: <a href="${cfg.operatorLink}" target="_blank" rel="noopener">${esc(cfg.operatorId)}</a>`
    : 'Modo simulado: las transacciones no salen a la red.'
  return cfg
}

export async function send(url, options = {}) {
  const go = () => fetch(url, { ...options, headers: { ...(options.headers || {}), 'x-admin-password': sessionStorage.getItem('lacre-pass') || '' } })
  let res = await go()
  if (res.status === 401) {
    const p = prompt('Clave de la bodega')
    if (!p) throw new Error('Necesitás la clave de la bodega para esta acción')
    sessionStorage.setItem('lacre-pass', p)
    res = await go()
  }
  const body = await res.json().catch(() => ({}))
  if (!res.ok) throw new Error(body.error || `Error ${res.status}`)
  return body
}

export const LABELS = {
  EDICION_CREADA: 'Edición creada',
  EMBOTELLADO: 'Embotellado',
  DESPACHO: 'Despacho',
  VINOTECA: 'Llegada a punto de venta',
  CATA: 'Cata o evento',
  BOTELLA_RECLAMADA: 'Botella reclamada'
}

const msOf = (ts, iso) => (ts ? Number(String(ts).split('.')[0]) * 1000 : Date.parse(iso))

export const when = (ts, iso) => {
  const ms = msOf(ts, iso)
  return ms ? new Date(ms).toLocaleString('es-AR', { dateStyle: 'long', timeStyle: 'short' }) : ''
}

export const pad = (n, total) => String(n).padStart(Math.max(2, String(total).length), '0')

// Línea de metadatos en versalitas: "Cosecha 2022 · Gualtallary · Malbec"
export const metaLine = (parts) =>
  parts.filter(Boolean).map(esc).join('<span class="dot" aria-hidden="true">·</span>')

// Libro mayor de trazabilidad: folio (número de secuencia HCS) | fecha | asiento.
export function timeline(events) {
  if (!events.length) return '<p class="lede">Todavía no hay asientos en el registro.</p>'
  return `
    <div class="libro-head" aria-hidden="true"><span>Folio</span><span>Fecha</span><span>Asiento</span></div>
    <ol class="libro">${events.map((e) => {
      const ms = msOf(e.consensusTimestamp, e.data?.date)
      const d = ms ? new Date(ms) : null
      const day = d ? d.toLocaleDateString('es-AR', { day: 'numeric', month: 'short', year: 'numeric' }).replace('.', '') : ''
      const hour = d ? d.toLocaleTimeString('es-AR', { hour: '2-digit', minute: '2-digit' }) : ''
      return `
      <li class="${e.data?.type === 'BOTELLA_RECLAMADA' ? 'claim' : ''}">
        <div class="folio" title="Mensaje ${e.sequenceNumber} del registro HCS">${String(e.sequenceNumber).padStart(2, '0')}<small>HCS</small></div>
        <div class="fecha"><b>${esc(day)}</b>${esc(hour)}</div>
        <div class="asiento">
          <h4>${esc(LABELS[e.data?.type] || e.data?.type)}</h4>
          ${e.data?.actor ? `<div class="actor">${esc(e.data.actor)}</div>` : ''}
          ${e.data?.detail ? `<p class="detalle">${esc(e.data.detail)}</p>` : ''}
          ${e.link ? `<a class="tx" href="${e.link}" target="_blank" rel="noopener">Ver en HashScan</a>` : ''}
        </div>
      </li>`
    }).join('')}</ol>`
}
