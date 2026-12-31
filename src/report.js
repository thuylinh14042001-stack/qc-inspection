// Editable Excel report G-ZL-D101-A. Each worksheet holds five sample columns.
const reportName=r=>safeName(r.basic.pn)+'-'+safeName(r.basic.order)+'-'+safeName(r.basic.date)+'-压铆检验记录.xlsx';
const xmlText=v=>String(v??'').replace(/[\x00-\x08\x0B\x0C\x0E-\x1F]/g,'').replace(/[&<>]/g,x=>({'&':'&amp;','<':'&lt;','>':'&gt;'}[x]));
const resultLabel=code=>({pass:'OK',ng:'NG',pending:'待检\nChưa đủ',review:'待复核 / Chờ duyệt',na:'N/A 不适用'})[code]||'';
function actualText(c,entry,outcome){
 let f=entry?.fields||{};
 if(outcome.code==='na')return 'N/A · '+(outcome.message||'不适用');
 if(entry?.applicable==='no')return 'N/A · '+(entry.basis?'待复核':'缺依据');
 const details=outcome.details||[],hasNew=details.length>0,areaText=details.map(x=>x.label?.split(' / ')[0]).filter(Boolean).join('、');
 let m={
 height:()=>hasNew?details.map(x=>'#'+x.key+' '+(x.actual||'—')+' mm').join('\n')+(outcome.max!=null?'\nMAX '+outcome.max.toFixed(3):''):f.readings?(outcome.max!=null?'MAX '+outcome.max.toFixed(3)+' mm':'')+'\n'+f.readings:'',
 gap:()=>hasNew?details.map(x=>'#'+x.key+' '+(x.actual||'—')+' mm').join('\n')+(outcome.max!=null?'\nMAX '+outcome.max.toFixed(3):''):f.readings?(outcome.max!=null?'MAX '+outcome.max.toFixed(3)+' mm':'')+'\n'+f.readings:'',
 material:()=>hasNew?details.map(x=>x.code+' → '+(x.actual||'—')).join('\n'):[f.actual?'实际 '+f.actual:'',f.expected?'标准 '+f.expected:''].filter(Boolean).join('\n'),
 position:()=>[...(hasNew?details.map(x=>x.code+' '+(x.actual===''?'—':x.actual)+'/'+(x.qty??'待确认')):[]),f.marking?'刻字 '+(f.marking==='match'?'OK':'NG'):'',f.actualCount!==undefined&&f.actualCount!==''?'实 '+f.actualCount:'',f.expectedCount!==undefined&&f.expectedCount!==''?'标 '+f.expectedCount:'',f.actualTypes||'',f.position?'位置 '+(f.position==='match'?'OK':'NG'):'',f.direction?'方向 '+(f.direction==='match'?'OK':'NG'):''].filter(Boolean).join('\n'),
 coating:()=>[areaText,f.peel?'起皮 '+(f.peel==='none'?'无':'有'):'',f.flake?'脱落 '+(f.flake==='none'?'无':'有'):''].filter(Boolean).join('\n'),
 structure:()=>[areaText,f.flat?'平整 '+(f.flat==='match'?'OK':'NG'):'',...['bulge','crack','tear'].map((k,i)=>f[k]?['鼓包','裂纹','撕裂'][i]+(f[k]==='none'?' 无':' 有'):'')].filter(Boolean).join('\n'),
 appearance:()=>['scratch','impact','dent'].map((k,i)=>f[k]?['划伤','碰伤','压伤'][i]+(f[k]==='none'?' 无':' 有'):'').filter(Boolean).join('\n'),
 thread:()=>[f.go?'GO '+(f.go==='pass'?'OK':'NG'):'',f.nogo?'NO-GO '+(f.nogo==='pass'?'OK':'NG'):''].filter(Boolean).join('\n'),
 push:()=>hasNew?details.map(x=>x.code+'\n'+(x.actual||'—')+' N / > '+(x.limit??'未定义')+' N').join('\n'):f.actual!==undefined&&f.actual!==''?f.actual+' N\n≥ '+(f.limit||'未定义')+' N':'',
 torque:()=>hasNew?details.map(x=>x.code+'\n'+(x.actual||'—')+' N·m / > '+(x.limit??'未定义')+' N·m').join('\n'):f.actual!==undefined&&f.actual!==''?f.actual+' N·m\n≥ '+(f.limit||'未定义')+' N·m':''
 };
 let val=m[c.id]?.()||'';return [val,outcome.code!=='pass'?resultLabel(outcome.code):''].filter(Boolean).join('\n');
}
function makeReport(r){
 const b=r.basic,ev=r.summary||evaluate(r,catalog),count=Math.max(0,Math.min(500,Math.floor(Number(b.sampleQty)||0))),pages=Math.max(1,Math.ceil(count/5)),files={...REPORT_TEMPLATE},sheetTemplate=files['xl/worksheets/sheet1.xml'];
 let overall=ev.status==='NG'?'□ 合格/Đạt      ☑ 不合格/Không đạt':ev.status==='REVIEW'&&!ev.review&&ev.part?.need!=='N'?'☑ 合格/Đạt      □ 不合格/Không đạt  · 待PQE复核':'□ 合格/Đạt      □ 不合格/Không đạt  · HOLD / Chờ xác minh';
 if(ev.part?.need==='N'&&ev.status==='REVIEW')overall='□ 合格/Đạt      □ 不合格/Không đạt  · N/A 无需压铆 / Chờ PQE xác nhận';
 for(let page=0;page<pages;page++){
  const vals={CUST:b.customer||'',NAME:b.name||'',TOTAL:b.submittedQty||'',PN:b.pn||'',DATE:b.date||'',SAMPLES:b.sampleQty||'',OVERALL:'Kết quả/综合判定﹕ '+overall,INSPECTOR:'Nhân viên kiểm tra/QC检验员: '+(b.inspector||'')+'  |  工单 '+(b.order||'')+'  |  Lot '+(b.lot||'')+'  |  Rev '+(b.revision||''),NCRMRB:'Ghi chú 备注: '+(r.holdReason||'')+'\nMã số báo cáo NCR / NCR报告编号: '+(r.ncr||'')+'\nKết quả xử lý MRB / MRB处理结果: '+(r.mrb||'')};
  for(let j=1;j<=5;j++){const n=page*5+j;vals['TAG'+j]=n<=count?'Mẫu '+n+(r.samples?.[n]?.sampleTag?'\n'+r.samples[n].sampleTag:''):'';}
  let heights={6:28};
  for(const c of CHECKS){
   let i=c.number,rows=[],notes=[],symbols=[],codes=[],isN=ev.part?.need==='N';
   for(let j=1;j<=5;j++){
    let n=page*5+j,entry=c.lot?r.lotChecks?.[c.id]:r.samples?.[n]?.[c.id],out=c.lot?ev.checks.find(x=>x.id===c.id&&x.sample==='lot'):ev.checks.find(x=>x.id===c.id&&x.sample===n),v='';
    if(isN&&n<=count){const no=ev.checks.find(x=>x.sample===n&&x.id==='noClinch');v=c.id==='position'&&no?.code==='ng'?'NG · 异常压铆':no?.code==='pending'?'N/A 待确认':'N/A 无压铆';if(c.id==='position'&&no?.code==='ng')codes.push('ng');else codes.push('review');}
    else if(c.lot&&j===1){out=out||result(c,entry,{part:ev.part,catalog});v=actualText(c,entry,out);codes.push(out.code);if(entry?.fields?.sample)notes.push('试样 '+entry.fields.sample);if(entry?.fields?.reference)notes.push(entry.fields.reference);if(out.details?.length)notes.push(...out.details.filter(x=>x.standard).map(x=>x.code+' '+x.standard.project+' '+x.standard.combinations.join('/')+(x.skipped?' · N/A '+x.basis:'')));if(entry?.basis)notes.push(entry.basis);if(entry?.fields?.note)notes.push(entry.fields.note);if(entry?.fields?.symbol)symbols.push(entry.fields.symbol);}
    else if(!c.lot&&n<=count){out=out||result(c,entry,{part:ev.part,catalog});v=actualText(c,entry,out);codes.push(out.code);if(entry?.fields?.note)notes.push('S'+n+': '+entry.fields.note);if(entry?.fields?.symbol)symbols.push(entry.fields.symbol);if(entry?.basis)notes.push('S'+n+': '+entry.basis);if(entry?.fields?.bomRef)notes.push('S'+n+': '+entry.fields.bomRef);}
    vals['R'+i+'S'+j]=v;rows.push(v);
   }
   const ng=codes.includes('ng'),ok=codes.includes('pass')&&codes.every(x=>['pass','na'].includes(x)),allNA=codes.length>0&&codes.every(x=>x==='na');
   vals['SY'+i]=[...new Set(symbols)].join('; ');vals['OK'+i]=ok?'✓':'';vals['NG'+i]=ng?'✓':'';vals['NOTE'+i]=[...new Set([...notes,...(allNA?['N/A · 不适用 / Không áp dụng']:!ng&&!ok?['待检/待复核 · Không kết luận OK']:[])])].join('\n');
   // Let long measurements wrap without clipping. Original template minimum heights are preserved.
   const lineCount=(v,len)=>String(v).split('\n').reduce((n,l)=>n+Math.max(1,Math.ceil(l.length/len)),0);
   heights[6+i]=Math.min(400,Math.max(Math.max(...rows.map(v=>lineCount(v,12)),lineCount(vals['NOTE'+i],22))*13+9,({5:48,6:76,7:67,8:70})[i]||0));
  }
  let sheet=sheetTemplate.replace(/__([A-Z0-9]+)__/g,(_,k)=>xmlText(vals[k]??''));
  sheet=sheet.replace(/(<x:row r="(\d+)" ht=")([\d.]+)(")/g,(_,a,row,h,b)=>a+Math.max(Number(h),heights[row]||0)+b);
  files['xl/worksheets/sheet'+(page+1)+'.xml']=sheet;
  if(page>0){const n=page+1,id='RReport'+n;
   files['xl/workbook.xml']=files['xl/workbook.xml'].replace('</x:sheets>','<x:sheet name="压铆检验记录 '+n+'" sheetId="'+n+'" r:id="'+id+'" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships"/></x:sheets>');
   files['xl/_rels/workbook.xml.rels']=files['xl/_rels/workbook.xml.rels'].replace('</Relationships>','<Relationship Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/worksheet" Target="/xl/worksheets/sheet'+n+'.xml" Id="'+id+'"/></Relationships>');
   files['[Content_Types].xml']=files['[Content_Types].xml'].replace('</Types>','<Override PartName="/xl/worksheets/sheet'+n+'.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/></Types>');
  }
 }
 let encoder=new TextEncoder();return zipFiles(Object.entries(files).map(([name,data])=>({name,data:encoder.encode(data)})));
}
async function downloadReport(r){try{const blob=makeReport(r),url=URL.createObjectURL(blob),a=document.createElement('a');a.href=url;a.download=reportName(r);a.click();setTimeout(()=>URL.revokeObjectURL(url),3000);}catch(err){toast('Không tạo được báo cáo Excel. Có thể tải lại từ lịch sử.');}}
