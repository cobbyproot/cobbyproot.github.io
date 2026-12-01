# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Users

Primary: people Cobby has just met — at a SEA furcon, in a Discord server, on VRChat, through Barq or Bump Maps — who open a link on a phone or in a desktop browser to work out who they were talking to and how to find them again.

Secondary: fandom friends who already know Cobby and revisit for the gallery, the convention history, and the music pod.

## Product Purpose

A personal introduction card. It answers three questions for a stranger in one visit: who is this person, what is their character, and where do I find them next. Success is a first-time visitor leaving with the character in their head and the right social handle in their hand.

## Positioning

It is Cobby's own artifact rather than a link-in-bio template: a genuinely bilingual EN/VI voice in the owner's own words, four years of real convention history arranged newest-first along a winding annual-poster timeline, with names, dates, cities, explicitly pending owner-supplied theme posters and separate event-photo albums, two complete character reference sheets, a shelf of game cards that flip to the real handle, and a pocket radio tuned to six ad-free after-dark channels while it draws the night's signal. Nothing here is a placeholder a visitor could mistake for stock content.

## Operating Context

- Shared as a link, usually right after an in-person meeting — often typed or tapped at a convention on a phone, with the Open Graph embed card doing first duty in chat apps.
- Deep link `?event=fuve2026` greets people met at that specific convention.
- Read on phones and on desktop browsers inside Discord/VRChat overlays.
- Bilingual: every piece of owner-authored prose exists in both English and Vietnamese, toggled by a flag button.

## Capabilities and Constraints

- Static site, no build step, no framework. Vanilla JS plus GSAP, ScrollTrigger and Lenis from CDN. Font Awesome 6.4 from CDN.
- Five tabs in the fixed dock: **Fursona · Gallery · Gaming · Music · Travel**. The introduction panel belongs to Fursona only — it is nested inside `#tab-fursona`, so switching tabs removes it from the layout structurally rather than hiding it with a rule that has to be maintained.
- The Gallery tab is a **separate sub-application** (`gallery/`) embedded in an iframe: Supabase-backed, with its own age gate, NSFW filter modes and a hidden admin upload. It has its own HTML, CSS and JS and does not share the parent stylesheet.
- **Gaming is two instruments** (`js/gaming.js`), split so the accounts are never mixed in with the games. The five real handles (VRChat, LoL/TFT, Valorant, Roblox, Steam) are **badges in a rack** at the top: flat landscape name tags carrying the game's own wordmark, the game name set large, the username and a copy key, in a machined tray. They have no tilt, drift or flip. Below them sits the **Steam library**: twenty-two games as landscape poster cards scattered in a floating field, drifting a few pixels and freezing when you reach for one. Each poster is the game's own Steam header art with a dark fade up from the foot and the game's name on that fade — no rank, serial, platform code or flavour line, and no flip. Card art resolves live where an API exists (Riot Data Dragon for the current patch, valorant-api.com, the public Roblox user + thumbnail endpoints) and falls back to a verified static URL; the posters use each game's real Steam header, with PEAK and MECCHA CHAMELEON on the newer `shared.akamai.steamstatic.com` asset host because the old CDN 404s for them.
- **Music** is the pod (`js/music.js`): a pocket radio in the hero's right-hand corner with a signal window, a readout screen and an iPod-style click wheel. It tunes six **SomaFM** channels through a bare `<audio>` element that is never shown — Groove Salad, Drone Zone, Deep Space One, Beat Blender, Secret Agent and Fluid, all listener-supported and ad-free. The dial is a hand-kept snapshot in `js/music.js`; there is no API key, proxy or build step. It **starts by itself on load** muted, and brings the sound up on the visitor's first gesture of any kind — no prompt, no dialog.
- The station and the current track are **real**: the screen names the station, and its second line comes from SomaFM's own now-playing feed (`somafm.com/songs/<id>.json`, CORS-open), refreshed every ~20s. A failed feed leaves the station's blurb in place; it never blanks the screen or stops the stream.
- The signal window is a **generated instrument reading, not an analyser**: the stream is deliberately not routed through Web Audio (`createMediaElementSource()` would silence the pod whenever the AudioContext is suspended), so the trace, fan, sweep and pulse are seeded from the station's id and advanced by a local clock. They freeze on pause and re-seed when the dial moves. The mode line therefore reads "on air", never "spectrum", and the readouts beside it (station, track, dial position) are real values. Tapping the window plays/pauses; dragging across the wheel steps the dial; the counter is a link out to the station's SomaFM page.
- A live stream has **no duration and no seek**, so the readout carries no position rail and no scrub: the hairline under the track line is a live ticker, animated while on air and parked when not, and the foot shows the stream format (`mp3 · 128k`) and its source (`somafm`). Muted autoplay is the default state; a channel that fails to stream is dropped for the visit and the next one is tried, and if all six fail the pod reads "signal lost" with a retry on tap.
- **YouTube was removed as the audio source (2026-11-26)** because an embedded player serves pre-roll and mid-roll ads on monetised videos and the IFrame API exposes no control over them. Nothing may reintroduce the YouTube frame, the `PLJESZmrEx7TM` playlist or an ad-skipping workaround.
- There is **no CS2-style case opening, no rarity ladder, and no Spotify/Deezer/Lanyard chain**. Tiers, the case reel, the Spotify proxy and mirror (`server/`, `data/playlist.json`, `.github/workflows/playlist.yml`), and the Lanyard presence mark were all removed 2026-11-25; nothing may reintroduce them. The old `crate` naming survives only in older commits.
- **Travel** is an annual-poster timeline (`js/travel.js`, `css/travel.css`), replacing the route map and boarding passes with one winding vertical SVG route, large year headings and alternating convention entries with names and dates. Years and events run newest-first. Each entry reserves a THEME POSTER slot for the owner's supplied artwork; `poster: null` is intentional and displays an explicit pending state, never an event photograph substituted as a poster. One `EVENTS` array keeps poster URLs separate from each event's `photos` array. Small photo strips and a plus control open inline expandable albums with event photos or an explicit empty state; only one album stays open at a time, and the next upcoming event carries a gold halo along the route. Year links jump to headings rather than filtering entries, and the footer leads to the full Gallery. Poster and event-photo images load lazily. The static DOM and SVG route are remeasured on layout changes, with no globe, canvas or continuous render loop.
- The Last.fm tier and the Spotify Web API OAuth path were **removed**: the Last.fm key answers 403 and the OAuth flow only ever worked for one person on one browser, so the panel spent most of its life on a placeholder. Nothing may reintroduce `#spotify-*` ids.
- `<meta name="referrer" content="no-referrer">` is load-bearing — artwork is hotlinked and the referrer policy is what stops the hosts blocking it. Do not remove.
- Images are hotlinked from Cloudinary, postimg.cc, iili.io and the game CDNs. There are no local image assets beyond the three `.glb` character exports.
- The boot screen is an ASCII dossier rather than a spinner: the `COBBY` wordmark is the progress bar, filling with a travelling holo gradient while the fonts, hero art and every tab's media settle, over a three-line bilingual intro, a corner-ticked frame, and one arrow into the card that opens through a canvas pixel dissolve. The dock panels are inert while booting, so their lazy images and the two `.glb` scenes — plus the gallery iframe and its Supabase thumbnails — are preloaded before the arrow unlocks; the arrow is disabled until that work finishes, with a 10s ceiling so a stalled CDN cannot trap the visit. A user-agent bot bypass exists to keep Lighthouse scores clean.
- A four-tier performance governor (`js/perf.js`, `css/perf.css`) decides before first paint what the page is allowed to run: `lite · balanced · full · ultra`, overridable with `?perf=`. Every new tab must read `window.CobbyPerf` and degrade rather than assume.
- All three brand typefaces (Exo 2, Chakra Petch, IBM Plex Mono) ship a Google Fonts `vietnamese` subset — verified 2026-09-10. Any future display face must be re-checked against this before adoption.
- Undecided: no analytics, no CMS, no custom domain requirements were established.

