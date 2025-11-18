#!/usr/bin/env node

/**
 * Durable Component Compiler (dcc) CLI
 */

import { Command } from 'commander';
import { compileCommand } from './commands/compile';
import { buildCommand } from './commands/build';
import { VERSION } from '../src/index';

const program = new Command();

program
  .name('dcc')
  .description('Durable Component Compiler - Compile framework-agnostic components')
  .version(VERSION);

// Compile command
program
  .command('compile <file>')
  .description('Compile a single .dce file')
  .option('-t, --target <framework>', 'Target framework (react, vue, solid, svelte, wc)', 'react')
  .option('-s, --style <mode>', 'Styling mode (scoped, inline, unocss)', 'scoped')
  .option('-o, --output <path>', 'Output file path')
  .option('-e, --custom-element-tag-name <name>', 'Custom element tag name (for wc target)')
  .action(async (file: string, options: any) => {
    await compileCommand(file, {
      target: options.target,
      style: options.style,
      output: options.output,
      customElementTagName: options.customElementTagName,
    });
  });

// Build command
program
  .command('build')
  .description('Build component library based on config file')
  .option('-c, --config <path>', 'Path to config file', './durable.config.js')
  .action(async (options: any) => {
    await buildCommand(options.config);
  });

program.parse();
