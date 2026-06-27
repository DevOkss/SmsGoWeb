/** @type {import('tailwindcss').Config} */
export default {
    content: ['./index.html', './src/**/*.{vue,js,ts,jsx,tsx}'],
    theme: {
        extend: {},
    },
    plugins: [require('daisyui')],
    daisyui: {
        themes: [
            {
                smsgo: {
                    // backgrounds
                    'base-100': '#0b0f0c',
                    'base-200': '#0f1512',
                    'base-300': '#111a16',
                    'base-content': '#e7f7ee',
                    // primary accent: green → emerald/teal feel
                    primary: '#10b981',
                    'primary-focus': '#34d399',
                    'primary-content': '#052015',
                    secondary: '#14b8a6',
                    'secondary-focus': '#2dd4bf',
                    'secondary-content': '#052016',
                    // neutral-ish surfaces
                    'neutral': '#0b0f0c',
                    'neutral-focus': '#0f1512',
                    'neutral-content': '#e7f7ee',
                    // borders
                    'border-color': 'rgba(52, 211, 153, 0.18)',
                },
            },
        ],
    },
};

