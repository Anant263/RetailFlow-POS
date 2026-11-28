/** @type {import('tailwindcss').Config} */
export default {
  darkMode: 'class',
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      colors: {
        appbg: 'var(--bg-app)',
        card: 'var(--bg-card)',
        sidebar: 'var(--bg-sidebar)',
        primary: 'var(--color-primary)',
        'primary-hover': 'var(--color-primary-hover)',
        'primary-contrast': 'var(--color-primary-contrast)',
        maintext: 'var(--text-main)',
        mutedtext: 'var(--text-muted)',
        borderc: 'var(--border-color)',
        subtle: 'var(--bg-subtle)',
      },
      fontFamily: {
        sans: ['Inter', 'system-ui', '-apple-system', 'sans-serif'],
        mono: ['JetBrains Mono', 'ui-monospace', 'SFMono-Regular', 'monospace'],
      },
    },
  },
  plugins: [],
};
