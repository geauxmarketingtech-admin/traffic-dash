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

Traffic Dash is one file: `index.html`. Host it anywhere, or open it straight from your computer.

- **Password:** the TomTom and ElevenLabs keys are encrypted inside the page (AES-256-GCM, with the key derived from your password using PBKDF2 at 250,000 rounds). Nobody can use the keys without the password, even if they get the file.
- **30-day unlock:** after you enter the password, that device stays unlocked for 30 days, then asks again. "Lock now" at the bottom locks it right away.
- **Changing the password or keys:** open `make-config.html`, choose your current `index.html`, enter the keys and a new password, and download the updated `index.html`. Every device will need the new password.

Use a TomTom key with the Traffic, Routing and Search APIs enabled. For ElevenLabs, use a Text to Speech only key with a monthly credit limit.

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
- `UNLOCK_DAYS`: how long a device stays unlocked (default 30)
