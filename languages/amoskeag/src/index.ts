/**
 * @durable/compiler - A durable component compiler
 *
 * Main exports for the library
 */

export { compile, compileToIR, parse, transform } from './compiler';
export * from './types/options';
export * from './types/ir';
export * from './types/ast';

// Version
export const VERSION = '1.0.0';
