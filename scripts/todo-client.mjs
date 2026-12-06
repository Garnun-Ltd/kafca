#!/usr/bin/env node
/**
 * Génère TODO-CLIENT.md : tout ce qui attend une information ou une
 * validation du client (brief, section 9, phase 5).
 *
 * Sources :
 *  - les marqueurs « TODO(client) » du code et des contenus ;
 *  - les pages encore non publiables (légal `complete: false`, guides
 *    `relu: false`, À propos sans histoire) ;
 *  - les champs d'atelier encore vides (durée, prix, niveau, lieu, Luma) ;
 *  - la fiche technique Bloc Nomade sans valeur confirmée ;
 *  - les drapeaux de contenu désactivés en attente de validation.
 *
 * Usage : npm run todo:client
 */
import { readdirSync, readFileSync, statSync, writeFileSync } from 'node:fs';
import { join, relative, sep } from 'node:path';

const ROOTS = ['src', 'netlify', 'public', 'astro.config.mjs', 'netlify.toml', '.env.example'];
const EXT = /\.(astro|ts|mts|mjs|md|mdx|css|toml|example|txt)$|_redirects$/;
const SKIP = /node_modules|\/assets\//;

function files(path) {
  if (SKIP.test(path)) return [];
  const st = statSync(path, { throwIfNoEntry: false });
  if (!st) return [];
  if (st.isDirectory()) return readdirSync(path).flatMap((e) => files(join(path, e)));
  return EXT.test(path) ? [path] : [];
}

const rel = (p) => relative('.', p).split(sep).join('/');
const read = (p) => readFileSync(p, 'utf8');
const frontmatter = (p) => read(p).split(/^---$/m)[1] ?? '';

/* --- Marqueurs TODO(client) -------------------------------------------- */
const markers = new Map();
for (const file of ROOTS.flatMap(files)) {
  read(file)
    .split('\n')
    .forEach((line, i) => {
      // Marqueur réel uniquement (pas un message de log construit au build).
      if (!line.includes('TODO(client)') || line.includes('${')) return;
      const before = line
        .split('TODO(client)')[0]
        .replace(/(\/\/|\/\*|\{\/\*|<!--|#).*$/, '')
        .trim();
      const text = line
        .replace(/^.*TODO\(client\)[*\s:—-]*/, '')
        .replace(/\*\*|-->|\*\/|<\/?[a-z]+>/g, '')
        .trim();
      if (!markers.has(rel(file))) markers.set(rel(file), []);
      const code = before.replace(/^[*>\-\s]+/, '').replace(/,$/, '');
      const name = code.match(/label: '([^']+)'/)?.[1] ?? code;
      const label = [name && `\`${name}\``, text].filter(Boolean).join(' : ');
      markers.get(rel(file)).push(`L${i + 1} — ${label || '(voir le fichier)'}`);
    });
}

/* --- Pages non publiables ------------------------------------------------ */
const pending = [];
for (const f of files('src/content/legal'))
  if (!/^complete:\s*true\s*$/m.test(frontmatter(f)))
    pending.push(
      `\`/${f.split('/').pop().replace(/\.md$/, '')}/\` — texte légal à fournir puis \`complete: true\` (${rel(f)})`,
    );
for (const f of files('src/content/guides'))
  if (!/^relu:\s*true\s*$/m.test(frontmatter(f)))
    pending.push(
      `\`/guides/${f
        .split('/')
        .pop()
        .replace(/\.mdx?$/, '')}/\` — à relire puis \`relu: true\` (${rel(f)})`,
    );
if (/^\s*story:\s*null\b/m.test(read('src/data/about.ts')))
  pending.push('`/a-propos/` — histoire à fournir (`story` dans src/data/about.ts)');

/* --- Ateliers : champs vides ---------------------------------------------- */
const ateliers = [];
const FIELDS = {
  durationMinutes: 'durée',
  priceEur: 'tarif',
  level: 'niveau',
  place: 'lieu',
  lumaUrl: 'lien Luma',
};
for (const f of files('src/content/masterclass')) {
  const fm = frontmatter(f);
  if (/^draft:\s*true\s*$/m.test(fm)) continue;
  const missing = Object.entries(FIELDS)
    .filter(([k]) => !new RegExp(`^${k}:\\s*(?!null\\s*$)\\S`, 'm').test(fm))
    .map(([, label]) => label);
  const noDates = !/^sessions:\s*\n\s+-/m.test(fm);
  if (noDates) missing.push('dates');
  if (missing.length) ateliers.push(`\`${rel(f)}\` — ${missing.join(', ')}`);
}

/* --- Drapeaux et fiche technique ------------------------------------------ */
const flags = [];
const specs = read('src/data/bloc-specs.ts');
if (/showTurnkeyPromise:\s*false/.test(specs))
  flags.push(
    'Promesse « clé en main, 30 minutes… » masquée (`showTurnkeyPromise` dans src/data/bloc-specs.ts)',
  );
if (/showCoffeeOffer:\s*false/.test(read('src/data/masterclass.ts')))
  flags.push(
    'Vente de café aux participants masquée (`showCoffeeOffer` dans src/data/masterclass.ts)',
  );

/* --- Écriture --------------------------------------------------------------- */
const date = new Intl.DateTimeFormat('fr-FR', {
  dateStyle: 'long',
  timeZone: 'Europe/Paris',
}).format(new Date());
const section = (title, items) =>
  items.length ? `## ${title}\n\n${items.map((i) => `- [ ] ${i}`).join('\n')}\n` : '';
let md = `# En attente du client\n\nListe générée le ${date} par \`npm run todo:client\`. Ne pas modifier à la main : relancer la commande.\n\n`;
md += section('Pages non publiables (noindex tant que non validées)', pending);
md += section('Masterclass : informations manquantes', ateliers);
md += section('Contenus prêts mais masqués', flags);
md += '## Marqueurs TODO(client) dans le code et les contenus\n\n';
for (const [file, items] of [...markers].sort()) {
  md += `### \`${file}\`\n\n${items.map((i) => `- [ ] ${i}`).join('\n')}\n\n`;
}
const count = pending.length + ateliers.length + flags.length + [...markers.values()].flat().length;
writeFileSync('TODO-CLIENT.md', md.trimEnd() + '\n');
console.log(`TODO-CLIENT.md : ${count} point(s) en attente du client.`);
