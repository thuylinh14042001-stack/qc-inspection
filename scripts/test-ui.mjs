import fs from 'node:fs';import assert from 'node:assert/strict';
const cat=JSON.parse(fs.readFileSync('src/catalog.json'));
const elem={addEventListener(){},classList:{toggle(){},remove(){}},innerHTML:'',textContent:''};
const document={querySelector:()=>elem,querySelectorAll:()=>[],addEventListener(){},getElementById:()=>elem};
const mem=new Map();const localStorage={getItem:k=>mem.get(k)||null,setItem:(k,v)=>mem.set(k,v)};
const src=fs.readFileSync('src/checks.js','utf8')+'\n'+fs.readFileSync('src/app.js','utf8')+'\ncatalog=cat;d=fresh();d.basic.pn="314-01541";d.basic.project="Eaton 9395";d.basic.sampleQty="2";d.basic.submittedQty="10";return {checkCard,checksView,inspectorView,historyView,filteredHistory,setRecords:(v,p)=>{records=v;recordProcess=p},CHECKS,open:(id)=>openCheck=id,model:d,checkPath,basicView,selectInspectionProject,matched,drawingsView,listDrawings,setLibrary:g=>libProject=g,read:()=>d,saveDraft};';
const u=new Function('document','localStorage','cat','fetch',src)(document,localStorage,cat,()=>new Promise(()=>{}));
function html(id){u.open(id);return u.checkCard(u.CHECKS.find(c=>c.id===id));}
let h=html('height');assert.match(h,/实测值 mm \/ số đo/);assert.match(h,/data-add-measure/);assert.match(h,/measure-1/);assert.doesNotMatch(h,/量具编号|测量基准|符号/);
h=html('material');assert.match(h,/CLS-M8-2/);assert.match(h,/BSO-M4-14ZI/);assert.match(h,/list="fastener-codes"/);assert.doesNotMatch(h,/物料批次/);
h=html('position');assert.match(h,/2 PCS/);assert.match(h,/1 PCS/);assert.match(h,/刻字对比/);assert.match(h,/photos.front/);assert.match(h,/photos.back/);
h=html('gap');assert.match(h,/N\/A/);assert.doesNotMatch(h,/量具编号|测量位置|符号/);
for(const id of ['coating','structure','appearance']){h=html(id);assert.match(h,/fields.visual/);assert.match(h,/value="pass"/);assert.match(h,/value="ng"/);assert.doesNotMatch(h,/fields.areas|photos.detail|photos.defect|fields.peel|fields.scratch|fields.bulge|备注/);}
assert.doesNotMatch(html('appearance'),/限度样品 \/ Mã/);
h=html('thread');assert.doesNotMatch(h,/螺纹规格 \/ Quy cách|量具编号|判定依据|检查位置/);assert.match(h,/通规 GO/);
h=html('push');assert.match(h,/&gt; 1570 N/);assert.match(h,/&gt; 1780 N/);assert.match(h,/\/original\/force/);assert.doesNotMatch(h,/fields.sample|fields.isolated/);
h=html('torque');assert.match(h,/&gt; 18.1 N·m/);assert.match(h,/&gt; 5.08 N·m/);assert.doesNotMatch(h,/fields.sample|fields.isolated/);
assert.match(u.checksView(),/data-add-sample/);assert.doesNotMatch(u.checksView(),/sampleTag|样品标识/);assert.match(u.inspectorView(),/Xuất Excel ép tán/);
u.setRecords([{id:'a',process:'clinch',status:'HOLD'},{id:'b',process:'marking',status:'REVIEW'}],'clinch');assert.equal(u.filteredHistory().length,1);assert.equal(u.filteredHistory()[0].id,'a');assert.match(u.historyView(),/data-record-excel="a"/);assert.doesNotMatch(u.historyView(),/data-record-excel="b"/);console.log('Checklist markup checked for all 10 items; dynamic BOM, photos, add buttons and workbook thresholds present.');

assert.match(u.inspectorView(),/审核员 \/ Người kiểm duyệt/);assert.match(u.inspectorView(),/Zhang Yong/);assert.match(u.inspectorView(),/data-top="reviewerSigned"/);

assert.match(u.inspectorView(),/value="Zhang Yong" selected/);
assert.match(u.inspectorView(),/data-project-tab="Eaton 9395"/);
assert.match(u.inspectorView(),/data-project-tab="Eaton 1.5MW"/);
u.read().basic.order='9395-DRAFT';u.saveDraft();
u.selectInspectionProject('Eaton 1.5MW');assert.equal(u.read().basic.project,'Eaton R1');assert.notEqual(u.read().basic.order,'9395-DRAFT');
assert.equal(u.read().reviewer,'Zhang Yong');assert.equal(u.read().reviewerSigned,false);
const r1=cat.parts.find(x=>x.project==='Eaton R1');u.read().basic.pn=r1.pn;assert.equal(u.matched().project,'Eaton R1');
assert.match(u.basicView(),new RegExp(r1.pn));assert.doesNotMatch(u.basicView(),/<option value="314-01541">/);
u.read().basic.pn='314-01541';assert.equal(u.matched(),undefined);assert.match(u.basicView(),/P\/N thuộc Eaton 9395/);
u.read().basic.order='R1-DRAFT';u.selectInspectionProject('Eaton 9395');assert.equal(u.read().basic.order,'9395-DRAFT');
u.selectInspectionProject('Eaton 1.5MW');assert.equal(u.read().basic.order,'R1-DRAFT');
u.setLibrary('Eaton 9395');assert.match(u.listDrawings(),/314-01541/);assert.doesNotMatch(u.listDrawings(),new RegExp(r1.pn));
u.setLibrary('Eaton 1.5MW');assert.match(u.listDrawings(),new RegExp(r1.pn));assert.doesNotMatch(u.listDrawings(),/314-01541/);
console.log('Project tabs, isolated drafts, correct drawing filter, and default unsigned reviewer verified.');