## Brand Commitments

- **Name:** Cobby. Also answers to Cobbi, Cobbie, cobbyproto, Bao Luu (Facebook), JacobUwU (VRChat). Visitors may use any of them.
- **Characters:** Cobby — wolf protogen. Cobbie — wolf canine, the alternate form. Both have complete reference sheets on site.
- **Voice:** warm, shy-then-talkative uwu-speak in the owner's own words ("Hawwwo~", ":333", "hehe x3"). The bio prose is the owner's writing and stays verbatim in both languages.
- **Interface labels** carry the same soft playful voice rather than clinical technical phrasing — decided by the owner 2026-09-10.
- **Pinned visual direction** (owner's brief, 2026-09-10): "Protogen Technical Dossier" — holographic sci-fi HUD, Tron-meets-holographic-trading-card. Palette, typefaces and component vocabulary are fixed by that brief and recorded in the surface brief's direction contract.

## Evidence on Hand

Real, and must not be replaced with invented equivalents:

- Owner-written bio, English and Vietnamese (`index.html`, `.bio-desc[lang]`).
- Two character reference sheets (postimg.cc).
- Convention history 2023–2026: FUVE 2023/2024/2025/2026, Thaitails 2025, FurGIV 2025/2026, SiamPaws 2026, FURUM 2026 — with real dates, cities and separate event-photo arrays. Annual theme posters will be supplied by the owner; their slots remain explicitly pending until then.
- Game accounts: VRChat, LoL/TFT (VN), Valorant, Roblox, Steam — all with real handles, now presented as the Gaming shelf.
- Social handles: Facebook, X, Discord, Telegram, Bump Maps, Barq, TikTok.
- ~84 artworks in the gallery sub-app (fursuit photography and commissions), Supabase-hosted.
- Discord ID `1119272682953900034` (used as the contact handle only — the Lanyard presence poll was removed with the Spotify chain). Roblox account id `297588338`, created 2017-05-06, display name `Cobbyyy`.
- Real radio dial: six SomaFM channels (Groove Salad, Drone Zone, Deep Space One, Beat Blender, Secret Agent, Fluid) with their real ids, titles and descriptions, snapshotted in `js/music.js`, plus each station's live now-playing feed.

**Absent, and must never be fabricated:** testimonials, press, client lists, commission pricing, follower counts, awards.

## Product Principles

1. **The character leads.** Cobby the protogen is the artifact, not decoration around it.
2. **Findable in seconds.** A stranger should be able to reach the right social handle from the first viewport without scrolling.
3. **Real data only.** Real dates, real art, real account handles, a real playlist with real titles — and a visualiser that is honest about being generated rather than claiming to be an analyser.
4. **Warm voice inside hard chrome.** The interface may be a holographic technical system; the words in it are shy and affectionate.
5. **Bilingual parity is structural, not cosmetic.** Anything the owner authored exists twice; the VI layer must never be dropped, truncated or left unstyled.
6. **Every tab is an instrument, not a section.** Gaming is a shelf you pick from, Music is a pod you tune, Travel is an annual-poster route you follow, with event albums you expand. If a tab can be replaced by a list, it has not been designed yet.

## Accessibility & Inclusion

No formal standard was established by the owner. Two requirements are treated as binding anyway: the incumbent `prefers-reduced-motion` handling is preserved rather than dropped in the rewrite, and the Vietnamese layer renders in full in every typeface and weight used for it.
