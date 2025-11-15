import { defineConfig, presetUno } from 'unocss';

export default defineConfig({
  presets: [
    presetUno(),
  ],
  theme: {
    fontFamily: {
      display: '"Comic Sans MS", "Brush Script MT", cursive',
      sans: '-apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif',
    },
    colors: {
      dessert: {
        pink: '#FFB6C1',
        cream: '#FFF8DC',
        chocolate: '#8B4513',
        mint: '#98FF98',
        caramel: '#C68E17',
        berry: '#DC143C',
      },
    },
  },
});
