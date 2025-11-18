/**
 * Example Durable Component Compiler configuration
 */

module.exports = {
  // Input directory containing .dce files
  input: './examples',

  // Output directory for compiled components
  output: './dist',

  // Target frameworks to compile to
  targets: ['react', 'vue', 'solid', 'svelte', 'wc'],

  // Styling mode: 'scoped', 'inline', or 'unocss'
  style: 'scoped',
};
