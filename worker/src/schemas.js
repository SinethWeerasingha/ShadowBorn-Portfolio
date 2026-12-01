/* SHADOWBORN admin API — content schemas.
   ONE source of truth: the API validates every write against these, and the admin UI builds its editor forms from the
   same definitions (GET /api/schemas). Field types: text textarea url email number boolean select image color tags
   paragraphs rows json object list. */
const text = (label, o = {}) => ({ type: 'text', label, max: 300, ...o });
const area = (label, o = {}) => ({ type: 'textarea', label, max: 5000, ...o });
const url = (label, o = {}) => ({ type: 'url', label, ...o });
const image = (label, o = {}) => ({ type: 'image', label, ...o });
const tags = (label, o = {}) => ({ type: 'tags', label, ...o });
const obj = (label, fields, o = {}) => ({ type: 'object', label, fields, ...o });
const list = (label, itemLabel, titleField, fields, o = {}) => ({ type: 'list', label, itemLabel, titleField, item: { type: 'object', fields }, max: 200, ...o });
const rows = (label, cols, o = {}) => ({ type: 'rows', label, cols, ...o });

const PHOTO_CATS = ['PORTRAITS', 'EVENTS', 'BIRTHDAYS', 'AUTOMOTIVE', 'WILDLIFE & NATURE', 'CONCEPTUAL', 'OTHER'];
const ENG_CATS = ['software', 'ai', 'web', 'game', 'app', 'tools', 'other'];

