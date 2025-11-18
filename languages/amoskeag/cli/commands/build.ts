/**
 * Build command - Builds entire component library based on config
 */

import { readdirSync, statSync, mkdirSync, existsSync } from 'fs';
import { resolve, join, relative } from 'path';
import { compileCommand } from './compile';
import type { TargetFramework, StyleMode } from '../../src/types/options';

export interface BuildConfig {
  input: string;
  output: string;
  targets: TargetFramework[];
  style?: StyleMode;
}

export async function buildCommand(configPath?: string): Promise<void> {
  try {
    // Load config
    const config = loadConfig(configPath);

    console.log('Building component library...');
    console.log(`Input: ${config.input}`);
    console.log(`Output: ${config.output}`);
    console.log(`Targets: ${config.targets.join(', ')}`);
    console.log('');

    // Find all .dce files
    const dceFiles = findDCEFiles(config.input);

    console.log(`Found ${dceFiles.length} component(s)`);
    console.log('');

    // Compile for each target
    for (const target of config.targets) {
      console.log(`Building for ${target}...`);

      const targetDir = join(config.output, target);
      if (!existsSync(targetDir)) {
        mkdirSync(targetDir, { recursive: true });
      }

      for (const inputFile of dceFiles) {
        const relativePath = relative(config.input, inputFile);
        const outputFile = join(targetDir, relativePath).replace(/\.dce$/, getExtension(target));

        // Ensure output directory exists
        const outputDir = join(targetDir, relative(config.input, join(inputFile, '..')));
        if (!existsSync(outputDir)) {
          mkdirSync(outputDir, { recursive: true });
        }

        await compileCommand(inputFile, {
          target,
          style: config.style,
          output: outputFile,
        });
      }

      console.log('');
    }

    console.log('Build complete!');
  } catch (error) {
    console.error('Build failed:', error instanceof Error ? error.message : error);
    process.exit(1);
  }
}

function loadConfig(configPath?: string): BuildConfig {
  const configFile = configPath || resolve(process.cwd(), 'durable.config.js');

  if (!existsSync(configFile)) {
    throw new Error(`Config file not found: ${configFile}`);
  }

  try {
    const config = require(configFile);
    return {
      input: resolve(config.input || './src'),
      output: resolve(config.output || './dist'),
      targets: config.targets || ['react'],
      style: config.style || 'scoped',
    };
  } catch (error) {
    throw new Error(`Failed to load config: ${error instanceof Error ? error.message : error}`);
  }
}

function findDCEFiles(dir: string): string[] {
  const files: string[] = [];

  function walk(currentDir: string) {
    const entries = readdirSync(currentDir);

    for (const entry of entries) {
      const fullPath = join(currentDir, entry);
      const stat = statSync(fullPath);

      if (stat.isDirectory()) {
        walk(fullPath);
      } else if (entry.endsWith('.dce')) {
        files.push(fullPath);
      }
    }
  }

  walk(dir);
  return files;
}

function getExtension(target: TargetFramework): string {
  const extensions: Record<TargetFramework, string> = {
    react: '.jsx',
    vue: '.vue',
    solid: '.jsx',
    svelte: '.svelte',
    wc: '.js',
  };
  return extensions[target];
}
