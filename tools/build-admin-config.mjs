// Writes admin/config.yml, the settings of the /admin editor (Sveltia CMS).
//
// The editor has one collection per tab (Design, Home, About, Music, Sheet music, Works, Gallery).
// The category choices for videos and sheet music are read from data/content/music.json and
// data/content/scores.json, so after categories change run:   node tools/build-admin-config.mjs
// (the "Admin config" GitHub Action does this by itself when those files change on main).

import { readFile, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const REPO = 'AnaRusadze/jemaladamashvili.ge';
const SITE = 'https://anarusadze.github.io/jemaladamashvili.ge/';
const readJSON = async (p) => JSON.parse(await readFile(path.join(root, p), 'utf8'));

const music = await readJSON('data/content/music.json');
const scores = await readJSON('data/content/scores.json');
const PAGES = [
  ['home', 'მთავარი · Home'], ['about', 'შესახებ · About'], ['music', 'მუსიკა · Music'],
  ['scores', 'ნოტები · Sheet music'], ['works', 'შემოქმედება · Works'], ['gallery', 'გალერეა · Gallery'],
];

// ── field helpers ──
const ID = { pattern: ['^[a-z0-9-]+$', 'Use a-z, 0-9 and -'] };
// A text in both languages: { ka, en }. English may stay empty (the Georgian text is shown).
const pair = (name, label, { long = false, required = true } = {}) => ({
  name, label, widget: 'object', required,
  fields: [
    { name: 'ka', label: 'ქართული · Georgian', widget: long ? 'text' : 'string', required },
    { name: 'en', label: 'English', widget: long ? 'text' : 'string', required: false },
  ],
});
const list = (name, label, singular, fields, extra = {}) => ({
  name, label, label_singular: singular, widget: 'list', fields, ...extra,
});
const select = (name, label, options) => ({ name, label, widget: 'select', options });
const catOptions = (cats) => cats.map((c) => ({ label: `${c.title.ka} · ${c.title.en || c.title.ka}`, value: c.id }));
const shelfOptions = catOptions(scores.shelves);
const videoOptions = [...catOptions(music.categories), { label: 'ფილმი · Film (home page only)', value: 'film' }];
const image = (name, label, required = false) => ({ name, label, widget: 'image', required });
const file = (name, label, file, fields, extra = {}) => ({ name, label, file, format: 'json', fields, ...extra });

const bookFields = [
  { name: 'id', label: 'Short id (latin letters, digits, dashes)', widget: 'string', ...ID },
  select('cat', 'თარო · Shelf', shelfOptions),
  pair('title', 'სათაური · Title'),
  pair('meta', 'ქვესათაური · Subtitle', { required: false }),
  { name: 'source', label: 'Link to the original (optional)', widget: 'string', required: false },
];

const config = {
  backend: {
    name: 'github', repo: REPO, branch: 'main',
    // Only sign-in with a GitHub token (no OAuth server needed). Saving needs write access to the repo.
    auth_methods: ['token'],
  },
  site_url: SITE,
  media_folder: 'assets/uploads',
  public_folder: '/assets/uploads',
  // Uploaded photos/scans are converted to WebP and shrunk in the browser before they are saved.
  media_libraries: { all: { transformations: { raster_image: { format: 'webp', quality: 75, width: 2000, height: 2000 } } } },
  collections: [
    // ── Design ──
    {
      name: 'design', label: 'დიზაინი · Design',
      description: 'Site name, menu (titles and order), colour palettes and labels used on every page.',
      files: [
        file('site', 'საიტი · Site name & labels', 'data/content/site.json', [
          pair('name', 'სახელი · Name'), pair('role', 'პროფესია · Role'), pair('dates', 'თარიღები · Dates'),
          pair('tabTitle', 'ბრაუზერის ჩანართის სათაური · Browser tab title'),
          pair('langSwitch', 'ენის ღილაკი · Language button (names the other language)'),
          pair('themeLabel', 'ფერების ღილაკი · Palette button label'), pair('menuLabel', 'მენიუს ღილაკი · Menu button label'),
          image('background', 'ფონის სურათი · Background picture (around the page; empty = plain colour)'),
          { name: 'backgroundOpacity', label: 'ფონის სიმკვეთრე · Background strength (0 = invisible, 100 = full)', widget: 'number', value_type: 'int', min: 0, max: 100, default: 90, required: false },
        ]),
        file('menu', 'მენიუ · Menu', 'data/content/menu.json', [
          list('items', 'Tabs (drag to reorder; the first visible tab opens when an address is unknown)', 'Tab', [
            select('page', 'გვერდი · Page', PAGES.map(([value, label]) => ({ label, value }))),
            pair('title', 'სათაური მენიუში · Title in the menu'),
            { name: 'show', label: 'Show in the menu', widget: 'boolean', default: true, required: false },
          ], { summary: '{{title.ka}} · {{title.en}}', min: 1 }),
        ]),
        file('themes', 'ფერთა პალიტრები · Colour palettes', 'data/themes.json', [
          list('themes', 'Palettes (drag to reorder; first = default)', 'Palette', [
            { name: 'id', label: "Short id (latin letters, digits, dashes; don't change it later)", widget: 'string', ...ID },
            { name: 'ka', label: 'სახელი · Name (Georgian)', widget: 'string' },
            { name: 'en', label: 'Name (English)', widget: 'string' },
            { name: 'bg', label: 'Background', widget: 'color' },
            { name: 'surface', label: 'Surface (cards, header)', widget: 'color' },
            { name: 'accent', label: 'Accent (headings, buttons, links)', widget: 'color' },
            { name: 'text', label: 'Body text', widget: 'color' },
            { name: 'soft', label: 'Soft (chips, highlights)', widget: 'color' },
            { name: 'heading', label: 'Headings and name (optional; empty = accent)', widget: 'color', required: false },
            { name: 'button', label: 'Main buttons (optional; empty = accent)', widget: 'color', required: false },
            { name: 'buttonText', label: 'Text on main buttons (optional; empty = automatic)', widget: 'color', required: false },
          ], { min: 1, summary: '{{ka}} · {{en}}' }),
        ]),
      ],
    },

    // ── Home ──
    {
      name: 'home', label: 'მთავარი · Home',
      description: 'The featured videos are chosen in Music → Videos ("Featured on home page").',
      files: [
        file('home', 'მთავარი გვერდი · Home page', 'data/content/home.json', [
          image('portrait', 'პორტრეტი · Portrait'),
          pair('lead', 'შესავალი ტექსტი · Intro text', { long: true }),
          pair('ctaMusic', 'პირველი ღილაკი · First button (to Music)'),
          pair('ctaScores', 'მეორე ღილაკი · Second button (to Sheet music)'),
          pair('featured', 'რჩეული ვიდეოების სათაური · Featured videos heading'),
          pair('allVideos', 'ბმული ყველა ვიდეოზე · "All videos" link'),
          pair('quoteTitle', 'ციტატის სათაური · Quote title'),
          pair('quote', 'ციტატა · Quote', { long: true }),
          pair('scoresTitle', 'ნოტების ბლოკის სათაური · Sheet-music block title'),
          pair('scoresText', 'ნოტების ბლოკის ტექსტი · Sheet-music block text', { long: true }),
        ]),
      ],
    },

    // ── About ──
    {
      name: 'about', label: 'შესახებ · About',
      description: 'Biography, facts and honours. Texts may contain simple HTML such as <em> or <br>.',
      files: [
        file('about', 'ბიოგრაფია · Biography', 'data/content/about.json', [
          pair('title', 'სათაური · Title'),
          image('photo', 'ფოტო ფაქტებთან · Photo next to the facts'),
          list('paragraphs', 'აბზაცები · Paragraphs', 'Paragraph', [pair('text', 'ტექსტი · Text', { long: true })],
            { summary: '{{text.ka}}' }),
          pair('factsTitle', 'ფაქტების სათაური · Facts heading'),
          list('facts', 'ფაქტები · Facts', 'Fact', [pair('label', 'დასახელება · Label'), pair('value', 'მნიშვნელობა · Value')],
            { summary: '{{label.ka}}: {{value.ka}}' }),
          pair('honoursTitle', 'ჯილდოების სათაური · Honours heading'),
          list('honours', 'ჯილდოები · Honours', 'Honour', [pair('text', 'ჯილდო · Honour')],
            { summary: '{{text.ka}}', required: false }),
        ]),
      ],
    },

    // ── Music ──
    {
      name: 'music', label: 'მუსიკა · Music',
      files: [
        file('page', 'გვერდის ტექსტები და კატეგორიები · Page texts & categories', 'data/content/music.json', [
          pair('title', 'სათაური · Title'),
          pair('lead', 'შესავალი · Intro', { long: true }),
          pair('channel', 'ბმული არხზე · Channel link text'),
          list('categories', 'კატეგორიები · Categories (one chip and one section each; drag to reorder)', 'Category', [
            { name: 'id', label: "Short id (latin letters, digits, dashes; don't change it once videos use it)", widget: 'string', ...ID },
            pair('title', 'სათაური · Title'),
          ], { summary: '{{title.ka}} · {{id}}', min: 1,
            hint: 'A new category appears in the videos\' "Category" choice a few minutes after you save (an automatic update of this editor).' }),
          pair('categoriesLabel', 'კატეგორიების ზოლის სახელი (ეკრანის წამკითხველისთვის) · Category bar name (screen readers)'),
          pair('play', 'ვიდეოს ჩართვა · "Play video" (screen readers)'),
          pair('onYoutube', 'YouTube ღილაკი · "Watch on YouTube" button'),
          pair('close', 'დახურვა · "Close" button'),
        ]),
        file('videos', 'ვიდეოები · Videos', 'data/videos.json', [
          { name: 'channel', label: 'YouTube channel link', widget: 'string' },
          list('items', 'Videos (the order here is the order on the Music tab)', 'Video', [
            { name: 'id', label: 'YouTube id (the 11 characters after watch?v=)', widget: 'string', pattern: ['^[\\w-]{11}$', 'Must be 11 characters'] },
            select('cat', 'კატეგორია · Category', videoOptions),
            { name: 'ka', label: 'სათაური · Title (Georgian)', widget: 'string' },
            { name: 'en', label: 'Title (English)', widget: 'string', required: false },
            { name: 'featured', label: 'Featured on home page (1 = first; empty = not featured)', widget: 'number', value_type: 'int', min: 1, required: false },
          ], { summary: '{{ka}} · {{cat}}' }),
        ]),
      ],
    },

    // ── Sheet music ──
    {
      name: 'scores', label: 'ნოტები · Sheet music',
      description: 'Each book is split into songs: give each song its first page (and last page if a lyrics or blank page follows). Books without songs show whole on their shelf. To add a new book, use "Sheet music: upload".',
      files: [
        file('page', 'გვერდის ტექსტები და თაროები · Page texts & shelves', 'data/content/scores.json', [
          pair('title', 'სათაური · Title'),
          list('shelves', 'თაროები · Shelves (drag to reorder)', 'Shelf', [
            { name: 'id', label: "Short id (latin letters, digits, dashes; don't change it once books use it)", widget: 'string', ...ID },
            pair('title', 'სათაური · Title'),
          ], { summary: '{{title.ka}} · {{id}}', min: 1 }),
          pair('booksTitle', 'სრული კრებულების სათაური · "Complete books" heading'),
          pair('empty', 'ცარიელი თარო · Empty shelf text'),
          pair('pages', 'სიტყვა "გვერდი" (რაოდენობასთან) · Word after a page count'),
          pair('fromBook', 'სიმღერის წყარო · "From" (before the book title)'),
          pair('pagesShort', 'გვერდების შემოკლება · Short "pages" (pp.)'),
          pair('prev', 'წინა · Previous'), pair('next', 'შემდეგი · Next'), pair('page', 'გვერდი · Page'),
          pair('of', 'გვერდის მრიცხველი · Page counter separator'),
          pair('fullscreen', 'მთელ ეკრანზე · Full screen'),
          pair('hint', 'მინიშნება · Hint under the book', { long: true }),
          pair('source', 'ბმული ორიგინალზე · "View the original" link'),
        ]),
        file('books', 'წიგნები და სიმღერები · Books & songs', 'data/scores.json', [
          list('books', 'Books (shelf order)', 'Book', [
            ...bookFields,
            list('songs', 'სიმღერები · Songs (in book order)', 'Song', [
              pair('title', 'სათაური · Title'),
              pair('note', 'შენიშვნა · Note (e.g. "for choir")', { required: false }),
              { name: 'from', label: 'First page (book page number)', widget: 'number', value_type: 'int', min: 1 },
              { name: 'to', label: 'Last page (empty = up to the next song)', widget: 'number', value_type: 'int', min: 1, required: false },
            ], { summary: '{{title.ka}} · {{from}}–{{to}}', required: false, collapsed: true }),
            list('pages', 'Pages (in reading order; drag to reorder)', 'Page', [
              { name: 'src', label: 'Image', widget: 'image' },
              { name: 'w', label: 'Width px (optional)', widget: 'number', value_type: 'int', required: false },
              { name: 'h', label: 'Height px (optional)', widget: 'number', value_type: 'int', required: false },
            ], { collapsed: true, summary: '{{src}}' }),
          ], { summary: '{{title.ka}}' }),
        ], { media_folder: 'assets/scores/uploads', public_folder: '/assets/scores/uploads' }),
      ],
    },
    {
      name: 'score_uploads', label: 'ნოტები · ატვირთვა · Sheet music: upload', label_singular: 'Upload',
      description: 'Add a whole book at once: upload a PDF, or a ZIP of page images (JPG/PNG/TIFF), or several files in reading order. After you save, a GitHub Action converts the pages (a few minutes; see the repository\'s Actions tab), adds the book to Sheet music → Books & songs and removes this upload; then add its songs there. Using the id of an existing book replaces its pages. Files over ~50 MB may fail to upload: split or compress them.',
      folder: 'scores-inbox', format: 'json', extension: 'json', create: true,
      identifier_field: 'id', slug: '{{id}}', summary: '{{title.ka}} ({{id}}) · waiting for conversion',
      media_folder: '/scores-inbox/files', public_folder: '/scores-inbox/files',
      fields: [
        ...bookFields,
        { name: 'files', label: 'Files: PDF, ZIP of page images, or images (in reading order)', widget: 'file', multiple: true,
          accept: '.pdf,.zip,.jpg,.jpeg,.png,.tif,.tiff,.webp,application/pdf,application/zip,image/*' },
      ],
    },

    // ── Works ──
    {
      name: 'works', label: 'შემოქმედება · Works',
      files: [
        file('works', 'ნაწარმოებები · Works', 'data/content/works.json', [
          pair('title', 'სათაური · Title'),
          list('groups', 'ჯგუფები · Groups (one card each; drag to reorder)', 'Group', [
            pair('title', 'სათაური · Title'),
            list('items', 'ჩამონათვალი · List', 'Item', [pair('text', 'ტექსტი · Text')], { summary: '{{text.ka}}', required: false }),
            pair('text', 'ტექსტი სიის ნაცვლად · Paragraph (a group with only a paragraph is shown full width)', { long: true, required: false }),
          ], { summary: '{{title.ka}}' }),
        ]),
      ],
    },

    // ── Gallery ──
    {
      name: 'gallery', label: 'გალერეა · Gallery',
      files: [
        file('gallery', 'ფოტოები · Photos', 'data/content/gallery.json', [
          pair('title', 'სათაური · Title'),
          pair('lead', 'შესავალი · Intro (optional)', { long: true, required: false }),
          list('photos', 'ფოტოები · Photos (drag to reorder)', 'Photo', [
            image('src', 'ფოტო · Photo', true),
            pair('caption', 'წარწერა · Caption', { required: false }),
            { name: 'credit', label: 'Author / licence (optional)', widget: 'string', required: false },
          ], { summary: '{{caption.ka}}', required: false }),
          pair('empty', 'ცარიელი გალერეა · Text when there are no photos'),
          pair('prev', 'წინა · Previous'), pair('next', 'შემდეგი · Next'), pair('close', 'დახურვა · Close'),
        ], { media_folder: 'assets/gallery', public_folder: '/assets/gallery' }),
      ],
    },
  ],
};

// ── a small YAML writer (block style; strings are JSON-quoted, which YAML accepts) ──
const scalar = (v) => (typeof v === 'string' ? JSON.stringify(v) : String(v));
const isScalar = (v) => v === null || typeof v !== 'object';
function yaml(value, indent = '') {
  if (Array.isArray(value)) {
    if (value.every(isScalar)) return ` [${value.map(scalar).join(', ')}]`;
    return value.map((item) => `\n${indent}- ${yaml(item, indent + '  ').replace(/^\n\s*/, '')}`).join('');
  }
  if (value && typeof value === 'object') {
    return Object.entries(value).map(([k, v]) => `\n${indent}${k}:${isScalar(v) ? ` ${scalar(v)}` : yaml(v, indent + '  ')}`).join('');
  }
  return ` ${scalar(value)}`;
}

const header = [
  '# Settings for the /admin editor (Sveltia CMS). Generated by tools/build-admin-config.mjs:',
  '# edit that file and run `node tools/build-admin-config.mjs` instead of editing this one.',
  '# yaml-language-server: $schema=https://unpkg.com/@sveltia/cms/schema/sveltia-cms.json',
].join('\n');
await writeFile(path.join(root, 'admin', 'config.yml'), `${header}\n${yaml(config).replace(/^\n/, '')}\n`);
console.log('Wrote admin/config.yml');
