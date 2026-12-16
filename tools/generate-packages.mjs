// Generates packages.json: every public, non-fork, non-archived repo of OWNER that has a release:
// its latest stable release, or its newest pre-release when it has no stable one (marked prerelease: true).
// Runs inside GitHub Actions (built-in GITHUB_TOKEN, Node is preinstalled) – nothing to install anywhere.
//
//   OWNER=kreaton OUT=packages.json GITHUB_TOKEN=... node tools/generate-packages.mjs
import fs from 'node:fs';
import { pathToFileURL } from 'node:url';

export async function generate({ owner, token, outPath, fetchImpl = fetch, log = console.log }) {
  const headers = {
    'Accept': 'application/vnd.github+json',
    'X-GitHub-Api-Version': '2022-11-28',
    'User-Agent': 'kreaton-packages-manifest',
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
  };

  async function api(path) {
    const res = await fetchImpl(`https://api.github.com${path}`, { headers });
    if (res.status === 404) return null;
    if (!res.ok) throw new Error(`GitHub API ${res.status} for ${path}`);
    return res.json();
  }

  // 1) repos
  const repos = [];
  for (let page = 1; page <= 20; page++) {
    const batch = await api(`/users/${owner}/repos?per_page=100&type=owner&page=${page}`);
    if (!batch || batch.length === 0) break;
    repos.push(...batch);
    if (batch.length < 100) break;
  }
  const candidates = repos.filter(r => !r.fork && !r.archived && !r.private);
  log(`${candidates.length} candidate repos`);

  // 2) latest release of each (5 at a time)
  const packages = [];
  let next = 0;
  async function worker() {
    while (next < candidates.length) {
      const r = candidates[next++];
      // The latest stable release; a repo that has only pre-releases (a beta) gets its newest one.
      let rel = await api(`/repos/${owner}/${r.name}/releases/latest`);
      if (!rel?.assets?.length) {
        const recent = await api(`/repos/${owner}/${r.name}/releases?per_page=10`);
        rel = (recent ?? []).find(x => !x.draft && x.assets?.length) ?? null;
      }
      if (!rel || rel.draft || !rel.assets?.length) continue;
      packages.push({
        name: r.name,
        description: r.description ?? '',
        language: r.language ?? '',
        url: r.html_url,
        tag: rel.tag_name,
        prerelease: !!rel.prerelease,
        published: rel.published_at,
        assets: rel.assets.map(a => ({
          name: a.name, size: a.size, url: a.browser_download_url, digest: a.digest ?? null,
        })),
      });
    }
  }
  await Promise.all(Array.from({ length: 5 }, worker));
  packages.sort((a, b) => a.name.localeCompare(b.name, 'en', { sensitivity: 'base' }));

  // 3) only touch the file when something really changed (no daily noise commits)
  let previous = null;
  try { previous = JSON.parse(fs.readFileSync(outPath, 'utf8')); } catch { /* first run */ }
  if (previous && JSON.stringify(previous.packages) === JSON.stringify(packages) && previous.owner === owner) {
    log(`unchanged (${packages.length} packages)`);
    return { changed: false, count: packages.length };
  }

  const manifest = { schema: 1, owner, generated: new Date().toISOString(), packages };
  fs.writeFileSync(outPath, JSON.stringify(manifest, null, 2) + '\n');
  log(`wrote ${outPath} with ${packages.length} packages`);
  return { changed: true, count: packages.length };
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const owner = process.env.OWNER || process.env.GITHUB_REPOSITORY_OWNER;
  if (!owner) throw new Error('Set OWNER');
  await generate({ owner, token: process.env.GITHUB_TOKEN, outPath: process.env.OUT || 'packages.json' });
}
