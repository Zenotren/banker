# Monopoly Banker project site

The project website for our ENSC 100 Monopoly Banker. It's a plain static site with no build step, so GitHub Pages can host it as-is.

## Put it online (GitHub Pages, free)

1. On GitHub, create a new **public** repository, for example `monopoly-banker`.
2. Click **Add file → Upload files** and drag in everything from this folder, including the `assets`, `vendor` and `images` folders. Click **Commit changes**.
3. Go to **Settings → Pages**. Under **Build and deployment**, set Source to **Deploy from a branch**, pick `main` and `/ (root)`, then click **Save**.
4. After a few minutes the site is live at `https://YOUR-USERNAME.github.io/monopoly-banker/`.
5. Open `https://YOUR-USERNAME.github.io/monopoly-banker/qr.html` to get the poster QR code. Download the SVG for printing.

Changes you upload later go live within about 10 minutes. The link (and the QR code) stays the same as long as you don't rename the repository.

## Add photos

Put photos in the `images` folder with these exact names. A slot stays hidden until its file exists, and you don't need to edit any code. `.jpg`, `.png` and `.webp` all work.

| File name | Shows |
|---|---|
| `final-build.jpg` | The finished banker |
| `carousel.jpg` | Carousel and compartments |
| `lift-cradle.jpg` | Lift cradle and output roller |
| `cad-assembly.jpg` | CAD: full assembly |
| `cad-lift.jpg` | CAD: lift mechanism |
| `wiring.jpg` | Wiring and breadboard |
| `electronics.jpg` | Arduino Mega and motor drivers |
| `control-panel.jpg` | Keypad, LCD and Pass GO button |
| `team.jpg` | The team |

Keep each photo under about 500 KB so the site loads fast on phones. Around 1600 px on the long side is plenty.

To add, rename or reorder photos, edit the `PHOTOS` list in `main.js`.

## Add part photos to the 3D model

Tapping an electronic part in the 3D model opens a card about it. To show a photo on that card, put the image in `images/parts/` with one of these names (`.jpg`, `.png` or `.webp`):

| File name | Card |
|---|---|
| `mega.jpg` | Arduino Mega 2560 |
| `uln2003.jpg` | All three motor driver boards (or use `drv-car`, `drv-lift`, `drv-roll` for separate photos) |
| `stepper.jpg` | All the stepper motors (or `motor-car`, `motor-lift`, `motor-roll`) |
| `keypad.jpg` | 4 × 4 keypad |
| `lcd.jpg` | 16 × 2 LCD |
| `gobutton.jpg` | Pass GO button |
| `gap.jpg` | IR gap sensor |
| `magswitch.jpg` | Magnetic home switch |
| `magnet.jpg` | Carousel home magnet |
| `splitter.jpg` | Lever-nut splitters |
| `jst.jpg` | Motor plugs |

The card text for each part is in the `INFO` list at the top of `viewer.js`.

## Edit the text

- Most page text is in `index.html`.
- The title-deed part cards, the "mortgaged" cards, the photo list and the team (names, roles and tokens) are lists near the top of `main.js`.
- Token choices: `hat`, `car`, `boot`, `dog`, `ship`, `thimble`, `iron`, `barrow`.

## The 3D model

`assets/banker.glb` was converted from our CAD file (`DLAB100_WebDemo`). A few parts are stand-ins: it shows an Uno-sized board where the real build has a Mega, and the cut intake is drawn see-through. `assets/parts.js` lists every part and its group, and `viewer.js` sets the colours and the text shown when you tap a part.

## Credits

Site created by Zen Blocka with help from Claude AI. Uses [three.js](https://threejs.org) (MIT) and [qrcode-generator](https://github.com/kazuhikoarase/qrcode-generator) (MIT), both included in `vendor`.