export const SCHEMAS = {
  about: { title: 'About Me', module: 'module-01-about.html', root: obj('About Me', {
    hero: obj('Introduction', { name: text('Name / display title'), role: text('Role line'), interests: text('Interests line'), statement: text('Statement', { max: 200 }), intro: area('Professional introduction') }),
    story: obj('Biography', { kicker: text('Kicker line'), left: { type: 'paragraphs', label: 'Left column (first paragraph is the lead)' }, right: { type: 'paragraphs', label: 'Right column' } }),
    skills: obj('Skills & technologies', { languages: tags('Languages & foundations'), tools: tags('Tools & technologies') }),
    images: obj('Image paths (optional overrides)', { portrait: image('Portrait'), software: image('Software visual'), ai: image('AI visual'), game: image('Game visual'), photo: image('Photography visual'), ll1: image('Lens & Lines 1'), ll2: image('Lens & Lines 2'), ll3: image('Lens & Lines 3'), f1: image('Formula 1 visual'), ambF1: image('Motorsport ambition visual') }),
  }) },
  journey: { title: 'Journey Log', module: 'module-02-journey.html', root: obj('Journey Log', {
    entries: list('Timeline entries (display order = list order)', 'milestone', 'title', {
      number: text('Number', { max: 8 }), date: text('Date or year'), category: text('Category'), title: text('Title'), description: area('Description'), id: text('Record ID'),
      image: image('Image (optional)'), kind: { type: 'select', label: 'Style', options: ['', 'origin', 'transition'] }, big: { type: 'boolean', label: 'Large result card' }, current: { type: 'boolean', label: 'Current milestone' }, status: text('Status label', { max: 60 }),
      result: { type: 'json', label: 'Result (advanced JSON)' }, record: { type: 'json', label: 'Record (advanced JSON)' } }),
  }) },
  education: { title: 'Education', module: 'module-03-education.html', root: obj('Education', {
    overview: obj('Overview', { programme: text('Programme / course'), major: text('Major'), gpa: text('GPA', { max: 12 }), status: text('Status'), institution: text('Institution') }),
    schoolRecords: rows('School timeline', ['Year', 'Record']),
    scholarship: obj('Scholarship', { year: text('Year', { max: 12 }), title: text('Title'), marks: { type: 'number', label: 'Marks' } }),
    olResults: obj('GCE O/L results', { year: text('Year', { max: 12 }), school: text('School'), technical: tags('Technical subjects'), subjects: rows('Subjects', ['Subject', 'Grade']) }),
    foundationProgrammes: list('Foundation / diploma programmes', 'programme', 'title', { title: text('Qualification'), code: text('Code', { max: 20 }), period: text('Period'), periodCode: text('Period code', { max: 20 }), modules: rows('Modules', ['Subject', 'Code', 'Mark', 'Grade']) }),
    featuredModule: text('Featured module code', { max: 20 }),
    degreeSemesters: list('Degree semesters', 'semester', 'label', { label: text('Semester label'), open: { type: 'boolean', label: 'Expanded by default' }, modules: rows('Modules', ['Code', 'Name', 'Status', 'Mark', 'Grade', 'Credits']) }),
    additionalLearning: list('Additional learning / certificates', 'course', 'title', { platform: text('Institution / platform'), title: text('Course'), certificate: image('Certificate image'), date: text('Date'), link: url('Certificate link') }),
  }) },
  work: { title: 'Work Experience', module: 'module-04-work.html', root: obj('Work', {
    status: obj('Career status', { intro: text('Intro (bold)', { max: 200 }), introRest: text('Intro (continued)', { max: 300 }), currentStatus: text('Current status'), professionalExperience: text('Professional experience'), currentVenture: text('Current venture'), industry: text('Industry') }),
    experience: list('Experience entries', 'role', 'jobTitle', { organization: text('Organization'), jobTitle: text('Job title'), description: area('Description'), start: text('Start date', { max: 40 }), end: text('End date (blank = present)', { max: 40 }), responsibilities: { type: 'paragraphs', label: 'Responsibilities' }, skills: tags('Skills'), links: { type: 'paragraphs', label: 'Related links (one URL each)', url: true } }),
  }) },
  'engineering-lab': { title: 'Engineering Lab', module: 'module-05-engineering-lab.html', root: obj('Engineering Lab', {
    projects: list('Projects (display order = list order)', 'project', 'name', {
      name: text('Project title'), url: url('Repository URL', { host: 'github.com', required: true }), desc: area('Description', { max: 600 }),
      cat: { type: 'select', label: 'Category', options: ENG_CATS }, art: { type: 'select', label: 'Artwork', options: ['', 'convert', 'grid', 'signal', 'front'] },
      demoUrl: url('Live demo URL'), image: image('Project image'), tags: tags('Technology tags'), status: { type: 'select', label: 'Status', options: ['', 'Active', 'In development', 'Completed', 'Archived'] }, order: { type: 'number', label: 'Order', hidden: true } }),
  }) },
  photography: { title: 'Photography', module: 'module-06-photography.html', root: obj('Photography', {
    gallery: list('Gallery (display order = list order)', 'photograph', 'title', { src: image('Image', { required: true }), title: text('Title'), cat: { type: 'select', label: 'Category', options: PHOTO_CATS }, cap: area('Caption', { max: 600 }), date: text('Date', { max: 40 }), loc: text('Location'), featured: { type: 'boolean', label: 'Featured' } }, { max: 500 }),
    certificateAssets: { type: 'json', label: 'Certificate files (advanced: filename → path)' },
  }) },
  games: { title: 'Game Studio', module: 'module-07-game-studio.html', root: obj('Game Studio', {
    games: list('Games (display order = list order)', 'game', 'title', {
      id: text('Slug (a-z, 0-9, -)', { max: 40, pattern: '^[a-z0-9][a-z0-9-]*$' }), title: text('Title'), category: text('Category'), description: area('Description', { max: 600 }),
      playUrl: url('Game URL', { required: true }), repositoryUrl: url('Repository URL', { host: 'github.com' }), playLabel: text('Play button label', { max: 40 }),
      art: { type: 'select', label: 'Generated artwork (used without a thumbnail)', options: ['grid', 'signal', 'front'] }, thumbnail: image('Thumbnail'), screenshots: { type: 'images', label: 'Screenshots' },
      featured: { type: 'boolean', label: 'Featured' }, initial: { type: 'boolean', label: 'Open first' } }),
  }) },
  hobbies: { title: 'Hobbies', module: 'module-09-hobbies.html', root: obj('Hobbies', {
    images: list('Hobby images (Formula 1 & PUBG)', 'image', 'key', { key: text('Slot key (a-z0-9)', { max: 30, pattern: '^[A-Za-z][A-Za-z0-9]*$' }), path: image('Image path'), alt: text('Alt text'), cap: text('Caption'), fit: { type: 'select', label: 'Fit', options: ['cover', 'contain'] }, pos: text('Focal point', { max: 20 }) }),
    pubgIntro: obj('PUBG Mobile intro', { eb: text('Eyebrow'), h: text('Heading'), p: area('Paragraph') }),
    pubgCareer: obj('PUBG career', { name: text('Player name'), game: text('Game'), tier: text('Tier'), cycles: { type: 'number', label: 'Cycles' }, stats: rows('Statistics', ['Label', 'Value']) }),
    pubgProfile: obj('PUBG profile', { fields: rows('Fields (third column: uid = privacy-controlled)', ['Label', 'Value', 'Flag']), sections: tags('Sections'), tags: tags('Tags') }),
    pubgPreferences: rows('PUBG preferences (third column: birthday = privacy-controlled)', ['Label', 'Value', 'Flag']),
    privacy: obj('Privacy', { uid: { type: 'boolean', label: 'Show UID' }, birthday: { type: 'boolean', label: 'Show birthday info' } }),
  }) },
  contact: { title: 'Contact', module: 'module-08-contact.html', root: obj('Contact', {
    email: { type: 'email', label: 'Public email address' }, github: url('GitHub profile', { host: 'github.com' }), linkedin: url('LinkedIn profile', { host: 'linkedin.com' }),
    instagram: url('Instagram (photography)', { host: 'instagram.com' }), instagramLensLines: url('Instagram (Lens & Lines)', { host: 'instagram.com' }),
  }) },
  settings: { title: 'Site Settings', module: 'index.html', root: obj('Site settings', {
    siteTitle: text('Website title'), description: area('Website description / SEO', { max: 300 }), logoText: text('Logo text', { max: 30 }), logoSubtext: text('Logo subtext', { max: 40 }),
    homeIntro: area('Homepage introduction', { max: 400 }), footerTagline: text('Footer tagline', { max: 80 }), favicon: image('Favicon'), ogTitle: text('Open Graph title'), ogImage: image('Open Graph image'),
    theme: obj('Accent colours (blank = default)', { darkAccentRed: { type: 'color', label: 'Dark theme: red' }, darkAccentOlive: { type: 'color', label: 'Dark theme: olive' }, lightAccentRed: { type: 'color', label: 'Light theme: red' }, lightAccentOlive: { type: 'color', label: 'Light theme: olive' } }),
  }) },
};
export const CONTENT_NAMES = Object.keys(SCHEMAS);
export const dataPath = name => { if (!Object.prototype.hasOwnProperty.call(SCHEMAS, name)) throw new Error('unknown content'); return `data/${name}.json`; };

