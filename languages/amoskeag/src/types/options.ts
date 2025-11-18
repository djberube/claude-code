/**
 * Compiler options and configuration types
 */

export type TargetFramework = 'react' | 'vue' | 'solid' | 'svelte' | 'wc';
export type StyleMode = 'scoped' | 'inline' | 'unocss';

export interface CompileOptions {
  /** Input filename (for source maps and naming) */
  filename: string;

  /** Target framework */
  target: TargetFramework;

  /** Styling mode */
  style?: StyleMode;

  /** Custom element tag name (only for 'wc' target) */
  customElementTagName?: string;

  /** Generate source maps */
  sourcemap?: boolean;

  /** UnoCSS configuration (only for 'unocss' style mode) */
  unocssConfig?: any;
}

export interface ParseOptions {
  /** Input filename */
  filename?: string;
}

export interface CompileResult {
  /** Generated JavaScript code */
  js: {
    code: string;
    map?: SourceMap;
  };

  /** Generated CSS code (null if inlined) */
  css: {
    code: string;
    map?: SourceMap;
  } | null;
}

export interface SourceMap {
  version: number;
  sources: string[];
  sourcesContent: string[];
  names: string[];
  mappings: string;
}
