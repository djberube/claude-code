/**
 * Svelte 5 Generator - "Pretty prints" IR back to Svelte 5 syntax
 * This is effectively the reverse of the parser
 */

import type { DurableComponentIR, TemplateNode } from '../types/ir';

export function generateSvelte(ir: DurableComponentIR, scopeId?: string): string {
  const script = generateScript(ir);
  const template = generateTemplate(ir.template, ir);
  const style = ir.styles;

  return `<script>
${script}
</script>

<template>
${template}
</template>

${style ? `<style>\n${style}\n</style>` : ''}`;
}

function generateScript(ir: DurableComponentIR): string {
  const lines: string[] = [];

  // Props
  if (ir.props.length > 0) {
    const propsObj = ir.props
      .map((prop) => {
        if (prop.defaultValue) {
          return `${prop.name} = ${prop.defaultValue}`;
        }
        return prop.name;
      })
      .join(', ');
    lines.push(`  let { ${propsObj} } = $props();`);
    lines.push('');
  }

  // State
  for (const state of ir.state) {
    lines.push(`  let ${state.name} = $state(${state.initialValue});`);
  }

  if (ir.state.length > 0) {
    lines.push('');
  }

  // Derived
  for (const derived of ir.derived) {
    lines.push(`  let ${derived.name} = $derived(${derived.expression.replace(/state\./g, '')});`);
  }

  if (ir.derived.length > 0) {
    lines.push('');
  }

  // Functions
  for (const func of ir.functions) {
    if (func.params && func.params.length > 0) {
      lines.push(`  function ${func.name}(${func.params.join(', ')}) {`);
    } else {
      lines.push(`  function ${func.name}() {`);
    }
    lines.push(`    ${func.body}`);
    lines.push(`  }`);
    lines.push('');
  }

  // Effects
  for (const effect of ir.effects) {
    lines.push(`  $effect(() => {`);
    lines.push(`    ${effect.expression.replace(/state\./g, '').replace(/derived\./g, '')};`);
    lines.push(`  });`);
    lines.push('');
  }

  return lines.join('\n');
}

function generateTemplate(node: TemplateNode, ir: DurableComponentIR, indent = '  '): string {
  switch (node.type) {
    case 'element':
      return generateElement(node, ir, indent);

    case 'text':
      return indent + node.value;

    case 'expression':
      return indent + `{${node.expression.replace(/state\./g, '').replace(/derived\./g, '')}}`;

    case 'if':
      return generateIf(node, ir, indent);

    case 'each':
      return generateEach(node, ir, indent);

    default:
      return '';
  }
}

function generateElement(node: any, ir: DurableComponentIR, indent: string): string {
  if (node.name === 'fragment') {
    return node.children
      .map((child: any) => generateTemplate(child, ir, indent))
      .join('\n');
  }

  const attrs: string[] = [];

  // Attributes
  if (node.attributes) {
    for (const attr of node.attributes) {
      if (attr.isEventHandler) {
        const handlerName = attr.value.replace('functions.', '');
        attrs.push(`${attr.name}={${handlerName}}`);
      } else {
        attrs.push(`${attr.name}=${attr.value}`);
      }
    }
  }

  // Bindings
  if (node.bindings) {
    for (const [key, value] of Object.entries(node.bindings)) {
      const varName = value.replace('state.', '').replace('derived.', '');
      if (key === 'value' || key === 'checked') {
        attrs.push(`bind:${key}={${varName}}`);
      } else {
        attrs.push(`${key}={${varName}}`);
      }
    }
  }

  const attrString = attrs.length > 0 ? ' ' + attrs.join(' ') : '';

  if (node.children.length === 0) {
    return `${indent}<${node.name}${attrString} />`;
  }

  const childrenStr = node.children
    .map((child: any) => generateTemplate(child, ir, indent + '  '))
    .join('\n');

  return `${indent}<${node.name}${attrString}>\n${childrenStr}\n${indent}</${node.name}>`;
}

function generateIf(node: any, ir: DurableComponentIR, indent: string): string {
  const condition = node.condition.replace(/state\./g, '').replace(/derived\./g, '');
  const thenContent = node.then
    .map((child: any) => generateTemplate(child, ir, indent + '  '))
    .join('\n');

  let result = `${indent}{#if ${condition}}\n${thenContent}`;

  if (node.elseif) {
    for (const branch of node.elseif) {
      const branchCondition = branch.condition.replace(/state\./g, '').replace(/derived\./g, '');
      const branchContent = branch.then
        .map((child: any) => generateTemplate(child, ir, indent + '  '))
        .join('\n');
      result += `\n${indent}{:else if ${branchCondition}}\n${branchContent}`;
    }
  }

  if (node.else) {
    const elseContent = node.else
      .map((child: any) => generateTemplate(child, ir, indent + '  '))
      .join('\n');
    result += `\n${indent}{:else}\n${elseContent}`;
  }

  result += `\n${indent}{/if}`;

  return result;
}

function generateEach(node: any, ir: DurableComponentIR, indent: string): string {
  const expression = node.expression.replace(/state\./g, '').replace(/derived\./g, '');
  const iterator = node.indexName
    ? `${node.itemName}, ${node.indexName}`
    : node.itemName;

  const childrenStr = node.children
    .map((child: any) => generateTemplate(child, ir, indent + '  '))
    .join('\n');

  return `${indent}{#each ${expression} as ${iterator}}\n${childrenStr}\n${indent}{/each}`;
}
