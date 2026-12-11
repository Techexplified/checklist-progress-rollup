import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join, relative, resolve } from 'node:path';

const ROOT = process.cwd();
const isDistMode = process.argv.includes('--dist');

const ALLOWED_XML_NS = [
  'http://www.w3.org/2000/svg',
  'http://www.w3.org/1999/xhtml'
];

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

function scanSourceFiles() {
  const violations = [];
  const htmlFiles = ['index.html', 'dashboard.html']
    .map((name) => resolve(ROOT, name))
    .filter((filePath) => {
      try {
        return statSync(filePath).isFile();
      } catch {
        return false;
      }
    });
  const srcFiles = collectFiles(resolve(ROOT, 'src'), ['.js', '.mjs', '.css', '.html']);
  const files = [...htmlFiles, ...srcFiles];
  const iconsPath = resolve(ROOT, 'src/dashboard/icons.js');

  for (const filePath of files) {
    const relPath = relative(ROOT, filePath).replace(/\\/g, '/');
    const raw = readFileSync(filePath, 'utf8');
    const cleaned = stripAllowedXmlNs(raw);
    const isHtml = filePath.endsWith('.html');
    const isIcons = filePath === iconsPath;

    const checks = [
      { name: 'console access or aliasing', re: /\bconsole\b|['"`]console['"`]/ },
      { name: 'debugger statement', re: /\bdebugger\b/ },
      { name: 'eval or Function constructor', re: /\beval\b|\bnew\s+Function\b/ },
      { name: 'alert/confirm/prompt call', re: /\b(alert|confirm|prompt)\s*\(|\b(window|globalThis)\s*\.\s*(alert|confirm|prompt)\b/ },
      { name: 'outerHTML or insertAdjacentHTML', re: /\b(outerHTML|insertAdjacentHTML)\b/ },
      { name: 'document.write', re: /\bdocument\s*\.\s*write(ln)?\b/ },
      { name: 'location.hash usage', re: /\blocation\s*\.\s*hash\b|\bhashchange\b/ },
      { name: 'history.pushState/replaceState', re: /\b(pushState|replaceState)\b/ },
      { name: 'TrelloPowerUp.iframe() or power-up.min.js', re: /TrelloPowerUp\s*\.\s*iframe|power-up\.min\.js/ },
      { name: 'remote URL (fonts/images/scripts)', re: /https?:\/\//i }
    ];

    if (!isIcons) {
      checks.push({ name: 'innerHTML outside icons.js', re: /\binnerHTML\b/ });
    }

    if (isHtml) {
      checks.push({ name: 'inline event handler attribute', re: /\son[a-z]+\s*=/i });
      if (hasInlineScriptTag(raw)) {
        violations.push(`${relPath}: inline <script> tag detected`);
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

function scanDistFiles() {
  const violations = [];
  const distDir = resolve(ROOT, 'dist');
  const allFiles = collectFiles(distDir, null);

  if (allFiles.length === 0) {
    violations.push('dist/: build output directory is empty or missing');
    return violations;
  }

  for (const filePath of allFiles) {
    const relPath = relative(ROOT, filePath).replace(/\\/g, '/');
    if (filePath.endsWith('.map')) {
      violations.push(`${relPath}: source map should not exist in dist`);
      continue;
    }

    if (!/\.(html|js|mjs|css)$/i.test(filePath)) {
      continue;
    }

    const raw = readFileSync(filePath, 'utf8');
    const cleaned = stripAllowedXmlNs(raw);

    const distChecks = [
      { name: 'console access', re: /\bconsole\s*\.\s*[a-zA-Z_$]+|\bconsole\s*\[/ },
      { name: 'debugger statement', re: /\bdebugger\b/ },
      { name: 'eval or Function constructor', re: /\beval\s*\(|\bnew\s+Function\b/ },
      { name: 'outerHTML or insertAdjacentHTML', re: /\b(outerHTML|insertAdjacentHTML)\b/ },
      { name: 'document.write', re: /\bdocument\s*\.\s*write(ln)?\b/ },
      { name: 'location.hash usage', re: /\blocation\s*\.\s*hash\b|\bhashchange\b/ },
      { name: 'history.pushState/replaceState', re: /\b(pushState|replaceState)\b/ },
      { name: 'TrelloPowerUp.iframe() or power-up.min.js', re: /TrelloPowerUp\s*\.\s*iframe|power-up\.min\.js/ },
      { name: 'remote URL', re: /https?:\/\//i },
      { name: 'stub board data leaked into production bundle', re: /Product Board|Integrate payment SDK/ }
    ];

    if (filePath.endsWith('.html')) {
      distChecks.push({ name: 'inline event handler attribute', re: /\son[a-z]+\s*=/i });
      if (hasInlineScriptTag(raw)) {
        violations.push(`${relPath}: inline <script> tag detected in dist`);
      }
    }

    for (const check of distChecks) {
      if (check.re.test(cleaned)) {
        violations.push(`${relPath}: forbidden ${check.name}`);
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
