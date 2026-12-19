// Writes admin/config.yml, the settings of the /admin editor (Sveltia CMS).
// The "Texts" part is built from data/text/*.json, so after adding a new text key to one of
// those files (and to index.html), run:   node tools/build-admin-config.mjs
// Everything else (videos, sheet music, sign-in) is defined below.

import { readFile, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const REPO = 'AnaRusadze/jemaladamashvili.ge';
const SITE = 'https://anarusadze.github.io/jemaladamashvili.ge/';

// Same order as js/boot.js. Label shown in the editor's list.
const SECTIONS = [
  ['site', 'საიტი · Site (name, role)'],
  ['meta', 'ბრაუზერის სათაური · Browser title'],
  ['nav', 'მენიუ · Menu'],
  ['ui', 'ღილაკები · Buttons'],
  ['home', 'მთავარი · Home'],
  ['about', 'შესახებ · About'],
  ['music', 'მუსიკა · Music'],
  ['scores', 'ნოტები · Sheet music'],
  ['works', 'შემოქმედება · Works'],
];

// Friendlier names for some fields; others show their key.
const LABELS = {
  'site.name': 'სახელი · Name', 'site.dates': 'თარიღები · Dates', 'site.role': 'პროფესია · Role',
  'meta.title': 'ჩანართის სათაური · Tab title',
  'home.lead': 'შესავალი ტექსტი · Intro text', 'home.quote': 'ციტატა · Quote', 'home.quoteTitle': 'ციტატის სათაური · Quote title',
  'home.featured': 'რჩეულის სათაური · Featured heading', 'home.scoresTitle': 'ნოტების ბლოკის სათაური · Scores block title',
  'home.scoresText': 'ნოტების ბლოკის ტექსტი · Scores block text',
  'about.title': 'სათაური · Title', 'about.p1': 'აბზაცი 1 · Paragraph 1', 'about.p2': 'აბზაცი 2 · Paragraph 2',
  'about.p3': 'აბზაცი 3 · Paragraph 3', 'about.p4': 'აბზაცი 4 · Paragraph 4', 'about.students': 'მოსწავლეები · Students',
  'about.bornVal': 'დაბადება (მნიშვნელობა) · Born (value)', 'about.diedVal': 'გარდაცვალება (მნიშვნელობა) · Died (value)',
  'about.eduVal': 'განათლება (მნიშვნელობა) · Education (value)', 'about.genresVal': 'ჟანრები (მნიშვნელობა) · Genres (value)',
  'about.occVal': 'საქმიანობა (მნიშვნელობა) · Occupation (value)',
  'about.h1': 'ჯილდო 1 · Honour 1', 'about.h2': 'ჯილდო 2 · Honour 2', 'about.h3': 'ჯილდო 3 · Honour 3',
  'works.toursVal': 'გასტროლები (ტექსტი) · Tours (text)',
};

const q = (s) => JSON.stringify(s); // a JSON string is a valid YAML string
const out = [];
const line = (s = '') => out.push(s);

line('# Settings for the /admin editor (Sveltia CMS). The "Texts" part is generated:');
line('# edit tools/build-admin-config.mjs and run `node tools/build-admin-config.mjs` instead of editing it here.');
line('# yaml-language-server: $schema=https://unpkg.com/@sveltia/cms/schema/sveltia-cms.json');
line();
line('backend:');
line('  name: github');
line(`  repo: ${REPO}`);
line('  branch: main');
line('  # Only sign-in with a GitHub token (no OAuth server needed). Saving needs write access to the repo.');
line('  auth_methods: [token]');
line();
line(`site_url: ${SITE}`);
line();
line('# Files uploaded without a more specific folder.');
line('media_folder: assets/uploads');
line('public_folder: /assets/uploads');
line();
line('# Uploaded photos/scans are converted to WebP and shrunk in the browser before they are saved.');
line('media_libraries:');
line('  all:');
line('    transformations:');
line('      raster_image:');
line('        format: webp');
line('        quality: 75');
line('        width: 2000');
line('        height: 2000');
line();
line('i18n:');
line('  structure: single_file');
line('  locales: [ka, en]');
line('  default_locale: ka');
line();
line('collections:');

// ── Texts ──
line('  - name: texts');
line('    label: "ტექსტები · Texts"');
line('    description: "All page text, Georgian and English side by side. Values may contain simple HTML such as <em> or <br>. An empty English field shows the Georgian text."');
line('    i18n: true');
line('    files:');
for (const [section, label] of SECTIONS) {
  const data = JSON.parse(await readFile(path.join(root, 'data', 'text', `${section}.json`), 'utf8'));
  line(`      - name: ${section}`);
  line(`        label: ${q(label)}`);
  line(`        file: data/text/${section}.json`);
  line('        format: json');
  line('        i18n: true');
  line('        fields:');
  for (const [key, value] of Object.entries(data.ka)) {
    const long = value.length > 70 || value.includes('<');
    line(`          - { name: ${key}, label: ${q(LABELS[`${section}.${key}`] || key)}, widget: ${long ? 'text' : 'string'}, i18n: true, required: false }`);
  }
}

// ── Videos ──
line(`
  - name: themes
    label: "ფერები · Palettes"
    description: "Colour palettes in the header's palette menu. The first one is the default for new visitors. Keep text and accent clearly darker (or lighter) than the background so the page stays readable; the dev palette tool on localhost only suggests readable ones."
    files:
      - name: themes
        label: "ფერთა პალიტრები · Colour palettes"
        file: data/themes.json
        format: json
        fields:
          - name: themes
            label: "Palettes (drag to reorder; first = default)"
            label_singular: "Palette"
            widget: list
            min: 1
            summary: "{{ka}} · {{en}}"
            fields:
              - { name: id, label: "Short id (latin letters, digits, dashes; don't change it later)", widget: string, pattern: ['^[a-z0-9-]+$', 'Use a-z, 0-9 and -'] }
              - { name: ka, label: "სახელი · Name (Georgian)", widget: string }
              - { name: en, label: "Name (English)", widget: string }
              - { name: bg, label: "Background", widget: color }
              - { name: surface, label: "Surface (cards, header)", widget: color }
              - { name: accent, label: "Accent (headings, buttons, links)", widget: color }
              - { name: text, label: "Body text", widget: color }
              - { name: soft, label: "Soft (chips, highlights)", widget: color }

  - name: videos
    label: "ვიდეოები · Videos"
    description: "New uploads are added every day by the YouTube sync; fix their titles and category here. The list order is the order on the Music tab."
    files:
      - name: videos
        label: "ვიდეოები · Videos"
        file: data/videos.json
        format: json
        fields:
          - { name: channel, label: "YouTube channel link", widget: string }
          - name: items
            label: "Videos"
            label_singular: "Video"
            widget: list
            summary: "{{ka}} · {{cat}}"
            fields:
              - { name: id, label: "YouTube id (the 11 characters after watch?v=)", widget: string, pattern: ['^[\\w-]{11}$', 'Must be 11 characters'] }
              - name: cat
                label: "Section"
                widget: select
                options:
                  - { label: "საბავშვო · Children's", value: children }
                  - { label: "ესტრადა · Estrada", value: estrada }
                  - { label: "ფილმი · Film (home page only)", value: film }
              - { name: ka, label: "სათაური · Title (Georgian)", widget: string }
              - { name: en, label: "Title (English)", widget: string, required: false }
              - { name: featured, label: "Featured on home page (1 = first; empty = not featured)", widget: number, value_type: int, min: 1, required: false }

  - name: score_uploads
    label: "ნოტების ატვირთვა · Upload sheet music"
    label_singular: "Upload"
    description: "Add a whole book at once: upload a PDF, or a ZIP of page images (JPG/PNG/TIFF), or several files in reading order. After you save, a GitHub Action converts the pages (a few minutes; see the repository's Actions tab), adds the book to the Sheet music list and removes this upload. Using the id of an existing book replaces its pages. Files over ~50 MB may fail to upload: split or compress them."
    folder: scores-inbox
    format: json
    extension: json
    create: true
    identifier_field: id
    slug: "{{id}}"
    summary: "{{title.ka}} ({{id}}) · waiting for conversion"
    media_folder: /scores-inbox/files
    public_folder: /scores-inbox/files
    fields:
      - { name: id, label: "Short id (latin letters, digits, dashes), e.g. chants-2", widget: string, pattern: ['^[a-z0-9-]+$', 'Use a-z, 0-9 and -'] }
      - name: cat
        label: "Shelf"
        widget: select
        options:
          - { label: "საბავშვო · Children's", value: children }
          - { label: "საგალობლები · Chants", value: chant }
      - name: title
        label: "სათაური · Title"
        widget: object
        fields:
          - { name: ka, label: "Georgian", widget: string }
          - { name: en, label: "English", widget: string, required: false }
      - name: meta
        label: "ქვესათაური · Subtitle"
        widget: object
        required: false
        fields:
          - { name: ka, label: "Georgian", widget: string, required: false }
          - { name: en, label: "English", widget: string, required: false }
      - { name: source, label: "Link to the original (optional)", widget: string, required: false }
      - { name: files, label: "Files: PDF, ZIP of page images, or images (in reading order)", widget: file, multiple: true, accept: ".pdf,.zip,.jpg,.jpeg,.png,.tif,.tiff,.webp,application/pdf,application/zip,image/*" }

  - name: scores
    label: "ნოტები · Sheet music"
    description: "Books appear on their shelf in this order. Page images you upload are converted to WebP. Large scans are easier to add with tools/build-scores.mjs (see README)."
    files:
      - name: scores
        label: "ნოტების წიგნები · Sheet-music books"
        file: data/scores.json
        format: json
        media_folder: assets/scores/uploads
        public_folder: /assets/scores/uploads
        fields:
          - name: books
            label: "Books"
            label_singular: "Book"
            widget: list
            summary: "{{title.ka}}"
            fields:
              - { name: id, label: "Short id (latin letters, digits, dashes)", widget: string, pattern: ['^[a-z0-9-]+$', 'Use a-z, 0-9 and -'] }
              - name: cat
                label: "Shelf"
                widget: select
                options:
                  - { label: "საბავშვო · Children's", value: children }
                  - { label: "საგალობლები · Chants", value: chant }
              - name: title
                label: "სათაური · Title"
                widget: object
                fields:
                  - { name: ka, label: "Georgian", widget: string }
                  - { name: en, label: "English", widget: string, required: false }
              - name: meta
                label: "ქვესათაური · Subtitle"
                widget: object
                required: false
                fields:
                  - { name: ka, label: "Georgian", widget: string, required: false }
                  - { name: en, label: "English", widget: string, required: false }
              - { name: source, label: "Link to the original (optional)", widget: string, required: false }
              - name: pages
                label: "Pages (in reading order; drag to reorder)"
                label_singular: "Page"
                widget: list
                collapsed: true
                summary: "{{src}}"
                fields:
                  - { name: src, label: "Image", widget: image }
                  - { name: w, label: "Width px (optional)", widget: number, value_type: int, required: false }
                  - { name: h, label: "Height px (optional)", widget: number, value_type: int, required: false }`);

await writeFile(path.join(root, 'admin', 'config.yml'), out.join('\n') + '\n');
console.log('Wrote admin/config.yml');
