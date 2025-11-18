# Amoskeag: A Durable Component Compiler

A revolutionary compiler that enables you to write components once and compile them to any modern framework. Built on the [Durable Programming](https://durableprogramming.com/) principles, Amoskeag eliminates framework lock-in and future-proofs your component libraries.

## Philosophy

Modern web development suffers from **framework-driven technical debt**. Component libraries become tightly coupled to a single framework, creating costly migration burdens when frameworks evolve or fall out of favor.

Amoskeag solves this by:

1. **Technical Flexibility**: Write components in a framework-agnostic DSL, compile to any target
2. **Clarity over Cleverness**: Explicit Svelte 5-inspired "Runes" provide a clear reactive contract
3. **Pragmatic Approach**: Focus on a common subset of features that work everywhere
4. **Business-Centric**: Choose between native framework components (performance) or Web Components (standards)

## Features

- 🎯 **Multi-Target Support**: Compile to React, Vue 3, SolidJS, Svelte 5, and Web Components
- 🔄 **Explicit Reactivity**: Based on Svelte 5 Runes (`$state`, `$props`, `$derived`, `$effect`)
- 🎨 **Flexible Styling**: Scoped CSS (default), inline styles, or UnoCSS integration
- 📦 **Clean Architecture**: Three-phase compiler (Parse → Transform → Generate)
- 🔌 **Extensible**: Add new framework targets without modifying core compiler
- 📖 **Well-Typed**: Full TypeScript support with comprehensive type definitions

## Installation

```bash
npm install @durable/compiler
```

## Quick Start

### 1. Create a Component (`.dce` file)

```html
<!-- Counter.dce -->
<script>
  let { initialCount = 0 } = $props();
  let count = $state(initialCount);
  let doubled = $derived(count * 2);

  function increment() {
    count++;
  }

  $effect(() => {
    console.log('Count changed to:', count);
  });
</script>

<template>
  <div class="counter">
    <button on:click={increment}>
      Count: {count}
    </button>
    <p>Doubled: {doubled}</p>
  </div>
</template>

<style>
  .counter {
    padding: 1rem;
    border-radius: 4px;
  }
</style>
```

### 2. Compile to Your Target Framework

#### CLI

```bash
# Compile to React
dcc compile Counter.dce --target react --output ./dist/Counter.jsx

# Compile to Vue
dcc compile Counter.dce --target vue --output ./dist/Counter.vue

# Compile to Solid
dcc compile Counter.dce --target solid --output ./dist/Counter.jsx

# Compile to Web Component
dcc compile Counter.dce --target wc --custom-element-tag-name counter-component
```

#### Programmatic API

```typescript
import { compile } from '@durable/compiler';
import { readFileSync } from 'fs';

const source = readFileSync('./Counter.dce', 'utf-8');

const result = await compile(source, {
  filename: 'Counter.dce',
  target: 'react',
  style: 'scoped'
});

console.log(result.js.code); // Generated React component
console.log(result.css.code); // Generated scoped CSS
```

## DSL Syntax

### Reactivity Primitives (Runes)

```javascript
// Props (component inputs)
let { name = 'World', count = 0 } = $props();

// Reactive state
let counter = $state(0);

// Derived/computed values
let doubled = $derived(counter * 2);

// Side effects
$effect(() => {
  console.log('Counter changed:', counter);
});

// Regular functions
function increment() {
  counter++;
}
```

### Template Syntax

```html
<!-- Expressions -->
<p>Hello {name}!</p>

<!-- Conditional rendering -->
{#if count > 0}
  <p>Count is positive</p>
{:else if count < 0}
  <p>Count is negative</p>
{:else}
  <p>Count is zero</p>
{/if}

<!-- List rendering -->
{#each items as item, index}
  <li>{index}: {item.name}</li>
{/each}

<!-- Event handlers -->
<button on:click={increment}>Click me</button>

<!-- Two-way binding -->
<input bind:value={name} />

<!-- Attribute binding -->
<div class={isActive ? 'active' : ''}>Content</div>
```

## Compilation Targets

### React

Generates functional components with Hooks:

- `$state` → `useState`
- `$derived` → `useMemo`
- `$effect` → `useEffect`
- Templates → JSX

### Vue 3

Generates SFC with `<script setup>`:

- `$state` → `ref`
- `$derived` → `computed`
- `$effect` → `watchEffect`
- Templates → Vue template syntax

### SolidJS

Generates functional components with Signals:

- `$state` → `createSignal`
- `$derived` → `createMemo`
- `$effect` → `createEffect`
- Templates → Solid JSX

### Svelte 5

Generates native Svelte 5 components:

- Direct 1:1 mapping (this is a "pretty-printer")
- Useful for "ejecting" from Durable Components

### Web Components

Generates standards-based Custom Elements:

- Class extending `HTMLElement`
- Shadow DOM for encapsulation
- `observedAttributes` for props
- Vanilla JS implementation

## Styling Modes

### Scoped (Default)

```bash
dcc compile Component.dce --style scoped
```

Generates unique scope IDs and transforms CSS:

```css
/* Input */
.button { color: red; }

/* Output */
.button[data-dce-f3f3eg9] { color: red; }
```

All elements get the scope attribute automatically.

### Inline

```bash
dcc compile Component.dce --style inline
```

Converts CSS to inline styles (useful for email templates).

### UnoCSS

```bash
dcc compile Component.dce --style unocss
```

Integrates with UnoCSS for atomic CSS generation.

## Build System Integration

### Configuration File

Create `durable.config.js`:

```javascript
module.exports = {
  input: './src/components',
  output: './dist',
  targets: ['react', 'vue', 'solid'],
  style: 'scoped'
};
```

### Build Command

```bash
dcc build --config ./durable.config.js
```

This generates a parallel directory structure for each target:

```
dist/
├── react/
│   ├── Counter.jsx
│   └── Counter.css
├── vue/
│   └── Counter.vue
└── solid/
    ├── Counter.jsx
    └── Counter.css
```

## Architecture

The compiler follows a **three-phase architecture**:

### Phase 1: Frontend (Parser)

Parses `.dce` files into a Durable AST (D-AST):

- `<script>` → JavaScript AST (via Acorn) with Rune extraction
- `<template>` → HTML-like AST
- `<style>` → CSS AST

### Phase 2: Mid-end (Transformer)

Transforms D-AST into framework-agnostic JSON IR:

- Analyzes dependencies for derived values and effects
- Resolves references between state, derived, and functions
- Creates a canonical, portable representation

### Phase 3: Backend (Generator)

Generates target-specific code from JSON IR:

- Pluggable generator system
- Each framework has its own generator module
- Adding new targets requires only a new generator

## JSON Intermediate Representation

The JSON IR is the "durable" core. Example:

```json
{
  "@version": "1.0.0",
  "name": "Counter",
  "props": [
    { "name": "initialCount", "defaultValue": "0" }
  ],
  "state": [
    { "name": "count", "initialValue": "props.initialCount" }
  ],
  "derived": [
    {
      "name": "doubled",
      "expression": "state.count * 2",
      "dependencies": ["count"]
    }
  ],
  "functions": [
    { "name": "increment", "body": "state.count++;" }
  ],
  "template": { ... }
}
```

## API Reference

### `compile(source, options)`

Main compiler function.

```typescript
function compile(
  source: string,
  options: CompileOptions
): Promise<CompileResult>

interface CompileOptions {
  filename: string;
  target: 'react' | 'vue' | 'solid' | 'svelte' | 'wc';
  style?: 'scoped' | 'inline' | 'unocss';
  customElementTagName?: string; // For 'wc' target
  sourcemap?: boolean;
}

interface CompileResult {
  js: { code: string; map?: SourceMap };
  css: { code: string; map?: SourceMap } | null;
}
```

### `parse(source, options)`

Parse `.dce` file to D-AST.

```typescript
function parse(source: string, options?: ParseOptions): DurableAST
```

### `transform(ast, filename)`

Transform D-AST to JSON IR.

```typescript
function transform(ast: DurableAST, filename?: string): DurableComponentIR
```

### `compileToIR(source, filename)`

Convenience function to compile directly to IR.

```typescript
function compileToIR(source: string, filename?: string): DurableComponentIR
```

## Examples

See the `examples/` directory for complete component examples:

- `Counter.dce` - Simple counter with state and events
- `TodoList.dce` - Todo list with filtering and list rendering

## Roadmap

- [x] Core compiler architecture
- [x] React generator
- [x] Vue 3 generator
- [x] SolidJS generator
- [x] Svelte 5 generator
- [x] Web Component generator
- [x] Scoped CSS support
- [x] CLI tool
- [ ] Source map generation
- [ ] TypeScript component support
- [ ] Component props validation
- [ ] SSR support per target
- [ ] Vite plugin
- [ ] Webpack plugin
- [ ] Visual regression testing suite

## Contributing

This project follows Durable Programming principles. Before contributing:

1. Read the [Durable Programming](https://durableprogramming.com/) philosophy
2. Ensure changes maintain framework-agnostic IR
3. Add tests for new features
4. Update documentation

## License

MIT

## Credits

Built with inspiration from:

- [Svelte](https://svelte.dev/) - For the Runes API and scoped CSS approach
- [Mitosis](https://mitosis.builder.io/) - For the multi-target compilation concept
- [Durable Programming](https://durableprogramming.com/) - For the foundational principles

---

**Amoskeag**: Named after the historic Amoskeag Manufacturing Company, once the world's largest textile manufacturer. Just as Amoskeag's mills were built to last for generations, this compiler is built for durability.
