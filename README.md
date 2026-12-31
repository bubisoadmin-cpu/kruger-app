# Kruger Sightings

A Kruger National Park sightings app: log what you see, plan a calm drive that
gets you back before the gates close, and keep a record of your trip.

One codebase runs on **iPhone, Android and the web**. It is built with
[Expo](https://expo.dev) (React Native), TypeScript and Expo Router.

> **Status:** every tab works, with no signal needed. What you log stays on your
> own phone: sharing sightings with other people needs an online database, which
> is not set up yet.

What works:

- **Home:** full-screen animals to swipe through and a live countdown to the gates.
- **Map:** satellite map of the park with road numbers, camps, gates and
  waterholes. Shows where you are, your sightings, and can record your drive.
- **Drive somewhere:** search for a camp, gate, waterhole or road, and get the
  quickest and the shortest way on real roads, with the distance, the time, every
  turn and a warning if the gates would close first. No signal needed.
- **First time in Kruger:** a short welcome and a plain-words guide to the rules,
  the road numbers and the gate times. Kilometres or miles.
- **Practice:** not in the park? Choose a place and the app acts as if you're there.
- **Sightings:** take a photo there and then, choose the animal, and it's in. Older photos
  aren't accepted. Add the number, the place and a note later. Rhino and pangolin are never saved.
- **Plan a drive:** gate countdown, time to get back, and loops on real roads for
  the animals you hope to see. Gate times are in `src/lib/gates.ts`; check them
  against [SANParks](https://www.sanparks.org/parks/kruger/what-to-do/day-visits).
- **Field Guide:** search every animal and bird. 176 birds with photos, look-alikes and ticks, with Kruger's eagles,
  vultures, hawks, falcons and owls in their own groups. 31 animals too.
- **Safari bingo:** a new 6 by 6 board every day, with points, full lines and a
  leaderboard for everyone who plays on the same phone. Tap a square and the camera
  opens. It's open from ten minutes before the camp gates open until ten minutes after they close.
  When the identifier is more than 75% sure of a photo taken just now, it marks the square by itself with that photo.
- **Accounts and settings:** each person makes an account with a username, a password and a
  code to write down in case they forget it. No two usernames can be the same, or look the same.
  Each account has its own sightings, trips, badges and settings. For now accounts are kept on the
  phone they were made on (`src/lib/accounts.ts`, `usernames.ts`, `locks.ts`).
- **Trips:** add all your photos in one go. They're sorted into days, next to what
  you saw and where you drove. Swipe through them full screen, move or remove
  them (with undo).
- **Trip book:** a loud, funky scrapbook made from any mix of trips and photos (on
  iPhone and Android, whole albums too). Every page is laid out differently, with your
  animals as stickers and the drives you recorded drawn on a map. Turn its pages,
  shuffle them, and save it as a PDF to share or print, 21 cm square.
- **Profiles and Community:** a photo, a name, a line about you, posts, followers and following,
  likes and comments. Photos of rhinos and pangolins can't be shared, and a photo never carries its
  place or exact time. You can report and block. A child's profile is always private.
- **Rewards:** points, levels, badges, a weekly goal, a daily quiz, a park passport, a family team,
  photo of the month and "my year in the bush". The bingo winner of the day is whoever found the most
  animals. All prizes are samples until real partners agree.
- **Stays:** owners list and sell their own bush timeshare week. The app only gives them the space: it
  never values a week, holds money or writes a contract. Renting and swapping are built but switched off.
- **Watch a drive:** see a planned or recorded drive play on the map. Save the
  ones you want to do again.
- **Jigsaw and paint by number** from your own photos.

Prizes, points, who may list a week and what is switched on are all in one easy file:
`src/constants/rules.ts`.

Profiles, photos, follows and listings are kept on one phone for now. To let real people see each
other's, the app needs an online account system. The places that then change are `src/lib/social.ts`,
`src/lib/social-store.ts` and `src/lib/stays.ts`.

---

## The animal identifier

In the iPhone and Android app, the phone itself names the animal in a photo. It needs no signal, and
no photo is sent anywhere. The identifier is two private files that are **not in this project**, because
the project is public. Before you build the app, make a folder called `identifier` here and put in it:

- `kruger_m3.onnx` (52,610,965 bytes). It comes in 14 pieces on the private identifier page; `native/SETUP.md`
  there says how to join them. SHA-256: `d4c2ad5d1fdd0a341f6f7bd6fa770f2c06946d0e7100e761c6e73bef00022105`
- `labels.json`, from the same page.

Git leaves that folder out, but `eas build` takes it along (`.easignore`). Without the files the app still
builds, only "What animal is it?" doesn't show. Expo Go doesn't show it either: it needs the app's own build.

## See it on your iPhone (with Expo Go)

You need a computer (Mac or Windows) for this, plus the **Expo Go** app on your
iPhone. Both must be on the **same Wi-Fi network**.

### One-time setup on the computer

1. Install **Node.js** (the "LTS" version) from <https://nodejs.org>.
2. Install **Git** from <https://git-scm.com> (Macs usually have it already).
3. Open a terminal (Mac: the **Terminal** app; Windows: **PowerShell**) and run:

   ```bash
   git clone https://github.com/bubisoadmin-cpu/kruger-app.git
   cd kruger-app
   npm install
   ```

   `npm install` downloads the building blocks the app needs. It takes a few
   minutes the first time.

### Every time you want to run the app

1. In the terminal, inside the `kruger-app` folder, run:

   ```bash
   npx expo start
   ```

2. A big **QR code** appears in the terminal.
3. On your iPhone, open the normal **Camera** app and point it at the QR code.
   Tap the yellow **"Open in Expo Go"** banner.
4. The app loads on your phone. Leave the terminal open while you use it.
   When the code changes, the phone updates by itself.

**If the phone can't connect** (it spins, or says it can't reach the server):
stop the terminal with `Ctrl + C`, then run `npx expo start --tunnel` and scan
the new QR code. This works even if the phone and computer are on different
networks. The first time, it may ask to install a small extra package: answer
`y`.

**To get the newest version** after changes have been pushed:

```bash
git pull
npm install
npx expo start
```

### See it in a web browser

Run `npx expo start`, then press `w` in the terminal. The app opens in your
browser.

### Update the preview inside Claude

The preview page in Claude is the web version of the app, packed to run there:

```bash
npx expo export --platform web --output-dir dist
node scripts/build-claude-preview.mjs dist claude-preview
```

Installing `pip install fonttools brotli` first makes the preview open faster. Then ask Claude to put the `claude-preview` folder on the preview page.

The preview has a few things the app itself doesn't have:

- **Which animal is it?** sends the photo to Claude, which uses the Claude account of the person
  looking. The page must be allowed to ask Claude (`sample`, with images). Without signal, an offline
  identifier takes over, once it is downloaded (54 MB). It sits in a folder called `identify` next
  to the preview page, so keep that folder when you update the preview.
- **Open bingo for testing**, outside the gate times.
- **Example sightings and players** (`src/lib/examples.ts`), always marked "Example". You can switch
  them off in Settings.

---

## How the project is laid out

```
src/
  app/                    Every file here is a screen
    (tabs)/               Home, map, field guide, sightings, bingo, community, stays, plan, trips
    log.tsx               Add a sighting, or its details
    identify.tsx          Which animal is it?
    species.tsx           One animal or bird
    photo.tsx             One album photo
    start.tsx, jigsaw.tsx, paint.tsx   The games
    credits.tsx           Who took each photo, and where the map comes from
  components/             Building blocks shared by several screens
  lib/                    How things work: saving, routes, gate times, album, games
  data/                   Kruger's roads, places and border
  constants/              Colours, photos, the animal and bird list
assets/                   Pictures, map tiles, app icon and splash screen
scripts/                  Packs the preview for Claude
app.json                  App name, icon and other settings
```

A file's place in `src/app` decides its address: `src/app/(tabs)/map.tsx` is
the `/map` screen. The `(tabs)` folder name is in brackets so it doesn't show
up in the address.

## The photos

Every animal and landscape is a real photograph, taken in and around Kruger and
shared on [iNaturalist](https://www.inaturalist.org). Their CC BY 4.0 licence
lets us use them, even in a paid app, as long as each photographer is credited.
The app does that on its **Photo and map credits** screen (Settings, at the bottom).
The lodges in `assets/stays/` are the exception: they are made-up pictures for made-up sample listings.
The map picture is from the European Copernicus Sentinel-2 satellite. Roads and
places are from OpenStreetMap and Overture Maps (Open Database Licence).

To use your own photo, put it in `assets/photos/` and change the line for that
picture in `src/constants/photos.ts`, including the name in `by`. The credits
screen updates itself.

## Useful commands

| Command | What it does |
| --- | --- |
| `npx expo start` | Starts the app so you can open it in Expo Go or a browser |
| `npx expo start --tunnel` | Same, but works when the phone can't reach the computer directly |
| `npx tsc --noEmit` | Checks the code for type mistakes |
| `npm run lint` | Checks the code for common mistakes and style problems |

## Plan

The product plan is the
[Kruger sightings app: product plan](https://claude.ai/artifact/SVaFaDNe12HhfwoSGRAxCn)
doc. Version 1 aims for: an offline Kruger map with road numbers, fast offline
sighting logging (rhino and pangolin always blocked), a sightings feed, a
gate-time countdown, a first "best roads for" planner, a life list and trip
recap, photo jigsaws and a field guide with about 150 common Kruger birds.
Ordering the trip book as a printed hardcover book is not built yet.

No paid services or accounts (Supabase, Apple or Google developer accounts,
RevenueCat, a print-on-demand partner for photo books and so on) are set up
yet. Each will be added only after the owner agrees.
