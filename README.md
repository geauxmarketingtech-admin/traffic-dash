# Traffic Dash

Derrick's live commute dashboard for I-12 between Hammond and Northlake Behavioral Health System (Mandeville, LA).

## What it shows

- Live speeds at each I-12 exit and on ramp (Exits 38 to 65), refreshed every 2 minutes
- Route check comparing I-12, US 190 and LA 22, with a "take US 190 today" style recommendation
- Live speeds along US 190, LA 22, or any custom destination, labeled by cross street
- Wrecks, closures, lane closures and stalled vehicles on I-12 and nearby roads
- Embedded Waze live map (police, wrecks, hazards), collapsed until opened
- Turn-by-turn directions, plus Start in Google Maps or Waze from your current location
- "Going to" box for any destination, with recent places saved
- Listen button that reads a summary in the ElevenLabs Brooklyn voice, cached for 30 minutes so repeat plays use no credits
- Update times for speeds, routes and reports

## Setup

1. Copy `config.example.js` to `config.js`.
2. Put your TomTom key in `tomtomKey` (Traffic, Routing and Search APIs enabled).
3. Optional: put an ElevenLabs key in `elevenLabsKey`. Use a Text to Speech only key with a monthly credit limit.
4. Open `index.html` in a browser, or host both files together on a web server.

`config.js` is in `.gitignore`, so keys stay out of the repo. Anyone who can load the hosted page can see the keys in the browser, so keep the hosted URL private and use limited keys.

## Data sources

- Speeds, routes, incidents and place lookups: TomTom APIs
- Police and driver reports: Waze live map embed
- Voice: ElevenLabs text to speech (falls back to the device's built-in voice)

## Settings in index.html

- `REFRESH_MS`: speed refresh interval (default 2 minutes)
- `ALERT_MPH`: I-12 alert threshold (default 25 mph)
- `SAVE_MIN`: minutes an alternate route must save before it's recommended (default 5)
- `CACHE_MIN`: how long a voice summary is reused (default 30 minutes)
- `POINTS`: the I-12 exit checkpoints
- `HOME_ADDR` and `WORK_ADDR`: home and work addresses
