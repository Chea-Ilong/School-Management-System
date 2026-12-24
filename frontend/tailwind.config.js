/** @type {import('tailwindcss').Config} */

// Colours live as RGB channels in src/styles.css, so every utility follows the theme.
const token = (name) => `rgb(var(--c-${name}) / <alpha-value>)`;

module.exports = {
  content: ['./src/**/*.{html,ts}'],
  theme: {
    extend: {
      colors: {
        ink: token('ink'),
        soft: token('soft'),
        mute: token('mute'),
        page: token('page'),
        card: token('card'),
        raised: token('raised'),
        line: token('line'),
        accent: token('accent'),
        link: token('link'),
        ok: token('ok'),
        warn: token('warn'),
        danger: token('danger')
      },
      borderColor: { DEFAULT: 'rgb(var(--c-line))' }
    }
  },
  plugins: []
};
