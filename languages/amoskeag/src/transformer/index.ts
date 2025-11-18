/**
 * Transformer - Converts D-AST to JSON IR
 * This is the "Durable" core that creates a framework-agnostic representation
 */

import type { DurableAST, TemplateASTNode } from '../types/ast';
import type {
  DurableComponentIR,
  PropDefinition,
  StateDefinition,
  DerivedDefinition,
  EffectDefinition,
  FunctionDefinition,
  TemplateNode,
  AttributeBinding,
} from '../types/ir';

export function transform(ast: DurableAST, filename?: string): DurableComponentIR {
  // Extract component name from filename
  const name = extractComponentName(filename || 'Component');

  // Transform script declarations
  const props: PropDefinition[] = ast.script?.declarations.props || [];
  const state: StateDefinition[] = ast.script?.declarations.state || [];
  const functions: FunctionDefinition[] = (
    ast.script?.declarations.functions || []
  ).map((fn) => ({
    name: fn.name,
    params: fn.params,
    body: fn.body,
  }));

  // Transform derived with dependency analysis
  const derived: DerivedDefinition[] = (
    ast.script?.declarations.derived || []
  ).map((d) => ({
    name: d.name,
    expression: d.expression,
    dependencies: analyzeDependencies(d.expression, state, derived),
  }));

  // Transform effects with dependency analysis
  const effects: EffectDefinition[] = (
    ast.script?.declarations.effects || []
  ).map((e) => ({
    expression: e.expression,
    dependencies: analyzeDependencies(e.expression, state, derived),
  }));

  // Transform template
  const template: TemplateNode = transformTemplate(
    ast.template?.nodes || [],
    state,
    derived,
    functions
  );

  // Extract styles
  const styles = ast.style?.content || '';

  return {
    '@version': '1.0.0',
    name,
    props,
    state,
    derived,
    effects,
    functions,
    template,
    styles,
  };
}

function extractComponentName(filename: string): string {
  const baseName = filename.split('/').pop() || 'Component';
  const nameWithoutExt = baseName.replace(/\.(dce|svelte|vue)$/, '');
  // Convert to PascalCase
  return nameWithoutExt
    .split(/[-_]/)
    .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
    .join('');
}

function analyzeDependencies(
  expression: string,
  state: StateDefinition[],
  derived: DerivedDefinition[]
): string[] {
  const dependencies: Set<string> = new Set();

  // Check for state variables
  for (const s of state) {
    // Use word boundary regex to match whole identifiers
    const regex = new RegExp(`\\b${s.name}\\b`);
    if (regex.test(expression)) {
      dependencies.add(s.name);
    }
  }

  // Check for derived variables
  for (const d of derived) {
    const regex = new RegExp(`\\b${d.name}\\b`);
    if (regex.test(expression)) {
      dependencies.add(d.name);
    }
  }

  return Array.from(dependencies);
}

function transformTemplate(
  nodes: TemplateASTNode[],
  state: StateDefinition[],
  derived: DerivedDefinition[],
  functions: FunctionDefinition[]
): TemplateNode {
  if (nodes.length === 0) {
    return {
      type: 'element',
      name: 'div',
      children: [],
    };
  }

  if (nodes.length === 1) {
    return transformTemplateNode(nodes[0], state, derived, functions);
  }

  // Wrap multiple root nodes in a fragment
  return {
    type: 'element',
    name: 'fragment',
    children: nodes.map((n) => transformTemplateNode(n, state, derived, functions)),
  };
}

function transformTemplateNode(
  node: TemplateASTNode,
  state: StateDefinition[],
  derived: DerivedDefinition[],
  functions: FunctionDefinition[]
): TemplateNode {
  switch (node.type) {
    case 'element':
      return transformElement(node, state, derived, functions);

    case 'text':
      return {
        type: 'text',
        value: node.value,
      };

    case 'expression':
      return {
        type: 'expression',
        expression: resolveExpression(node.expression, state, derived),
      };

    case 'if':
      return {
        type: 'if',
        condition: resolveExpression(node.condition, state, derived),
        then: node.then.map((n) =>
          transformTemplateNode(n, state, derived, functions)
        ),
        elseif: node.elseif?.map((branch) => ({
          condition: resolveExpression(branch.condition, state, derived),
          then: branch.then.map((n) =>
            transformTemplateNode(n, state, derived, functions)
          ),
        })),
        else: node.else?.map((n) =>
          transformTemplateNode(n, state, derived, functions)
        ),
      };

    case 'each':
      return {
        type: 'each',
        expression: resolveExpression(node.expression, state, derived),
        itemName: node.itemName,
        indexName: node.indexName,
        children: node.children.map((n) =>
          transformTemplateNode(n, state, derived, functions)
        ),
      };

    default:
      throw new Error(`Unknown template node type: ${(node as any).type}`);
  }
}

function transformElement(
  node: any,
  state: StateDefinition[],
  derived: DerivedDefinition[],
  functions: FunctionDefinition[]
): TemplateNode {
  const attributes: AttributeBinding[] = [];
  const bindings: Record<string, string> = {};

  for (const attr of node.attributes) {
    if (attr.type === 'event') {
      // Event handler: on:click={handler}
      const handlerName = attr.name.replace('on:', '');
      attributes.push({
        name: `on:${handlerName}`,
        value: `functions.${attr.value}`,
        isEventHandler: true,
      });
    } else if (attr.type === 'binding') {
      // Two-way binding: bind:value={name}
      const bindingName = attr.name.replace('bind:', '');
      bindings[bindingName] = resolveExpression(attr.value, state, derived);
    } else if (attr.value && attr.value.trim()) {
      // Regular attribute
      if (isExpression(attr.value)) {
        bindings[attr.name] = resolveExpression(attr.value, state, derived);
      } else {
        attributes.push({
          name: attr.name,
          value: `'${attr.value}'`,
        });
      }
    } else {
      // Boolean attribute
      attributes.push({
        name: attr.name,
        value: 'true',
      });
    }
  }

  return {
    type: 'element',
    name: node.name,
    attributes: attributes.length > 0 ? attributes : undefined,
    bindings: Object.keys(bindings).length > 0 ? bindings : undefined,
    children: node.children.map((n: any) =>
      transformTemplateNode(n, state, derived, functions)
    ),
  };
}

function resolveExpression(
  expr: string,
  state: StateDefinition[],
  derived: DerivedDefinition[]
): string {
  let resolved = expr;

  // Prefix state variables with 'state.'
  for (const s of state) {
    const regex = new RegExp(`\\b${s.name}\\b`, 'g');
    resolved = resolved.replace(regex, `state.${s.name}`);
  }

  // Prefix derived variables with 'derived.'
  for (const d of derived) {
    const regex = new RegExp(`\\b${d.name}\\b`, 'g');
    resolved = resolved.replace(regex, `derived.${d.name}`);
  }

  return resolved;
}

function isExpression(value: string): boolean {
  // Simple heuristic: if it contains JS operators or is a variable name
  return (
    /[a-zA-Z_$]/.test(value) &&
    !value.startsWith("'") &&
    !value.startsWith('"')
  );
}
