// 02 刻字: first-piece dimensions + 100% visual checks. No inferred drawing tolerances.
const MARK_CHECKS=[
 {id:'mheight',number:1,risk:2,cn:'刻字高度（物料号）',vi:'Chiều cao chữ mã liệu',standard:'6±1 mm (5–7 mm)',frequency:'首件 / Mẫu đầu',tool:'卷尺 / Thước cuộn',photos:[['measure','测量照片 / Ảnh đo chiều cao mã liệu']]},
 {id:'mlogo',number:2,risk:2,cn:'刻字高度（标识）',vi:'Chiều cao ký hiệu',standard:'18±1 mm (17–19 mm)',frequency:'首件 / Mẫu đầu',tool:'卷尺 / Thước cuộn',photos:[['measure','测量照片 / Ảnh đo ký hiệu']]},
 {id:'mposition',number:3,risk:2,cn:'刻字位置尺寸',vi:'Kích thước vị trí khắc',standard:'依图示 ±3 mm / Theo bản vẽ ±3 mm',frequency:'首件 / Mẫu đầu',tool:'卷尺 / Thước cuộn + 图示 / Bản vẽ',photos:[]},
 {id:'mclarity',number:4,risk:2,cn:'刻字清晰度',vi:'Độ rõ nét chữ khắc',standard:'500 mm 距离、正常日光条件下清晰可读 / Đọc rõ ở 500 mm, ánh sáng ban ngày bình thường',frequency:'每班 100% / Mỗi ca 100%',tool:'目视 / Mắt thường',photos:[],visual:true},
 {id:'mcorrect',number:5,risk:1,cn:'刻字正确性',vi:'Tính chính xác nội dung khắc',standard:'无重影、无刻反、无漏刻、无错刻 / Không chồng, ngược, thiếu, sai chữ',frequency:'每班 100% / Mỗi ca 100%',tool:'目视 / Mắt thường + 对照 / Đối chiếu',photos:[['representative','实物刻字照片 / Ảnh toàn bộ nội dung khắc']],visual:true},
 {id:'msurface',number:6,risk:2,cn:'刻字表面',vi:'Bề mặt khắc chữ',standard:'刻字表面无明显毛刺 / Không ba via rõ rệt',frequency:'每班 100% / Mỗi ca 100%',tool:'目视 / Mắt thường',photos:[],visual:true}
];
const MARK_DEFECTS=[['ghost','重影 / Khắc chồng, bóng chữ'],['reverse','刻反 / Khắc ngược'],['missing','漏刻 / Khắc thiếu'],['wrong','错刻 / Khắc sai']];
function markVisualStatus(id,f={},qty){
 if(['pass','ng'].includes(f.visual))return f.visual;
 if(integer(f.ng)&&Number(f.ng)>0||id==='mcorrect'&&MARK_DEFECTS.some(([k])=>f.defects?.[k]==='found'))return 'ng';
 if(qty!==null&&integer(f.checked)&&Number(f.checked)===qty&&integer(f.ng)&&Number(f.ng)===0&&(id!=='mclarity'||f.condition===true)&&(id!=='mcorrect'||MARK_DEFECTS.every(([k])=>f.defects?.[k]==='none')))return 'pass';
 return '';
}
const markingPart=(d,catalog)=>(catalog.markingParts||[]).find(x=>x.pn===normPN(d.basic?.pn)&&(!projectGroup(d.basic?.project)||projectGroup(x.project)===projectGroup(d.basic?.project))); 
const markExpected=(d,catalog)=>markingPart(d,catalog)?.expected||d.marking?.expected||'';
const markKeys=f=>{const keys=Object.keys(f?.dimensions||{}).filter(k=>/^[1-9]\d{0,2}$/.test(k)).sort((a,b)=>+a-+b);return keys.length>=2?keys:[...new Set([...keys,'1','2'])].sort((a,b)=>+a-+b);};
// Display order follows the confirmed drawing; stable storage keys retain all prior measurements.
const MARK_POINT_ORDER={'314-04385':['3','2','1']};
const markPositionKeys=(part,f)=>part?.dimensions?.length?(MARK_POINT_ORDER[part.pn]||part.dimensions.map((_,i)=>String(i+1))):markKeys(f);
const markPositionNominal=(part,f,k)=>part?.dimensions?.length?part.dimensions[Number(k)-1]:(f?.dimensions?.[k]?.nominal??'');
const markPointNumber=(pn,k)=>{const order=MARK_POINT_ORDER[normPN(pn)];return order&&order.includes(k)?order.indexOf(k)+1:k;};
const markPositionRange=value=>{const n=decimal(value);return n===null?null:{low:Number((n-3).toFixed(6)),high:Number((n+3).toFixed(6))};};
const markSampleCount=d=>Math.max(1,Math.min(500,Math.floor(Number(d.basic?.sampleQty)||1)));
const markHeightField=n=>n===1?'actual':'measurements.'+n;
const markHeightPhoto=n=>n===1?'measure':'measure-'+n;
const markPositionField=(n,k)=>n===1?'dimensions.'+k+'.actual':'samplePositions.'+n+'.'+k;
const markPositionPhoto=(n,k)=>n===1?'position-'+k:'position-'+n+'-'+k;
const markHeightValue=(f,n)=>n===1?f.actual:f.measurements?.[n];
const markPositionValue=(f,n,k)=>n===1?f.dimensions?.[k]?.actual:f.samplePositions?.[n]?.[k];
const markSampleLabel=n=>'样品 '+n+' / Mẫu '+n;
const markCode=s=>String(s??'').trim().replace(/\r\n/g,'\n'); // Preserve case, punctuation and internal spaces.
// Compare exactly as the inspection rule does; suggestions are not a judgment.
function markCodeComparison(expected,actual){
 const e=markCode(expected),a=markCode(actual);
 const status=!e||!a?'pending':e===a?'pass':'ng';
 // Align short codes so one omitted or added character does not mark all following characters wrong.
 const E=Array.from(e),A=Array.from(a),max=160,truncated=E.length>max||A.length>max;
 const x=E.slice(0,max),y=A.slice(0,max),m=x.length,n=y.length;
 const dp=Array.from({length:m+1},()=>Array(n+1).fill(0));
 for(let i=0;i<=m;i++)dp[i][0]=i;for(let j=0;j<=n;j++)dp[0][j]=j;
 for(let i=1;i<=m;i++)for(let j=1;j<=n;j++)dp[i][j]=Math.min(dp[i-1][j]+1,dp[i][j-1]+1,dp[i-1][j-1]+(x[i-1]===y[j-1]?0:1));
 const pairs=[];let i=m,j=n;
 while(i||j){
  if(i&&j&&dp[i][j]===dp[i-1][j-1]+(x[i-1]===y[j-1]?0:1)){pairs.push({expected:x[i-1],actual:y[j-1],match:x[i-1]===y[j-1]});i--;j--;}
  else if(i&&dp[i][j]===dp[i-1][j]+1){pairs.push({expected:x[i-1],actual:'',match:false});i--;}
  else{pairs.push({expected:'',actual:y[j-1],match:false});j--;}
 }
 return {status,expected:e,actual:a,pairs:pairs.reverse(),truncated};
}
function markCodeSuggestions(catalog,typed,expected=''){
 const query=markCode(typed).toLowerCase();if(query.length<2)return [];
 const codes=[...new Set([...(catalog.markingParts||[]).map(x=>x.expected),expected].filter(Boolean))];
 return codes.filter(code=>code.toLowerCase().includes(query)).sort((a,b)=>{
  const rank=code=>code.toLowerCase()===query?0:code.toLowerCase().startsWith(query)?1:2;
  return rank(a)-rank(b)||a.localeCompare(b);
 }).slice(0,8);
}
function evaluateMarking(d,catalog){
 const b=d.basic||{},m=d.marking||{},part=markingPart(d,catalog),fixed=!!part?.dimensions?.length,issues=[],checks=[];
 const add=(label,path,step=0,kind='field',hint='',id=null)=>issues.push({label,path,step,kind,hint,id,sample:id?'lot':null});
 for(const k of ['order','pn','lot','revision','date','inspector','submittedQty'])if(!textVal(String(b[k]??'')))add(BASIC_LABELS[k], 'basic.'+k,0,'field','Điền theo công đơn.');
 const listed=(catalog.markingParts||[]).find(x=>x.pn===normPN(b.pn));
 if(listed&&projectGroup(b.project)&&projectGroup(listed.project)!==projectGroup(b.project))add('项目与图号不一致 / P/N không thuộc hạng mục đã chọn','basic.pn',0,'field','Chọn đúng hạng mục '+projectGroup(listed.project)+'.');
 const count=markSampleCount(d);
 if(!integer(b.sampleQty)||Number(b.sampleQty)<1||Number(b.sampleQty)>500)add('首件数量 / Số mẫu đo phải là số nguyên từ 1 đến 500','basic.sampleQty',0);
 const qty=integer(b.submittedQty)&&Number(b.submittedQty)>0?Number(b.submittedQty):null;
 if(qty!==null&&count>qty)add('首件数量 / SL mẫu đo không được vượt SL gửi kiểm','basic.sampleQty',0);
 if(qty===null&&textVal(String(b.submittedQty??'')))add('送检数量 / SL gửi kiểm phải là số nguyên dương','basic.submittedQty',0,'field','Nhập số sản phẩm của lô/ca này.');
 if(textVal(String(b.orderQty??''))&&(!integer(b.orderQty)||qty!==null&&Number(b.orderQty)<qty))add('订单数量 / SL đơn phải ≥ SL gửi kiểm','basic.orderQty',0);
 if(!hasPhoto(d.workPhoto))add('完整工单照片 / Ảnh toàn bộ công đơn','workPhoto',0,'photo','Chụp toàn bộ phiếu chứa QR và thông tin.');
 if(!d.orderConfirmed)add('工单已核对 / Xác nhận đối chiếu công đơn','orderConfirmed',0);
 if(!textVal(d.drawingRef))add('受控刻字图纸依据 / Mã và phiên bản bản vẽ khắc chữ','drawingRef',1,'field','Lấy từ tài liệu đã được duyệt.');
 if(!part&&!hasPhoto(m.referencePhoto))add('刻字图示 / Ảnh bản vẽ hoặc tài liệu khắc chữ chuẩn','marking.referencePhoto',1,'photo','Lưu đúng trang có vị trí, hướng, nội dung và kích thước khắc.');
 if(!textVal(markExpected(d,catalog)))add('标准刻字内容 / Nội dung khắc chuẩn','marking.expected',1,'field','Đọc đúng nội dung từ bản vẽ/công đơn đã duyệt; không mặc định mã P/N.');
 if(!d.drawingConfirmed)add('图纸及刻字内容已核对 / Xác nhận đối chiếu bản vẽ và nội dung khắc','drawingConfirmed',1);
 const baseMissing=issues.map(x=>x.label);
 for(const c of MARK_CHECKS){
  const e=d.lotChecks?.[c.id]||{},f=e.fields||{},p=e.photos||{},local=[],details=[];let fail=false;
  const issue=(label,path,kind='field',hint='')=>{const item={label,path:'lotChecks.'+c.id+'.'+path,step:2,kind,hint,id:c.id,sample:Number(label.match(/^样品 (\d+)/)?.[1])||'lot'};issues.push(item);local.push(item);};
  const photo=(key,label)=>{if(!hasPhoto(p[key]))issue(label,'photos.'+key,'photo','Chụp ảnh đúng mục và lưu bằng chứng.');};
  const num=(key,label)=>{const n=decimal(f[key]);if(n===null)issue(label,'fields.'+key,'field','Nhập số không âm, đúng đơn vị mm.');return n;};
  if(c.id==='mheight'||c.id==='mlogo'){
   const low=c.id==='mheight'?5:17,high=c.id==='mheight'?7:19;
   for(let n=1;n<=count;n++){
    const raw=markHeightValue(f,n),x=decimal(raw),label=markSampleLabel(n);
    if(x===null)issue(label+' · 实测值 / Số đo thực tế (mm)','fields.'+markHeightField(n),'field','Nhập số không âm, đúng đơn vị mm.');
    if(x!==null&&(x<low||x>high))fail=true;
    details.push({sample:n,actual:raw??'',low,high,unit:'mm',code:x===null?'pending':x<low||x>high?'ng':'pass'});
    photo(markHeightPhoto(n),label+' · '+c.photos[0][1]);
   }
  }else if(c.id==='mposition'){
   const keys=markPositionKeys(part,f);
   for(const [i,k] of keys.entries()){
    const row=f.dimensions?.[k]||{},label='尺寸 '+(i+1)+' / Điểm đo '+(i+1),prefix='fields.dimensions.'+k+'.',nom=decimal(markPositionNominal(part,f,k));
    if(!fixed&&!textVal(row.label))issue(label+' · 点位 / Điểm chuẩn',prefix+'label','field','Ghi ký hiệu hoặc vị trí đúng bản vẽ.');
    if(nom===null)issue(label+' · 标准 / Kích thước chuẩn (mm)',prefix+'nominal','field','Đọc từ bản vẽ đã duyệt; không tự đặt giá trị.');
    for(let n=1;n<=count;n++){
     const raw=markPositionValue(f,n,k),actual=decimal(raw),sampleLabel=markSampleLabel(n)+' · '+label;
     if(actual===null)issue(sampleLabel+' · 实测 / Số đo thực tế (mm)','fields.'+markPositionField(n,k));
     if(nom!==null&&actual!==null&&Math.abs(actual-nom)>3+1e-9)fail=true;
     photo(markPositionPhoto(n,k),sampleLabel+' · 测量照片 / Ảnh đo vị trí');
     details.push({sample:n,point:i+1,key:k,label:fixed?'图示尺寸 '+(i+1)+' / Kích thước '+(i+1):(row.label||label),nominal:markPositionNominal(part,f,k),actual:raw??'',tolerance:3,low:markPositionRange(nom)?.low??null,high:markPositionRange(nom)?.high??null,delta:nom!==null&&actual!==null?actual-nom:null,code:nom===null||actual===null?'pending':Math.abs(actual-nom)>3+1e-9?'ng':'pass'});
    }
   }
  }else{
   const visual=markVisualStatus(c.id,f,qty);
   if(!visual)issue('外观判定 / Kết quả ngoại quan OK hoặc NG','fields.visual','field','Kiểm 100% theo tiêu chuẩn rồi chọn OK hoặc NG.');
   if(visual==='ng')fail=true;
   details.push({visual});
   if(c.id==='mcorrect'){
    const expected=markExpected(d,catalog);
    if(!textVal(f.actual))issue('实物刻字 / Nội dung khắc đọc từ mẫu đầu','fields.actual','field','Đọc trực tiếp trên sản phẩm, nhập nguyên văn.');
    else if(textVal(expected)&&markCode(f.actual)!==markCode(expected)){
     fail=true;
     if(visual==='pass')issue('编码不一致 / Mã thực tế không khớp, chọn NG','fields.visual','field','Không được đánh giá OK khi mã trên bản vẽ và thực tế khác nhau.');
    }
    details.push({expected,actual:f.actual||''});
    photo('representative',c.photos[0][1]);
   }
  }

  checks.push({id:c.id,sample:'lot',code:fail?'ng':local.length?'pending':'pass',issues:local,missing:local.map(x=>x.label),details});
 }
 const ng=checks.filter(x=>x.code==='ng').length,pending=checks.filter(x=>x.missing.length).length;
 return {part,missing:baseMissing,issues,checks,ng,pending,review:0,done:checks.filter(x=>!x.missing.length).length,total:6,status:ng?'NG':issues.length?'HOLD':'REVIEW'};
}
function workflowEvaluate(d,catalog){return d.process==='marking'?evaluateMarking(d,catalog):evaluate(d,catalog);}
