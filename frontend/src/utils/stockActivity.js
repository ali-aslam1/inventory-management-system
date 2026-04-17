/** Group stock logs by calendar day (YYYY-MM-DD from created_at); sum quantity_change per day. */
export function aggregateStockActivityByDay(logs) {
  const map = new Map()
  for (const log of logs || []) {
    const raw = log.created_at
    if (!raw) continue
    const key = String(raw).slice(0, 10)
    map.set(key, (map.get(key) || 0) + Number(log.quantity_change))
  }
  return Array.from(map.entries())
    .sort((a, b) => a[0].localeCompare(b[0]))
    .map(([date, net]) => ({ date, net }))
}
