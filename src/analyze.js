// 웹페이지 점검(순수 함수). 입력: 주소·응답 머리말·HTML 글. 출력: 점수와 고칠 점 목록. 한국어/영어.
const attrs = (tag) => { const o = {}; for (const m of tag.matchAll(/([\w:-]+)\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s>]+))/g)) o[m[1].toLowerCase()] = m[2] ?? m[3] ?? m[4] ?? ''; return o; };
const tags = (html, name) => [...html.matchAll(new RegExp('<' + name + '\\b[^>]*>', 'gi'))].map((m) => ({ raw: m[0], a: attrs(m[0]), at: m.index }));
const strip = (s) => String(s || '').replace(/<[^>]+>/g, ' ').replace(/&nbsp;/g, ' ').replace(/\s+/g, ' ').trim();
export function analyze({ url = '', finalUrl = '', status = 200, ms = 0, bytes = 0, headers = {}, html = '', robots = null, sitemap = null, lang = 'ko' }) {
  const L = lang === 'en' ? 1 : 0, items = [], H = {};
  for (const k of Object.keys(headers)) H[k.toLowerCase()] = String(headers[k]);
  const add = (level, cat, title, how) => items.push({ level, cat: cat[L], title: title[L], how: how ? how[L] : '' });
  const SEO = ['검색 노출', 'SEO'], SHARE = ['공유 미리보기', 'Social preview'], SEC = ['보안', 'Security'], SPD = ['속도', 'Speed'], ACC = ['접근성·모바일', 'Accessibility & mobile'];
  const head = (html.match(/<head\b[\s\S]*?<\/head>/i) || [html.slice(0, 20000)])[0];
  const metas = tags(html, 'meta'), meta = (k) => { const m = metas.find((x) => (x.a.name || x.a.property || x.a['http-equiv'] || '').toLowerCase() === k); return m ? (m.a.content || '').trim() : null; };
  const links = tags(html, 'link'), rel = (r) => links.find((x) => (x.a.rel || '').toLowerCase().split(/\s+/).includes(r));
  const fu = finalUrl || url;
  // 검색
  const title = strip((html.match(/<title[^>]*>([\s\S]*?)<\/title>/i) || [])[1]);
  if (!title) add('bad', SEO, ['제목(title)이 없습니다', 'Missing <title>'], ['<head> 안에 <title>가게 이름 — 핵심 서비스</title> 를 넣으세요. 검색 결과의 파란 제목이 됩니다.', 'Add <title>Brand — main offer</title> inside <head>. It becomes the blue headline in search results.']);
  else if ([...title].length < 10 || [...title].length > 60) add('warn', SEO, [`제목 길이가 ${[...title].length}자입니다 (권장 10~60자)`, `Title is ${[...title].length} characters (aim for 10–60)`], ['너무 짧으면 무슨 페이지인지 모르고, 길면 검색 결과에서 잘립니다. 핵심 낱말을 앞에 두세요.', 'Too short says little; too long gets cut off. Put the main keyword first.']);
  else add('ok', SEO, ['제목 길이가 적당합니다', 'Title length is good'], null);
  const desc = meta('description');
  if (!desc) add('bad', SEO, ['설명(meta description)이 없습니다', 'Missing meta description'], ['<meta name="description" content="한두 문장 소개"> 를 넣으세요. 검색 결과의 회색 설명 글로 쓰입니다.', 'Add <meta name="description" content="One or two sentences">. Search engines show it under the title.']);
  else if ([...desc].length < 40 || [...desc].length > 170) add('warn', SEO, [`설명 길이가 ${[...desc].length}자입니다 (권장 40~170자)`, `Description is ${[...desc].length} characters (aim for 40–170)`], ['누가 무엇을 얻는지 한두 문장으로 쓰세요.', 'Say who it is for and what they get, in one or two sentences.']);
  else add('ok', SEO, ['설명 글이 있습니다', 'Meta description present'], null);
  const h1 = (html.match(/<h1\b/gi) || []).length;
  if (h1 === 0) add('bad', SEO, ['큰 제목(h1)이 없습니다', 'No <h1> heading'], ['페이지의 주제를 담은 <h1> 을 하나 두세요.', 'Add one <h1> that states what the page is about.']);
  else if (h1 > 1) add('warn', SEO, [`큰 제목(h1)이 ${h1}개입니다`, `${h1} <h1> headings`], ['h1은 하나만 두고 나머지는 h2·h3로 바꾸세요.', 'Keep one <h1>; turn the rest into <h2>/<h3>.']);
  else add('ok', SEO, ['큰 제목(h1)이 하나입니다', 'Exactly one <h1>'], null);
  if (!rel('canonical')) add('warn', SEO, ['대표 주소(canonical)가 없습니다', 'No canonical link'], ['<link rel="canonical" href="이 페이지의 정식 주소"> 를 넣으면 같은 내용이 여러 주소로 중복 수집되는 것을 막습니다.', 'Add <link rel="canonical" href="..."> so duplicate URLs are merged into one.']);
  else add('ok', SEO, ['대표 주소(canonical)가 있습니다', 'Canonical link present'], null);
  const robotsMeta = (meta('robots') || '') + ' ' + (H['x-robots-tag'] || '');
  if (/noindex/i.test(robotsMeta)) add('bad', SEO, ['검색 제외(noindex)가 걸려 있습니다', 'Page is set to noindex'], ['검색에 나와야 하는 페이지라면 robots 메타 태그나 X-Robots-Tag 의 noindex 를 지우세요.', 'If this page should appear in search, remove noindex from the robots meta tag or X-Robots-Tag header.']);
  if (robots === false) add('warn', SEO, ['robots.txt 가 없습니다', 'robots.txt not found'], ['사이트 맨 위에 robots.txt 를 두고 Sitemap: 주소를 적으세요.', 'Add /robots.txt and list your Sitemap: URL in it.']);
  else if (robots && /disallow:\s*\/\s*($|\n)/i.test(robots) && !/allow:\s*\/\S/i.test(robots)) add('warn', SEO, ['robots.txt 가 전체 수집을 막고 있을 수 있습니다', 'robots.txt may block the whole site'], ['"Disallow: /" 가 모든 검색 로봇에 적용되는지 확인하세요.', 'Check whether "Disallow: /" applies to all crawlers.']);
  else if (robots) add('ok', SEO, ['robots.txt 가 있습니다', 'robots.txt present'], null);
  if (sitemap === false && !(robots && /sitemap:/i.test(robots))) add('warn', SEO, ['사이트맵(sitemap.xml)을 찾지 못했습니다', 'No sitemap.xml found'], ['sitemap.xml 을 만들어 구글 서치 콘솔과 네이버 서치어드바이저에 제출하세요.', 'Create sitemap.xml and submit it in Google Search Console.']);
  else if (sitemap || (robots && /sitemap:/i.test(robots))) add('ok', SEO, ['사이트맵이 있습니다', 'Sitemap present'], null);
  if (!/application\/ld\+json/i.test(html)) add('warn', SEO, ['구조화 데이터(JSON-LD)가 없습니다', 'No structured data (JSON-LD)'], ['가게·상품·자주 묻는 질문 정보를 schema.org JSON-LD 로 넣으면 검색 결과에 별점·질문 등이 붙을 수 있습니다.', 'Add schema.org JSON-LD (Organization, Product, FAQPage…) to be eligible for rich results.']);
  else add('ok', SEO, ['구조화 데이터가 있습니다', 'Structured data present'], null);
  if (L === 0 && !meta('naver-site-verification')) add('warn', SEO, ['네이버 서치어드바이저 인증 태그가 보이지 않습니다', ''], ['네이버 검색에 나오려면 searchadvisor.naver.com 에 사이트를 등록하세요(HTML 파일 방식으로 인증했다면 무시).', '']);
  // 공유
  const og = ['og:title', 'og:description', 'og:image'].filter((k) => !meta(k));
  if (og.length) add(og.includes('og:image') ? 'bad' : 'warn', SHARE, [`공유 미리보기 태그가 빠졌습니다: ${og.join(', ')}`, `Missing Open Graph tags: ${og.join(', ')}`], ['카카오톡·페이스북·X에 링크를 붙였을 때 제목·설명·그림이 나오게 하는 태그입니다. og:image 는 1200×630 그림을 권장합니다.', 'These control the card shown when the link is pasted in chat apps and social networks. Use a 1200×630 og:image.']);
  else add('ok', SHARE, ['공유 미리보기 태그가 있습니다', 'Open Graph tags present'], null);
  if (!meta('twitter:card')) add('warn', SHARE, ['X(트위터) 카드 태그가 없습니다', 'No twitter:card tag'], ['<meta name="twitter:card" content="summary_large_image"> 를 넣으세요.', 'Add <meta name="twitter:card" content="summary_large_image">.']);
  if (!rel('icon') && !rel('shortcut')) add('warn', SHARE, ['파비콘 지정이 없습니다', 'No favicon link'], ['<link rel="icon" href="/favicon.png"> 로 탭·즐겨찾기 아이콘을 지정하세요.', 'Add <link rel="icon" href="/favicon.png">.']);
  // 보안
  if (!/^https:/i.test(fu)) add('bad', SEC, ['https 가 아닙니다', 'Not served over HTTPS'], ['브라우저가 "안전하지 않음"으로 표시하고 검색 순위에도 불리합니다. 무료 인증서(Let’s Encrypt, Cloudflare)를 붙이세요.', 'Browsers show "Not secure" and rankings suffer. Add a free certificate (Let’s Encrypt, Cloudflare).']);
  else add('ok', SEC, ['https 로 열립니다', 'Served over HTTPS'], null);
  const sec = [['strict-transport-security', ['HSTS 머리말이 없습니다', 'No Strict-Transport-Security header'], ['Strict-Transport-Security: max-age=31536000 을 보내 항상 https 로만 접속하게 하세요.', 'Send Strict-Transport-Security: max-age=31536000 so browsers always use HTTPS.']],
    ['x-content-type-options', ['X-Content-Type-Options 가 없습니다', 'No X-Content-Type-Options header'], ['X-Content-Type-Options: nosniff 를 보내세요.', 'Send X-Content-Type-Options: nosniff.']],
    ['referrer-policy', ['Referrer-Policy 가 없습니다', 'No Referrer-Policy header'], ['Referrer-Policy: strict-origin-when-cross-origin 을 권장합니다.', 'Referrer-Policy: strict-origin-when-cross-origin is a sensible default.']]];
  for (const [k, t, h] of sec) if (/^https:/i.test(fu) && !H[k]) add('warn', SEC, t, h);
  const csp = H['content-security-policy'] || meta('content-security-policy');
  if (!csp) add('warn', SEC, ['콘텐츠 보안 정책(CSP)이 없습니다', 'No Content-Security-Policy'], ['CSP 는 악성 스크립트 삽입 피해를 줄입니다. 처음에는 Content-Security-Policy-Report-Only 로 시험하세요.', 'CSP limits the damage of injected scripts. Start with Content-Security-Policy-Report-Only.']);
  if (!H['x-frame-options'] && !/frame-ancestors/i.test(csp || '')) add('warn', SEC, ['다른 사이트가 이 페이지를 틀(iframe)에 넣을 수 있습니다', 'Page can be framed by other sites'], ['X-Frame-Options: SAMEORIGIN 또는 CSP frame-ancestors 로 클릭 가로채기를 막으세요.', 'Send X-Frame-Options: SAMEORIGIN or CSP frame-ancestors to prevent clickjacking.']);
  const mixed = /^https:/i.test(fu) ? (html.match(/<(?:img|script|iframe|link|source|video|audio)\b[^>]*\b(?:src|href)\s*=\s*["']http:\/\/[^"']+/gi) || []).filter((x) => !/rel\s*=\s*["']?(canonical|alternate)/i.test(x)).length : 0;
  if (mixed) add('bad', SEC, [`http:// 로 불러오는 자원이 ${mixed}개 있습니다`, `${mixed} resource(s) loaded over http://`], ['https 페이지에서 http 자원은 차단되거나 경고가 뜹니다. 주소를 https:// 로 바꾸세요.', 'Browsers block or warn about http resources on https pages. Change them to https://.']);
  const blank = tags(html, 'a').filter((x) => (x.a.target || '') === '_blank' && !/noopener|noreferrer/i.test(x.a.rel || '')).length;
  if (blank >= 3) add('warn', SEC, [`새 창 링크 ${blank}개에 rel="noopener" 가 없습니다`, `${blank} target="_blank" links without rel="noopener"`], ['오래된 브라우저에서 열린 창이 원래 창을 조작할 수 있습니다. rel="noopener" 를 붙이세요.', 'Add rel="noopener" so the opened page cannot control yours in older browsers.']);
  // 속도
  if (ms > 2500) add('bad', SPD, [`서버 응답이 ${(ms / 1000).toFixed(1)}초 걸렸습니다`, `Server took ${(ms / 1000).toFixed(1)}s to respond`], ['캐시·CDN(Cloudflare 무료)을 쓰거나 서버 위치·호스팅을 점검하세요. 1초 이하가 좋습니다.', 'Use caching or a CDN, or review hosting. Aim for under 1s.']);
  else if (ms > 1200) add('warn', SPD, [`서버 응답이 ${(ms / 1000).toFixed(1)}초입니다`, `Server response time is ${(ms / 1000).toFixed(1)}s`], ['1초 이하를 목표로 캐시·CDN 을 검토하세요. (검사 서버 위치에 따라 달라질 수 있습니다)', 'Aim for under 1s with caching or a CDN. (Varies by test location.)']);
  else if (ms) add('ok', SPD, [`서버 응답 ${(ms / 1000).toFixed(1)}초`, `Server responded in ${(ms / 1000).toFixed(1)}s`], null);
  if (bytes > 500000) add('warn', SPD, [`HTML 이 ${Math.round(bytes / 1024)}KB 로 큽니다`, `HTML is ${Math.round(bytes / 1024)}KB`], ['HTML 안에 넣은 큰 스크립트·스타일·그림(base64)을 파일로 빼세요.', 'Move large inline scripts, styles and base64 images into separate files.']);
  const blocking = tags(head, 'script').filter((x) => x.a.src && !('async' in x.a) && !('defer' in x.a) && !/\basync\b|\bdefer\b/i.test(x.raw) && (x.a.type || '') !== 'module').length;
  if (blocking >= 2) add('warn', SPD, [`화면 표시를 막는 스크립트가 ${blocking}개 있습니다`, `${blocking} render-blocking scripts in <head>`], ['<head> 의 <script src> 에 defer 를 붙이거나 본문 끝으로 옮기세요.', 'Add defer to <script src> in <head> or move them to the end of <body>.']);
  const imgs = tags(html, 'img');
  const noDim = imgs.filter((x) => !x.a.width && !x.a.height && !/aspect-ratio/i.test(x.a.style || '')).length;
  if (imgs.length >= 3 && noDim / imgs.length > 0.5) add('warn', SPD, [`그림 ${imgs.length}개 중 ${noDim}개에 크기(width·height)가 없습니다`, `${noDim} of ${imgs.length} images have no width/height`], ['크기를 적어 두면 그림이 뜰 때 화면이 밀리는 현상(CLS)이 줄어듭니다.', 'Setting dimensions prevents layout shift (CLS) while images load.']);
  const noLazy = imgs.filter((x) => (x.a.loading || '') !== 'lazy').length;
  if (imgs.length >= 8 && noLazy / imgs.length > 0.7) add('warn', SPD, [`그림 ${imgs.length}개 대부분이 한꺼번에 로드됩니다`, `Most of ${imgs.length} images load eagerly`], ['첫 화면 아래 그림에는 loading="lazy" 를 붙이세요.', 'Add loading="lazy" to images below the first screen.']);
  if (!H['cache-control']) add('warn', SPD, ['Cache-Control 머리말이 없습니다', 'No Cache-Control header'], ['재방문 속도를 위해 캐시 정책을 정하세요.', 'Set a caching policy to speed up repeat visits.']);
  // 접근성·모바일
  const htmlTag = tags(html, 'html')[0];
  if (!htmlTag || !htmlTag.a.lang) add('warn', ACC, ['문서 언어(lang)가 없습니다', 'No lang attribute on <html>'], ['<html lang="ko"> 처럼 언어를 적으면 화면 낭독기와 번역·검색이 정확해집니다.', 'Add <html lang="en"> so screen readers, translation and search work correctly.']);
  else add('ok', ACC, [`문서 언어: ${htmlTag.a.lang}`, `Document language: ${htmlTag.a.lang}`], null);
  const vp = meta('viewport');
  if (!vp) add('bad', ACC, ['모바일 화면 설정(viewport)이 없습니다', 'No viewport meta tag'], ['<meta name="viewport" content="width=device-width,initial-scale=1"> 이 없으면 휴대폰에서 글씨가 작게 보입니다.', 'Without <meta name="viewport" content="width=device-width,initial-scale=1"> the page looks tiny on phones.']);
  else if (/user-scalable\s*=\s*(no|0)|maximum-scale\s*=\s*1(\.0)?\b/i.test(vp)) add('warn', ACC, ['화면 확대를 막고 있습니다', 'Zooming is disabled'], ['user-scalable=no, maximum-scale=1 을 지우세요. 눈이 불편한 사람이 확대할 수 없습니다.', 'Remove user-scalable=no / maximum-scale=1 so people can zoom.']);
  else add('ok', ACC, ['모바일 화면 설정이 있습니다', 'Viewport is set'], null);
  const noAlt = imgs.filter((x) => !('alt' in x.a) && !/\balt\b/i.test(x.raw)).length;
  if (noAlt) add(noAlt >= 5 ? 'bad' : 'warn', ACC, [`대체 글(alt)이 없는 그림이 ${noAlt}개 있습니다`, `${noAlt} image(s) without alt text`], ['그림 내용을 alt 에 적으세요(꾸밈용은 alt=""). 화면 낭독기와 그림 검색에 쓰입니다.', 'Describe each image in alt (use alt="" for decoration). Used by screen readers and image search.']);
  else if (imgs.length) add('ok', ACC, ['모든 그림에 대체 글이 있습니다', 'All images have alt text'], null);
  const inputs = tags(html, 'input').filter((x) => !/^(hidden|submit|button|image|reset)$/i.test(x.a.type || '')), labels = (html.match(/<label\b/gi) || []).length;
  const unl = inputs.filter((x) => !x.a['aria-label'] && !x.a['aria-labelledby'] && !x.a.title).length;
  if (inputs.length >= 2 && labels === 0 && unl) add('warn', ACC, [`입력 칸 ${unl}개에 이름표(label)가 없습니다`, `${unl} form field(s) without a label`], ['<label for="..."> 이나 aria-label 로 입력 칸 이름을 알려 주세요.', 'Name each field with <label for="..."> or aria-label.']);
  if (status >= 400) add('bad', SEO, [`서버가 ${status} 오류를 돌려줬습니다`, `Server returned HTTP ${status}`], ['주소가 맞는지, 로봇 접속을 막고 있지 않은지 확인하세요.', 'Check the URL and whether bots are being blocked.']);
  const bad = items.filter((x) => x.level === 'bad').length, warn = items.filter((x) => x.level === 'warn').length, ok = items.filter((x) => x.level === 'ok').length;
  const order = { bad: 0, warn: 1, ok: 2 }; items.sort((a, b) => order[a.level] - order[b.level]);
  return { score: Math.max(0, Math.min(100, 100 - bad * 9 - warn * 3)), bad, warn, ok, title, desc: desc || '', items };
}
// 여러 페이지 비교(Pro 정밀 검사용). 입력: [{ url, title, desc }]. 제목·설명이 서로 같은 페이지 묶음을 돌려준다.
export function crossPage(pages = []) {
  const norm = (s) => String(s || '').replace(/\s+/g, ' ').trim().toLowerCase();
  const group = (key) => { const m = new Map(); for (const p of pages) { const k = norm(p[key]); if (!k) continue; if (!m.has(k)) m.set(k, { text: String(p[key]).replace(/\s+/g, ' ').trim(), urls: [] }); const g = m.get(k); if (!g.urls.includes(p.url)) g.urls.push(p.url); } return [...m.values()].filter((g) => g.urls.length >= 2).sort((a, b) => b.urls.length - a.urls.length); };
  return { dupTitle: group('title'), dupDesc: group('desc') };
}
// 사이트맵 점검(Pro 정밀 검사용). 입력: sitemap.xml 글, 사이트 origin, 오늘 날짜(YYYY-MM-DD). 기준: sitemaps.org 규약(파일 하나에 주소 5만 개 이하, 주소는 사이트맵과 같은 호스트).
export function sitemapCheck({ xml = '', origin = '', today = '' } = {}) {
  const s = String(xml || ''), index = /<sitemapindex\b/i.test(s);
  const blocks = [...s.matchAll(index ? /<sitemap\b[^>]*>([\s\S]*?)<\/sitemap>/gi : /<url\b[^>]*>([\s\S]*?)<\/url>/gi)].map((m) => m[1]);
  const pick = (b, n) => { const m = (n === 'loc' ? /<loc>\s*([^<]*?)\s*<\/loc>/i : /<lastmod>\s*([^<]*?)\s*<\/lastmod>/i).exec(b); return m ? m[1].replace(/&amp;/g, '&') : ''; };
  const rows = blocks.map((b) => ({ loc: pick(b, 'loc'), lastmod: pick(b, 'lastmod') })).filter((r) => r.loc);
  const seen = new Set(), dup = [], offHost = [], http = [], badDate = [], future = [];
  let noLastmod = 0;
  for (const r of rows) {
    if (seen.has(r.loc)) { if (!dup.includes(r.loc)) dup.push(r.loc); } else seen.add(r.loc);
    let u = null; try { u = new URL(r.loc); } catch { u = null; }
    if (!u || (origin && u.host !== new URL(origin).host)) offHost.push(r.loc);
    else if (origin && origin.startsWith('https:') && u.protocol === 'http:') http.push(r.loc);
    if (!r.lastmod) noLastmod++;
    else if (!/^\d{4}(-\d{2}(-\d{2}(T[\d:.]+(Z|[+-]\d{2}:\d{2})?)?)?)?$/.test(r.lastmod)) badDate.push(r.loc);
    else if (today && r.lastmod.length >= 10 && r.lastmod.slice(0, 10) > today) future.push(r.loc);
  }
  const cut = (a) => a.slice(0, 10);
  return { index, count: rows.length, tooMany: rows.length > 50000, noLastmod, dup: cut(dup), dupN: dup.length, offHost: cut(offHost), offHostN: offHost.length, http: cut(http), httpN: http.length, badDate: cut(badDate), badDateN: badDate.length, future: cut(future), futureN: future.length, problems: dup.length + offHost.length + http.length + badDate.length + future.length + (rows.length > 50000 ? 1 : 0) + (rows.length === 0 ? 1 : 0) };
}
// robots.txt 해석(Pro 정밀 검사용). 기준: RFC 9309 와 구글 robots.txt 해석 문서 — 로봇 이름에 맞는 묶음만 따르고(없으면 *), 경로가 가장 길게 맞는 규칙이 이기며, 길이가 같으면 허용(allow)이 이긴다.
export function robotsAllowed(txt, path, ua = 'googlebot') {
  const groups = []; let cur = null, lastUA = false;
  for (const raw of String(txt || '').split(/\r?\n/)) {
    const line = raw.replace(/#.*$/, '').trim(), i = line.indexOf(':'); if (i < 1) continue;
    const k = line.slice(0, i).trim().toLowerCase(), v = line.slice(i + 1).trim();
    if (k === 'user-agent') { if (!lastUA || !cur) { cur = { agents: [], rules: [] }; groups.push(cur); } cur.agents.push(v.toLowerCase()); lastUA = true; }
    else if ((k === 'allow' || k === 'disallow') && cur) { lastUA = false; if (v) cur.rules.push({ allow: k === 'allow', path: v }); }
  }
  let mine = groups.filter((g) => g.agents.includes(String(ua).toLowerCase())); if (!mine.length) mine = groups.filter((g) => g.agents.includes('*'));
  const re = (p) => new RegExp('^' + p.replace(/\$$/, '').split('*').map((s) => s.replace(/[.+?^${}()|[\]\\]/g, '\\$&')).join('.*') + (p.endsWith('$') ? '$' : ''));
  let best = null;
  for (const g of mine) for (const r of g.rules) { let ok = false; try { ok = re(r.path).test(path); } catch { ok = false; } if (ok && (!best || r.path.length > best.path.length || (r.path.length === best.path.length && r.allow && !best.allow))) best = r; }
  return { allowed: !best || best.allow, rule: best ? (best.allow ? 'Allow: ' : 'Disallow: ') + best.path : '' };
}
// 색인 막힘 점검(Pro 정밀 검사용). 입력: pages [{ url(실제로 열린 주소), requested(사이트맵에 적힌 주소, 있을 때만), headers, html }], robots(robots.txt 글).
// 페이지마다 검색에 안 잡히게 만드는 설정을 찾는다: robots 메타 noindex, X-Robots-Tag noindex, robots.txt 차단, 대표 주소(canonical)가 다른 주소, 사이트맵 주소가 다른 주소로 넘어감.
export function indexability({ pages = [], robots = '', ua = 'googlebot' } = {}) {
  const attr = (tag, n) => { const m = new RegExp('\\b' + n + '\\s*=\\s*(?:"([^"]*)"|\'([^\']*)\'|([^\\s>]+))', 'i').exec(tag); return m ? (m[1] ?? m[2] ?? m[3] ?? '') : ''; };
  const clean = (u) => String(u || '').split('#')[0];
  const blocked = []; let checked = 0;
  for (const p of pages) {
    let u = null; try { u = new URL(p.url); } catch { continue; }
    checked++;
    const why = [], html = String(p.html || '').replace(/<!--[\s\S]*?-->/g, ''), H = {};
    for (const [k, v] of Object.entries(p.headers || {})) H[k.toLowerCase()] = String(v);
    for (const tag of html.match(/<meta\b[^>]*>/gi) || []) { const n = attr(tag, 'name').toLowerCase(); if ((n === 'robots' || n === ua) && /\b(noindex|none)\b/i.test(attr(tag, 'content'))) { why.push({ code: 'noindex_meta', detail: attr(tag, 'content') }); break; } }
    const xr = H['x-robots-tag'] || '', bot = /^\s*([a-z0-9_-]+)\s*:/i.exec(xr);
    if (/\b(noindex|none)\b/i.test(xr) && (!bot || bot[1].toLowerCase() === ua || bot[1].toLowerCase() === 'unavailable_after')) why.push({ code: 'noindex_header', detail: xr.slice(0, 120) });
    if (robots) { const r = robotsAllowed(robots, u.pathname + u.search, ua); if (!r.allowed) why.push({ code: 'robots', detail: r.rule }); }
    for (const tag of html.match(/<link\b[^>]*>/gi) || []) { if (!/\bcanonical\b/i.test(attr(tag, 'rel'))) continue; let c = ''; try { c = clean(new URL(attr(tag, 'href'), p.url).href); } catch { c = ''; } if (c && c !== clean(u.href)) why.push({ code: 'canonical', detail: c }); break; }
    if (p.requested && clean(p.requested) !== clean(u.href)) why.push({ code: 'redirect', detail: clean(p.requested) });
    if (why.length) blocked.push({ url: clean(u.href), level: why.some((w) => w.code !== 'canonical' && w.code !== 'redirect') ? 'bad' : 'warn', why });
  }
  return { checked, n: blocked.length, blocked: blocked.sort((a, b) => (a.level === b.level ? 0 : a.level === 'bad' ? -1 : 1)) };
}
