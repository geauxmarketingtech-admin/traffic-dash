// Live I-12 speeds at each exit between Hammond and Mandeville, for Derrick's personal dashboard.
// Same points and TomTom flow data as the tracker page, but run on the server with the TOMTOM_KEY environment variable.
// GET /api/speeds?dir=in|home   (in = toward Mandeville in the morning, home = toward Hammond)
const POINTS = [
  { exit: 38, name: "I-55 interchange", lat: 30.4793, lon: -90.4706 },
  { exit: 40, name: "Hammond (US 51)", lat: 30.4789, lon: -90.4556 },
  { exit: 42, name: "Airport Rd (LA 3158)", lat: 30.4788, lon: -90.4250 },
  { exit: 47, name: "Robert (LA 445)", lat: 30.4800, lon: -90.3380 },
  { exit: 57, name: "Goodbee (LA 1077)", lat: 30.4560, lon: -90.1840 },
  { exit: 59, name: "Covington (LA 21)", lat: 30.4480, lon: -90.1500 },
  { exit: 63, name: "US 190", lat: 30.4300, lon: -90.0940 },
  { exit: 65, name: "Mandeville (LA 59)", lat: 30.4140, lon: -90.0590 },
];
const OFFSET = 0.0004;
async function at(lat, lon, key) {
  const r = await fetch(`https://api.tomtom.com/traffic/services/4/flowSegmentData/absolute/10/json?unit=mph&point=${lat.toFixed(5)},${lon.toFixed(5)}&key=${key}`);
  if (!r.ok) return { error: "HTTP " + r.status };
  const d = (await r.json()).flowSegmentData;
  if (!d) return { error: "No data" };
  const c = d.coordinates?.coordinate || [];
  return { speed: Math.round(d.currentSpeed), normal: Math.round(d.freeFlowSpeed), closed: !!d.roadClosure,
    heading: c.length > 1 ? (c[c.length - 1].longitude > c[0].longitude ? "in" : "home") : null };
}
async function point(p, dir, key) {
  let last = null;
  for (const off of dir === "in" ? [-OFFSET, OFFSET] : [OFFSET, -OFFSET]) {
    const r = await at(p.lat + off, p.lon, key);
    if (r.error) return r;
    last = r;
    if (!r.heading || r.heading === dir) return r;
  }
  return last;
}
export default async function handler(req, res) {
  const key = process.env.TOMTOM_KEY;
  if (!key) return res.status(500).json({ error: "TOMTOM_KEY is not set" });
  const hour = +new Date().toLocaleString("en-US", { timeZone: "America/Chicago", hour: "numeric", hour12: false });
  const dir = req.query.dir === "in" || req.query.dir === "home" ? req.query.dir : hour < 11 ? "in" : "home";
  const pts = dir === "in" ? POINTS : POINTS.slice().reverse();
  const results = await Promise.all(pts.map(p => point(p, dir, key).catch(e => ({ error: String(e.message || e) }))));
  res.setHeader("Cache-Control", "s-maxage=120, stale-while-revalidate=240");
  res.status(200).json({
    dir, checkedAt: new Date().toLocaleTimeString("en-US", { timeZone: "America/Chicago", hour: "numeric", minute: "2-digit" }),
    points: pts.map((p, i) => ({ exit: p.exit, name: p.name, ...results[i], heading: undefined })),
  });
}
