// Weekly average regular gasoline prices from the U.S. Energy Information Administration (EIA).
// Gulf Coast (PADD 3) and U.S. average. Needs a free EIA key in the EIA_KEY environment variable.
const SERIES = {
  gulf: "EMM_EPMR_PTE_R30_DPG",
  us: "EMM_EPMR_PTE_NUS_DPG"
};

async function series(id, key) {
  const qs = new URLSearchParams();
  qs.set("api_key", key);
  qs.set("frequency", "weekly");
  qs.append("data[0]", "value");
  qs.append("facets[series][]", id);
  qs.append("sort[0][column]", "period");
  qs.append("sort[0][direction]", "desc");
  qs.set("length", "30");
  const r = await fetch("https://api.eia.gov/v2/petroleum/pri/gnd/data/?" + qs.toString());
  if (!r.ok) throw new Error("EIA " + r.status);
  const j = await r.json();
  const rows = (j.response && j.response.data) || [];
  return rows.map(x => ({ date: x.period, price: Number(x.value) })).filter(x => !isNaN(x.price)).reverse();
}

module.exports = async (req, res) => {
  const key = process.env.EIA_KEY;
  if (!key) { res.status(503).json({ error: "EIA_KEY is not set" }); return; }
  try {
    const [gulf, us] = await Promise.all([series(SERIES.gulf, key), series(SERIES.us, key)]);
    res.setHeader("Cache-Control", "s-maxage=21600, stale-while-revalidate=86400");
    res.status(200).json({ source: "U.S. Energy Information Administration, weekly retail regular gasoline", gulf, us });
  } catch (e) {
    res.status(502).json({ error: String(e.message || e) });
  }
};
