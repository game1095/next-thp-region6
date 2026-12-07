/**
 * Security utilities for HTML sanitization, safe URL validation, and CSV formula escaping.
 * Zero-dependency, deterministic allowlist sanitizer safe for both SSR and Client Components.
 */

const ALLOWED_TAGS = new Set([
  'p',
  'br',
  'div',
  'span',
  'strong',
  'b',
  'em',
  'i',
  'u',
  's',
  'strike',
  'del',
  'ins',
  'sub',
  'sup',
  'mark',
  'font',
  'h1',
  'h2',
  'h3',
  'h4',
  'h5',
  'h6',
  'ul',
  'ol',
  'li',
  'blockquote',
  'pre',
  'code',
  'hr',
  'a',
  'table',
  'thead',
  'tbody',
  'tfoot',
  'tr',
  'th',
  'td',
  'caption',
]);

const VOID_TAGS = new Set(['br', 'hr']);

/** Tags whose entire inner content must be dropped, not just the tag wrapper */
const DROP_CONTENT_TAGS = new Set([
  'script',
  'style',
  'iframe',
  'frame',
  'frameset',
  'object',
  'embed',
  'applet',
  'svg',
  'math',
  'template',
  'noscript',
  'head',
  'title',
  'textarea',
  'select',
  'option',
]);

