// Pure route geometry, used by the server (positions) and the browser (marker movement).
type LatLng = [number, number];

export function metersBetween([aLat, aLng]: LatLng, [bLat, bLng]: LatLng) {
  const r = (d: number) => (d * Math.PI) / 180;
  const x = Math.sin(r(bLat - aLat) / 2) ** 2 + Math.cos(r(aLat)) * Math.cos(r(bLat)) * Math.sin(r(bLng - aLng) / 2) ** 2;
  return 2 * 6371000 * Math.asin(Math.sqrt(x));
}

export function routeLength(points: LatLng[]) {
  let total = 0;
  for (let i = 1; i < points.length; i++) total += metersBetween(points[i - 1]!, points[i]!);
  return total;
}

/** Position, heading and the road still ahead after travelling `meters` (clamped to the ends). */
export function pointAlong(points: LatLng[], meters: number) {
  let left = Math.max(0, meters);
  for (let i = 1; i < points.length; i++) {
    const a = points[i - 1]!;
    const b = points[i]!;
    const length = metersBetween(a, b);
    if (length > 0 && (left <= length || i === points.length - 1)) {
      const f = Math.min(1, left / length);
      const east = (b[1] - a[1]) * Math.cos((a[0] * Math.PI) / 180);
      const heading = ((Math.atan2(east, b[0] - a[0]) * 180) / Math.PI + 360) % 360;
      const position: LatLng = [a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f];
      return { position, heading, ahead: [position, ...points.slice(i)] };
    }
    left -= length;
  }
  const position = points[points.length - 1]!;
  return { position, heading: 0, ahead: [position] };
}
