import fs from 'node:fs';import assert from 'node:assert/strict';
const cat=JSON.parse(fs.readFileSync('src/catalog.json'));
const elem={addEventListener(){},classList:{toggle(){},remove(){}},innerHTML:'',textContent:''};
const document={querySelector:()=>elem,querySelectorAll:()=>[],addEventListener(){},getElementById:()=>elem};
const localStorage={getItem:()=>null,setItem(){}};
const src=fs.readFileSync('src/checks.js','utf8')+'\n'+fs.readFileSync('src/app.js','utf8')+'\ncatalog=cat;d=fresh();d.basic.pn="314-01541";d.basic.project="Eaton 9395";d.basic.sampleQty="2";d.basic.submittedQty="10";return {checkCard,checksView,CHECKS,open:(id)=>openCheck=id,model:d,checkPath};';
const u=new Function('document','localStorage','cat','fetch',src)(document,localStorage,cat,()=>new Promise(()=>{}));
function html(id){u.open(id);return u.checkCard(u.CHECKS.find(c=>c.id===id));}
let h=html('height');assert.match(h,/实测值 mm \/ số đo/);assert.match(h,/data-add-measure/);assert.match(h,/measure-1/);assert.doesNotMatch(h,/量具编号|测量基准|符号/);
h=html('material');assert.match(h,/CLS-M8-2/);assert.match(h,/BSO-M4-14ZI/);assert.match(h,/list="fastener-codes"/);assert.doesNotMatch(h,/物料批次/);
h=html('position');assert.match(h,/2 PCS/);assert.match(h,/1 PCS/);assert.match(h,/刻字对比/);assert.match(h,/photos.front/);assert.match(h,/photos.back/);
h=html('gap');assert.match(h,/N\/A/);assert.doesNotMatch(h,/量具编号|测量位置|符号/);
for(const id of ['coating','structure']){h=html(id);assert.match(h,/areas.front/);assert.match(h,/areas.back/);assert.match(h,/areas.whole/);}
assert.doesNotMatch(html('appearance'),/限度样品 \/ Mã/);
h=html('thread');assert.doesNotMatch(h,/螺纹规格 \/ Quy cách|量具编号|判定依据|检查位置/);assert.match(h,/通规 GO/);
h=html('push');assert.match(h,/&gt; 1570 N/);assert.match(h,/&gt; 1780 N/);assert.match(h,/\/original\/force/);
h=html('torque');assert.match(h,/&gt; 18.1 N·m/);assert.match(h,/&gt; 5.08 N·m/);
assert.match(u.checksView(),/data-add-sample/);console.log('Checklist markup checked for all 10 items; dynamic BOM, photos, add buttons and workbook thresholds present.');
