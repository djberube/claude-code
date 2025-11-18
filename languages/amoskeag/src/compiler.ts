/**
 * Core Compiler API - The main entry point
 */

import { parse } from './parser';
import { transform } from './transformer';
import { generateReact } from './generators/react';
import { generateVue } from './generators/vue';
import { generateSolid } from './generators/solid';
import { generateSvelte } from './generators/svelte';
import { generateWebComponent } from './generators/webcomponent';
import { generateScopedStyles } from './styles/scoped';
import { generateInlineStyles } from './styles/inline';
import { generateUnoCSS } from './styles/unocss';
import type { CompileOptions, CompileResult } from './types/options';
import type { DurableComponentIR } from './types/ir';

export async function compile(
  source: string,
  options: CompileOptions
): Promise<CompileResult> {
  // Phase 1: Parse
  const ast = parse(source, { filename: options.filename });

  // Phase 2: Transform to IR
  const ir = transform(ast, options.filename);

  // Phase 3: Generate code based on target
  const styleMode = options.style || 'scoped';

  let jsCode: string;
  let cssCode: string | null = null;
  let scopeId: string | undefined;

  // Handle styling
  if (styleMode === 'scoped' && ir.styles) {
    const scopedResult = generateScopedStyles(ir.styles, options.filename);
    cssCode = scopedResult.css;
    scopeId = scopedResult.scopeId;
  } else if (styleMode === 'unocss') {
    // For UnoCSS, we need the template content
    const templateContent = source.match(
      /<template[^>]*>([\s\S]*?)<\/template>/
    )?.[1] || '';
    const unoResult = await generateUnoCSS(
      templateContent,
      options.unocssConfig
    );
    cssCode = unoResult.css;
  }
  // inline mode is handled by the generator itself

  // Generate code for the target framework
  switch (options.target) {
    case 'react':
      jsCode = generateReact(ir, scopeId);
      break;

    case 'vue':
      jsCode = generateVue(ir, scopeId);
      break;

    case 'solid':
      jsCode = generateSolid(ir, scopeId);
      break;

    case 'svelte':
      jsCode = generateSvelte(ir, scopeId);
      break;

    case 'wc':
      const tagName = options.customElementTagName || `${ir.name.toLowerCase()}-component`;
      jsCode = generateWebComponent(ir, tagName, scopeId);
      break;

    default:
      throw new Error(`Unknown target: ${options.target}`);
  }

  return {
    js: {
      code: jsCode,
      map: options.sourcemap ? generateSourceMap(source, jsCode) : undefined,
    },
    css: cssCode
      ? {
          code: cssCode,
          map: options.sourcemap
            ? generateSourceMap(source, cssCode)
            : undefined,
        }
      : null,
  };
}

function generateSourceMap(source: string, generated: string): any {
  // Simplified source map generation
  // In production, would use magic-string or source-map library
  return {
    version: 3,
    sources: ['source.dce'],
    sourcesContent: [source],
    names: [],
    mappings: '',
  };
}

// Export the IR for advanced use cases
export function compileToIR(source: string, filename?: string): DurableComponentIR {
  const ast = parse(source, { filename });
  return transform(ast, filename);
}

// Re-export types and utilities
export { parse } from './parser';
export { transform } from './transformer';
export * from './types/ir';
export * from './types/ast';
export * from './types/options';
