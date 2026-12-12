#!/usr/bin/env node
// pagecheck: check one web page for SEO, social preview, security header, speed and accessibility basics.
import { analyze } from './src/analyze.js';
const args = process.argv.slice(2), flag = (f) => args.includes(f);
const target = args.find((a) => !a.startsWith('-'));
if (!target || flag('-h') || flag('--help')) { console.log('Usage: pagecheck <url> [--ko] [--json] [--min <score>]\n  --ko     Korean output\n  --json   machine-readable output\n  --min N  exit with code 1 when the score is below N (for CI)'); process.exit(target ? 0 : 2); }
const lang = flag('--ko') ? 'ko' : 'en', min = Number(args[args.indexOf('--min') + 1]) || 0;
const get = async (u, max) => { const t0 = Date.now(); const r = await fetch(u, { redirect: 'follow', signal: AbortSignal.timeout(10000), headers: { 'user-agent': 'pagecheck-cli/1.0', accept: 'text/html,*/*;q=0.8' } }); const text = (await r.text()).slice(0, max); return { ok: r.ok, status: r.status, url: r.url, ms: Date.now() - t0, headers: Object.fromEntries(r.headers), text }; };
const url = /^https?:\/\//i.test(target) ? target : 'https://' + target;
let page; try { page = await get(url, 2e6); } catch (e) { console.error('Could not fetch ' + url + ': ' + e.message); process.exit(2); }
const origin = new URL(page.url).origin;
const [rb, sm] = await Promise.all([get(origin + '/robots.txt', 50000).catch(() => null), get(origin + '/sitemap.xml', 5000).catch(() => null)]);
const res = analyze({ url, finalUrl: page.url, status: page.status, ms: page.ms, bytes: Buffer.byteLength(page.text), headers: page.headers, html: page.text, lang,
  robots: rb && rb.ok && !/<html/i.test(rb.text) ? rb.text : rb ? false : null, sitemap: sm ? sm.ok && /<(urlset|sitemapindex)/i.test(sm.text) : null });
if (flag('--json')) console.log(JSON.stringify({ url: page.url, ...res }, null, 2));
else {
  const mark = { bad: '\x1b[31m✗\x1b[0m', warn: '\x1b[33m!\x1b[0m', ok: '\x1b[32m✓\x1b[0m' };
  console.log(`\n${page.url}\nScore ${res.score}/100  (${res.bad} to fix, ${res.warn} to improve, ${res.ok} good)\n`);
  for (const it of res.items) { console.log(`${mark[it.level]} [${it.cat}] ${it.title}`); if (it.how && it.level !== 'ok') console.log(`    ${it.how}`); }
}
process.exit(res.score < min ? 1 : 0);
