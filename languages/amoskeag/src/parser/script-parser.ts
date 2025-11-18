/**
 * Script Parser - Parses the <script> block and extracts runes
 */

import { parse as acornParse } from 'acorn';
import * as walk from 'acorn-walk';
import type { Node as AcornNode } from 'acorn';
import type {
  ScriptAST,
  PropDeclaration,
  StateDeclaration,
  DerivedDeclaration,
  EffectDeclaration,
  FunctionDeclaration,
} from '../types/ast';

export function parseScript(content: string): ScriptAST {
  const ast = acornParse(content, {
    ecmaVersion: 2020,
    sourceType: 'module',
  }) as AcornNode;

  const declarations = {
    props: [] as PropDeclaration[],
    state: [] as StateDeclaration[],
    derived: [] as DerivedDeclaration[],
    effects: [] as EffectDeclaration[],
    functions: [] as FunctionDeclaration[],
  };

  // Walk the AST and extract runes and declarations
  walk.simple(ast, {
    VariableDeclaration(node: any) {
      for (const declarator of node.declarations) {
        if (!declarator.init) continue;

        const varName = extractVariableName(declarator.id);

        // Check for $props()
        if (isCallExpression(declarator.init, '$props')) {
          const props = extractPropsFromDestructuring(declarator.id);
          declarations.props.push(...props);
        }
        // Check for $state()
        else if (isCallExpression(declarator.init, '$state')) {
          declarations.state.push({
            name: varName,
            initialValue: extractArgumentSource(declarator.init),
          });
        }
        // Check for $derived()
        else if (isCallExpression(declarator.init, '$derived')) {
          declarations.derived.push({
            name: varName,
            expression: extractArgumentSource(declarator.init),
          });
        }
      }
    },

    FunctionDeclaration(node: any) {
      declarations.functions.push({
        name: node.id.name,
        params: node.params.map((p: any) => p.name),
        body: content.substring(node.body.start + 1, node.body.end - 1).trim(),
      });
    },

    ExpressionStatement(node: any) {
      // Check for $effect()
      if (isCallExpression(node.expression, '$effect')) {
        const arg = node.expression.arguments[0];
        if (arg && arg.type === 'ArrowFunctionExpression') {
          declarations.effects.push({
            expression: content.substring(arg.body.start, arg.body.end),
          });
        }
      }
    },
  });

  return {
    ast,
    content,
    declarations,
  };
}

function isCallExpression(node: any, calleeName: string): boolean {
  return (
    node &&
    node.type === 'CallExpression' &&
    node.callee &&
    node.callee.type === 'Identifier' &&
    node.callee.name === calleeName
  );
}

function extractVariableName(node: any): string {
  if (node.type === 'Identifier') {
    return node.name;
  }
  if (node.type === 'ObjectPattern') {
    // For destructuring, return empty string (handled elsewhere)
    return '';
  }
  return '';
}

function extractPropsFromDestructuring(node: any): PropDeclaration[] {
  const props: PropDeclaration[] = [];

  if (node.type === 'ObjectPattern') {
    for (const property of node.properties) {
      if (property.type === 'Property') {
        const name = property.key.name;
        let defaultValue: string | undefined;

        if (property.value.type === 'AssignmentPattern') {
          const right = property.value.right;
          defaultValue = extractLiteralValue(right);
        }

        props.push({ name, defaultValue });
      }
    }
  }

  return props;
}

function extractArgumentSource(node: any): string {
  if (node.arguments && node.arguments.length > 0) {
    return extractLiteralValue(node.arguments[0]);
  }
  return 'undefined';
}

function extractLiteralValue(node: any): string {
  if (!node) return 'undefined';

  switch (node.type) {
    case 'Literal':
      return typeof node.value === 'string'
        ? `'${node.value}'`
        : String(node.value);
    case 'Identifier':
      return node.name;
    case 'MemberExpression':
      return `${extractLiteralValue(node.object)}.${node.property.name}`;
    case 'BinaryExpression':
      return `${extractLiteralValue(node.left)} ${node.operator} ${extractLiteralValue(node.right)}`;
    case 'UnaryExpression':
      return `${node.operator}${extractLiteralValue(node.argument)}`;
    case 'ObjectExpression':
      return '{}';
    case 'ArrayExpression':
      return '[]';
    default:
      return 'undefined';
  }
}