/* ---------- validation ---------- */
const BAD = /<\s*\/?\s*(script|iframe|object|embed|style)\b|javascript:/i;
const IMG = /^assets\/(?:[a-z0-9][a-z0-9_-]*\/){1,3}[A-Za-z0-9][A-Za-z0-9._-]{0,100}\.(?:jpe?g|png|webp|gif)$/i;
const CERT = /^assets\/certificates\/[A-Za-z0-9][A-Za-z0-9._-]{0,100}\.(?:pdf|jpe?g|png|webp)$/i;
export const isImagePath = p => IMG.test(p) && !p.includes('..');

export function validate(schema, value, path = '', errs = [], depth = 0) {
  const err = m => errs.push({ path: path || '(root)', message: m });
  const str = (max) => { if (typeof value !== 'string') { err('must be text'); return false; } if (value.length > max) { err(`too long (max ${max})`); return false; } if (BAD.test(value)) { err('contains disallowed markup'); return false; } return true; };
  switch (schema.type) {
    case 'text': case 'textarea': if (str(schema.max || 300) && schema.pattern && value && !new RegExp(schema.pattern).test(value)) err('invalid format'); break;
    case 'email': if (str(200) && value && !/^[^\s@]{1,64}@[^\s@]+\.[^\s@]{2,}$/.test(value)) err('invalid email address'); break;
    case 'color': if (str(7) && value && !/^#[0-9a-fA-F]{6}$/.test(value)) err('must be a #rrggbb colour'); break;
    case 'url': if (str(500)) { if (!value) { if (schema.required) err('required'); break; } let u; try { u = new URL(value); } catch { err('invalid URL'); break; } if (!/^https?:$/.test(u.protocol)) err('must be http(s)'); else if (schema.host && !(u.hostname === schema.host || u.hostname.endsWith('.' + schema.host))) err(`must be a ${schema.host} URL`); } break;
    case 'image': if (str(200)) { if (!value) { if (schema.required) err('required'); break; } if (!isImagePath(value) && !CERT.test(value)) err('must be a repository image path (assets/…)'); } break;
    case 'number': if (value !== null && !(typeof value === 'number' && Number.isFinite(value))) err('must be a number'); break;
    case 'boolean': if (typeof value !== 'boolean') err('must be true or false'); break;
    case 'select': if (!schema.options.includes(value)) err('not an allowed option'); break;
    case 'tags': case 'paragraphs': case 'images':
      if (!Array.isArray(value)) { err('must be a list'); break; }
      if (value.length > (schema.type === 'tags' ? 60 : 40)) { err('too many items'); break; }
      value.forEach((v, i) => validate({ type: schema.type === 'tags' ? 'text' : schema.type === 'images' ? 'image' : (schema.url ? 'url' : 'textarea'), max: schema.type === 'tags' ? 80 : 2000 }, v, `${path}[${i}]`, errs, depth + 1)); break;
    case 'rows':
      if (!Array.isArray(value) || value.length > 300) { err('must be a list of rows (max 300)'); break; }
      value.forEach((r, i) => { if (!Array.isArray(r) || r.length > schema.cols.length || r.length < 1) return errs.push({ path: `${path}[${i}]`, message: `row must have 1–${schema.cols.length} cells` });
        r.forEach((c, j) => { if (!(c === null || typeof c === 'number' || (typeof c === 'string' && c.length <= 300 && !BAD.test(c)))) errs.push({ path: `${path}[${i}][${j}]`, message: 'cell must be text, number or empty' }); }); }); break;
    case 'json': { let s; try { s = JSON.stringify(value); } catch { err('not valid JSON'); break; } if (s === undefined || s.length > 8000) err('JSON too large'); else if (BAD.test(s)) err('contains disallowed markup'); else if (!shallow(value, 6)) err('JSON nested too deeply'); break; }
    case 'object':
      if (!value || typeof value !== 'object' || Array.isArray(value)) { err('must be an object'); break; }
      for (const k of Object.keys(value)) if (!(k in schema.fields)) errs.push({ path: `${path}.${k}`, message: 'unknown field' });
      for (const [k, f] of Object.entries(schema.fields)) { if (!(k in value)) { if (f.required) errs.push({ path: `${path}.${k}`, message: 'required' }); continue; } validate(f, value[k], path ? `${path}.${k}` : k, errs, depth + 1); }
      break;
    case 'list':
      if (!Array.isArray(value)) { err('must be a list'); break; } if (value.length > schema.max) { err(`too many items (max ${schema.max})`); break; }
      value.forEach((v, i) => validate(schema.item, v, `${path}[${i}]`, errs, depth + 1)); break;
    default: err('unsupported schema type');
  }
  return errs;
}
function shallow(v, d) { if (d < 0) return false; if (Array.isArray(v)) return v.every(x => shallow(x, d - 1)); if (v && typeof v === 'object') return Object.values(v).every(x => shallow(x, d - 1)); return true; }
export const validateContent = (name, data) => validate(SCHEMAS[name].root, data);
/* where does a published JSON reference this media path? (used to warn before deleting media) */
export const referencesPath = (data, p) => JSON.stringify(data).includes(JSON.stringify(p).slice(1, -1));
export const countItems = (name, data) => { try { const r = { journey: data.entries, 'engineering-lab': data.projects, photography: data.gallery, games: data.games, hobbies: data.images, work: data.experience, education: data.additionalLearning }[name]; return Array.isArray(r) ? r.length : null; } catch { return null; } };
