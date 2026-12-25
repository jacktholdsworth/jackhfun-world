import { defineConfig } from 'vite';
import { readFileSync } from 'node:fs';
export default defineConfig({
 root: 'sources/World2',
 publicDir: false,
 base: './',
 build: {outDir:'../../dist', emptyOutDir:true},
 plugins:[{name:'retain-upstream-license',generateBundle(){this.emitFile({type:'asset',fileName:'license.md',source:readFileSync(new URL('./license.md',import.meta.url),'utf8')})}}]
});
