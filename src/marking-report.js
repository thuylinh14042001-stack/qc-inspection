// Populate the user-supplied 3-刻号检验记录.xlsx. Two identical forms on the
// original worksheet are filled as two copies of the same inspection.
function makeMarkingReport(r){
 const b=r.basic,ev=r.summary||evaluateMarking(r,catalog),m=r.marking||{},cells={},ink=[];
 const rows=[8,9,10,12,13,14],cols='HIJKLM',count=markSampleCount(r);
 const pointCount=(ev.checks.find(x=>x.id==='mposition')?.details||[]).reduce((n,v,i)=>Math.max(n,v.point??i+1),0);
 // Position standards use the same controlled point order as the checklist.
 // Keep missing standards blank rather than deriving them from the actual readings.
 const positionStandard=v=>decimal(v?.nominal)!==null?String(v.nominal).trim()+' ±3':'';
 function value(addr,v){cells[addr]=v??'';}
 const set=(offset,col,row,v)=>value(col+(row+offset),v);
 let reportStatus=ev.status==='NG'?'□ 合格/Đạt      ☑ 不合格/Không đạt':ev.status==='REVIEW'?'☑ 合格/Đạt      □ 不合格/Không đạt  (待PQE复核)':'□ 合格/Đạt      □ 不合格/Không đạt  HOLD / Chờ bổ sung';
 if(r.draftExport)reportStatus='草稿 / BẢN NHÁP · '+(ev.status==='NG'?'NG / Không đạt':ev.status==='HOLD'?'HOLD / Thiếu dữ liệu':'待PQE复核 / Chờ PQE xác minh')+' · 未提交 / Chưa nộp';
 for(const off of [0,20]){
  [['D',3,b.customer],['I',3,b.name],['N',3,b.submittedQty],['D',4,b.pn],['I',4,b.date],['N',4,b.sampleQty??''],['A',16,'Kết quả/综合判定﹕  '+reportStatus],['H',17,b.inspector],['M',15,reportNotes(r)]].forEach(([c,row,v])=>set(off,c,row,v));
  set(off,'J',17,'审核员 / Người duyệt');
  set(off,'L',17,r.reviewerSigned===true?r.reviewer||'':r.reviewer?'Chờ duyệt: '+r.reviewer:'');
  const signer=reportInspectorInk(r),reviewer=reportReviewerInk(r);
  if(signer)ink.push({address:'H'+(17+off),key:signer,label:b.inspector,width:140,height:35});
  if(reviewer)ink.push({address:'L'+(17+off),key:reviewer,label:r.reviewer,width:82,height:35});
  for(const [i,c] of MARK_CHECKS.entries()){
   const row=rows[i],out=ev.checks.find(x=>x.id===c.id)||{code:'pending',details:[],issues:[]},f=r.lotChecks?.[c.id]?.fields||{};
   const notes=out.code==='pending'||out.missing?.length?'待补充 / Thiếu dữ liệu':'';
   if(c.id==='mheight'||c.id==='mlogo'){
    for(let n=1;n<=Math.min(count,6);n++){
     const raw=markHeightValue(f,n);
     set(off,cols[n-1],row,decimal(raw)!==null?decimal(raw):raw??'');
    }
   }else if(c.id==='mposition'){
    const ds=out.details||[];
    // The original form has two standard cells (G10/G11); populate both
    // copies using the exact same detail points as the measurement columns.
    for(let point=1;point<=2;point++){
     const detail=ds.find((v,j)=>(v.point??j+1)===point);
     set(off,'G',row+point-1,positionStandard(detail));
    }
    ds.forEach((v,j)=>{
     const point=v.point??j+1,n=v.sample??1;
     if(n>6||point>2)return;
     const rr=row+point-1,cl=cols[n-1];
     set(off,cl,rr,decimal(v.actual)!==null?decimal(v.actual):v.actual??'');
    });
   }else if(c.id==='mcorrect'){
    set(off,'H',row,f.actual||'');
    set(off,'I',row,visualMark(out.code));
   }else{
    set(off,'H',row,visualMark(out.code));
   }
   set(off,'N',row,out.code==='pass'?'OK':'');
   set(off,'O',row,out.code==='ng'?'V':'');
   set(off,'P',row,notes+((i<3&&(count>6||pointCount>2))?'\n详见测量明细 / Xem chi tiết':''));
  }
 }
 for(const [address,v] of Object.entries(cells)){if(v==='V'||v==='OK')ink.push({address,key:v});}
 const enc=new TextEncoder(),dec=new TextDecoder(),files=Object.entries(MARK_REPORT_TEMPLATE).map(([name,b64])=>({name,data:Uint8Array.from(atob(b64),x=>x.charCodeAt(0))}));
 const sh=files.find(x=>x.name==='xl/worksheets/sheet1.xml');
 let xml=dec.decode(sh.data);
 for(const [address,v] of Object.entries(cells)){
  const rx=new RegExp('<c\\b(?=[^>]*\\br="'+address+'")([^>]*?)(?:\\/>|>[\\s\\S]*?<\\/c>)');
  if(!rx.test(xml))throw new Error('Không tìm thấy ô mẫu '+address);
  xml=xml.replace(rx,(_,attr)=>{attr=attr.replace(/\s+t="[^"]*"/g,'');return typeof v==='number'&&Number.isFinite(v)?'<c'+attr+'><v>'+v+'</v></c>':'<c'+attr+' t="inlineStr"><is><t xml:space="preserve">'+xmlText(v)+'</t></is></c>';});
 }
 // Open at the top of the original form, not the second copy.
 xml=xml.replace(/ topLeftCell="[^"]+"/,' topLeftCell="A1"').replace(/activeCell="[^"]+"/,'activeCell="A1"').replace(/sqref="[^"]+"/,'sqref="A1"');
 xml=xml.replace(/(<row r="(?:17|37)"[^>]*? ht=")[\d.]+/g,(_,a)=>a+'36');
 sh.data=enc.encode(xml);
 // Keep the supplied report's two forms; attach a complete measurement table when
 // the original six sample columns or two position rows cannot hold all readings.
 if(count>6||pointCount>2){
  const data=[['样品 / Mẫu','检验项目 / Mục kiểm','点位 / Điểm','标准 / Chuẩn mm','实测 / Số đo mm','判定 / Kết quả','照片ID / Ảnh']];
  for(const id of ['mheight','mlogo','mposition']){
   const c=MARK_CHECKS.find(x=>x.id===id),out=ev.checks.find(x=>x.id===id),photos=r.lotChecks?.[id]?.photos||{};
   (out?.details||[]).forEach((v,i)=>{
    const n=v.sample??1,point=v.point??i+1,key=id==='mposition'?markPositionPhoto(n,v.key??point):markHeightPhoto(n);
    const standard=id==='mposition'?positionStandard(v):String(v.low??'')+'–'+String(v.high??'');
    data.push([n,c.cn+' / '+c.vi,id==='mposition'?point:'',standard,decimal(v.actual)===null?'':decimal(v.actual),v.code==='ng'?'NG':v.code==='pending'?'待检 / Chưa đủ':v.code==='pass'?'OK':resultLabel(out.code),photos[key]?.id||'']);
   });
  }
  const rowxml=data.map((row,i)=>'<row r="'+(i+1)+'">'+row.map((v,j)=>{const address='ABCDEFG'[j]+(i+1);return typeof v==='number'?'<c r="'+address+'"><v>'+v+'</v></c>':'<c r="'+address+'" t="inlineStr"><is><t xml:space="preserve">'+xmlText(v)+'</t></is></c>';}).join('')+'</row>').join('');
  const sheet='<?xml version="1.0" encoding="UTF-8"?><worksheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main"><sheetViews><sheetView workbookViewId="0"><pane ySplit="1" topLeftCell="A2" activePane="bottomLeft" state="frozen"/></sheetView></sheetViews><cols><col min="1" max="1" width="16" customWidth="1"/><col min="2" max="2" width="48" customWidth="1"/><col min="3" max="6" width="19" customWidth="1"/><col min="7" max="7" width="42" customWidth="1"/></cols><sheetData>'+rowxml+'</sheetData><autoFilter ref="A1:G'+data.length+'"/></worksheet>';
  const mutate=(name,fn)=>{const f=files.find(x=>x.name===name);f.data=enc.encode(fn(dec.decode(f.data)));};
  mutate('xl/workbook.xml',x=>x.replace('</sheets>','<sheet name="测量明细" sheetId="3" r:id="rIdMarkDetail"/></sheets>'));
  mutate('xl/_rels/workbook.xml.rels',x=>x.replace('</Relationships>','<Relationship Id="rIdMarkDetail" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/worksheet" Target="worksheets/sheet2.xml"/></Relationships>'));
  mutate('[Content_Types].xml',x=>x.replace('</Types>','<Override PartName="/xl/worksheets/sheet2.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/></Types>'));
  files.push({name:'xl/worksheets/sheet2.xml',data:enc.encode(sheet)});
 }
 const map=Object.fromEntries(files.map(f=>[f.name,f.data]));
 reportInk(map,1,ink,[50,45,47,54,66,74,82,69,66,76,63,82,73,61,65,85]);
 return zipFiles(Object.entries(map).map(([name,data])=>({name,data:typeof data==='string'?enc.encode(data):data})));
}
