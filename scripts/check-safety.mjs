import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join, relative, resolve } from 'node:path';

const ROOT = process.cwd();
const isDistMode = process.argv.includes('--dist');

const ALLOWED_XML_NS = [
  'http://www.w3.org/2000/svg',
  'http://www.w3.org/1999/xhtml'
];

const ALLOWED_TRELLO_SCRIPT_TAG =
  '<script src="https://p.trellocdn.com/power-up.min.js"></script>';
const ALLOWED_PREINIT_SCRIPT_TAG =
  '<script src="/trello-preinit.js"></script>';

function collectFiles(dir, extensions) {
  const results = [];
  let entries;
  try {
    entries = readdirSync(dir);
  } catch {
    return results;
  }
  for (const entry of entries) {
    const fullPath = join(dir, entry);
    const stat = statSync(fullPath);
    if (stat.isDirectory()) {
      results.push(...collectFiles(fullPath, extensions));
    } else if (!extensions || extensions.some((ext) => entry.endsWith(ext))) {
      results.push(fullPath);
    }
  }
  return results;
}

function stripAllowedXmlNs(text) {
  let cleaned = text;
  for (const ns of ALLOWED_XML_NS) {
    cleaned = cleaned.split(ns).join('');
  }
  return cleaned;
}

function stripAllowedTrelloScripts(html) {
  return html
    .split(ALLOWED_TRELLO_SCRIPT_TAG)
    .join('')
    .split(ALLOWED_PREINIT_SCRIPT_TAG)
    .join('');
}

function hasInlineScriptTag(html) {
  const scriptTagRe = /<script\b([^>]*)>([\s\S]*?)<\/script>/gi;
  let match;
  while ((match = scriptTagRe.exec(html)) !== null) {
    const attrs = match[1] || '';
    const body = (match[2] || '').trim();
    if (!/\bsrc\s*=/i.test(attrs) || body.length > 0) {
      return true;
    }
  }
  return false;
}

function isFile(filePath) {
  try {
    return statSync(filePath).isFile();
  } catch {
    return false;
  }
}

function scanVercelConfig() {
  const violations = [];
  const vercelPath = resolve(ROOT, 'vercel.json');
  if (!isFile(vercelPath)) {
    violations.push('vercel.json: missing configuration file');
    return violations;
  }

  let parsed;
  try {
    parsed = JSON.parse(readFileSync(vercelPath, 'utf8'));
  } catch {
    violations.push('vercel.json: invalid JSON');
    return violations;
  }

  const headerRules = Array.isArray(parsed?.headers) ? parsed.headers : [];
  let cspCount = 0;

  for (const rule of headerRules) {
    const headers = Array.isArray(rule?.headers) ? rule.headers : [];
    for (const header of headers) {
      const key = String(header?.key || '');
      const value = String(header?.value || '');

      if (/^x-frame-options$/i.test(key)) {
        violations.push('vercel.json: X-Frame-Options must not be set');
      }

      if (/^content-security-policy$/i.test(key)) {
        cspCount += 1;
        const directives = new Map();
        for (const part of value.split(';')) {
          const trimmed = part.trim();
          if (!trimmed) continue;
          const tokens = trimmed.split(/\s+/);
          const name = tokens[0].toLowerCase();
          directives.set(name, tokens.slice(1));
        }

        if (directives.has('default-src')) {
          violations.push('vercel.json: CSP must not contain default-src');
        }
        if (!directives.has('frame-ancestors')) {
          violations.push('vercel.json: CSP is missing frame-ancestors');
        }

        const styleTokens = directives.get('style-src') || [];
        if (!styleTokens.includes("'unsafe-inline'")) {
          violations.push("vercel.json: CSP style-src must include 'unsafe-inline'");
        }

        const scriptTokens = directives.get('script-src') || [];
        const allowedScriptTokens = new Set(["'self'", 'https://p.trellocdn.com']);
        if (
          scriptTokens.length === 0 ||
          scriptTokens.some((tok) => !allowedScriptTokens.has(tok))
        ) {
          violations.push(
            "vercel.json: CSP script-src must contain only 'self' and https://p.trellocdn.com"
          );
        }
      }
    }
  }

  if (cspCount === 0) {
    violations.push('vercel.json: missing Content-Security-Policy header');
  }

  return violations;
}

