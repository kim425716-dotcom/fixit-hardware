import { defineConfig } from 'vite'
import { resolve } from 'node:path'

const page = (name) => resolve(import.meta.dirname, name)

export default defineConfig({
  base: './',
  build: {
    rollupOptions: {
      input: {
        index: page('index.html'),
        stock: page('stock.html'),
        irrigation: page('irrigation.html'),
        services: page('services.html'),
        about: page('about.html'),
        contact: page('contact.html'),
      },
    },
  },
})
