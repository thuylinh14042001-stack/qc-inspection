import fs from 'node:fs';
const read = x=>fs.readFileSync(x,'utf8');
const page=read('src/page.html').replace('/* STYLE */',()=>read('src/style.css')).replace('/* APP */',()=>read('src/checks.js')+'\n'+read('src/app.js')+'\nconst REPORT_TEMPLATE='+read('src/report-template.json')+';\n'+read('src/report.js'));
fs.writeFileSync('dist/server/index.js','const PAGE='+JSON.stringify(page)+';\nconst CATALOG='+read('src/catalog.json')+';\nconst IMAGES='+read('src/images.json')+';\nconst ORIGINALS='+read('src/originals.json')+';\n'+read('src/checks.js')+'\n'+read('worker/index.js'));
