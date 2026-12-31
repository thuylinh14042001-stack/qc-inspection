// Editable Excel report G-ZL-D101-A. Each worksheet holds five sample columns.
const reportName=r=>safeName(r.basic.pn)+'-'+safeName(r.basic.order)+'-'+safeName(r.basic.date)+(r.process==='marking'?'-刻字检验记录':'-压铆检验记录')+(r.draftExport?'-草稿-DRAFT':'')+'.xlsx';
const xmlText=v=>String(v??'').replace(/[\x00-\x08\x0B\x0C\x0E-\x1F]/g,'').replace(/[&<>]/g,x=>({'&':'&amp;','<':'&lt;','>':'&gt;'}[x]));
const resultLabel=code=>({pass:'OK',ng:'NG',pending:'待检\nChưa đủ',review:'待复核 / Chờ duyệt',na:'N/A 不适用'})[code]||'';
const visualMark=code=>code==='pass'?'V':code==='ng'?'NG':'';
const entered=v=>v!==null&&v!==undefined&&String(v).trim()!=='';
const joinActual=values=>values.filter(entered).map(String).join('\n');
function actualText(c,entry,outcome){
 const f=entry?.fields||{},details=outcome.details||[];
 if(outcome.code==='na'||entry?.applicable==='no')return 'N/A';
 const marks=(values,yes,no)=>values.map(v=>v===yes?'V':v===no?'NG':'');
 const comparison=values=>values.every(x=>x==='V')?'V':values.some(entered)?values.map(x=>x||'—').join(' / '):'';
 const mappedActual=rows=>joinActual(rows.filter(x=>entered(x.actual)).map(x=>rows.length>1?x.code+': '+x.actual:x.actual));
 switch(c.id){
  case 'height':case 'gap':return joinActual(details.map(x=>x.actual))||joinActual(String(f.readings??'').split(/[;\n]/).map(v=>v.trim().replace(/^[^:]+:\s*/,'')));
  case 'material':return joinActual(details.map(x=>x.actual))||String(f.actual??'');
  case 'position':return joinActual([mappedActual(details)||f.actualTypes||f.actualCount,comparison(marks([f.position,f.direction,f.marking],'match','mismatch'))]);
  case 'coating':case 'structure':case 'appearance':return visualMark(outcome.code);
  case 'thread':return comparison(marks([f.go,f.nogo],'pass','fail'));
  case 'push':case 'torque':return mappedActual(details)||String(f.actual??'');
  default:return '';
 }
}
// Embed the supplied handwritten ink as real transparent PNG drawings.
// The underlying cell values remain accessible; a custom hidden display format avoids overprinting.
function reportInk(files,sheetNo,marks,widths){
 if(typeof INK_ASSETS==='undefined')return;
 marks=marks.filter(m=>INK_ASSETS[m.key]);if(!marks.length)return;
 const enc=new TextEncoder(),dec=new TextDecoder(),read=k=>typeof files[k]==='string'?files[k]:dec.decode(files[k]),write=(k,v)=>files[k]=v;
 const path='xl/worksheets/sheet'+sheetNo+'.xml',stylePath='xl/styles.xml',ct='[Content_Types].xml';
 let xml=read(path),styles=read(stylePath),ns=xml.includes('<x:worksheet')?'x:':'',sn=styles.includes('<x:styleSheet')?'x:':'';
 const xfsRx=new RegExp('<'+sn+'cellXfs count="(\\d+)"[^>]*>([\\s\\S]*?)</'+sn+'cellXfs>');
 const fmt=styles.match(xfsRx);if(!fmt)throw Error('Missing spreadsheet styles');
 const xfs=[...fmt[2].matchAll(new RegExp('<'+sn+'xf\\b[^>]*?(?:\\/>|>[\\s\\S]*?</'+sn+'xf>)','g'))].map(m=>m[0]);
 const fmtId=Math.max(163,...[...styles.matchAll(/numFmtId="(\d+)"/g)].map(m=>Number(m[1])))+1;
 const hiddenFmt='<'+sn+'numFmt numFmtId="'+fmtId+'" formatCode=";;;"/>';
 const existing=new RegExp('<'+sn+'numFmts count="(\\d+)">([\\s\\S]*?)</'+sn+'numFmts>');
 if(existing.test(styles))styles=styles.replace(existing,(_,n,inner)=>'<'+sn+'numFmts count="'+(Number(n)+1)+'">'+inner+hiddenFmt+'</'+sn+'numFmts>');
 else styles=styles.replace(new RegExp('<'+sn+'styleSheet\\b[^>]*>'),m=>m+'<'+sn+'numFmts count="1">'+hiddenFmt+'</'+sn+'numFmts>');
 const cloned=new Map(),added=[];
 const hiddenStyle=i=>{if(cloned.has(i))return cloned.get(i);let val=xfs[i]||xfs[0];val=val.replace(/numFmtId="\d+"/,'numFmtId="'+fmtId+'"').replace(/\sapplyNumberFormat="[^"]*"/,'').replace(/^(<(?:x:)?xf\b)/,'$1 applyNumberFormat="1"');let idx=xfs.length+added.length;added.push(val);cloned.set(i,idx);return idx;};
 const images=new Map(),anchors=[];
 function cellWidth(col){return widths[col]||70;}
 for(const m of marks){
  const a=INK_ASSETS[m.key],match=m.address.match(/^([A-Z]+)(\d+)$/),col=[...match[1]].reduce((n,c)=>n*26+c.charCodeAt(0)-64,0)-1,row=Number(match[2])-1;
  const rx=new RegExp('<'+ns+'c\\b(?=[^>]*\\br="'+m.address+'")([^>]*?)(?:\\/>|>[\\s\\S]*?</'+ns+'c>)');
  if(!rx.test(xml))continue;
  if(!m.overlay)xml=xml.replace(rx,cell=>cell.replace(/^(<(?:x:)?c\b[^>]*?)(\ss="(\d+)")(?=\s|\/?>)/,(_,head,a,i)=>head+' s="'+hiddenStyle(Number(i))+'"'));
  let rowHeight=Number(xml.match(new RegExp('<'+ns+'row\\b(?=[^>]*\\br="'+(row+1)+'")[^>]*\\bht="([\\d.]+)"'))?.[1]||20)*4/3;
  let boxWidth=m.width||cellWidth(col),maxHeight=Math.min(m.height||19,rowHeight-4),scale=Math.min((boxWidth-7)/a.w,maxHeight/a.h),w=Math.round(a.w*scale),h=Math.round(a.h*scale);
  const x=Math.round((boxWidth-w)/2),y=m.overlay?Math.max(2,Math.round(rowHeight-h-5)):Math.max(2,Math.round((rowHeight-h)/2));
  if(!images.has(m.key))images.set(m.key,images.size+1);
  const imageId=images.get(m.key),id=anchors.length+1,emu=n=>Math.max(0,n)*9525;
  anchors.push('<xdr:oneCellAnchor><xdr:from><xdr:col>'+col+'</xdr:col><xdr:colOff>'+emu(x)+'</xdr:colOff><xdr:row>'+row+'</xdr:row><xdr:rowOff>'+emu(y)+'</xdr:rowOff></xdr:from><xdr:ext cx="'+emu(w)+'" cy="'+emu(h)+'"/><xdr:pic><xdr:nvPicPr><xdr:cNvPr id="'+id+'" name="'+xmlText(m.label||m.key)+'" descr="'+xmlText(m.label||m.key)+'"/><xdr:cNvPicPr><a:picLocks noChangeAspect="1"/></xdr:cNvPicPr></xdr:nvPicPr><xdr:blipFill><a:blip r:embed="rId'+imageId+'"/><a:stretch><a:fillRect/></a:stretch></xdr:blipFill><xdr:spPr><a:xfrm><a:off x="0" y="0"/><a:ext cx="'+emu(w)+'" cy="'+emu(h)+'"/></a:xfrm><a:prstGeom prst="rect"><a:avLst/></a:prstGeom></xdr:spPr></xdr:pic><xdr:clientData/></xdr:oneCellAnchor>');
 }
 if(!anchors.length)return;
 styles=styles.replace(xfsRx,(_,n,inner)=>'<'+sn+'cellXfs count="'+(Number(n)+added.length)+'">'+inner+added.join('')+'</'+sn+'cellXfs>');
 write(stylePath,styles);
 const REL='http://schemas.openxmlformats.org/officeDocument/2006/relationships',PKG='http://schemas.openxmlformats.org/package/2006/relationships',draw='qcInk'+sheetNo,drawPath='xl/drawings/'+draw+'.xml',sheetRel='xl/worksheets/_rels/sheet'+sheetNo+'.xml.rels';
 const relationship=(id,type,target)=>'<Relationship Id="'+id+'" Type="'+REL+'/'+type+'" Target="'+target+'"/>';
 const wrapRel=rels=>'<Relationships xmlns="'+PKG+'">'+rels+'</Relationships>';
 const sr=files[sheetRel]?read(sheetRel):wrapRel('');
 write(sheetRel,sr.replace('</Relationships>',relationship('rIdQCInk','drawing','../drawings/'+draw+'.xml')+'</Relationships>'));
 write(path,xml.replace('</'+ns+'worksheet>','<'+ns+'drawing xmlns:r="'+REL+'" r:id="rIdQCInk"/></'+ns+'worksheet>'));
 write(drawPath,'<?xml version="1.0" encoding="UTF-8"?><xdr:wsDr xmlns:xdr="http://schemas.openxmlformats.org/drawingml/2006/spreadsheetDrawing" xmlns:a="http://schemas.openxmlformats.org/drawingml/2006/main" xmlns:r="'+REL+'">'+anchors.join('')+'</xdr:wsDr>');
 let rels='';
 for(const [key,id] of images){const media='qcInk-'+Object.keys(INK_ASSETS).indexOf(key)+'.png';files['xl/media/'+media]=Uint8Array.from(atob(INK_ASSETS[key].b64),c=>c.charCodeAt(0));rels+=relationship('rId'+id,'image','../media/'+media);}
 write('xl/drawings/_rels/'+draw+'.xml.rels',wrapRel(rels));
 let types=read(ct);if(!/Extension="png"/.test(types))types=types.replace('</Types>','<Default Extension="png" ContentType="image/png"/></Types>');
 write(ct,types.replace('</Types>','<Override PartName="/'+drawPath+'" ContentType="application/vnd.openxmlformats-officedocument.drawing+xml"/></Types>'));
}
const reportInspectorInk=r=>r.inspectorSignature===r.basic.inspector?r.inspectorSignature:'';
const reportReviewerInk=r=>r.reviewer==='Zhang Yong'&&r.reviewerSigned===true?'reviewer':'';
function reportNotes(r){
 const lines=[r.draftExport?'草稿 / Bản nháp, chưa nộp.':'',r.holdReason,r.ncr?'NCR报告编号: '+r.ncr:'',r.mrb?'MRB处理结果: '+r.mrb:'',(projectGroup(r.basic.project)?'项目 / Hạng mục: '+projectGroup(r.basic.project)+' | ':'')+'工单 / Đơn: '+(r.basic.order||'')+' | Lot: '+(r.basic.lot||'')+' | Rev: '+(r.basic.revision||'')].filter(Boolean);
 return 'Ghi chú 备注: '+lines.join('\n');
}
// Export a read-only snapshot of the current draft. Never save, clear, or approve it.
function draftExportRecord(record,catalog){
 const r=structuredClone(record),base=r.process==='marking'?evaluateMarking(r,catalog):evaluate(r,catalog);
 r.draftExport=true;r.summary=base;
 if(r.process!=='marking'){
  const declared=Math.max(0,Math.min(500,Math.floor(Number(r.basic.sampleQty)||0))),entered=Object.keys(r.samples||{}).filter(k=>/^\d+$/.test(k)&&Number(k)>0&&Number(k)<=500).map(Number);
  const count=Math.max(declared,0,...entered);
  r.exportSampleCount=count;
  if(count>declared){
   const expanded=evaluate({...r,basic:{...r.basic,sampleQty:String(count)}},catalog);
   r.summary={...expanded,status:expanded.status==='NG'||base.status==='NG'?'NG':'HOLD',issues:base.issues.concat(expanded.issues.filter(i=>!base.issues.some(x=>x.path===i.path)))};
  }
 }
 return r;
}
function makeReport(r){if(r.process==='marking')return makeMarkingReport(r);
 const b=r.basic,ev=r.summary||evaluate(r,catalog),count=r.draftExport?r.exportSampleCount??Math.max(0,Math.min(500,Math.floor(Number(b.sampleQty)||0))):Math.max(0,Math.min(500,Math.floor(Number(b.sampleQty)||0))),pages=Math.max(1,Math.ceil(count/5)),files={...REPORT_TEMPLATE},sheetTemplate=files['xl/worksheets/sheet1.xml'];
 let overall=ev.status==='NG'?'□ 合格/Đạt      ☑ 不合格/Không đạt':ev.status==='REVIEW'&&!ev.review&&ev.part?.need!=='N'?'☑ 合格/Đạt      □ 不合格/Không đạt  · 待PQE复核':'□ 合格/Đạt      □ 不合格/Không đạt  · HOLD / Chờ xác minh';
 if(ev.part?.need==='N'&&ev.status==='REVIEW')overall='□ 合格/Đạt      □ 不合格/Không đạt  · N/A 无需压铆 / Chờ PQE xác nhận';
 if(r.draftExport)overall='草稿 / BẢN NHÁP · '+(ev.status==='NG'?'NG / Không đạt':ev.status==='HOLD'?'HOLD / Thiếu dữ liệu':'待PQE复核 / Chờ PQE xác minh')+' · 未提交 / Chưa nộp hồ sơ';
 for(let page=0;page<pages;page++){
  const vals={CUST:b.customer||'',NAME:b.name||'',TOTAL:b.submittedQty||'',PN:b.pn||'',DATE:b.date||'',SAMPLES:b.sampleQty||'',OVERALL:'Kết quả/综合判定﹕ '+overall,INSPECTOR:'Nhân viên kiểm tra / QC检验员',NCRMRB:reportNotes(r)};
  for(let j=1;j<=5;j++){const n=page*5+j;vals['TAG'+j]=n<=count?'Mẫu '+n:'';}
  let heights={6:28,18:36};
  for(const c of CHECKS){
   let i=c.number,rows=[],notes=[],symbols=[],codes=[],isN=ev.part?.need==='N';
   for(let j=1;j<=5;j++){
    let n=page*5+j,entry=c.lot?r.lotChecks?.[c.id]:r.samples?.[n]?.[c.id],out=c.lot?ev.checks.find(x=>x.id===c.id&&x.sample==='lot'):ev.checks.find(x=>x.id===c.id&&x.sample===n),v='';
    if(isN&&n<=count){const no=ev.checks.find(x=>x.sample===n&&x.id==='noClinch');v=c.id==='position'&&no?.code==='ng'?'NG':no?.code==='pending'?'':'N/A';if(c.id==='position'&&no?.code==='ng')codes.push('ng');else codes.push('review');}
    else if(c.lot&&j===1){out=out||result(c,entry,{part:ev.part,catalog});v=actualText(c,entry,out);codes.push(out.code);if(entry?.fields?.reference)notes.push(entry.fields.reference);if(out.details?.length)notes.push(...out.details.filter(x=>x.standard).map(x=>x.code+' '+x.standard.project+' '+x.standard.combinations.join('/')+(x.skipped?' · N/A '+x.basis:'')));if(entry?.basis)notes.push(entry.basis);if(entry?.fields?.note)notes.push(entry.fields.note);if(entry?.fields?.symbol)symbols.push(entry.fields.symbol);}
    else if(!c.lot&&n<=count){out=out||result(c,entry,{part:ev.part,catalog});v=actualText(c,entry,out);codes.push(out.code);if(entry?.fields?.note)notes.push('S'+n+': '+entry.fields.note);if(entry?.fields?.symbol)symbols.push(entry.fields.symbol);if(entry?.basis)notes.push('S'+n+': '+entry.basis);if(entry?.fields?.bomRef)notes.push('S'+n+': '+entry.fields.bomRef);}
    vals['R'+i+'S'+j]=v;rows.push(v);
   }
   const ng=codes.includes('ng'),ok=codes.includes('pass')&&codes.every(x=>['pass','na'].includes(x)),allNA=codes.length>0&&codes.every(x=>x==='na');
   vals['SY'+i]=[...new Set(symbols)].join('; ');vals['OK'+i]=ok?'OK':'';vals['NG'+i]=ng?'V':'';vals['NOTE'+i]=[...new Set([...notes,...(allNA?['N/A · 不适用 / Không áp dụng']:!ng&&!ok?['待检/待复核 · Không kết luận OK']:[])])].join('\n');
   // Let long measurements wrap without clipping. Original template minimum heights are preserved.
   const lineCount=(v,len)=>String(v).split('\n').reduce((n,l)=>n+Math.max(1,Math.ceil(l.length/len)),0);
   heights[6+i]=Math.min(400,Math.max(Math.max(...rows.map(v=>lineCount(v,12)),lineCount(vals['NOTE'+i],22))*13+9,({5:48,6:76,7:67,8:70})[i]||0));
  }
  const ink=[];
  for(const c of CHECKS){const i=c.number,row=6+i;for(let j=1;j<=5;j++){const key='R'+i+'S'+j,v=vals[key];if(v==='V')ink.push({address:'EFGHI'[j-1]+row,key:'V'});else if(typeof v==='string'&&v.endsWith('\nV')){vals[key]=v.slice(0,-1)+' ';ink.push({address:'EFGHI'[j-1]+row,key:'V',overlay:true,height:15});}}if(vals['OK'+i])ink.push({address:'J'+row,key:'OK'});if(vals['NG'+i])ink.push({address:'K'+row,key:'V'});}
  let sheet=sheetTemplate.replace(/__([A-Z0-9]+)__/g,(_,k)=>xmlText(vals[k]??''));
  sheet=sheet.replace(/(<x:row r="(\d+)" ht=")([\d.]+)(")/g,(_,a,row,h,b)=>a+Math.max(Number(h),heights[row]||0)+b);
  // Original footer has one merged inspector row; split it for two signatures.
  sheet=sheet.replace('<x:mergeCell ref="A18:I18" />','<x:mergeCell ref="A18:C18" /><x:mergeCell ref="D18:E18" /><x:mergeCell ref="F18:G18" /><x:mergeCell ref="H18:I18" />').replace(/(<x:mergeCells count=")(\d+)"/,(_,a,n)=>a+(Number(n)+3)+'"');
  const put=(address,value)=>{sheet=sheet.replace(new RegExp('<x:c r="'+address+'" s="8"\\s*/>'),'<x:c r="'+address+'" s="8" t="str"><x:v>'+xmlText(value)+'</x:v></x:c>');};
  put('D18',b.inspector||'');put('F18','审核员 / Người kiểm duyệt');put('H18',r.reviewerSigned===true?r.reviewer||'':r.reviewer?'Chờ duyệt: '+r.reviewer:'');
  const signer=reportInspectorInk(r),reviewer=reportReviewerInk(r);
  if(signer)ink.push({address:'D18',key:signer,label:b.inspector,width:300,height:35});
  if(reviewer)ink.push({address:'H18',key:reviewer,label:r.reviewer,width:180,height:35});
  files['xl/worksheets/sheet'+(page+1)+'.xml']=sheet;
  reportInk(files,page+1,ink,[83,43,51,236,92,92,92,92,92,62,62,160]);
  if(page>0){const n=page+1,id='RReport'+n;
   files['xl/workbook.xml']=files['xl/workbook.xml'].replace('</x:sheets>','<x:sheet name="压铆检验记录 '+n+'" sheetId="'+n+'" r:id="'+id+'" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships"/></x:sheets>');
   files['xl/_rels/workbook.xml.rels']=files['xl/_rels/workbook.xml.rels'].replace('</Relationships>','<Relationship Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/worksheet" Target="/xl/worksheets/sheet'+n+'.xml" Id="'+id+'"/></Relationships>');
   files['[Content_Types].xml']=files['[Content_Types].xml'].replace('</Types>','<Override PartName="/xl/worksheets/sheet'+n+'.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/></Types>');
  }
 }
 let encoder=new TextEncoder();return zipFiles(Object.entries(files).map(([name,data])=>({name,data:typeof data==='string'?encoder.encode(data):data})));
}
async function downloadReport(r){try{const blob=makeReport(r),url=URL.createObjectURL(blob),a=document.createElement('a');a.href=url;a.download=reportName(r);a.click();setTimeout(()=>URL.revokeObjectURL(url),3000);}catch(err){toast(r.draftExport?'Không tạo được Excel bản nháp. Dữ liệu vẫn được giữ, thử lại.':'Không tạo được báo cáo Excel. Có thể tải lại từ lịch sử.');}}
