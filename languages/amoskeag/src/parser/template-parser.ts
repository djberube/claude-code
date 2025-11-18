/**
 * Template Parser - Parses the <template> block
 */

import type { TemplateAST, TemplateASTNode } from '../types/ast';

export function parseTemplate(content: string): TemplateAST {
  const nodes = parseNodes(content, 0);

  return {
    nodes: nodes.nodes,
    content,
  };
}

interface ParseResult {
  nodes: TemplateASTNode[];
  index: number;
}

function parseNodes(
  content: string,
  startIndex: number,
  stopAt?: string
): ParseResult {
  const nodes: TemplateASTNode[] = [];
  let i = startIndex;

  while (i < content.length) {
    // Skip whitespace between tags
    while (i < content.length && /\s/.test(content[i])) {
      i++;
    }

    if (i >= content.length) break;

    // Check for stop condition
    if (stopAt && content.substring(i).startsWith(stopAt)) {
      break;
    }

    // Check for control flow blocks
    if (content.substring(i).startsWith('{#if ')) {
      const result = parseIf(content, i);
      nodes.push(result.node);
      i = result.index;
    } else if (content.substring(i).startsWith('{#each ')) {
      const result = parseEach(content, i);
      nodes.push(result.node);
      i = result.index;
    }
    // Check for expression
    else if (content[i] === '{' && content[i + 1] !== '#' && content[i + 1] !== '/') {
      const result = parseExpression(content, i);
      nodes.push(result.node);
      i = result.index;
    }
    // Check for element
    else if (content[i] === '<' && content[i + 1] !== '/') {
      const result = parseElement(content, i);
      nodes.push(result.node);
      i = result.index;
    }
    // Check for closing tag
    else if (content[i] === '<' && content[i + 1] === '/') {
      break;
    }
    // Text node
    else {
      const result = parseText(content, i);
      if (result.node.value.trim()) {
        nodes.push(result.node);
      }
      i = result.index;
    }
  }

  return { nodes, index: i };
}

function parseElement(content: string, startIndex: number) {
  const start = startIndex;
  let i = startIndex + 1;

  // Parse tag name
  let tagName = '';
  while (i < content.length && /[a-zA-Z0-9\-]/.test(content[i])) {
    tagName += content[i++];
  }

  // Parse attributes
  const attributes: any[] = [];
  while (i < content.length && content[i] !== '>' && content[i] !== '/') {
    while (i < content.length && /\s/.test(content[i])) i++;
    if (content[i] === '>' || content[i] === '/') break;

    const attrResult = parseAttribute(content, i);
    attributes.push(attrResult.attribute);
    i = attrResult.index;
  }

  // Check for self-closing
  const isSelfClosing = content[i] === '/';
  if (isSelfClosing) i++;
  i++; // Skip '>'

  // Parse children (if not self-closing)
  let children: TemplateASTNode[] = [];
  if (!isSelfClosing && !isVoidElement(tagName)) {
    const childResult = parseNodes(content, i, `</${tagName}`);
    children = childResult.nodes;
    i = childResult.index;

    // Skip closing tag
    while (i < content.length && content[i] !== '>') i++;
    i++;
  }

  return {
    node: {
      type: 'element' as const,
      name: tagName,
      attributes,
      children,
      start,
      end: i,
    },
    index: i,
  };
}

function parseAttribute(content: string, startIndex: number) {
  let i = startIndex;
  const attrStart = i;

  // Parse attribute name
  let attrName = '';
  while (i < content.length && /[a-zA-Z0-9:\-]/.test(content[i])) {
    attrName += content[i++];
  }

  // Skip whitespace
  while (i < content.length && /\s/.test(content[i])) i++;

  // Check for value
  let attrValue: string | null = null;
  let attrType: 'attribute' | 'event' | 'binding' = 'attribute';

  if (content[i] === '=') {
    i++; // Skip '='
    while (i < content.length && /\s/.test(content[i])) i++;

    if (content[i] === '{') {
      // Expression value
      i++; // Skip '{'
      attrValue = '';
      while (i < content.length && content[i] !== '}') {
        attrValue += content[i++];
      }
      i++; // Skip '}'
    } else if (content[i] === '"' || content[i] === "'") {
      // String value
      const quote = content[i++];
      attrValue = '';
      while (i < content.length && content[i] !== quote) {
        attrValue += content[i++];
      }
      i++; // Skip closing quote
    }
  }

  // Determine attribute type
  if (attrName.startsWith('on:')) {
    attrType = 'event';
  } else if (attrName.startsWith('bind:')) {
    attrType = 'binding';
  }

  return {
    attribute: {
      name: attrName,
      value: attrValue,
      type: attrType,
      start: attrStart,
      end: i,
    },
    index: i,
  };
}

