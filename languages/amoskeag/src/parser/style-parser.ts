/**
 * Style Parser - Parses the <style> block
 */

import type { StyleAST } from '../types/ast';

export function parseStyle(content: string): StyleAST {
  // For now, we'll use a simple approach and parse CSS later during generation
  // In a production system, we would use css-tree here
  return {
    ast: null, // Would use css-tree in production
    content,
  };
}
