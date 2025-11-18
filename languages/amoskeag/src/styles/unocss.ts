/**
 * UnoCSS Style Generator - Integrates with UnoCSS engine
 * Generates atomic CSS on-demand
 */

export interface UnoResult {
  css: string;
}

export async function generateUnoCSS(
  templateContent: string,
  config?: any
): Promise<UnoResult> {
  try {
    // Try to import UnoCSS (optional dependency)
    const { createGenerator } = await import('unocss');

    // Create generator with config
    const uno = createGenerator(config || {});

    // Generate CSS for the template
    const result = await uno.generate(templateContent);

    return {
      css: result.css,
    };
  } catch (error) {
    // UnoCSS not installed, return empty
    console.warn(
      'UnoCSS is not installed. Install it with: npm install unocss'
    );
    return {
      css: '',
    };
  }
}