function parseText(content: string, startIndex: number) {
  const start = startIndex;
  let i = startIndex;
  let text = '';

  while (
    i < content.length &&
    content[i] !== '<' &&
    content[i] !== '{'
  ) {
    text += content[i++];
  }

  return {
    node: {
      type: 'text' as const,
      value: text,
      start,
      end: i,
    },
    index: i,
  };
}

function parseExpression(content: string, startIndex: number) {
  const start = startIndex;
  let i = startIndex + 1; // Skip '{'
  let expression = '';

  while (i < content.length && content[i] !== '}') {
    expression += content[i++];
  }
  i++; // Skip '}'

  return {
    node: {
      type: 'expression' as const,
      expression: expression.trim(),
      start,
      end: i,
    },
    index: i,
  };
}

function parseIf(content: string, startIndex: number) {
  const start = startIndex;
  let i = startIndex + 4; // Skip '{#if '

  // Parse condition
  let condition = '';
  while (i < content.length && content[i] !== '}') {
    condition += content[i++];
  }
  i++; // Skip '}'

  // Parse then block
  const thenResult = parseNodes(content, i, '{:else');
  const thenNodes = thenResult.nodes;
  i = thenResult.index;

  // Parse else/elseif
  let elseifBlocks: Array<{ condition: string; then: TemplateASTNode[] }> = [];
  let elseNodes: TemplateASTNode[] | undefined;

  while (content.substring(i).startsWith('{:else if ')) {
    i += 10; // Skip '{:else if '
    let elseifCondition = '';
    while (i < content.length && content[i] !== '}') {
      elseifCondition += content[i++];
    }
    i++; // Skip '}'

    const elseifResult = parseNodes(content, i, '{:else');
    elseifBlocks.push({
      condition: elseifCondition.trim(),
      then: elseifResult.nodes,
    });
    i = elseifResult.index;
  }

  if (content.substring(i).startsWith('{:else}')) {
    i += 7; // Skip '{:else}'
    const elseResult = parseNodes(content, i, '{/if}');
    elseNodes = elseResult.nodes;
    i = elseResult.index;
  }

  // Skip {/if}
  while (i < content.length && content[i] !== '}') i++;
  i++; // Skip '}'

  return {
    node: {
      type: 'if' as const,
      condition: condition.trim(),
      then: thenNodes,
      elseif: elseifBlocks.length > 0 ? elseifBlocks : undefined,
      else: elseNodes,
      start,
      end: i,
    },
    index: i,
  };
}

function parseEach(content: string, startIndex: number) {
  const start = startIndex;
  let i = startIndex + 7; // Skip '{#each '

  // Parse expression (e.g., "items as item" or "items as item, index")
  let eachExpr = '';
  while (i < content.length && content[i] !== '}') {
    eachExpr += content[i++];
  }
  i++; // Skip '}'

  const parts = eachExpr.split(' as ');
  const expression = parts[0].trim();
  const itemParts = parts[1].split(',').map((p) => p.trim());
  const itemName = itemParts[0];
  const indexName = itemParts[1];

  // Parse children
  const childResult = parseNodes(content, i, '{/each}');
  const children = childResult.nodes;
  i = childResult.index;

  // Skip {/each}
  while (i < content.length && content[i] !== '}') i++;
  i++; // Skip '}'

  return {
    node: {
      type: 'each' as const,
      expression,
      itemName,
      indexName,
      children,
      start,
      end: i,
    },
    index: i,
  };
}

function isVoidElement(tagName: string): boolean {
  const voidElements = [
    'area',
    'base',
    'br',
    'col',
    'embed',
    'hr',
    'img',
    'input',
    'link',
    'meta',
    'param',
    'source',
    'track',
    'wbr',
  ];
  return voidElements.includes(tagName.toLowerCase());
}
