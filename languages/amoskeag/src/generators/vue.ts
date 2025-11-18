/**
 * Vue 3 Generator - Converts IR to Vue 3 SFC with <script setup>
 */

import type { DurableComponentIR, TemplateNode } from '../types/ir';

export function generateVue(ir: DurableComponentIR, scopeId?: string): string {
  const scriptSetup = generateScriptSetup(ir);
  const template = generateTemplate(ir.template, ir, scopeId);
  const style = generateStyle(ir.styles, scopeId);

  return `<script setup>
${scriptSetup}
</script>

<template>
${template}
</template>

${style}`;
}

function generateScriptSetup(ir: DurableComponentIR): string {
  const lines: string[] = [];

  lines.push("import { ref, computed, watchEffect } from 'vue';");
  lines.push('');

  // Props
  if (ir.props.length > 0) {
    const propsObj = ir.props
      .map((prop) => {
        if (prop.defaultValue) {
          return `  ${prop.name}: { type: ${prop.type || 'Object'}, default: ${prop.defaultValue} }`;
        }
        return `  ${prop.name}: ${prop.type || 'Object'}`;
      })
      .join(',\n');

    lines.push('const props = defineProps({');
    lines.push(propsObj);
    lines.push('});');
    lines.push('');
  }

  // State
  for (const state of ir.state) {
    const initialValue = resolveIRExpression(state.initialValue, ir);
    lines.push(`const ${state.name} = ref(${initialValue});`);
  }

  if (ir.state.length > 0) {
    lines.push('');
  }

  // Derived
  for (const derived of ir.derived) {
    const expression = resolveIRExpression(derived.expression, ir);
    lines.push(`const ${derived.name} = computed(() => ${expression});`);
  }

  if (ir.derived.length > 0) {
    lines.push('');
  }

  // Functions
  for (const func of ir.functions) {
    const body = transformFunctionBody(func.body, ir);
    if (func.params && func.params.length > 0) {
      lines.push(`const ${func.name} = (${func.params.join(', ')}) => {`);
    } else {
      lines.push(`const ${func.name} = () => {`);
    }
    lines.push(`  ${body}`);
    lines.push(`};`);
    lines.push('');
  }

  // Effects
  for (const effect of ir.effects) {
    const expression = resolveIRExpression(effect.expression, ir);
    lines.push(`watchEffect(() => {`);
    lines.push(`  ${expression};`);
    lines.push(`});`);
    lines.push('');
  }

  return lines.join('\n');
}

function generateTemplate(
  node: TemplateNode,
  ir: DurableComponentIR,
  scopeId?: string,
  indent = '  '
): string {
  switch (node.type) {
    case 'element':
      return generateElementTemplate(node, ir, scopeId, indent);

    case 'text':
      return indent + node.value;

    case 'expression':
      return indent + `{{ ${resolveTemplateExpression(node.expression, ir)} }}`;

    case 'if':
      return generateIfTemplate(node, ir, scopeId, indent);

    case 'each':
      return generateEachTemplate(node, ir, scopeId, indent);

    default:
      return '';
  }
}

function generateElementTemplate(
  node: any,
  ir: DurableComponentIR,
  scopeId?: string,
  indent: string
): string {
  if (node.name === 'fragment') {
    return node.children
      .map((child: any) => generateTemplate(child, ir, scopeId, indent))
      .join('\n');
  }

  const attrs: string[] = [];

  // Add scope ID
  if (scopeId) {
    attrs.push(`data-${scopeId}`);
  }

  // Attributes
  if (node.attributes) {
    for (const attr of node.attributes) {
      if (attr.isEventHandler) {
        const eventName = attr.name.replace('on:', '');
        const handlerName = attr.value.replace('functions.', '');
        attrs.push(`@${eventName}="${handlerName}"`);
      } else {
        attrs.push(`${attr.name}="${attr.value.replace(/'/g, '')}"`);
      }
    }
  }

  // Bindings
  if (node.bindings) {
    for (const [key, value] of Object.entries(node.bindings)) {
      const resolved = resolveTemplateExpression(value, ir);
      if (key === 'value' || key === 'checked') {
        attrs.push(`v-model="${resolved}"`);
      } else {
        attrs.push(`:${key}="${resolved}"`);
      }
    }
  }

  const attrString = attrs.length > 0 ? ' ' + attrs.join(' ') : '';

  if (node.children.length === 0) {
    return `${indent}<${node.name}${attrString} />`;
  }

  const childrenStr = node.children
    .map((child: any) => generateTemplate(child, ir, scopeId, indent + '  '))
    .join('\n');

  return `${indent}<${node.name}${attrString}>\n${childrenStr}\n${indent}</${node.name}>`;
}

