/**
 * React Generator - Converts IR to React functional component with Hooks
 */

import type { DurableComponentIR, TemplateNode } from '../types/ir';

export function generateReact(ir: DurableComponentIR, scopeId?: string): string {
  const imports = generateImports(ir);
  const component = generateComponent(ir, scopeId);

  return `${imports}\n\n${component}`;
}

function generateImports(ir: DurableComponentIR): string {
  const hooks: string[] = [];

  if (ir.state.length > 0) {
    hooks.push('useState');
  }
  if (ir.derived.length > 0) {
    hooks.push('useMemo');
  }
  if (ir.effects.length > 0) {
    hooks.push('useEffect');
  }

  if (hooks.length === 0) {
    return "import React from 'react';";
  }

  return `import React, { ${hooks.join(', ')} } from 'react';`;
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

  // Destructure props
  if (ir.props.length > 0) {
    const propDefaults = ir.props
      .map((prop) => {
        if (prop.defaultValue) {
          return `${prop.name} = ${prop.defaultValue}`;
        }
        return prop.name;
      })
      .join(', ');
    lines.push(`  const { ${propDefaults} } = props;`);
    lines.push('');
  }

  // State hooks
  for (const state of ir.state) {
    const setterName = `set${capitalize(state.name)}`;
    const initialValue = resolveIRExpression(state.initialValue, ir);
    lines.push(`  const [${state.name}, ${setterName}] = useState(${initialValue});`);
  }

  if (ir.state.length > 0) {
    lines.push('');
  }

  // Derived hooks (useMemo)
  for (const derived of ir.derived) {
    const expression = resolveIRExpression(derived.expression, ir);
    const deps = derived.dependencies.map((dep) => dep).join(', ');
    lines.push(`  const ${derived.name} = useMemo(() => ${expression}, [${deps}]);`);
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
    const expression = resolveIRExpression(effect.expression, ir);
    const deps = effect.dependencies.map((dep) => dep).join(', ');
    lines.push(`  useEffect(() => {`);
    lines.push(`    ${expression};`);
    lines.push(`  }, [${deps}]);`);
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
      return `{${resolveIRExpression(node.expression, ir)}}`;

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

  // Add scope ID for scoped styles
  if (scopeId) {
    attrs.push(`data-${scopeId}=""`);
  }

  // Regular attributes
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
      const resolved = resolveIRExpression(value, ir);
      if (key === 'value' || key === 'checked') {
        // Two-way binding needs onChange
        const varName = value.replace('state.', '');
        const setterName = `set${capitalize(varName)}`;
        attrs.push(`${key}={${resolved}}`);
        attrs.push(
          `onChange={(e) => ${setterName}(e.target.${key})}`
        );
      } else if (key === 'class') {
        attrs.push(`className={${resolved}}`);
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
  const condition = resolveIRExpression(node.condition, ir);
  const thenJSX = node.then
    .map((child: any) => generateJSX(child, ir, scopeId))
    .join(', ');

  if (!node.else && (!node.elseif || node.elseif.length === 0)) {
    return `{${condition} && (${thenJSX})}`;
  }

  let elseJSX = 'null';
  if (node.else) {
    elseJSX = node.else
      .map((child: any) => generateJSX(child, ir, scopeId))
      .join(', ');
  }

  // Build ternary chain for elseif
  if (node.elseif && node.elseif.length > 0) {
    for (let i = node.elseif.length - 1; i >= 0; i--) {
      const branch = node.elseif[i];
      const branchCondition = resolveIRExpression(branch.condition, ir);
      const branchThen = branch.then
        .map((child: any) => generateJSX(child, ir, scopeId))
        .join(', ');
      elseJSX = `${branchCondition} ? (${branchThen}) : ${elseJSX}`;
    }
  }

  return `{${condition} ? (${thenJSX}) : ${elseJSX}}`;
}

function generateEachJSX(
  node: any,
  ir: DurableComponentIR,
  scopeId?: string
): string {
  const expression = resolveIRExpression(node.expression, ir);
  const children = node.children
    .map((child: any) => generateJSX(child, ir, scopeId))
    .join(', ');

  const mapArgs = node.indexName
    ? `(${node.itemName}, ${node.indexName})`
    : `(${node.itemName})`;

  const key = node.indexName ? node.indexName : node.itemName;

  return `{${expression}.map(${mapArgs} => <React.Fragment key={${key}}>${children}</React.Fragment>)}`;
}

function resolveIRExpression(expr: string, ir: DurableComponentIR): string {
  let resolved = expr;

  // Remove 'state.' prefix (React uses direct variable names)
  resolved = resolved.replace(/state\./g, '');

  // Remove 'derived.' prefix
  resolved = resolved.replace(/derived\./g, '');

  // Replace 'props.' with direct prop access
  resolved = resolved.replace(/props\./g, '');

  return resolved;
}

function transformFunctionBody(body: string, ir: DurableComponentIR): string {
  let transformed = body;

  // Transform state updates: count++ becomes setCount(count + 1)
  for (const state of ir.state) {
    const setterName = `set${capitalize(state.name)}`;

    // Handle increment: count++ or ++count
    transformed = transformed.replace(
      new RegExp(`\\b${state.name}\\+\\+`, 'g'),
      `${setterName}(${state.name} + 1)`
    );
    transformed = transformed.replace(
      new RegExp(`\\+\\+${state.name}\\b`, 'g'),
      `${setterName}(${state.name} + 1)`
    );

    // Handle decrement: count-- or --count
    transformed = transformed.replace(
      new RegExp(`\\b${state.name}--`, 'g'),
      `${setterName}(${state.name} - 1)`
    );
    transformed = transformed.replace(
      new RegExp(`--${state.name}\\b`, 'g'),
      `${setterName}(${state.name} - 1)`
    );

    // Handle assignment: count = value
    transformed = transformed.replace(
      new RegExp(`\\b${state.name}\\s*=\\s*([^=][^;]*)`, 'g'),
      `${setterName}($1)`
    );
  }

  return transformed;
}

function capitalize(str: string): string {
  return str.charAt(0).toUpperCase() + str.slice(1);
}
