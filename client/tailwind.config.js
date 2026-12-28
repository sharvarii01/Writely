import typography from '@tailwindcss/typography';
import animate from 'tailwindcss-animate';

/** @type {import('tailwindcss').Config} */
export default {
  darkMode: ['class'],
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  theme: {
    container: {
      center: true,
      padding: '1.25rem',
      screens: {
        '2xl': '1320px',
      },
    },
    extend: {
      fontFamily: {
        serif: ['Newsreader', 'Georgia', 'Cambria', 'Times New Roman', 'serif'],
        sans: ['Inter', 'system-ui', '-apple-system', 'BlinkMacSystemFont', 'sans-serif'],
        mono: ['JetBrains Mono', 'ui-monospace', 'SFMono-Regular', 'monospace'],
      },
      colors: {
        border: 'hsl(var(--border))',
        input: 'hsl(var(--input))',
        ring: 'hsl(var(--ring))',
        background: 'hsl(var(--background))',
        foreground: 'hsl(var(--foreground))',
        primary: {
          DEFAULT: 'hsl(var(--primary))',
          foreground: 'hsl(var(--primary-foreground))',
        },
        secondary: {
          DEFAULT: 'hsl(var(--secondary))',
          foreground: 'hsl(var(--secondary-foreground))',
        },
        destructive: {
          DEFAULT: 'hsl(var(--destructive))',
          foreground: 'hsl(var(--destructive-foreground))',
        },
        muted: {
          DEFAULT: 'hsl(var(--muted))',
          foreground: 'hsl(var(--muted-foreground))',
        },
        accent: {
          DEFAULT: 'hsl(var(--accent))',
          foreground: 'hsl(var(--accent-foreground))',
        },
        popover: {
          DEFAULT: 'hsl(var(--popover))',
          foreground: 'hsl(var(--popover-foreground))',
        },
        card: {
          DEFAULT: 'hsl(var(--card))',
          foreground: 'hsl(var(--card-foreground))',
        },
      },
      borderRadius: {
        lg: 'var(--radius)',
        md: 'calc(var(--radius) - 2px)',
        sm: 'calc(var(--radius) - 4px)',
      },
      typography: {
        editorial: {
          css: {
            '--tw-prose-body': '#24221F',
            '--tw-prose-headings': '#161513',
            '--tw-prose-lead': '#524E47',
            '--tw-prose-links': '#1F4E3D',
            '--tw-prose-bold': '#161513',
            '--tw-prose-counters': '#6E6960',
            '--tw-prose-bullets': '#1F4E3D',
            '--tw-prose-hr': '#E6E2DA',
            '--tw-prose-quotes': '#1E1D1A',
            '--tw-prose-quote-borders': '#1F4E3D',
            '--tw-prose-captions': '#6E6960',
            '--tw-prose-code': '#1F4E3D',
            '--tw-prose-pre-code': '#F3F2EE',
            '--tw-prose-pre-bg': '#1B1A17',
            '--tw-prose-th-borders': '#DDD8CE',
            '--tw-prose-td-borders': '#E8E4DC',
            fontFamily: 'Newsreader, Georgia, serif',
            fontSize: '1.15rem',
            lineHeight: '1.8',
            maxWidth: '68ch',
            h1: { fontFamily: 'Newsreader, Georgia, serif', fontWeight: '600', letterSpacing: '-0.02em' },
            h2: { fontFamily: 'Newsreader, Georgia, serif', fontWeight: '600', letterSpacing: '-0.015em', marginTop: '2em' },
            h3: { fontFamily: 'Newsreader, Georgia, serif', fontWeight: '600', marginTop: '1.6em' },
            a: { textDecoration: 'underline', textUnderlineOffset: '3px', fontWeight: '500' },
            blockquote: { fontStyle: 'italic', fontSize: '1.22rem', borderLeftWidth: '3px', paddingLeft: '1.25rem' },
            img: { borderRadius: '0.5rem', marginTop: '2rem', marginBottom: '2rem' },
            code: { fontFamily: 'JetBrains Mono, monospace', fontSize: '0.88em', backgroundColor: '#F2EFE9', padding: '0.15em 0.35em', borderRadius: '0.25rem', fontWeight: '500' },
            'code::before': { content: '""' },
            'code::after': { content: '""' },
            pre: { fontFamily: 'JetBrains Mono, monospace', borderRadius: '0.6rem', padding: '1.25rem' },
            'pre code': { backgroundColor: 'transparent', padding: '0', color: 'inherit' },
          },
        },
      },
    },
  },
  plugins: [typography, animate],
};
