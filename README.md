# ჯემალ ადამაშვილი — personal website

A fully static site (HTML, CSS, JavaScript). No server code, no database, no build step.
Upload the folder to any static host: GitHub Pages, Netlify, Cloudflare Pages, or a normal web host.

## Preview locally

    python3 tools/serve.py        → http://localhost:5173

(Opening index.html directly also works, but YouTube refuses to play embeds from file:// pages.)

## Common edits

| What | Where |
|---|---|
| All text, Georgian and English | `data/i18n.js` |
| YouTube videos (add a line per new upload) | `data/videos.js` |
| Sheet-music books | `data/scores.js` (see below) |
| Colour themes | `js/theme-boot.js` (`THEMES`) |
| Layout and styles | `css/styles.css` |

## Sheet music

The Sheet music tab has two sections: საბავშვო (`children`) and საგალობლები (`chant`).
To add a book, put its PDF or page images (TIFF/JPG/PNG) in this folder and run (from `tools/`, after `npm install` once):

    npm run scores -- ../my-book.pdf --id chants-1 --cat chant --ka "საგალობლები" --en "Sacred Chants"

Inputs are used in the order given: PDFs, image files, or a folder (images in natural name order).
For an exact order, pass `--list pages.txt` with one file path per line.
Optional: `--meta-ka "…" --meta-en "…"` for a subtitle line, `--source <link>` for a "View the original" link.
This converts the pages to light images in `assets/scores/<id>/` and adds the book to `data/scores.js`,
where you can also fix titles by hand. Running it again with the same `--id` replaces that book.
You don't need to upload the PDFs or `tools/node_modules` to the host.

## Videos

Each video in `data/videos.js` has `cat: "children"` (საბავშვო) or `"estrada"` (ესტრადა);
`"film"` shows only on the home page. `featured: 1, 2, 3` sets the home-page order.

## Dev palette tool

On localhost (or any address with `?dev=1`) a panel appears bottom-left:
**Random palette** (or Shift+R), click a swatch to lock it, **Back**, **Copy**, **Save as theme**
(keeps it in this browser and copies a snippet to paste into `THEMES` in `js/theme-boot.js`).
Add `?dev=0` to hide it. Before launch, delete the `dev-palette.js` script line at the bottom of `index.html`.

## Credits

Biography: Georgian Wikipedia (CC BY-SA 4.0). Photo: Elene Adamashvili, Wikimedia Commons (CC BY-SA 4.0).
Sheet music: National Parliamentary Library of Georgia. Page-flip effect: StPageFlip (MIT). Fonts: Noto Georgian (OFL).
