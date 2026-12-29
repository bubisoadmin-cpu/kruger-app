# Kruger Sightings

A Kruger National Park sightings app: log what you see, plan a calm drive that
gets you back before the gates close, and keep a record of your trip.

One codebase runs on **iPhone, Android and the web**. It is built with
[Expo](https://expo.dev) (React Native), TypeScript and Expo Router.

> **Status:** the full look of the app is in place: a home screen, five tabs
> (Map, Sightings, Plan a drive, Create, Birds) and a Trip memories screen, with
> real wildlife photos and glass tiles. The features behind the screens are
> not built yet; each screen lists what is coming.

---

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

Then ask Claude to publish the `claude-preview` folder to the preview page.

---

## How the project is laid out

```
src/
  app/                    Every file here is a screen
    _layout.tsx           Wraps the whole app
    index.tsx             Home screen (the first screen you see)
    credits.tsx           Who took each photo
    (tabs)/               The five tabs along the bottom
      _layout.tsx         Lists the tabs
      map.tsx             Map tab
      sightings.tsx       Sightings tab
      plan.tsx            Plan a drive tab
      create.tsx          Create tab: a menu of things to make from your trip
      memories.tsx        Trip memories and photo book (opens from Create)
      birds.tsx           Birds tab (bird book)
  components/             Building blocks shared by several screens
    scene.tsx             Full-screen photo, big title and scrolling
    glass.tsx             The frosted glass tile
    photo-strip.tsx       A row of photos you can swipe through
    tab-bar.tsx           The floating glass tab bar: names, icons, order
  constants/theme.ts      Colours, lettering and spacing for the whole app
  constants/photos.ts     Every photo and who took it
assets/                   Finished pictures, app icon and splash screen
app.json                  App name, icon and other settings
```

A file's place in `src/app` decides its address: `src/app/(tabs)/map.tsx` is
the `/map` screen. The `(tabs)` folder name is in brackets so it doesn't show
up in the address.

## The photos

Every animal and landscape is a real photograph, taken in and around Kruger and
shared on [iNaturalist](https://www.inaturalist.org). Their CC BY 4.0 licence
lets us use them, even in a paid app, as long as each photographer is credited.
The app does that on its **Photo credits** screen (link at the bottom of Home).
The Map background is a real satellite picture of Skukuza from the European
Copernicus Sentinel-2 satellite.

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
recap, photo jigsaws and a bird book of about 150 common Kruger birds.
Also planned: Trip memories, a memory album that builds itself as you drive and
can be printed as a hardcover book (not yet in the product plan doc).

No paid services or accounts (Supabase, Apple or Google developer accounts,
RevenueCat, a print-on-demand partner for photo books and so on) are set up
yet. Each will be added only after the owner agrees.
