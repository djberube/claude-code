/**
 * Durable Component JSON Intermediate Representation (IR)
 * This is the canonical, framework-agnostic representation of a component.
 */

export interface DurableComponentIR {
  /** IR Schema version */
  '@version': string;

  /** Component name */
  name: string;

  /** Component props/properties */
  props: PropDefinition[];

  /** Reactive state variables */
  state: StateDefinition[];

  /** Derived/computed values */
  derived: DerivedDefinition[];

  /** Side effects */
  effects: EffectDefinition[];

  /** Functions/event handlers */
  functions: FunctionDefinition[];

  /** Template/markup structure */
  template: TemplateNode;

  /** Component styles (CSS string) */
  styles: string;
}

export interface PropDefinition {
  name: string;
  type?: string;
  defaultValue?: string;
}

export interface StateDefinition {
  name: string;
  initialValue: string;
}

export interface DerivedDefinition {
  name: string;
  expression: string;
  dependencies: string[];
}

export interface EffectDefinition {
  expression: string;
  dependencies: string[];
}

export interface FunctionDefinition {
  name: string;
  params?: string[];
  body: string;
}

export type TemplateNode =
  | ElementNode
  | TextNode
  | ExpressionNode
  | IfNode
  | EachNode;

export interface BaseNode {
  type: string;
}

export interface ElementNode extends BaseNode {
  type: 'element';
  name: string;
  attributes?: AttributeBinding[];
  bindings?: Record<string, string>;
  children: TemplateNode[];
}

export interface TextNode extends BaseNode {
  type: 'text';
  value: string;
}

export interface ExpressionNode extends BaseNode {
  type: 'expression';
  expression: string;
}

export interface IfNode extends BaseNode {
  type: 'if';
  condition: string;
  then: TemplateNode[];
  elseif?: Array<{ condition: string; then: TemplateNode[] }>;
  else?: TemplateNode[];
}

export interface EachNode extends BaseNode {
  type: 'each';
  expression: string;
  itemName: string;
  indexName?: string;
  children: TemplateNode[];
}

export interface AttributeBinding {
  name: string;
  value: string;
  isEventHandler?: boolean;
  isTwoWayBinding?: boolean;
}
