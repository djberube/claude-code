/**
 * SolidJS Generator - Converts IR to SolidJS components
 */

import type { DurableComponentIR, TemplateNode } from '../types/ir';

export function generateSolid(ir: DurableComponentIR, scopeId?: string): string {
  const imports = generateImports(ir);
  const component = generateComponent(ir, scopeId);

  return `${imports}\n\n${component}`;
}

function generateImports(ir: DurableComponentIR): string {
  const signals: string[] = [];

  if (ir.state.length > 0) {
    signals.push('createSignal');
  }
  if (ir.derived.length > 0) {
    signals.push('createMemo');
  }
  if (ir.effects.length > 0) {
    signals.push('createEffect');
  }

  const controlFlow: string[] = [];
  // Check if we need control flow components
  const needsShow = hasIfNode(ir.template);
  const needsFor = hasEachNode(ir.template);

  if (needsShow) controlFlow.push('Show');
  if (needsFor) controlFlow.push('For');

  const solidImports = [...signals, ...controlFlow];

  if (solidImports.length === 0) {
    return '';
  }

  return `import { ${solidImports.join(', ')} } from 'solid-js';`;
}

function generateComponent(ir: DurableComponentIR, scopeId?: string): string {
  const propsInterface = generatePropsInterface(ir);
  const functionBody = generateFunctionBody(ir, scopeId);

  return `${propsInterface}

export function ${ir.name}(props: ${ir.name}Props) {
${functionBody}
}`;
}

function generatePropsInterface(ir: DurableComponentIR): string {
  if (ir.props.length === 0) {
    return `interface ${ir.name}Props {}`;
  }

  const propTypes = ir.props
    .map((prop) => {
      const type = prop.type || 'any';
      const optional = prop.defaultValue ? '?' : '';
      return `  ${prop.name}${optional}: ${type};`;
    })
    .join('\n');

  return `interface ${ir.name}Props {
${propTypes}
}`;
}

function generateFunctionBody(ir: DurableComponentIR, scopeId?: string): string {
  const lines: string[] = [];

  // State signals
  for (const state of ir.state) {
    const initialValue = resolveIRExpression(state.initialValue, ir);
    lines.push(`  const [${state.name}, set${capitalize(state.name)}] = createSignal(${initialValue});`);
  }

  if (ir.state.length > 0) {
    lines.push('');
  }

  // Derived memos
  for (const derived of ir.derived) {
    const expression = resolveIRExpressionForSignals(derived.expression, ir);
    lines.push(`  const ${derived.name} = createMemo(() => ${expression});`);
  }

  if (ir.derived.length > 0) {
    lines.push('');
  }

  // Functions
  for (const func of ir.functions) {
    const body = transformFunctionBody(func.body, ir);
    if (func.params && func.params.length > 0) {
      lines.push(`  const ${func.name} = (${func.params.join(', ')}) => {`);
    } else {
      lines.push(`  const ${func.name} = () => {`);
    }
    lines.push(`    ${body}`);
    lines.push(`  };`);
    lines.push('');
  }

  // Effects
  for (const effect of ir.effects) {
    const expression = resolveIRExpressionForSignals(effect.expression, ir);
    lines.push(`  createEffect(() => {`);
    lines.push(`    ${expression};`);
    lines.push(`  });`);
    lines.push('');
  }

  // Render
  const jsx = generateJSX(ir.template, ir, scopeId);
  lines.push(`  return ${jsx};`);

  return lines.join('\n');
}

function generateJSX(
  node: TemplateNode,
  ir: DurableComponentIR,
  scopeId?: string
): string {
  switch (node.type) {
    case 'element':
      return generateElementJSX(node, ir, scopeId);

    case 'text':
      return JSON.stringify(node.value);

    case 'expression':
      return `{${resolveIRExpressionForSignals(node.expression, ir)}}`;

    case 'if':
      return generateIfJSX(node, ir, scopeId);

    case 'each':
      return generateEachJSX(node, ir, scopeId);

    default:
      return '""';
  }
}

