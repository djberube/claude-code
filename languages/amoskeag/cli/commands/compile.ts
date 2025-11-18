/**
 * Compile command - Compiles a single .dce file
 */

import { readFileSync, writeFileSync } from 'fs';
import { resolve, dirname, basename } from 'path';
import { compile } from '../../src/compiler';
import type { TargetFramework, StyleMode } from '../../src/types/options';

export interface CompileCommandOptions {
  target: TargetFramework;
  style?: StyleMode;
  output?: string;
  customElementTagName?: string;
}

export async function compileCommand(
  inputFile: string,
  options: CompileCommandOptions
): Promise<void> {
  try {
    // Read input file
    const source = readFileSync(inputFile, 'utf-8');
    const filename = resolve(inputFile);

    console.log(`Compiling ${basename(inputFile)} to ${options.target}...`);

    // Compile
    const result = await compile(source, {
      filename,
      target: options.target,
      style: options.style || 'scoped',
      customElementTagName: options.customElementTagName,
      sourcemap: true,
    });

    // Determine output file
    const outputFile = options.output || getDefaultOutputPath(inputFile, options.target);
    const outputDir = dirname(outputFile);

    // Write JS output
    writeFileSync(outputFile, result.js.code, 'utf-8');
    console.log(`✓ Generated ${outputFile}`);

    // Write CSS output if present
    if (result.css) {
      const cssOutputFile = outputFile.replace(/\.(jsx?|tsx?|vue|svelte)$/, '.css');
      writeFileSync(cssOutputFile, result.css.code, 'utf-8');
      console.log(`✓ Generated ${cssOutputFile}`);
    }

    console.log('Compilation successful!');
  } catch (error) {
    console.error('Compilation failed:', error instanceof Error ? error.message : error);
    process.exit(1);
  }
}

function getDefaultOutputPath(inputFile: string, target: TargetFramework): string {
  const dir = dirname(inputFile);
  const name = basename(inputFile, '.dce');

  const extensions: Record<TargetFramework, string> = {
    react: '.jsx',
    vue: '.vue',
    solid: '.jsx',
    svelte: '.svelte',
    wc: '.js',
  };

  return resolve(dir, `${name}${extensions[target]}`);
}
