import { defineConfig } from 'vite';

// base: './' gjør at assets lastes relativt → fungerer både lokalt og på
// GitHub Pages (under /<repo-navn>/) uten å hardkode repo-navnet.
export default defineConfig({
  base: './',
});