function generateIfTemplate(
  node: any,
  ir: DurableComponentIR,
  scopeId?: string,
  indent: string
): string {
  const condition = resolveTemplateExpression(node.condition, ir);
  const thenContent = node.then
    .map((child: any) => generateTemplate(child, ir, scopeId, indent))
    .join('\n');

  let result = `${indent}<template v-if="${condition}">\n${thenContent}\n${indent}</template>`;

  if (node.elseif) {
    for (const branch of node.elseif) {
      const branchCondition = resolveTemplateExpression(branch.condition, ir);
      const branchContent = branch.then
        .map((child: any) => generateTemplate(child, ir, scopeId, indent))
        .join('\n');
      result += `\n${indent}<template v-else-if="${branchCondition}">\n${branchContent}\n${indent}</template>`;
    }
  }

  if (node.else) {
    const elseContent = node.else
      .map((child: any) => generateTemplate(child, ir, scopeId, indent))
      .join('\n');
    result += `\n${indent}<template v-else>\n${elseContent}\n${indent}</template>`;
  }

  return result;
}

function generateEachTemplate(
  node: any,
  ir: DurableComponentIR,
  scopeId?: string,
  indent: string
): string {
  const expression = resolveTemplateExpression(node.expression, ir);
  const iterator = node.indexName
    ? `(${node.itemName}, ${node.indexName})`
    : node.itemName;

  const childrenStr = node.children
    .map((child: any) => generateTemplate(child, ir, scopeId, indent + '  '))
    .join('\n');

  return `${indent}<template v-for="${iterator} in ${expression}">\n${childrenStr}\n${indent}</template>`;
}

function generateStyle(css: string, scopeId?: string): string {
  if (!css.trim()) {
    return '';
  }

  const scoped = scopeId ? ' scoped' : '';
  return `<style${scoped}>\n${css}\n</style>`;
}

function resolveIRExpression(expr: string, ir: DurableComponentIR): string {
  let resolved = expr;
  resolved = resolved.replace(/state\./g, '');
  resolved = resolved.replace(/derived\./g, '');
  resolved = resolved.replace(/props\./g, 'props.');
  return resolved;
}

function resolveTemplateExpression(expr: string, ir: DurableComponentIR): string {
  let resolved = expr;

  // In Vue templates, reactive refs need .value
  for (const state of ir.state) {
    const regex = new RegExp(`\\bstate\\.${state.name}\\b`, 'g');
    resolved = resolved.replace(regex, `${state.name}.value`);
  }

  for (const derived of ir.derived) {
    const regex = new RegExp(`\\bderived\\.${derived.name}\\b`, 'g');
    resolved = resolved.replace(regex, `${derived.name}.value`);
  }

  resolved = resolved.replace(/props\./g, 'props.');

  return resolved;
}

function transformFunctionBody(body: string, ir: DurableComponentIR): string {
  let transformed = body;

  // In Vue, state updates need .value
  for (const state of ir.state) {
    // Handle increment/decrement
    transformed = transformed.replace(
      new RegExp(`\\b${state.name}\\+\\+`, 'g'),
      `${state.name}.value++`
    );
    transformed = transformed.replace(
      new RegExp(`\\+\\+${state.name}\\b`, 'g'),
      `++${state.name}.value`
    );
    transformed = transformed.replace(
      new RegExp(`\\b${state.name}--`, 'g'),
      `${state.name}.value--`
    );
    transformed = transformed.replace(
      new RegExp(`--${state.name}\\b`, 'g'),
      `--${state.name}.value`
    );

    // Handle assignment
    transformed = transformed.replace(
      new RegExp(`\\b${state.name}\\s*=`, 'g'),
      `${state.name}.value =`
    );
  }

  return transformed;
}
