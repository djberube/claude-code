/**
 * Durable Component AST (D-AST)
 * This is the initial parsed representation before transformation to IR.
 */

import type { Node as AcornNode } from 'acorn';

export interface DurableAST {
  script: ScriptAST | null;
  template: TemplateAST | null;
  style: StyleAST | null;
}

export interface ScriptAST {
  /** Acorn AST for the script block */
  ast: AcornNode;

  /** Raw script content */
  content: string;

  /** Extracted runes and declarations */
  declarations: {
    props: PropDeclaration[];
    state: StateDeclaration[];
    derived: DerivedDeclaration[];
    effects: EffectDeclaration[];
    functions: FunctionDeclaration[];
  };
}

export interface PropDeclaration {
  name: string;
  defaultValue?: string;
  type?: string;
}

export interface StateDeclaration {
  name: string;
  initialValue: string;
}

export interface DerivedDeclaration {
  name: string;
  expression: string;
}

export interface EffectDeclaration {
  expression: string;
}

export interface FunctionDeclaration {
  name: string;
  params: string[];
  body: string;
}

export interface TemplateAST {
  /** Root template nodes */
  nodes: TemplateASTNode[];

  /** Raw template content */
  content: string;
}

export type TemplateASTNode =
  | TemplateElement
  | TemplateText
  | TemplateExpression
  | TemplateIf
  | TemplateEach;

export interface TemplateElement {
  type: 'element';
  name: string;
  attributes: TemplateAttribute[];
  children: TemplateASTNode[];
  start: number;
  end: number;
}

export interface TemplateAttribute {
  name: string;
  value: string | null;
  type: 'attribute' | 'event' | 'binding';
  start: number;
  end: number;
}

export interface TemplateText {
  type: 'text';
  value: string;
  start: number;
  end: number;
}

export interface TemplateExpression {
  type: 'expression';
  expression: string;
  start: number;
  end: number;
}

export interface TemplateIf {
  type: 'if';
  condition: string;
  then: TemplateASTNode[];
  elseif?: Array<{ condition: string; then: TemplateASTNode[] }>;
  else?: TemplateASTNode[];
  start: number;
  end: number;
}

export interface TemplateEach {
  type: 'each';
  expression: string;
  itemName: string;
  indexName?: string;
  children: TemplateASTNode[];
  start: number;
  end: number;
}

export interface StyleAST {
  /** CSS AST (from css-tree) */
  ast: any;

  /** Raw CSS content */
  content: string;
}
