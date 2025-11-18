/**
 * Web Component Generator - Generates standards-based Custom Elements
 */

import type { DurableComponentIR, TemplateNode } from '../types/ir';

export function generateWebComponent(
  ir: DurableComponentIR,
  tagName: string,
  scopeId?: string
): string {
  const className = ir.name;
  const componentClass = generateComponentClass(ir, className, scopeId);
  const registration = `customElements.define('${tagName}', ${className});`;

  return `${componentClass}\n\n${registration}`;
}

function generateComponentClass(
  ir: DurableComponentIR,
  className: string,
  scopeId?: string
): string {
  const observedAttributes = generateObservedAttributes(ir);
  const constructor = generateConstructor(ir, scopeId);
  const attributeChangedCallback = generateAttributeChangedCallback(ir);
  const renderMethod = generateRenderMethod(ir, scopeId);
  const helperMethods = generateHelperMethods(ir);

  return `class ${className} extends HTMLElement {
${observedAttributes}

  constructor() {
${constructor}
  }

${attributeChangedCallback}

${renderMethod}

${helperMethods}
}`;
}

function generateObservedAttributes(ir: DurableComponentIR): string {
  if (ir.props.length === 0) {
    return '  static get observedAttributes() { return []; }';
  }

  const attrs = ir.props.map((p) => `'${toKebabCase(p.name)}'`).join(', ');
  return `  static get observedAttributes() { return [${attrs}]; }`;
}

function generateConstructor(ir: DurableComponentIR, scopeId?: string): string {
  const lines: string[] = [];

  lines.push('    super();');
  lines.push('    this.attachShadow({ mode: "open" });');
  lines.push('');

  // Initialize state
  for (const state of ir.state) {
    const initialValue = state.initialValue.replace(/props\./g, 'this.');
    lines.push(`    this._${state.name} = ${initialValue};`);
  }

  // Initialize props with defaults
  for (const prop of ir.props) {
    if (prop.defaultValue) {
      lines.push(`    this._${prop.name} = ${prop.defaultValue};`);
    }
  }

  lines.push('');
  lines.push('    this.render();');

  return lines.join('\n');
}

function generateAttributeChangedCallback(ir: DurableComponentIR): string {
  const lines: string[] = [];

  lines.push('  attributeChangedCallback(name, oldValue, newValue) {');
  lines.push('    if (oldValue === newValue) return;');
  lines.push('');

  for (const prop of ir.props) {
    const kebab = toKebabCase(prop.name);
    lines.push(`    if (name === '${kebab}') {`);
    lines.push(`      this._${prop.name} = newValue;`);
    lines.push('      this.render();');
    lines.push('    }');
  }

  lines.push('  }');

  return lines.join('\n');
}

function generateRenderMethod(ir: DurableComponentIR, scopeId?: string): string {
  const lines: string[] = [];

  lines.push('  render() {');

  // Calculate derived values
  for (const derived of ir.derived) {
    const expr = derived.expression.replace(/state\./g, 'this._');
    lines.push(`    const ${derived.name} = ${expr};`);
  }

  // Generate HTML
  const html = generateHTML(ir.template, ir, scopeId);
  lines.push('');
  lines.push(`    this.shadowRoot.innerHTML = \`${html}\`;`);

  // Add event listeners
  if (ir.functions.length > 0) {
    lines.push('');
    lines.push('    // Attach event listeners');
    lines.push('    this._attachEventListeners();');
  }

  // Run effects
  for (const effect of ir.effects) {
    const expr = effect.expression.replace(/state\./g, 'this._').replace(/derived\./g, '');
    lines.push('');
    lines.push(`    ${expr};`);
  }

  lines.push('  }');

  return lines.join('\n');
}

function generateHTML(
  node: TemplateNode,
  ir: DurableComponentIR,
  scopeId?: string
): string {
  switch (node.type) {
    case 'element':
      return generateElementHTML(node, ir, scopeId);

    case 'text':
      return node.value;

    case 'expression':
      const expr = node.expression.replace(/state\./g, 'this._').replace(/derived\./g, '');
      return `\${${expr}}`;

    case 'if':
      return generateIfHTML(node, ir, scopeId);

    case 'each':
      return generateEachHTML(node, ir, scopeId);

    default:
      return '';
  }
}

function generateElementHTML(node: any, ir: DurableComponentIR, scopeId?: string): string {
  if (node.name === 'fragment') {
    return node.children.map((child: any) => generateHTML(child, ir, scopeId)).join('');
  }

  const attrs: string[] = [];

  if (scopeId) {
    attrs.push(`data-${scopeId}`);
  }

  // Attributes
  if (node.attributes) {
    for (const attr of node.attributes) {
      if (!attr.isEventHandler) {
        const value = attr.value.replace(/'/g, '');
        attrs.push(`${attr.name}="${value}"`);
      }
    }
  }

  // Bindings
  if (node.bindings) {
    for (const [key, value] of Object.entries(node.bindings)) {
      const expr = value.replace(/state\./g, 'this._').replace(/derived\./g, '');
      attrs.push(`${key}="\${${expr}}"`);
    }
  }

  const attrString = attrs.length > 0 ? ' ' + attrs.join(' ') : '';

  if (node.children.length === 0) {
    return `<${node.name}${attrString}>`;
  }

  const childrenHTML = node.children
    .map((child: any) => generateHTML(child, ir, scopeId))
    .join('');

  return `<${node.name}${attrString}>${childrenHTML}</${node.name}>`;
}

function generateIfHTML(node: any, ir: DurableComponentIR, scopeId?: string): string {
  const condition = node.condition.replace(/state\./g, 'this._').replace(/derived\./g, '');
  const thenHTML = node.then.map((child: any) => generateHTML(child, ir, scopeId)).join('');
  const elseHTML = node.else
    ? node.else.map((child: any) => generateHTML(child, ir, scopeId)).join('')
    : '';

  return `\${${condition} ? \`${thenHTML}\` : \`${elseHTML}\`}`;
}

function generateEachHTML(node: any, ir: DurableComponentIR, scopeId?: string): string {
  const expression = node.expression.replace(/state\./g, 'this._').replace(/derived\./g, '');
  const childrenHTML = node.children
    .map((child: any) => {
      // Replace item references in children
      const html = generateHTML(child, ir, scopeId);
      // This is simplified - in production would need better scoping
      return html;
    })
    .join('');

  return `\${${expression}.map(${node.itemName} => \`${childrenHTML}\`).join('')}`;
}

function generateHelperMethods(ir: DurableComponentIR): string {
  const lines: string[] = [];

  // Event listener attachment
  if (ir.functions.length > 0) {
    lines.push('  _attachEventListeners() {');
    // This is simplified - would need proper event delegation
    lines.push('    // Event listeners would be attached here');
    lines.push('  }');
    lines.push('');
  }

  // Generate function methods
  for (const func of ir.functions) {
    const body = func.body.replace(/state\./g, 'this._');
    if (func.params && func.params.length > 0) {
      lines.push(`  ${func.name}(${func.params.join(', ')}) {`);
    } else {
      lines.push(`  ${func.name}() {`);
    }
    lines.push(`    ${body}`);
    lines.push('    this.render();');
    lines.push('  }');
    lines.push('');
  }

  return lines.join('\n');
}

function toKebabCase(str: string): string {
  return str.replace(/([a-z])([A-Z])/g, '$1-$2').toLowerCase();
}