const SAFE_COLOR_RE =
  /^(?:#[0-9a-f]{3,8}|(?:rgb|rgba|hsl|hsla)\(\s*[\d.%\s,/]+\)|[a-z]{3,20})$/i;
const SAFE_FONT_SIZE_RE =
  /^(?:\d{1,3}(?:\.\d{1,2})?(?:px|em|rem|%)|xx-small|x-small|small|medium|large|x-large|xx-large)$/i;
const SAFE_TEXT_ALIGN_RE = /^(?:left|right|center|justify|start|end)$/i;
const SAFE_FONT_WEIGHT_RE = /^(?:normal|bold|bolder|lighter|[1-9]00)$/i;
const SAFE_FONT_STYLE_RE = /^(?:normal|italic|oblique)$/i;
const SAFE_TEXT_DECORATION_RE =
  /^(?:none|underline|line-through|overline)(?:\s+(?:underline|line-through|overline))*$/i;

function decodeHtmlEntitiesForSchemeCheck(value: string): string {
  return value
    .replace(/&#x([0-9a-f]+);?/gi, (_, hex) =>
      String.fromCodePoint(parseInt(hex, 16) || 0)
    )
    .replace(/&#(\d+);?/g, (_, dec) =>
      String.fromCodePoint(parseInt(dec, 10) || 0)
    )
    .replace(/&colon;/gi, ':')
    .replace(/&tab;/gi, '\t')
    .replace(/&newline;/gi, '\n')
    .replace(/[\u0000-\u0020]+/g, '');
}

/**
 * Validates that a URL uses an allowed safe protocol (http/https) or a safe internal relative path.
 * Blocks `javascript:`, `data:`, `vbscript:`, protocol-relative `//evil.com`, etc.
 */
export function isSafeHttpUrl(
  rawUrl: string | null | undefined,
  options: { allowRelative?: boolean; allowMailtoTel?: boolean } = {}
): boolean {
  if (!rawUrl || typeof rawUrl !== 'string') return false;
  const trimmed = rawUrl.trim();
  if (!trimmed) return false;

  const { allowRelative = true, allowMailtoTel = false } = options;

  // Reject control characters
  if (/[\u0000-\u001F\u007F]/.test(trimmed)) return false;

  // Decode obfuscated entities & whitespace before checking scheme
  const normalized = decodeHtmlEntitiesForSchemeCheck(trimmed).toLowerCase();

  if (allowRelative) {
    if (
      normalized.startsWith('/') &&
      !normalized.startsWith('//') &&
      !normalized.startsWith('/\\')
    ) {
      return true;
    }
    if (normalized.startsWith('#')) {
      return true;
    }
  }

  if (normalized.startsWith('https://') || normalized.startsWith('http://')) {
    try {
      const parsed = new URL(trimmed);
      return parsed.protocol === 'http:' || parsed.protocol === 'https:';
    } catch {
      return false;
    }
  }

  if (
    allowMailtoTel &&
    (normalized.startsWith('mailto:') || normalized.startsWith('tel:'))
  ) {
    return true;
  }

  return false;
}

/**
 * Returns a sanitized URL suitable for rendering in an `href` attribute,
 * or `'#'` if the URL is invalid or uses a dangerous scheme.
 */
export function sanitizeHref(
  rawUrl: string | null | undefined,
  options: { allowRelative?: boolean; allowMailtoTel?: boolean } = {
    allowRelative: true,
    allowMailtoTel: true,
  }
): string {
  if (!rawUrl || typeof rawUrl !== 'string') return '#';
  const trimmed = rawUrl.trim();
  if (!trimmed) return '#';
  if (isSafeHttpUrl(trimmed, options)) {
    return trimmed;
  }
  return '#';
}

/**
 * Validates that an internal callback/redirect path stays within the same origin.
 * Prevents Open Redirect attacks via `//evil.com`, `https://evil.com`, or `/\evil.com`.
 */
export function sanitizeCallbackUrl(
  rawUrl: string | null | undefined,
  fallback = '/dashboard'
): string {
  if (!rawUrl || typeof rawUrl !== 'string') return fallback;
  const trimmed = rawUrl.trim();
  if (
    !trimmed ||
    trimmed === '/' ||
    !trimmed.startsWith('/') ||
    trimmed.startsWith('//') ||
    trimmed.startsWith('/\\') ||
    /[\u0000-\u001F\u007F]/.test(trimmed)
  ) {
    return fallback;
  }
  return trimmed;
}

function escapeAttr(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/"/g, '&quot;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');
}

function sanitizeInlineStyle(rawStyle: string): string {
  const safeDecls: string[] = [];
  const declarations = rawStyle.split(';');

  for (const decl of declarations) {
    const colonIdx = decl.indexOf(':');
    if (colonIdx <= 0) continue;

    const prop = decl.slice(0, colonIdx).trim().toLowerCase();
    const val = decl.slice(colonIdx + 1).trim();
    if (!val) continue;

    // Block CSS expressions, url(), @import, javascript, behavior
    if (/url\s*\(|expression\s*\(|javascript:|behavior:|@import|\\[0-9a-f]/i.test(val)) {
      continue;
    }

    let valid = false;
    switch (prop) {
      case 'color':
      case 'background-color':
        valid = SAFE_COLOR_RE.test(val);
        break;
      case 'font-size':
        valid = SAFE_FONT_SIZE_RE.test(val);
        break;
      case 'text-align':
        valid = SAFE_TEXT_ALIGN_RE.test(val);
        break;
      case 'font-weight':
        valid = SAFE_FONT_WEIGHT_RE.test(val);
        break;
      case 'font-style':
        valid = SAFE_FONT_STYLE_RE.test(val);
        break;
      case 'text-decoration':
        valid = SAFE_TEXT_DECORATION_RE.test(val);
        break;
      default:
        valid = false;
    }

    if (valid) {
      safeDecls.push(`${prop}: ${val}`);
    }
  }

  return safeDecls.join('; ');
}

function parseTagAttributes(attrString: string): Array<[string, string]> {
  const attrs: Array<[string, string]> = [];
  const attrRe =
    /([a-zA-Z_:][a-zA-Z0-9_.:-]*)(?:\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s"'=<>`]+)))?/g;
  let match: RegExpExecArray | null;
  while ((match = attrRe.exec(attrString)) !== null) {
    const name = match[1].toLowerCase();
    const value = match[2] ?? match[3] ?? match[4] ?? '';
    attrs.push([name, value]);
  }
  return attrs;
}

/**
 * Sanitizes rich-text HTML produced by RichTextEditor or stored in DB.
 * Uses a strict tag, attribute, CSS property, and URL scheme allowlist.
 */
export function sanitizeRichHtml(rawHtml: string | null | undefined): string {
  if (!rawHtml || typeof rawHtml !== 'string') return '';

  // Remove HTML comments completely (can hide payloads or conditional IE comments)
  let input = rawHtml.replace(/<!--[\s\S]*?-->/g, '');

  // Strip dangerous container tags along with all inner content (run iteratively for nested cases)
  for (let pass = 0; pass < 3; pass++) {
    const before = input;
    for (const tag of DROP_CONTENT_TAGS) {
      const pairRe = new RegExp(
        `<${tag}\\b[^>]*>[\\s\\S]*?<\\/${tag}\\s*>`,
        'gi'
      );
      const openOnlyRe = new RegExp(`<${tag}\\b[^>]*>`, 'gi');
      input = input.replace(pairRe, '').replace(openOnlyRe, '');
    }
    if (input === before) break;
  }

  // Tokenize remaining HTML tags vs text nodes
  const tagRe = /<\/?([a-zA-Z][a-zA-Z0-9:-]*)(\s[^<>]*)?\/?>/g;
  let result = '';
  let lastIndex = 0;
  let match: RegExpExecArray | null;

  while ((match = tagRe.exec(input)) !== null) {
    // Append text before tag (escape stray angle brackets)
    if (match.index > lastIndex) {
      result += input.slice(lastIndex, match.index).replace(/</g, '&lt;').replace(/>/g, '&gt;');
    }
    lastIndex = tagRe.lastIndex;

    const fullTag = match[0];
    const tagName = match[1].toLowerCase();
    const rawAttrs = match[2] || '';
    const isClosing = fullTag.startsWith('</');

    if (!ALLOWED_TAGS.has(tagName)) {
      continue;
    }

    if (isClosing) {
      if (!VOID_TAGS.has(tagName)) {
        result += `</${tagName}>`;
      }
      continue;
    }

    const parsedAttrs = parseTagAttributes(rawAttrs);
    const outAttrs: string[] = [];
    let hasSafeHref = false;

    for (const [attrName, attrVal] of parsedAttrs) {
      // Never allow event handlers or srcdoc/formaction
      if (attrName.startsWith('on')) continue;

      if (attrName === 'style') {
        const cleanStyle = sanitizeInlineStyle(attrVal);
        if (cleanStyle) {
          outAttrs.push(`style="${escapeAttr(cleanStyle)}"`);
        }
        continue;
      }

      if (tagName === 'a' && attrName === 'href') {
        if (
          isSafeHttpUrl(attrVal, {
            allowRelative: true,
            allowMailtoTel: true,
          })
        ) {
          outAttrs.push(`href="${escapeAttr(attrVal.trim())}"`);
          hasSafeHref = true;
        }
        continue;
      }

      if (tagName === 'a' && attrName === 'title') {
        outAttrs.push(`title="${escapeAttr(attrVal.slice(0, 200))}"`);
        continue;
      }

      if (tagName === 'font' && attrName === 'color' && SAFE_COLOR_RE.test(attrVal.trim())) {
        outAttrs.push(`color="${escapeAttr(attrVal.trim())}"`);
        continue;
      }

      if (tagName === 'font' && attrName === 'size' && /^[1-7]$/.test(attrVal.trim())) {
        outAttrs.push(`size="${attrVal.trim()}"`);
        continue;
      }

      if (
        (tagName === 'td' || tagName === 'th') &&
        (attrName === 'colspan' || attrName === 'rowspan') &&
        /^\d{1,2}$/.test(attrVal.trim())
      ) {
        outAttrs.push(`${attrName}="${attrVal.trim()}"`);
        continue;
      }

      if (
        (tagName === 'p' ||
          tagName === 'div' ||
          tagName === 'h1' ||
          tagName === 'h2' ||
          tagName === 'h3' ||
          tagName === 'h4' ||
          tagName === 'td' ||
          tagName === 'th') &&
        attrName === 'align' &&
        SAFE_TEXT_ALIGN_RE.test(attrVal.trim())
      ) {
        outAttrs.push(`align="${attrVal.trim().toLowerCase()}"`);
        continue;
      }
    }

    if (tagName === 'a' && hasSafeHref) {
      outAttrs.push('target="_blank"');
      outAttrs.push('rel="noopener noreferrer"');
    }

    const attrOutput = outAttrs.length > 0 ? ' ' + outAttrs.join(' ') : '';
    result += VOID_TAGS.has(tagName)
      ? `<${tagName}${attrOutput} />`
      : `<${tagName}${attrOutput}>`;
  }

  if (lastIndex < input.length) {
    result += input.slice(lastIndex).replace(/</g, '&lt;').replace(/>/g, '&gt;');
  }

  return result;
}

const POPUP_ALLOWED_TAGS = new Set(['strong', 'b', 'u', 'br', 'p', 'div']);

/**
 * Strict HTML sanitizer specifically for Welcome Popup details.
 * Permits only basic emphasis & line-break tags (`<strong>`, `<u>`, `<br>`, `<p>`, `<div>`)
 * and strips ALL HTML attributes (no `href`, `style`, `class`, or event handlers).
 */
export function sanitizePopupDetailsHtml(
  rawHtml: string | null | undefined
): string {
  if (!rawHtml || typeof rawHtml !== 'string') return '';

  let input = rawHtml.replace(/<!--[\s\S]*?-->/g, '');

  for (let pass = 0; pass < 3; pass++) {
    const before = input;
    for (const tag of DROP_CONTENT_TAGS) {
      const pairRe = new RegExp(
        `<${tag}\\b[^>]*>[\\s\\S]*?<\\/${tag}\\s*>`,
        'gi'
      );
      const openOnlyRe = new RegExp(`<${tag}\\b[^>]*>`, 'gi');
      input = input.replace(pairRe, '').replace(openOnlyRe, '');
    }
    if (input === before) break;
  }

  const tagRe = /<\/?([a-zA-Z][a-zA-Z0-9:-]*)(\s[^<>]*)?\/?>/g;
  let result = '';
  let lastIndex = 0;
  let match: RegExpExecArray | null;

  while ((match = tagRe.exec(input)) !== null) {
    if (match.index > lastIndex) {
      result += input
        .slice(lastIndex, match.index)
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;');
    }
    lastIndex = tagRe.lastIndex;

    const fullTag = match[0];
    const rawTagName = match[1].toLowerCase();
    const isClosing = fullTag.startsWith('</');

    if (!POPUP_ALLOWED_TAGS.has(rawTagName)) {
      continue;
    }

    const normalizedTag = rawTagName === 'b' ? 'strong' : rawTagName;

    if (isClosing) {
      if (normalizedTag !== 'br') {
        result += `</${normalizedTag}>`;
      }
      continue;
    }

    result += normalizedTag === 'br' ? '<br />' : `<${normalizedTag}>`;
  }

  if (lastIndex < input.length) {
    result += input
      .slice(lastIndex)
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;');
  }

  return result;
}

/**
 * Escapes a single CSV cell value to prevent CSV/Excel Formula Injection (DDE/formulas)
 * and properly handle embedded quotes, commas, and newlines.
 */
export function escapeCsvCell(value: string | number | null | undefined): string {
  if (value === null || value === undefined) return '""';
  let str = String(value);

  // Neutralize leading formula triggers (=, +, -, @, tab, CR) when opened in Excel/LibreOffice
  if (/^[=+\-@\t\r]/.test(str)) {
    str = `'${str}`;
  }

  // Escape double quotes and wrap in quotes
  return `"${str.replace(/"/g, '""')}"`;
}

