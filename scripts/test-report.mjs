import fs from 'node:fs';import assert from 'node:assert/strict';
const checks=fs.readFileSync('src/checks.js','utf8'),app=fs.readFileSync('src/app.js','utf8');
const zip=app.slice(app.indexOf('const crcTable='),app.indexOf('function namedPhotos('));
const src='const INK_ASSETS='+fs.readFileSync('src/ink-assets.json','utf8')+';\n'+checks+'\n'+zip+'\nconst REPORT_TEMPLATE='+fs.readFileSync('src/report-template.json','utf8')+';\n'+fs.readFileSync('src/report.js','utf8')+';\nconst catalog='+fs.readFileSync('src/catalog.json','utf8')+';return {makeReport,reportName,CHECKS,draftExportRecord,catalog,actualText}';
const {makeReport,reportName,CHECKS,draftExportRecord,catalog,actualText}=new Function(src)();
assert.equal(CHECKS.map(c=>c.id).join(','),'height,material,position,gap,coating,structure,appearance,thread,push,torque');
const r={basic:{pn:'314-01541',project:'Eaton 9395',order:'MO-001',date:'2026-12-30',customer:'Eaton',name:'铜件',submittedQty:'60',sampleQty:'6',inspector:'QC Linh',revision:'A/1',lot:'LOT1'},holdReason:'隔离 / Cách ly',ncr:'NCR-01',mrb:'等待 / Chờ',samples:{1:{sampleTag:'S1',height:{fields:{values:{1:'0.021',2:'0.017'}}},material:{fields:{codes:{'CLS-M8-2':'CLS-M8-2','BSO-M4-14ZI':'BSO-M4-14ZI'}}},position:{fields:{counts:{'CLS-M8-2':'2','BSO-M4-14ZI':'1'},position:'match',direction:'match',marking:'match'}},coating:{fields:{peel:'none',flake:'none',areas:{front:true,back:true,whole:true}}}},6:{sampleTag:'S6',height:{fields:{values:{1:'0.013'}}}}},lotChecks:{push:{fields:{sample:'LOT T1',actuals:{'CLS-M8-2':'1570','BSO-M4-14ZI':'1800'},isolated:'yes'}},torque:{fields:{sample:'LOT T2',actuals:{'CLS-M8-2':'18.2','BSO-M4-14ZI':'5.09'},isolated:'yes'}}}};
r.basic.inspector='Linh';r.inspectorSignature='Linh';r.reviewer='Zhang Yong';r.reviewerSigned=true;let b=makeReport(r);fs.mkdirSync('/tmp/qc-template',{recursive:true});fs.writeFileSync('/tmp/qc-template/sample-export.xlsx',new Uint8Array(await b.arrayBuffer()));assert.ok(b.size>10000);assert.ok(reportName(r).endsWith('.xlsx'));console.log('Report workbook created, >5 sample pagination, codes, counts, actuals and force standards.');

const partial=structuredClone(r);partial.basic.sampleQty='';partial.holdReason='';partial.process='clinch';
const snap=draftExportRecord(partial,catalog);assert.equal(partial.draftExport,undefined);assert.equal(snap.exportSampleCount,6);assert.equal(snap.summary.status,'NG');assert.match(reportName(snap),/压铆检验记录-草稿-DRAFT.xlsx$/);
fs.writeFileSync('/tmp/qc-template/clinch-draft.xlsx',new Uint8Array(await makeReport(snap).arrayBuffer()));

assert.equal(actualText({id:'height'},{},{code:'ng',details:[{actual:'0.021'},{actual:'0.017'}]}),'0.021\n0.017');
assert.equal(actualText({id:'material'},{},{code:'pass',details:[{code:'A',actual:'B'}]}),'B');
assert.equal(actualText({id:'appearance'},{},{code:'pass'}),'V');
assert.equal(actualText({id:'appearance'},{},{code:'ng'}),'NG');
assert.equal(actualText({id:'appearance'},{},{code:'pending'}),'');
assert.equal(actualText({id:'thread'},{fields:{go:'pass'}},{code:'pending'}),'V / —');
