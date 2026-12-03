import fs from 'node:fs/promises';

const USER = 'vanibansal175';
const OUT = new URL('../assets/', import.meta.url);
const SEED = JSON.parse(await fs.readFile(new URL('./profile-seed.json', import.meta.url), 'utf8'));
const token = process.env.GITHUB_TOKEN;
const headers = { Accept: 'application/vnd.github+json', 'User-Agent': `${USER}-profile-readme` };
if (token) headers.Authorization = `Bearer ${token}`;

const C = { bg: '#11100f', panel: '#181513', ink: '#f3ede4', muted: '#afa69d', red: '#d8503f', track: '#332b27' };
const languageColors = ['#d8503f', '#e77a58', '#c8896e', '#a66655', '#7f5046'];
const esc = (s = '') => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&apos;' }[c]));
const frame = (height, body) => `<svg xmlns="http://www.w3.org/2000/svg" width="900" height="${height}" viewBox="0 0 900 ${height}" role="img"><style>text{font-family:ui-sans-serif,system-ui,-apple-system,"Segoe UI",sans-serif}.mono{font-family:ui-monospace,SFMono-Regular,Menlo,Consolas,monospace}</style><rect x=".5" y=".5" width="899" height="${height - 1}" rx="14" fill="${C.bg}" stroke="#393532"/>${body}</svg>`;
const write = (name, svg) => fs.writeFile(new URL(name, OUT), svg);

async function github(path) {
  const response = await fetch(`https://api.github.com${path}`, { headers });
  if (!response.ok) throw new Error(`${path}: ${response.status}`);
  return response.json();
}

async function repositoryData() {
  if (!token) return SEED;
  const repos = (await github(`/users/${USER}/repos?per_page=100&type=owner&sort=updated`)).filter(repo => !repo.fork && repo.name !== USER);
  const totals = new Map();
  for (const repo of repos) {
    const languages = await github(`/repos/${USER}/${repo.name}/languages`);
    for (const [name, bytes] of Object.entries(languages)) totals.set(name, (totals.get(name) || 0) + bytes);
  }
  const allBytes = [...totals.values()].reduce((a, b) => a + b, 0) || 1;
  const languages = [...totals.entries()].sort((a, b) => b[1] - a[1]).slice(0, 5).map(([name, bytes]) => [name, Math.round(bytes / allBytes * 100)]);
  const priority = ['AnnaSagar', 'Robotic-Arm', 'MeetOnMemory', 'AIVA_CAPSTONEPROJECT'];
  const projects = priority.map(name => repos.find(repo => repo.name === name)).filter(Boolean).map(repo => ({
    name: repo.name,
    description: repo.description || SEED.projects.find(project => project.name === repo.name)?.description || 'Repository details available on GitHub.',
    language: repo.language || 'Mixed stack',
    stars: repo.stargazers_count,
    updated: new Date(repo.pushed_at).toLocaleDateString('en', { month: 'short', year: 'numeric', timeZone: 'UTC' })
  }));
  return { languages, projects };
}

function languagesSvg(languages) {
  const rows = languages.map(([name, pct], i) => { const y = 112 + i * 42, width = Math.max(8, Math.round(570 * pct / 100)); return `<circle cx="58" cy="${y - 6}" r="5" fill="${languageColors[i]}"/><text x="76" y="${y}" fill="${C.ink}" font-size="17" font-weight="650">${esc(name)}</text><text x="255" y="${y}" fill="${C.muted}" font-size="15" text-anchor="end">${pct}%</text><rect x="290" y="${y - 16}" width="570" height="10" rx="5" fill="${C.track}"/><rect x="290" y="${y - 16}" width="${width}" height="10" rx="5" fill="${languageColors[i]}"/>`; }).join('');
  return frame(330, `<text x="42" y="54" fill="${C.ink}" font-size="30" font-weight="720">Language mix</text><text class="mono" x="42" y="78" fill="${C.muted}" font-size="13">weighted across public repositories</text><path d="M42 91H858" stroke="${C.red}" opacity=".55"/>${rows}`);
}

function projectsSvg(projects) {
  const cards = projects.slice(0, 4).map((project, i) => { const x = i % 2 ? 458 : 42, y = i < 2 ? 98 : 286, description = project.description.length > 54 ? `${project.description.slice(0, 51)}...` : project.description; return `<g transform="translate(${x} ${y})"><rect width="400" height="158" rx="12" fill="${C.panel}" stroke="#4a3530"/><rect x="20" y="22" width="7" height="7" fill="${C.red}"/><text x="40" y="32" fill="${C.ink}" font-size="19" font-weight="700">${esc(project.name)}</text><text x="20" y="69" fill="${C.muted}" font-size="13">${esc(description)}</text><text class="mono" x="20" y="116" fill="#d9a08c" font-size="12">${esc(project.language)}</text><text class="mono" x="20" y="140" fill="${C.muted}" font-size="11">★ ${project.stars}  ·  updated ${esc(project.updated)}</text></g>`; }).join('');
  return frame(474, `<text x="42" y="54" fill="${C.ink}" font-size="30" font-weight="720">Selected work</text><text class="mono" x="42" y="78" fill="${C.muted}" font-size="13">four systems, one practical thread</text>${cards}`);
}

async function activitySvg() {
  const response = await fetch(`https://github.com/users/${USER}/contributions`, { headers: { 'User-Agent': `${USER}-profile-readme` } });
  if (!response.ok) throw new Error(`contributions: ${response.status}`);
  const html = await response.text();
  const cells = [...html.matchAll(/data-date="([^"]+)"[^>]*data-level="([0-4])"/g)].slice(-371);
  const active = cells.filter(([, , level]) => Number(level) > 0).length;
  const colors = ['#251714', '#4a2119', '#79301f', '#ad4028', '#e75535'];
  const squares = cells.map((match, i) => { const col = Math.floor(i / 7), row = i % 7; return `<rect x="${42 + col * 15}" y="${112 + row * 15}" width="11" height="11" rx="2" fill="${colors[Number(match[2])]}"/>`; }).join('');
  return frame(250, `<text x="42" y="54" fill="${C.ink}" font-size="30" font-weight="720">Contribution activity</text><text class="mono" x="42" y="80" fill="${C.muted}" font-size="13">${active} active days in the last year</text>${squares}<text class="mono" x="816" y="230" fill="${C.muted}" font-size="11" text-anchor="end">less  ■ ■ ■ ■  more</text>`);
}

const data = await repositoryData().catch(error => { console.warn(`Using checked-in seed: ${error.message}`); return SEED; });
await fs.mkdir(OUT, { recursive: true });
await Promise.all([write('languages.svg', languagesSvg(data.languages)), write('projects.svg', projectsSvg(data.projects)), activitySvg().then(svg => write('activity.svg', svg))]);
console.log('Profile assets generated.');
