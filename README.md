# ALIF ONE

Website, customer app and staff desk for Alif Car Import. The website and the app are separate, and everything the app does also works on the website.

## Run

    flutter pub get
    flutter test
    flutter build web --release --no-web-resources-cdn --no-wasm-dry-run --base-href /app/ --output build/web_site
    node tool/build.mjs
    node tool/check_site.mjs
    node tool/check_advisor.mjs
    node tool/serve.mjs dist 4820

`node tool/build.mjs --site` refreshes only the website. On Windows, `Start demo.cmd` opens the built demo.

## Publish

The folder `vercel/` is ready to deploy and is made by `node tool/build.mjs`. In Vercel, import this repository and set **Root Directory** to `vercel`. Everything else is in `vercel.json`. Each push to `main` updates the website.

**AI advisor.** `api/advisor.js` answers "Help me choose" with Claude. Add `ANTHROPIC_API_KEY` in the Vercel project settings, then redeploy. `ADVISOR_MODEL` is optional, for another model. Without a key, or when the service fails, the website and the app match the words themselves. `/api/advisor` shows whether it is on. Set a monthly spending limit for the key.

**Prices, warranty, scans, posts.** Staff changes stay in their browser. The owner opens Staff, Publish, and gets `alif-update.zip`. Its files go into `vercel/public`. No customer, order, chat or payment is in it.

| Address | Opens |
|---|---|
| `/` | Landing page. The owner chooses which car leads it |
| `/car.html?car=leopard5` | One car: its 3D model, inside, real photos, build and quotation |
| `/account.html` | My Alif: orders, tracking, garage, requests, trade in, chat, saved cars, alerts |
| `/find.html` | Car advisor and comparison |
| `/login` | Register or sign in with a phone number, and one touch demo logins for every role |
| `/staff` | A separate screen set for owner, manager, sales, showroom, car cashier, service cashier, accountant, import desk and service desk |
| `/app/` | The phone app in the browser. The website does not link to it |

The "Download the app" button says the file is coming. Put the address of the file in `APP_FILE` in `site/core.js`.

**Limit of this version:** the record lives in one browser. Staff on another computer do not see it, and the demo logins have no password, they only separate the views. Real use needs a server.

## Where things are

| Path | What |
|---|---|
| `site/` | The website. `core.js` holds the same rules as `lib/store.dart` |
| `site/phone.js`, `site/phone.css` | The website on phones up to 860 px wide: the same screens and tabs as the app. `explore.html` and `more.html` are phone pages |
| `lib/store.dart` | The shared record and every business rule. Replace its storage with the real API |
| `lib/data/cars.dart` | Cars, photos, specs, official contacts, advisor matching |
| `lib/screens/`, `lib/staff/` | Customer app and the pages of all nine staff roles |
| `lib/store.dart`, `lib/shop.dart` | The two records and their rules, the same as `site/core.js` |
| `showroom_src/main.js` | 3D showroom: light, paint, turning and zooming. Bundled to `web/showroom/showroom.js` |
| `showroom_src/models.js`, `shape.js` | Sizes and shape of every car. `bake.js` and `pack.js` turn them into the small files in `web/showroom/cars/`, so no phone has to build a car |
| `site/img/poster/` | Pictures of the 3D cars, shown until the live 3D is ready |
| `showroom_src/media.js` | Real scans (GLB) and 360 photos, bundled to `web/showroom/media.js` |
| `api/` | The AI advisor on the server |
| `lib/platform/` | Web embedding. `embed_native.dart` is where the iOS and Android web view goes |

After a change to the shape of a car: `node tool/bake_cars.mjs`, then `node tool/posters.mjs`. Both files say what they need.

Rebuild the 3D page: `npx esbuild showroom_src/main.js --bundle --minify --format=iife --target=es2021 --outfile=web/showroom/showroom.js` (needs `three` installed). For `media.js` add `--define:import.meta.url=document.baseURI`.

## Sample or real

Real: logo, car photos, model years and types, videos, phone numbers, address, hours (alifcarimport.com, t.me/Alif_Car_Import, youtube.com/@alifcarimport).
Sample: customers, staff names, orders, prices, stock state, service dates.
Studio model: the 3D cars are built in code to published dimensions. They are not scans. Staff can add real scans and 360 photos for each car. The warranty words are samples and stay hidden until the owner replaces and approves them.

## Before a real release

Phone number sign in, server database with roles, push notifications, encrypted API, backups, Alif's approval of photos, stock, prices and warranty text, 3D scans or 360 photo sets, web view for the 3D page on iOS and Android.

Font: Archivo, SIL Open Font License. Map: Natural Earth, public domain. 3D: three.js, MIT.
