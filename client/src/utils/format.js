// Datumi sa servera su u UTC vremenu bez oznake zone, pa se dodaje 'Z'
function uDatum(iso) {
  if (!iso) return null
  return new Date(iso.length > 10 && !iso.endsWith('Z') ? `${iso}Z` : iso)
}

export function formatirajDatum(iso) {
  const d = uDatum(iso)
  return d ? d.toLocaleDateString('sr-Latn-RS') : ''
}

export function formatirajDatumVreme(iso) {
  const d = uDatum(iso)
  return d ? d.toLocaleString('sr-Latn-RS', { dateStyle: 'short', timeStyle: 'short' }) : ''
}
