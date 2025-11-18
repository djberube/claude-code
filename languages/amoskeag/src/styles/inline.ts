/**
 * Inline Style Generator - Converts CSS to inline styles
 * For highly constrained environments like HTML email
 */

export interface InlineStyleResult {
  styleMap: Map<string, Record<string, string>>;
}

export function generateInlineStyles(css: string): InlineStyleResult {
  const styleMap = new Map<string, Record<string, string>>();

  if (!css.trim()) {
    return { styleMap };
  }

  // Simple CSS parser to extract rules
  // In production, would use css-tree
  const rules = parseSimpleCSS(css);

  for (const rule of rules) {
    styleMap.set(rule.selector, rule.styles);
  }

  return { styleMap };
}

interface CSSRule {
  selector: string;
  styles: Record<string, string>;
}

function parseSimpleCSS(css: string): CSSRule[] {
  const rules: CSSRule[] = [];
  let currentSelector = '';
  let currentStyles: Record<string, string> = {};
  let inRule = false;
  let styleBuffer = '';

  for (let i = 0; i < css.length; i++) {
    const char = css[i];

    if (char === '{') {
      currentSelector = currentSelector.trim();
      inRule = true;
      styleBuffer = '';
    } else if (char === '}') {
      if (currentSelector && styleBuffer.trim()) {
        currentStyles = parseStyleBlock(styleBuffer);
        rules.push({ selector: currentSelector, styles: currentStyles });
      }
      currentSelector = '';
      currentStyles = {};
      inRule = false;
      styleBuffer = '';
    } else if (inRule) {
      styleBuffer += char;
    } else {
      currentSelector += char;
    }
  }

  return rules;
}

function parseStyleBlock(block: string): Record<string, string> {
  const styles: Record<string, string> = {};
  const declarations = block.split(';').filter((d) => d.trim());

  for (const decl of declarations) {
    const [property, value] = decl.split(':').map((s) => s.trim());
    if (property && value) {
      // Convert kebab-case to camelCase for inline styles
      const camelProperty = property.replace(/-([a-z])/g, (g) =>
        g[1].toUpperCase()
      );
      styles[camelProperty] = value;
    }
  }

  return styles;
}

export function applyInlineStylesToElement(
  className: string,
  styleMap: Map<string, Record<string, string>>
): Record<string, string> | undefined {
  // Look up styles for the class
  const selector = `.${className}`;
  return styleMap.get(selector);
}
