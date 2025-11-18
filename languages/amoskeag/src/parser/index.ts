/**
 * Main Parser - Separates and parses the three blocks of a .dce file
 */

import type { DurableAST } from '../types/ast';
import type { ParseOptions } from '../types/options';
import { parseScript } from './script-parser';
import { parseTemplate } from './template-parser';
import { parseStyle } from './style-parser';

export function parse(source: string, options?: ParseOptions): DurableAST {
  const blocks = extractBlocks(source);

  return {
    script: blocks.script ? parseScript(blocks.script) : null,
    template: blocks.template ? parseTemplate(blocks.template) : null,
    style: blocks.style ? parseStyle(blocks.style) : null,
  };
}

interface ExtractedBlocks {
  script: string | null;
  template: string | null;
  style: string | null;
}

function extractBlocks(source: string): ExtractedBlocks {
  const blocks: ExtractedBlocks = {
    script: null,
    template: null,
    style: null,
  };

  // Extract <script> block
  const scriptMatch = source.match(/<script[^>]*>([\s\S]*?)<\/script>/);
  if (scriptMatch) {
    blocks.script = scriptMatch[1].trim();
  }

  // Extract <template> block
  const templateMatch = source.match(/<template[^>]*>([\s\S]*?)<\/template>/);
  if (templateMatch) {
    blocks.template = templateMatch[1].trim();
  }

  // Extract <style> block
  const styleMatch = source.match(/<style[^>]*>([\s\S]*?)<\/style>/);
  if (styleMatch) {
    blocks.style = styleMatch[1].trim();
  }

  return blocks;
}

export { parseScript } from './script-parser';
export { parseTemplate } from './template-parser';
export { parseStyle } from './style-parser';
