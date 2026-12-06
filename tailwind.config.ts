import type { Config } from 'tailwindcss';
const config: Config = { content: ['./app/**/*.{js,ts,jsx,tsx,mdx}','./components/**/*.{js,ts,jsx,tsx,mdx}'], theme: { extend: { colors: { ink:'#17141f', panel:'#211e2a', violet:'#8d6ce5' } } }, plugins: [require('@tailwindcss/forms')] };
export default config;
