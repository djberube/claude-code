/**
 * Scoped Style Generator - Auto-generates scoped class names
 * Emulates Svelte/Vue scoped CSS without Shadow DOM
 */

import { createHash } from 'crypto';

export interface ScopedStyleResult {
  css: string;
  scopeId: string;
}

export function generateScopedStyles(
  css: string,
  filename: string
): ScopedStyleResult {
  // Generate a unique, stable scope ID based on filename and content
  const scopeId = generateScopeId(filename, css);

  // Transform CSS to add scope attribute selectors
  const scopedCss = transformCSS(css, scopeId);

  return {
    css: scopedCss,
    scopeId,
  };
}

function generateScopeId(filename: string, css: string): string {
  const hash = createHash('md5')
    .update(filename + css)
    .digest('hex')
    .substring(0, 8);
  return `dce-${hash}`;
}

function transformCSS(css: string, scopeId: string): string {
  // Simple CSS transformation that adds attribute selector to each rule
  // In production, would use a proper CSS parser like css-tree

  if (!css.trim()) {
    return '';
  }

  const lines: string[] = [];
  let currentRule = '';
  let inRule = false;

  for (let i = 0; i < css.length; i++) {
    const char = css[i];

    if (char === '{') {
      // End of selector, add scope attribute
      const selector = currentRule.trim();
      const scopedSelector = addScopeToSelector(selector, scopeId);
      lines.push(scopedSelector + ' {');
      currentRule = '';
      inRule = true;
    } else if (char === '}') {
      // End of rule
      if (currentRule.trim()) {
        lines.push('  ' + currentRule.trim());
      }
      lines.push('}');
      currentRule = '';
      inRule = false;
    } else {
      currentRule += char;
    }
  }

  return lines.join('\n');
}

function addScopeToSelector(selector: string, scopeId: string): string {
  // Split by comma for multiple selectors
  const selectors = selector.split(',').map((s) => s.trim());

  const scopedSelectors = selectors.map((sel) => {
    // Handle :global() pseudo-class (don't scope these)
    if (sel.includes(':global(')) {
      return sel.replace(/:global\((.*?)\)/g, '$1');
    }

    // Add attribute selector to the last part of the selector
    // Simple approach: append [data-{scopeId}] to each selector
    return `${sel}[data-${scopeId}]`;
  });

  return scopedSelectors.join(', ');
}