function generateElementJSX(
  node: any,
  ir: DurableComponentIR,
  scopeId?: string
): string {
  if (node.name === 'fragment') {
    const children = node.children
      .map((child: any) => generateJSX(child, ir, scopeId))
      .join(', ');
    return `<>${children}</>`;
  }

  const attrs: string[] = [];

  if (scopeId) {
    attrs.push(`data-${scopeId}=""`);
  }

  // Attributes
  if (node.attributes) {
    for (const attr of node.attributes) {
      if (attr.isEventHandler) {
        const eventName = attr.name.replace('on:', '');
        const handlerName = attr.value.replace('functions.', '');
        attrs.push(`on${capitalize(eventName)}={${handlerName}}`);
      } else {
        attrs.push(`${attr.name}={${attr.value}}`);
      }
    }
  }

  // Bindings
  if (node.bindings) {
    for (const [key, value] of Object.entries(node.bindings)) {
      const resolved = resolveIRExpressionForSignals(value, ir);
      if (key === 'value' || key === 'checked') {
        const varName = value.replace('state.', '');
        const setterName = `set${capitalize(varName)}`;
        attrs.push(`${key}={${resolved}}`);
        attrs.push(`onInput={(e) => ${setterName}(e.target.${key})}`);
      } else if (key === 'class') {
        attrs.push(`class={${resolved}}`);
      } else {
        attrs.push(`${key}={${resolved}}`);
      }
    }
  }

  const attrString = attrs.length > 0 ? ' ' + attrs.join(' ') : '';

  if (node.children.length === 0) {
    return `<${node.name}${attrString} />`;
  }

  const children = node.children
    .map((child: any) => generateJSX(child, ir, scopeId))
    .join(', ');

  return `<${node.name}${attrString}>${children}</${node.name}>`;
}

function generateIfJSX(
  node: any,
  ir: DurableComponentIR,
  scopeId?: string
): string {
  const condition = resolveIRExpressionForSignals(node.condition, ir);
  const thenJSX = node.then
    .map((child: any) => generateJSX(child, ir, scopeId))
    .join(', ');

  return `<Show when={${condition}}>${thenJSX}</Show>`;
}

function generateEachJSX(
  node: any,
  ir: DurableComponentIR,
  scopeId?: string
): string {
  const expression = resolveIRExpressionForSignals(node.expression, ir);
  const children = node.children
    .map((child: any) => generateJSX(child, ir, scopeId))
    .join(', ');

  return `<For each={${expression}}>{(${node.itemName}) => <>${children}</>}</For>`;
}

function resolveIRExpression(expr: string, ir: DurableComponentIR): string {
  let resolved = expr;
  resolved = resolved.replace(/state\./g, '');
  resolved = resolved.replace(/derived\./g, '');
  resolved = resolved.replace(/props\./g, 'props.');
  return resolved;
}

function resolveIRExpressionForSignals(expr: string, ir: DurableComponentIR): string {
  let resolved = expr;

  // Solid signals need to be called as functions
  for (const state of ir.state) {
    const regex = new RegExp(`\\bstate\\.${state.name}\\b`, 'g');
    resolved = resolved.replace(regex, `${state.name}()`);
  }

  for (const derived of ir.derived) {
    const regex = new RegExp(`\\bderived\\.${derived.name}\\b`, 'g');
    resolved = resolved.replace(regex, `${derived.name}()`);
  }

  resolved = resolved.replace(/props\./g, 'props.');

  return resolved;
}

function transformFunctionBody(body: string, ir: DurableComponentIR): string {
  let transformed = body;

  for (const state of ir.state) {
    const setterName = `set${capitalize(state.name)}`;

    // Handle increment/decrement
    transformed = transformed.replace(
      new RegExp(`\\b${state.name}\\+\\+`, 'g'),
      `${setterName}(${state.name}() + 1)`
    );
    transformed = transformed.replace(
      new RegExp(`\\+\\+${state.name}\\b`, 'g'),
      `${setterName}(${state.name}() + 1)`
    );
    transformed = transformed.replace(
      new RegExp(`\\b${state.name}--`, 'g'),
      `${setterName}(${state.name}() - 1)`
    );
    transformed = transformed.replace(
      new RegExp(`--${state.name}\\b`, 'g'),
      `${setterName}(${state.name}() - 1)`
    );

    // Handle assignment
    transformed = transformed.replace(
      new RegExp(`\\b${state.name}\\s*=\\s*([^=][^;]*)`, 'g'),
      `${setterName}($1)`
    );
  }

  return transformed;
}

function hasIfNode(node: TemplateNode): boolean {
  if (node.type === 'if') return true;
  if ('children' in node && Array.isArray(node.children)) {
    return node.children.some(hasIfNode);
  }
  return false;
}

function hasEachNode(node: TemplateNode): boolean {
  if (node.type === 'each') return true;
  if ('children' in node && Array.isArray(node.children)) {
    return node.children.some(hasEachNode);
  }
  return false;
}

function capitalize(str: string): string {
  return str.charAt(0).toUpperCase() + str.slice(1);
}
