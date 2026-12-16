import {cpSync,mkdirSync} from 'node:fs';
const out='projects/the-velvet-desk/dist/tools/blueprint-compare/lib/';
mkdirSync(out,{recursive:true});
for(const path of ['build/pdf.min.mjs','build/pdf.worker.min.mjs','standard_fonts','wasm','cmaps','LICENSE'])
 cpSync('node_modules/pdfjs-dist/'+path,out+path.split('/').pop(),{recursive:true});
cpSync('node_modules/pdf-lib/dist/pdf-lib.min.js',out+'pdf-lib.min.js');
cpSync('node_modules/pdf-lib/LICENSE.md',out+'pdf-lib-LICENSE.md');
