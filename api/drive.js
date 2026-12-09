// Current drive time both ways between Derrick's home and work, for the commute log and Friday recap.
// Runs on Vercel. The TomTom key comes from the TOMTOM_KEY environment variable and never reaches the browser.
const TZ = "America/Chicago";
const HOME = "105 NW Railroad Ave, Hammond, LA 70401";
const WORK = "23455 Sparrow Rd, Mandeville, LA 70448";
const MPG = 25; // 2014 Dodge Challenger V6: EPA 27 highway, 21 combined; the commute is mostly I-12

function clock(d) {
  return new Date(d).toLocaleTimeString("en-US", { timeZone: TZ, hour: "numeric", minute: "2-digit" });
}

async function geocode(addr, key) {
  const r = await fetch("https://api.tomtom.com/search/2/geocode/" + encodeURIComponent(addr) + ".json?countrySet=US&limit=1&key=" + key);
  if (!r.ok) throw new Error("geocode " + r.status);
  const j = await r.json();
  const p = j.results && j.results[0] && j.results[0].position;
  if (!p) throw new Error("address not found: " + addr);
  return p;
}

async function route(a, b, key) {
  const url = "https://api.tomtom.com/routing/1/calculateRoute/" + a.lat + "," + a.lon + ":" + b.lat + "," + b.lon
    + "/json?traffic=true&travelMode=car&routeType=fastest&key=" + key;
  const r = await fetch(url);
  if (!r.ok) throw new Error("routing " + r.status);
  const j = await r.json();
  const sm = j.routes && j.routes[0] && j.routes[0].summary;
  if (!sm) throw new Error("no route");
  const minutes = Math.round(sm.travelTimeInSeconds / 60);
  const miles = Math.round(sm.lengthInMeters / 160.934) / 10;
  return {
    minutes,
    trafficDelayMinutes: Math.round((sm.trafficDelayInSeconds || 0) / 60),
    miles,
    gallons: Math.round(miles / MPG * 100) / 100
  };
}

async function gulfGas() {
  const k = process.env.EIA_KEY;
  if (!k) return null;
  try {
    const url = "https://api.eia.gov/v2/petroleum/pri/gnd/data/?api_key=" + k
      + "&frequency=weekly&data[0]=value&facets[series][]=EMM_EPMR_PTE_R30_DPG&sort[0][column]=period&sort[0][direction]=desc&length=1";
    const r = await fetch(url);
    if (!r.ok) return null;
    const j = await r.json();
    const row = j.response && j.response.data && j.response.data[0];
    return row ? { price: Number(row.value), week: row.period } : null;
  } catch (e) { return null; }
}

module.exports = async (req, res) => {
  res.setHeader("Cache-Control", "no-store");
  const key = process.env.TOMTOM_KEY;
  if (!key) { res.status(500).json({ error: "TOMTOM_KEY is not set" }); return; }
  try {
    const now = new Date();
    const [home, work] = await Promise.all([geocode(HOME, key), geocode(WORK, key)]);
    const [toWork, toHome, gas] = await Promise.all([route(home, work, key), route(work, home, key), gulfGas()]);
    if (gas) {
      toWork.fuelCost = Math.round(toWork.gallons * gas.price * 100) / 100;
      toHome.fuelCost = Math.round(toHome.gallons * gas.price * 100) / 100;
    }
    const date = new Intl.DateTimeFormat("en-CA", { timeZone: TZ }).format(now);
    const weekday = new Intl.DateTimeFormat("en-US", { timeZone: TZ, weekday: "long" }).format(now);
    res.status(200).json({
      date, weekday, checkedAt: clock(now), mpg: MPG,
      gulfCoastGas: gas,
      toWork, toHome,
      text: "At " + clock(now) + ": Hammond to Northlake about " + toWork.minutes + " min (" + toWork.trafficDelayMinutes
        + " min traffic), Northlake to Hammond about " + toHome.minutes + " min (" + toHome.trafficDelayMinutes + " min traffic)."
    });
  } catch (e) {
    res.status(502).json({ error: String(e.message || e) });
  }
};