function scanSourceFiles() {
  const violations = [...scanVercelConfig()];
  const indexHtmlPath = resolve(ROOT, 'index.html');
  const dashboardHtmlPath = resolve(ROOT, 'dashboard.html');
  const htmlFiles = [indexHtmlPath, dashboardHtmlPath].filter(isFile);
  const srcFiles = collectFiles(resolve(ROOT, 'src'), ['.js', '.mjs', '.css', '.html', '.svg']);
  const iconFiles = collectFiles(resolve(ROOT, 'public/icons'), ['.svg']);
  const publicScriptFiles = collectFiles(resolve(ROOT, 'public'), ['.js', '.mjs', '.html']);
  const allowedPreinitPath = resolve(ROOT, 'public/trello-preinit.js');

  for (const pubFile of publicScriptFiles) {
    if (pubFile !== allowedPreinitPath) {
      const relPub = relative(ROOT, pubFile).replace(/\\/g, '/');
      violations.push(`${relPub}: unexpected script/HTML file in public/`);
    }
  }

  const files = [...htmlFiles, ...srcFiles, ...iconFiles, ...publicScriptFiles];

  const iconsPath = resolve(ROOT, 'src/dashboard/icons.js');
  const connectorClientPath = resolve(ROOT, 'src/connector/client.js');
  const trelloClientPath = resolve(ROOT, 'src/trello/client.js');

  for (const filePath of files) {
    const relPath = relative(ROOT, filePath).replace(/\\/g, '/');
    const raw = readFileSync(filePath, 'utf8');
    const isHtml = filePath.endsWith('.html');
    const isSvg = filePath.endsWith('.svg');
    const isIcons = filePath === iconsPath;
    const isConnectorClient = filePath === connectorClientPath;
    const isTrelloClient = filePath === trelloClientPath;
    const isAllowedTrelloPage =
      filePath === indexHtmlPath || filePath === dashboardHtmlPath;

    let cleaned = stripAllowedXmlNs(raw);
    if (isAllowedTrelloPage) {
      cleaned = stripAllowedTrelloScripts(cleaned);
    }

    const checks = [
      { name: 'console access or aliasing', re: /\bconsole\b|['"`]console['"`]/ },
      { name: 'debugger statement', re: /\bdebugger\b/ },
      { name: 'eval or Function constructor', re: /\beval\b|\bnew\s+Function\b/ },
      { name: 'alert/confirm/prompt call', re: /\b(alert|confirm|prompt)\s*\(|\b(window|globalThis)\s*\.\s*(alert|confirm|prompt)\b/ },
      { name: 'outerHTML or insertAdjacentHTML', re: /\b(outerHTML|insertAdjacentHTML)\b/ },
      { name: 'document.write', re: /\bdocument\s*\.\s*write(ln)?\b/ },
      { name: 'location.hash usage', re: /\blocation\s*\.\s*hash\b|\bhashchange\b/ },
      { name: 'history.pushState/replaceState', re: /\b(pushState|replaceState)\b/ },
      { name: 'unload or beforeunload usage', re: /\b(?:on)?(?:before)?unload\b/i },
      { name: 'remote URL (fonts/images/scripts)', re: /https?:\/\//i }
    ];

    if (!isIcons) {
      checks.push({ name: 'innerHTML outside icons.js', re: /\binnerHTML\b/ });
    }

    if (!isConnectorClient) {
      checks.push({
        name: 'TrelloPowerUp.initialize outside src/connector/client.js',
        re: /TrelloPowerUp\s*\.\s*initialize/
      });
    }

    if (!isTrelloClient) {
      checks.push({
        name: 'TrelloPowerUp.iframe outside src/trello/client.js',
        re: /TrelloPowerUp\s*\.\s*iframe/
      });
    }

    if (isHtml || isSvg) {
      checks.push({ name: 'inline event handler attribute', re: /\son[a-z]+\s*=/i });
      if (hasInlineScriptTag(raw)) {
        violations.push(`${relPath}: inline <script> tag detected`);
      }
      if (isSvg && /<script\b/i.test(raw)) {
        violations.push(`${relPath}: <script> tag detected in SVG`);
      }
    } else {
      checks.push({ name: 'inline event handler in template/string', re: /<[a-z][^>]*\son[a-z]+\s*=/i });
    }

    for (const check of checks) {
      if (check.re.test(cleaned)) {
        violations.push(`${relPath}: forbidden ${check.name}`);
      }
    }
  }

  return violations;
}

function extractEntryScriptPaths(html) {
  const paths = [];
  const re = /<script\b[^>]*\bsrc="(\/assets\/[^"]+\.js)"[^>]*>/gi;
  let match;
  while ((match = re.exec(html)) !== null) {
    paths.push(match[1].replace(/^\//, ''));
  }
  return paths;
}

function scanDistFiles() {
  const violations = [...scanVercelConfig()];
  const distDir = resolve(ROOT, 'dist');
  const allFiles = collectFiles(distDir, null);

  if (allFiles.length === 0) {
    violations.push('dist/: build output directory is empty or missing');
    return violations;
  }

  const requiredFiles = [
    'dist/index.html',
    'dist/dashboard.html',
    'dist/trello-preinit.js',
    'dist/icons/rollup-icon-dark.svg',
    'dist/icons/rollup-icon-white.svg'
  ];
  for (const reqFile of requiredFiles) {
    if (!isFile(resolve(ROOT, reqFile))) {
      violations.push(`${reqFile}: required build output is missing`);
    }
  }

  const distIndexHtml = resolve(ROOT, 'dist/index.html');
  const distDashboardHtml = resolve(ROOT, 'dist/dashboard.html');
  const stubsEnabled = process.env.VITE_ENABLE_STUBS === 'true';

  for (const filePath of allFiles) {
    const relPath = relative(ROOT, filePath).replace(/\\/g, '/');
    if (filePath.endsWith('.map')) {
      violations.push(`${relPath}: source map should not exist in dist`);
      continue;
    }

    if (!/\.(html|js|mjs|css|svg)$/i.test(filePath)) {
      continue;
    }

    const raw = readFileSync(filePath, 'utf8');
    const isHtml = filePath.endsWith('.html');
    const isSvg = filePath.endsWith('.svg');
    const isAllowedTrelloPage =
      filePath === distIndexHtml || filePath === distDashboardHtml;

    let cleaned = stripAllowedXmlNs(raw);
    if (isAllowedTrelloPage) {
      cleaned = stripAllowedTrelloScripts(cleaned);
    }

    const distChecks = [
      { name: 'console access', re: /\bconsole\s*\.\s*[a-zA-Z_$]+|\bconsole\s*\[/ },
      { name: 'debugger statement', re: /\bdebugger\b/ },
      { name: 'eval or Function constructor', re: /\beval\s*\(|\bnew\s+Function\b/ },
      { name: 'outerHTML or insertAdjacentHTML', re: /\b(outerHTML|insertAdjacentHTML)\b/ },
      { name: 'document.write', re: /\bdocument\s*\.\s*write(ln)?\b/ },
      { name: 'location.hash usage', re: /\blocation\s*\.\s*hash\b|\bhashchange\b/ },
      { name: 'history.pushState/replaceState', re: /\b(pushState|replaceState)\b/ },
      { name: 'unload or beforeunload usage', re: /\b(?:on)?(?:before)?unload\b/i },
      { name: 'remote URL', re: /https?:\/\//i }
    ];

    if (!stubsEnabled) {
      distChecks.push({
        name: 'stub data leaked into production bundle',
        re: /Product Board|Integrate payment SDK|Sample data/
      });
    }

    if (isHtml || isSvg) {
      distChecks.push({ name: 'inline event handler attribute', re: /\son[a-z]+\s*=/i });
      distChecks.push({ name: 'TrelloPowerUp call in HTML/SVG', re: /TrelloPowerUp\s*\.\s*(initialize|iframe)/ });
      if (hasInlineScriptTag(raw)) {
        violations.push(`${relPath}: inline <script> tag detected in dist`);
      }
      if (isSvg && /<script\b/i.test(raw)) {
        violations.push(`${relPath}: <script> tag detected in dist SVG`);
      }
    }

    for (const check of distChecks) {
      if (check.re.test(cleaned)) {
        violations.push(`${relPath}: forbidden ${check.name}`);
      }
    }
  }

  // Verify connector bundle never includes TrelloPowerUp.iframe and dashboard bundle never includes TrelloPowerUp.initialize
  if (isFile(distIndexHtml)) {
    const indexHtml = readFileSync(distIndexHtml, 'utf8');
    for (const assetRel of extractEntryScriptPaths(indexHtml)) {
      const assetPath = resolve(distDir, assetRel);
      if (isFile(assetPath) && /TrelloPowerUp\s*\.\s*iframe/.test(readFileSync(assetPath, 'utf8'))) {
        violations.push(`dist/${assetRel}: connector bundle must not call TrelloPowerUp.iframe`);
      }
    }
  }

  if (isFile(distDashboardHtml)) {
    const dashboardHtml = readFileSync(distDashboardHtml, 'utf8');
    for (const assetRel of extractEntryScriptPaths(dashboardHtml)) {
      const assetPath = resolve(distDir, assetRel);
      if (isFile(assetPath) && /TrelloPowerUp\s*\.\s*initialize/.test(readFileSync(assetPath, 'utf8'))) {
        violations.push(`dist/${assetRel}: dashboard bundle must not call TrelloPowerUp.initialize`);
      }
    }
  }

  return violations;
}

const violations = isDistMode ? scanDistFiles() : scanSourceFiles();

if (violations.length > 0) {
  process.stderr.write(`Safety check failed (${isDistMode ? 'dist' : 'source'}):\n`);
  for (const v of violations) {
    process.stderr.write(`  - ${v}\n`);
  }
  process.exit(1);
}

process.stdout.write(`Safety check passed (${isDistMode ? 'dist' : 'source'}).\n`);
