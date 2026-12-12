# pagecheck-cli

Check one web page from the terminal and get a plain-language list of what to fix: SEO basics, social preview tags, security headers, response time, mobile and accessibility. Zero dependencies, Node 18+. English and Korean output.

```
$ node cli.js example.com

https://example.com/
Score 40/100  (3 to fix, 11 to improve, 5 good)

✗ [SEO] Missing meta description
    Add <meta name="description" content="One or two sentences">. Search engines show it under the title.
✗ [SEO] No <h1> heading
...
```

## Use

```
git clone https://github.com/xoqls0720/pagecheck-cli && cd pagecheck-cli
node cli.js <url> [--ko] [--json] [--min <score>]
```

- `--ko` Korean output
- `--json` machine-readable output
- `--min 80` exit code 1 when the score is below 80, so it can gate a CI job

As a library:

```js
import { analyze } from './src/analyze.js';
const result = analyze({ url, headers, html, ms, robots, sitemap, lang: 'en' });
// { score, bad, warn, ok, title, items: [{ level, cat, title, how }] }
```

`analyze` is a pure function (no network, no DOM), so it also runs in browsers and edge workers.

## What it checks (about 30 items)

| Area | Checks |
|---|---|
| SEO | title and description length, single h1, canonical, noindex, robots.txt, sitemap, JSON-LD |
| Social preview | og:title / og:description / og:image, twitter:card, favicon |
| Security | HTTPS, HSTS, CSP, X-Content-Type-Options, Referrer-Policy, framing, mixed content, `target=_blank` without noopener |
| Speed | server response time, HTML size, render-blocking scripts, image dimensions, lazy loading, Cache-Control |
| Accessibility & mobile | html lang, viewport, zoom blocking, image alt text, form labels |

## Limits

It reads the HTML and headers the server sends. It does not render the page, so content drawn later by JavaScript and real loading speed are not measured. Use Lighthouse for that. Only run it against sites you own or are allowed to test.

## Contributing

Issues and pull requests are welcome: new checks, better wording, more languages. Run `npm test` before sending a PR.

MIT License
