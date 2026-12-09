// Leave-by times for Derrick's commute: when to leave home to arrive at work by 8, 9 and 10 AM.
// Runs on Vercel. The TomTom key comes from the TOMTOM_KEY environment variable and never reaches the browser.
const TZ = "America/Chicago";
const HOME = "105 NW Railroad Ave, Hammond, LA 70401";
const WORK = "23455 Sparrow Rd, Mandeville, LA 70448";
const HOURS = [8, 9, 10];

function chicagoParts(d) {
  const f = new Intl.DateTimeFormat("en-US", {
    timeZone: TZ, year: "numeric", month: "2-digit", day: "2-digit",
    weekday: "long", hour: "2-digit", hour12: false, timeZoneName: "shortOffset"
  });
  return Object.fromEntries(f.formatToParts(d).map(p => [p.type, p.value]));
}

function offsetString(tzName) {
  const m = /GMT([+-])(\d{1,2})(?::(\d{2}))?/.exec(tzName || "");
  if (!m) return "-06:00";
  return m[1] + m[2].padStart(2, "0") + ":" + (m[3] || "00");
}

function clock(iso) {
  return new Date(iso).toLocaleTimeString("en-US", { timeZone: TZ, hour: "numeric", minute: "2-digit" });
}

async function geocode(addr, key) {
  const url = "https://api.tomtom.com/search/2/geocode/" + encodeURIComponent(addr) + ".json?countrySet=US&limit=1&key=" + key;
  const r = await fetch(url);
  if (!r.ok) throw new Error("geocode " + r.status);
  const j = await r.json();
  const p = j.results && j.results[0] && j.results[0].position;
  if (!p) throw new Error("address not found: " + addr);
  return p;
}

module.exports = async (req, res) => {
  res.setHeader("Cache-Control", "no-store");
  const key = process.env.TOMTOM_KEY;
  if (!key) { res.status(500).json({ error: "TOMTOM_KEY is not set" }); return; }
  try {
    const now = new Date();
    const p = chicagoParts(now);
    const date = p.year + "-" + p.month + "-" + p.day;
    const weekend = p.weekday === "Saturday" || p.weekday === "Sunday";
    const off = offsetString(p.timeZoneName);
    const [home, work] = await Promise.all([geocode(HOME, key), geocode(WORK, key)]);
    const results = await Promise.all(HOURS.map(async h => {
      const arriveAt = date + "T" + String(h).padStart(2, "0") + ":00:00" + off;
      const label = h + ":00 AM";
      if (new Date(arriveAt).getTime() <= now.getTime() + 5 * 60000) return { arriveBy: label, passed: true };
      const url = "https://api.tomtom.com/routing/1/calculateRoute/" + home.lat + "," + home.lon + ":" + work.lat + "," + work.lon
        + "/json?traffic=true&travelMode=car&routeType=fastest&arriveAt=" + encodeURIComponent(arriveAt) + "&key=" + key;
      const r = await fetch(url);
      if (!r.ok) return { arriveBy: label, error: "routing " + r.status };
      const j = await r.json();
      const sm = j.routes && j.routes[0] && j.routes[0].summary;
      if (!sm) return { arriveBy: label, error: "no route" };
      return {
        arriveBy: label,
        leaveBy: clock(sm.departureTime),
        minutes: Math.round(sm.travelTimeInSeconds / 60),
        trafficDelayMinutes: Math.round((sm.trafficDelayInSeconds || 0) / 60),
        miles: Math.round(sm.lengthInMeters / 160.934) / 10
      };
    }));
    const lines = results.map(x => x.leaveBy
      ? "To arrive by " + x.arriveBy + ", leave by " + x.leaveBy + " (about " + x.minutes + " min)."
      : x.passed ? x.arriveBy + " has already passed." : "No estimate for " + x.arriveBy + ".");
    res.status(200).json({
      date, weekday: p.weekday, weekend,
      from: HOME, to: WORK,
      checkedAt: clock(now.toISOString()),
      results,
      text: lines.join(" ")
    });
  } catch (e) {
    res.status(502).json({ error: String(e.message || e) });
  }
};
