const CHECKS=[
{id:'material',risk:1,cn:'压铆螺母使用正确',vi:'Đúng chủng loại đai ốc / bu lông',riskText:'Sai liệu, sai ren, không thể lắp ráp',method:'Đối chiếu BOM / bản vẽ và nhãn liệu. Ghi mã dự kiến và mã thực tế, lô + quy cách. Chụp rõ nhãn và linh kiện.',fields:[['expected','BOM要求物料编码 / Mã theo BOM'],['actual','实物物料编码 / Mã thực tế'],['batch','物料批次 / Lô liệu'],['spec','规格 / Quy cách ren, chiều dài, vật liệu']],photos:[['label','标签与实物 / Nhãn và linh kiện']]},
{id:'position',risk:1,cn:'压铆位置、数量、方向正确',vi:'Đúng vị trí, số lượng và hướng',riskText:'漏压 / 错压 / 反压 – Thiếu, sai, ép ngược',method:'Đối chiếu từng điểm trên hình. Ghi mã vị trí, mặt chuẩn; đếm theo loại linh kiện. Chụp toàn bộ mặt trước và sau.',fields:[['positions','检验位置 / Vị trí đã kiểm (A1, A2...)'],['expectedCount','要求数量 / Số lượng theo bản vẽ','int'],['actualCount','实物数量 / Số lượng thực tế','int'],['expectedTypes','图纸分类数量 / Số lượng theo mã (M6:2; M8:3)'],['actualTypes','实物分类数量 / Số lượng thực tế theo mã'],['position','位置对比 / Đối chiếu vị trí','match'],['direction','方向对比 / Đối chiếu hướng','match'],['datum','基准面 / Mặt chuẩn']],photos:[['front','正面全图 / Toàn bộ mặt trước'],['back','背面全图 / Toàn bộ mặt sau']]},
{id:'structure',risk:1,cn:'压铆表面平整，无鼓包、裂纹或撕裂',vi:'Bề mặt phẳng, không phồng, nứt, rách',riskText:'Suy giảm độ bền, gãy hoặc bung khi lắp',method:'Kiểm tra khu vực xung quanh mỗi điểm ép. Chọn riêng từng đặc tính; chụp cận rõ bề mặt.',fields:[['flat','平整 / Phẳng','match'],['bulge','鼓包 / Phồng','defect'],['crack','裂纹 / Nứt','defect'],['tear','材料撕裂 / Rách vật liệu','defect'],['positions','检查位置 / Vị trí đã kiểm']],photos:[['detail','压铆区域近照 / Cận cảnh vùng ép']]},
{id:'thread',risk:1,cn:'螺纹有效，通规、止规符合要求',vi:'Ren đạt, GO và NO-GO đúng tiêu chuẩn',riskText:'Không lắp được vít, kẹt ren, biến dạng ren',method:'Xác nhận dưỡng phù hợp ren trong/ngoài và cấp dung sai. Kiểm cả GO và NO-GO theo tiêu chuẩn đã duyệt; không dùng lực quá mức.',fields:[['spec','螺纹规格 / Quy cách & cấp dung sai'],['gauge','量具编号 / Mã dưỡng còn hiệu chuẩn'],['rule','判定依据 / Tiêu chuẩn và giới hạn NO-GO'],['locations','检查位置 / Vị trí đã kiểm'],['go','通规 GO','go'],['nogo','止规 NO-GO','nogo']],photos:[['goPhoto','通规实检 / GO thực tế'],['nogoPhoto','止规实检 / NO-GO thực tế']]},
{id:'height',risk:2,cn:'压铆后凸起高度 ≤ 0.02 mm',vi:'Chiều cao lồi sau ép ≤ 0,02 mm',riskText:'Không lắp sát hoặc sai kích thước tổ hợp',method:'Dùng phương pháp và dụng cụ đo đã xác nhận khả năng đo 0,02 mm. Ghi từng vị trí và kết quả; hệ thống lấy MAX.',fields:[['gauge','量具编号 / Mã dụng cụ'],['datum','测量基准 / Mặt chuẩn'],['readings','位置:实测值 mm / Vị trí:số đo (VD A1:0.015; A2:0.020)','readings']],photos:[['measure','量具与读数 / Vị trí đo và số đọc']]},
{id:'gap',risk:2,cn:'HFHS-M10 螺栓端部缝隙 ≤ 0.1 mm',vi:'Khe hở đầu bu lông HFHS-M10 ≤ 0,1 mm',riskText:'Bu lông nghiêng, liên kết không sát',method:'Xác định loại HFHS-M10. Đo quanh vị trí xác định trên bản vẽ, ghi giá trị lớn nhất; nếu không có HFHS-M10 phải có căn cứ.',applicable:true,fields:[['gauge','量具编号 / Mã dụng cụ'],['datum','测量位置 / Điểm và mặt chuẩn đo'],['readings','位置:实测值 mm / Vị trí:số đo (VD A:0.05; B:0.10)','readings']],photos:[['measure','缝隙测量 / Ảnh phép đo khe hở']]},
{id:'coating',risk:2,cn:'无镀层起皮、脱落现象',vi:'Không bong tróc hoặc bong lớp mạ',riskText:'Lộ nền kim loại, ăn mòn, lỗi ngoại quan',method:'Kiểm tra vùng ép và vùng tiếp xúc khuôn. Đối chiếu mẫu ngoại quan được phê duyệt.',fields:[['peel','起皮 / Bong rộp','defect'],['flake','脱落 / Bong lớp mạ','defect'],['locations','区域 / Khu vực đã kiểm']],photos:[['detail','镀层近照 / Ảnh lớp mạ vùng ép']]},
{id:'appearance',risk:3,cn:'产品及螺母表面无明显划伤、碰伤、压伤',vi:'Không xước, va đập hoặc dập rõ rệt',riskText:'Khiếu nại ngoại quan, hư lớp bảo vệ',method:'Đối chiếu mẫu giới hạn ngoại quan và kiểm cả sản phẩm lẫn linh kiện ép.',fields:[['scratch','划伤 / Xước','defect'],['impact','碰伤 / Va đập','defect'],['dent','压伤 / Dập','defect'],['reference','限度样品 / Mã tiêu chuẩn hoặc mẫu giới hạn']],photos:[['defect','不良证据 / Ảnh NG nếu có','ng']]},
{id:'push',risk:1,cn:'推出力 / Push-out',vi:'Lực đẩy ra (N)',riskText:'Linh kiện bị bật ra khỏi tấm',method:'Thử theo phương pháp, mẫu và tần suất đã duyệt. Ghi giới hạn tối thiểu, kết quả thiết bị và ảnh gá thử. Mẫu phá hủy phải cách ly.',lot:true,applicable:true,unit:'N',fields:[['reference','标准来源 / Tiêu chuẩn & phương pháp'],['sample','试验样品及位置 / Mã mẫu & vị trí thử'],['gauge','设备编号 / Mã thiết bị'],['limit','最小标准 N / Giới hạn tối thiểu N','number'],['actual','实测 N / Kết quả thực tế N','number'],['mode','失效模式 / Dạng phá hủy hoặc kết quả'],['isolated','试样隔离 / Đã cách ly mẫu thử','yes']],photos:[['test','试验工装与读数 / Ảnh gá và kết quả']]},
{id:'torque',risk:1,cn:'扭出力 / Torque-out',vi:'Mô-men xoắn bung (N·m)',riskText:'Linh kiện xoay khi khách hàng siết vít',method:'Thử theo tiêu chuẩn đã duyệt, không dùng lực siết lắp ráp thay cho phép thử torque-out. Ghi kết quả, ảnh gá và cách ly mẫu.',lot:true,applicable:true,unit:'N·m',fields:[['reference','标准来源 / Tiêu chuẩn & phương pháp'],['sample','试验样品及位置 / Mã mẫu & vị trí thử'],['gauge','设备编号 / Mã thiết bị'],['limit','最小标准 N·m / Giới hạn tối thiểu N·m','number'],['actual','实测 N·m / Kết quả thực tế N·m','number'],['mode','失效模式 / Dạng phá hủy hoặc kết quả'],['isolated','试样隔离 / Đã cách ly mẫu thử','yes']],photos:[['test','试验工装与读数 / Ảnh gá và kết quả']]}
];
const exactRows=[
 ['height','压铆后凸起高度≤0.02mm','Chiều cao lồi sau khi ép tán'],
 ['material','压铆螺母使用正确','Đai ốc tán ép được sử dụng đúng'],
 ['position','压铆位置、数量、方向正确','Vị trí, số lượng và hướng tán ép đúng'],
 ['gap','HFHS-M10 螺栓端部缝隙≤0.1mm','Khe hở tại đầu bu lông'],
 ['coating','无镀层起皮、脱落现象','Không có hiện tượng bong tróc hoặc bong lớp mạ'],
 ['structure','压铆部位表面应平整，无鼓包、无裂纹或材料撕裂','Bề mặt vị trí ép tán phải phẳng, không có phồng, không có nứt hoặc rách vật liệu'],
 ['appearance','产品及螺母表面无明显划伤、碰伤、压伤','Bề mặt sản phẩm và đai ốc không có vết xước, va đập hoặc vết dập rõ rệt'],
 ['thread','螺纹有效，通规应顺畅通过，止规不得通过','Ren đạt, dưỡng GO phải đi qua trơn tru, dưỡng NO-GO không được đi qua'],
 ['push','推出力','Lực đẩy ra'],
 ['torque','扭出力','Lực xoắn bung']
];
CHECKS.sort((a,b)=>exactRows.findIndex(x=>x[0]===a.id)-exactRows.findIndex(x=>x[0]===b.id));
CHECKS.forEach((c,i)=>{c.number=i+1;c.cn=exactRows[i][1];c.vi=exactRows[i][2];});
// Checklist v2: only measurements and actual comparisons are entered; BOM and
// force thresholds are controlled server-side from the selected drawing and Workbook1.
const AREA_OPTIONS=[['front','正面压铆处 / Vị trí ép tán mặt trước'],['back','背面压铆处 / Vị trí ép tán mặt sau'],['whole','产品整体 / Toàn bộ sản phẩm']];
const byId=Object.fromEntries(CHECKS.map(c=>[c.id,c]));
Object.assign(byId.height,{fields:[],photos:[],method:'实测值 mm / số đo (VD 0.015; 0.020)。Mỗi ô nhập số đo có ảnh tương ứng. Có thể thêm điểm đo.'});
Object.assign(byId.material,{fields:[],photos:[],method:'BOM 自动匹配 / Mã yêu cầu tự lấy từ bản vẽ. Đọc mã trên vật tư thực tế, gõ và chọn mã; chụp ảnh nhãn và linh kiện.'});
Object.assign(byId.position,{fields:[['position','位置对比 / Đối chiếu vị trí','match'],['direction','方向对比 / Đối chiếu hướng','match'],['marking','刻字对比 / Đối chiếu khắc chữ','match']],method:'Đếm thực tế theo từng mã vít, đối chiếu vị trí, hướng và khắc chữ với bản vẽ. Chụp cả hai mặt.'});
Object.assign(byId.gap,{fields:[],photos:[],applicable:false,method:'仅HFHS-M10适用 / Chỉ áp dụng khi bản vẽ có HFHS-M10. Nhập số đo khe hở và chụp ảnh tương ứng.'});
const CLINCH_VISUAL_IDS=['coating','structure','appearance'];
Object.assign(byId.coating,{fields:[],photos:[],visual:true,method:'Kiểm mặt trước, mặt sau vùng ép và toàn bộ sản phẩm. Không có hiện tượng bong tróc hoặc bong lớp mạ.'});
Object.assign(byId.structure,{fields:[],photos:[],visual:true,method:'Kiểm mặt trước, mặt sau vùng ép và toàn bộ sản phẩm. Bề mặt phải phẳng, không phồng, nứt hay rách.'});
Object.assign(byId.appearance,{fields:[],photos:[],visual:true,method:'Kiểm cả sản phẩm và đai ốc: không xước, va đập hoặc dập rõ rệt.'});
function clinchVisualStatus(id,f={}){
 if(['pass','ng'].includes(f.visual))return f.visual;
 // Preserve completed legacy drafts; partial legacy checks are not assumed OK.
 const keys=id==='coating'?['peel','flake']:id==='structure'?['bulge','crack','tear']:['scratch','impact','dent'];
 if(keys.some(k=>f[k]==='found')||(id==='structure'&&f.flat==='mismatch'))return 'ng';
 if(keys.every(k=>f[k]==='none')&&(id!=='structure'||f.flat==='match')&&(id==='appearance'||AREA_OPTIONS.every(([k])=>f.areas?.[k]===true)))return 'pass';
 return '';
}
Object.assign(byId.thread,{fields:byId.thread.fields.filter(f=>['go','nogo'].includes(f[0])),method:'Thực hiện GO và NO-GO theo tiêu chuẩn đã duyệt, chọn kết quả và chụp ảnh hai phép kiểm.'});
for(const c of [byId.push,byId.torque])Object.assign(c,{applicable:false,fields:[],photos:[],method:'按螺钉料号自动匹配标准 / Tự lấy tiêu chuẩn theo mã vít từ Workbook1.xlsx. Thực đo phải lớn hơn ngưỡng; bằng ngưỡng là NG. Cách ly mẫu phá hủy.'});
const SAMPLE_CHECKS=CHECKS.filter(x=>!x.lot), LOT_CHECKS=CHECKS.filter(x=>x.lot), opt={match:[['match','一致 / Khớp'],['mismatch','不一致 / Không khớp']],defect:[['none','无 / Không có'],['found','有 / Có lỗi']],go:[['pass','顺畅通过 / Đi qua theo tiêu chuẩn'],['fail','不通过或卡滞 / Không qua hoặc kẹt']],nogo:[['pass','符合止规限制 / Đúng giới hạn NO-GO'],['fail','超出止规限制 / Vượt giới hạn']],yes:[['yes','已隔离 / Đã cách ly'],['no','未隔离 / Chưa cách ly']]};
const textVal=v=>typeof v==='string'&&v.trim().length>0;
const numeric=v=>textVal(String(v??''))&&Number.isFinite(Number(v))&&Number(v)>=0;
const integer=v=>numeric(v)&&Number.isInteger(Number(v));
const hasPhoto=p=>p&&typeof p.id==='string'&&/^[a-f0-9-]{36}$/.test(p.id)&&typeof p.hash==='string';
// Display a consistent project family while preserving the original workbook keys.
function projectGroup(value){const v=String(value??'').trim().toUpperCase();return v.includes('9395')?'Eaton 9395':v==='R1'||v==='EATON R1'||v.includes('1.5MW')||v.includes('1.5W')?'Eaton 1.5MW':'';}
function stageProject(value,stage){const group=projectGroup(value);return group==='Eaton 1.5MW'&&stage!=='marking'?'Eaton R1':group;}
function normalizeCode(s){return String(s??'').trim().toUpperCase().replace(/[＊*]/g,'-').replace(/\s+/g,'').replace(/-ZI$/,'ZI');}
function decimal(v){let s=String(v??'').trim().replace(',','.');return /^(?:\d+(?:\.\d+)?|\.\d+)$/.test(s)&&Number.isFinite(+s)?+s:null}
function measurementKeys(f){let ids=Object.keys(f?.values||{}).filter(k=>/^[1-9]\d{0,3}$/.test(k)).sort((a,b)=>+a-+b);return ids.length?ids:['1'];}
function forceStandard(part,code,catalog){
 if(!part)return null;
 // The R1 attachment's part numbers match the 1.5MW group by fastener codes.
 const project=projectGroup(part.project)==='Eaton 9395'?'9395':projectGroup(part.project)==='Eaton 1.5MW'?'1.5MW':'';
 let rows=(catalog?.forceStandards||[]).filter(x=>x.project===project&&normalizeCode(x.code)===normalizeCode(code));
 if(part.thickness!=null)rows=rows.filter(x=>Number(x.thickness)===Number(part.thickness));
 if(!rows.length||new Set(rows.map(x=>x.push+'|'+x.torque)).size!==1)return null;
 return {project,code:normalizeCode(code),push:rows[0].push,torque:rows[0].torque,combinations:rows.map(x=>x.combination),thicknesses:rows.map(x=>x.thickness),source:catalog.forceSource};
}
function result(check,d={},ctx={}){
 let f=d.fields||{},p=d.photos||{},fail=false,missing=[],issues=[],review=false,max=null,details=[];
 const part=ctx.part,bom=part?.bom||[],catalog=ctx.catalog,real=check.id;
 const mark=(label,path='',kind='field',hint='')=>{missing.push(label);issues.push({label,path,kind,hint})};
 const requirePhoto=(key,label)=>{if(!hasPhoto(p[key]))mark(label,'photos.'+key,'photo','请拍摄清晰原图 / Chụp ảnh gốc đọc được, đúng mẫu và hạng mục.')};
 if(check.visual){
  const value=clinchVisualStatus(real,f);
  if(!value)mark('外观判定 / Kết quả ngoại quan OK hoặc NG','fields.visual','field','Kiểm theo tiêu chuẩn rồi chọn một kết quả.');
  return {code:value||'pending',missing,issues,details:[{visual:value}]};
 }
 if(real==='gap'&&bom.length&&!bom.some(x=>/^HFHS-M10-/.test(x.code))&&part?.link!=='mismatch')return {code:'na',missing:[],message:'图纸无HFHS-M10 / Bản vẽ không có HFHS-M10',details:[]};
 if(check.lot&&d.applicable==='no'){
  if(!textVal(d.basis)){mark('适用依据 / Căn cứ chưa tới tần suất thử','basis','field','注明控制计划及上次试验 / Ghi Control Plan, tần suất và lần thử gần nhất.');return {code:'pending',missing,issues,details:[]};}
  return {code:'review',missing:[],message:'待复核 / Chờ PQE xác nhận tần suất',details:[]};
 }
 for(const [key,label,type] of check.fields){
  const v=f[key];
  if(type==='int'?!integer(v):type==='number'?!numeric(v):opt[type]?!opt[type].some(o=>o[0]===v):!textVal(v))mark(label,'fields.'+key,'field',opt[type]?'请选择 / Chọn kết quả thực tế.':'请填写 / Điền thông tin hợp lệ.');
  if(['mismatch','found','fail','no'].includes(v)&&opt[type])fail=true;
 }
 if(real==='height'||real==='gap'){
  if(real==='gap'&&!bom.length)mark('未匹配图纸 / Chưa xác định phạm vi HFHS-M10','','drawing','请核对P/N / Kiểm tra P/N và bản vẽ được duyệt.');
  const limit=real==='height'?0.02:0.1;
  for(const [index,key] of measurementKeys(f).entries()){
   const raw=f.values?.[key],num=decimal(raw),point=index+1;details.push({key,actual:raw??'',limit});
   if(num===null)mark('实测值 '+point+' / Ô số đo '+point+' (mm)','fields.values.'+key,'field',raw===undefined||String(raw).trim()===''?'请输入实测值 / Nhập số đo thực tế (mm).':'数值格式错误 / Chỉ nhập số không âm, ví dụ 0.015.');
   else {max=max===null?num:Math.max(max,num);if(num>limit)fail=true;}
   requirePhoto('measure-'+key,'实测照片 '+point+' / Ảnh tương ứng ô số đo '+point);
  }
 }
 if(real==='material'||real==='position'||check.lot){
  if(!bom.length)mark('BOM 未匹配 / Chưa có BOM theo bản vẽ','','drawing','请确认图纸 / Đối chiếu P/N; PQE xác minh và bổ sung BOM.');
  if(part?.link==='mismatch')mark('图号不一致 / Bản vẽ sai P/N','','drawing','PQE 必须修正图纸链接 / PQE cần sửa liên kết tài liệu gốc; công nhân không tự đổi chuẩn.');
  if(part?.bomWarning&&real==='material')review=true;
 }
 if(real==='material'){
  for(const row of bom){
   const code=row.code,v=f.codes?.[code];details.push({code,actual:v??'',qty:row.qty,uncertain:!!row.uncertain});
   if(!textVal(v))mark('实际料号 / Mã vít thực tế của '+code,'fields.codes.'+code,'field','请输入或选择 / Đọc mã vật tư thực tế rồi gõ/chọn.');
   else if(row.uncertain&&normalizeCode(v)==='N/A')review=true;
   else if(normalizeCode(v)!==code)fail=true;
   requirePhoto('label-'+code,'标签与实物 / Ảnh nhãn và linh kiện '+code);
  }
 }
 if(real==='position'){
  for(const row of bom){
   const code=row.code,actual=f.counts?.[code];let qty=row.qty;
   if(qty==null){review=true;qty=integer(f.confirmedQty?.[code])?Number(f.confirmedQty[code]):null;if(qty===null)mark('BOM数量 / Số lượng chuẩn chưa xác nhận của '+code,'fields.confirmedQty.'+code,'field','按正式BOM / Nhập theo tài liệu BOM đã được xác minh.');if(!textVal(f.bomRef)&&!issues.some(x=>x.path==='fields.bomRef'))mark('BOM依据 / Căn cứ số lượng chuẩn','fields.bomRef','field','请输入文件编号、版本、页码 / Ghi mã tài liệu, phiên bản, trang.');}
   details.push({code,qty,actual:actual??'',sourceQty:row.qty});
   if(!integer(actual))mark('实物数量 / Số lượng thực tế '+code,'fields.counts.'+code,'field','请输入非负整数 / Đếm thực tế và nhập số nguyên không âm.');
   else if(qty!==null&&Number(actual)!==Number(qty))fail=true;
  }
 }
 if(check.lot){
  for(const row of bom){
   const code=row.code,st=forceStandard(part,code,catalog),limit=st?.[real],actual=f.actuals?.[code],num=decimal(actual);
   if(row.uncertain&&f.skip?.[code]===true){review=true;details.push({code,actual:'N/A',limit:limit??null,standard:st,skipped:true,basis:f.skipReason?.[code]||''});if(!textVal(f.skipReason?.[code]))mark('图纸确认依据 / Căn cứ không áp dụng '+code,'fields.skipReason.'+code,'field','注明正式图纸依据 / Ghi mã tài liệu, phiên bản để PQE xem xét.');continue;}
   details.push({code,actual:actual??'',limit:limit??null,standard:st});
   if(!st||!Number.isFinite(limit))mark('标准缺失 / Thiếu tiêu chuẩn '+code+' ('+check.unit+')','','standard','PQE 核实标准表 / PQE cần xác minh bảng tiêu chuẩn; không tự nhập ngưỡng.');
   if(num===null)mark('实测值 / Số đo thực tế '+code+' ('+check.unit+')','fields.actuals.'+code,'field','请填写有效数值 / Điền kết quả đo thực tế đúng đơn vị.');
   else if(Number.isFinite(limit)&&num<=limit)fail=true;
   requirePhoto('test-'+code,'试验照片 / Ảnh thử '+code);
  }
  if(part?.bomWarning)review=true;
 }
 for(const [key,label,need] of check.photos)if(need!=='ng'||fail)requirePhoto(key,label);
 if(fail)return {code:'ng',missing,issues,max,details};
 if(missing.length)return {code:'pending',missing,issues,max,details};
 return {code:review?'review':'pass',missing,issues,max,details};
}
function normPN(s){let m=String(s??'').toUpperCase().match(/314[-\s]?(\d{5})/);return m?'314-'+m[1]:String(s??'').trim().toUpperCase();}
const BASIC_LABELS={order:'订单号 / Mã đơn',pn:'产品图号 P/N / Mã bản vẽ',project:'项目 / Hạng mục',lot:'生产批号 / Lô sản xuất',revision:'图纸版本 / Phiên bản bản vẽ',date:'检验日期 / Ngày kiểm',inspector:'检验员 / Người kiểm',sampleQty:'抽检数量 / SL mẫu',submittedQty:'送检数量 / SL gửi kiểm',orderQty:'订单数量 / SL đơn'};
function evaluate(d,catalog){
 const b=d.basic||{},part=catalog.parts.find(x=>projectGroup(x.project)===projectGroup(b.project)&&x.pn===normPN(b.pn)),m=[],checks=[],issues=[];
 const base=(label,step,path,kind='field',hint='',sample=null,id=null)=>{m.push(label);issues.push({label,step,path,kind,hint,sample,id})};
 for(const k of ['order','pn','project','lot','revision','date','inspector','sampleQty','submittedQty'])if(!textVal(String(b[k]??'')))base(BASIC_LABELS[k],0,'basic.'+(k==='project'?'pn':k),'field',k==='project'?'请输入可匹配的P/N / P/N cần khớp danh mục để tự xác định hạng mục.':'请填写 / Điền thông tin theo công đơn.');
 if(!integer(b.sampleQty)||Number(b.sampleQty)<1||Number(b.sampleQty)>500){if(textVal(String(b.sampleQty??'')))base('抽检数量 / SL mẫu phải từ 1 đến 500',0,'basic.sampleQty','field','请输入1–500的整数 / Nhập số nguyên từ 1 đến 500.');else if(!issues.some(x=>x.path==='basic.sampleQty'))base(BASIC_LABELS.sampleQty,0,'basic.sampleQty');}
 if(!integer(b.submittedQty)||Number(b.submittedQty)<Number(b.sampleQty)){if(!issues.some(x=>x.path==='basic.submittedQty'))base('送检数量 / SL gửi kiểm phải ≥ SL mẫu',0,'basic.submittedQty','field','Nhập số nguyên; số gửi kiểm không nhỏ hơn số mẫu.');}
 if(textVal(b.orderQty)&&(!integer(b.orderQty)||Number(b.orderQty)<Number(b.submittedQty)))base('订单数量 / SL đơn phải ≥ SL gửi kiểm',0,'basic.orderQty','field','Đối chiếu lượng trên công đơn.');
 if(!hasPhoto(d.workPhoto))base('完整工单照片 / Ảnh toàn bộ công đơn',0,'workPhoto','photo','拍摄完整工单 / Chụp toàn bộ công đơn rõ QR và thông tin.');
 if(!d.orderConfirmed)base('工单已核对 / Xác nhận đối chiếu công đơn',0,'orderConfirmed','field','Đối chiếu công đơn rồi tích xác nhận.');
 if(!part)base('P/N未匹配 / Mã chưa thuộc hạng mục đã chọn',0,'basic.pn','field','Kiểm tra P/N trên công đơn và danh mục bản vẽ.');
 if(part?.link==='mismatch'&&(!textVal(d.drawingRef)||d.drawingRef.includes(part.sheet)||!d.drawingRef.includes(part.pn)))base('图号不一致 / Sheet sai mã P/N',1,'drawingRef','field','Cần tài liệu chính thức đúng '+part.pn+'; PQE xác minh.');
 if(!textVal(d.drawingRef))base('受控图纸依据 / Tài liệu đối chiếu',1,'drawingRef','field','Ghi mã bản vẽ và phiên bản đã xác nhận.');
 if(!d.drawingConfirmed)base('图纸已核对 / Xác nhận đối chiếu bản vẽ',1,'drawingConfirmed','field','Đối chiếu tài liệu rồi tích xác nhận.');
 const count=Math.min(Number(b.sampleQty)||0,500);
 if(part?.need==='N'){
  for(let n=1;n<=count;n++){
   let v=d.samples?.[n]?.noClinch||{},miss=[],found=[];
   const add=(label,path,kind,hint)=>{miss.push(label);found.push({label,path,kind,hint})};
   if(v.result!=='none'&&v.result!=='found')add('无压铆确认 / Kết quả xác nhận không ép tán','result','field','Chọn kết quả kiểm thực tế.');
   if(!hasPhoto(v.front))add('正面照片 / Ảnh toàn bộ mặt trước','front','photo','Chụp rõ mặt trước mẫu.');
   if(!hasPhoto(v.back))add('背面照片 / Ảnh toàn bộ mặt sau','back','photo','Chụp rõ mặt sau mẫu.');
   checks.push({sample:n,id:'noClinch',code:v.result==='found'?'ng':miss.length?'pending':'pass',missing:miss,issues:found});
  }
 }else{
  for(let n=1;n<=count;n++)for(const c of SAMPLE_CHECKS)checks.push({sample:n,id:c.id,...result(c,d.samples?.[n]?.[c.id],{part,catalog})});
  for(const c of LOT_CHECKS)checks.push({sample:'lot',id:c.id,...result(c,d.lotChecks?.[c.id],{part,catalog})});
 }
 for(const c of checks)for(const i of c.issues||[]){
  const prefix=c.sample==='lot'?'lotChecks.'+c.id:'samples.'+c.sample+'.'+c.id;
  issues.push({...i,step:i.kind==='drawing'?1:2,path:i.kind==='drawing'?'drawingRef':i.path?prefix+'.'+i.path:'',sample:c.sample,id:c.id});
 }
 const pending=checks.filter(x=>x.code==='pending'||x.missing?.length).length;
 const ng=checks.filter(x=>x.code==='ng').length;
 const review=checks.filter(x=>x.code==='review').length;
 return {part,missing:m,issues,checks,ng,pending,review,done:checks.filter(x=>x.code==='pass'||x.code==='na'||x.code==='review'||(x.code==='ng'&&!x.missing?.length)).length,total:checks.length,status:ng?'NG':m.length||pending?'HOLD':'REVIEW'};
}
function detectMarkingPositionPhoto(id,key,d){if(id!=='mposition'||!/^position-\d+(?:-\d+)?$/.test(key))return '';const parts=key.split('-'),n=parts.length===3?parts[1]:'1',stored=parts.at(-1),saved=d?.summary?.checks?.find(x=>x.id==='mposition')?.details?.find(v=>String(v.sample??1)===n&&String(v.key??v.point)===stored),point=saved?.point??(d?.summary?stored:typeof markPointNumber==='function'?markPointNumber(d?.basic?.pn,stored):stored);return '样品 '+n+' / Mẫu '+n+' · 尺寸 '+point+' / Ảnh đo điểm '+point;}
function photoLocation(path,d){
 if(path==='workPhoto')return '工单 / Ảnh toàn bộ công đơn';if(path==='marking.referencePhoto')return '刻字图纸 / Ảnh bản vẽ khắc chữ chuẩn';
 const seg=path.split('.'),lot=seg[0]==='lotChecks',id=lot?seg[1]:seg[2],c=CHECKS.find(x=>x.id===id)||(typeof MARK_CHECKS!=='undefined'?MARK_CHECKS.find(x=>x.id===id):null),key=seg.at(-1);
 const prefix=lot?'本批 / Lô':'样品 / Mẫu '+seg[1];
 let label=c?.photos.find(x=>x[0]===key)?.[1]||key;
 if(detectMarkingPositionPhoto(id,key,d))label=detectMarkingPositionPhoto(id,key,d);else if(['mheight','mlogo'].includes(id)&&key==='measure')label='样品 1 / Mẫu 1 · '+(c?.photos[0]?.[1]||'Ảnh đo');else if(['mheight','mlogo'].includes(id)&&key.startsWith('measure-'))label='样品 '+key.slice(8)+' / Mẫu '+key.slice(8)+' · '+(c?.photos[0]?.[1]||'Ảnh đo');else if(key.startsWith('position-'))label='刻字位置照片 / Ảnh đo vị trí '+key.slice(9);else if(key.startsWith('measure-'))label='测量照片 / Ảnh số đo (ô '+key.slice(8)+')';
 else if(key.startsWith('label-'))label='标签与实物 / Ảnh nhãn và vít '+key.slice(6);
 else if(key.startsWith('test-'))label='试验照片 / Ảnh thử '+key.slice(5);
 else if(id==='noClinch')label=key==='front'?'正面照片 / Ảnh mặt trước':'背面照片 / Ảnh mặt sau';
 return prefix+' · '+(c?'Mục '+c.number+' '+c.vi:'Kiểm không ép tán')+' · '+label;
}
function photoIssue(entry,d,hint){
 const path=entry.path;if(path==='marking.referencePhoto')return {label:entry.label,path,kind:'photo',step:1,sample:null,id:null,hint};const seg=path.split('.'),lot=seg[0]==='lotChecks',sample=path==='workPhoto'?null:lot?'lot':Number(seg[1]),id=path==='workPhoto'?null:lot?seg[1]:seg[2];
 let label=entry.label;
 if(seg.at(-1).startsWith('measure-')&&sample!==null&&sample!=='lot'){const key=seg.at(-1).slice(8),keys=measurementKeys(d.samples?.[sample]?.[id]?.fields);const i=keys.indexOf(key);if(i>=0)label=label.replace(/\(ô \d+\)/,'(ô '+(i+1)+')');}
 return {label,path,kind:'photo',step:path==='workPhoto'?0:2,sample:d.process==='marking'&&lot?(Number(label.match(/样品 (\d+)/)?.[1])||sample):sample,id,hint};
}
function photoEntries(d){
 const list=[],add=(path,photo)=>{if(photo)list.push({path,photo,label:photoLocation(path,d)})};
 add('workPhoto',d.workPhoto);if(d.process==='marking')add('marking.referencePhoto',d.marking?.referencePhoto);
 for(const [n,sample] of Object.entries(d.samples||{}))for(const [id,entry] of Object.entries(sample||{})){
  if(id==='sampleTag')continue;if(id==='noClinch'){add('samples.'+n+'.noClinch.front',entry?.front);add('samples.'+n+'.noClinch.back',entry?.back);}
  else for(const [k,p] of Object.entries(entry?.photos||{}))add('samples.'+n+'.'+id+'.photos.'+k,p);
 }
 for(const [id,entry] of Object.entries(d.lotChecks||{}))for(const [k,p] of Object.entries(entry?.photos||{}))add('lotChecks.'+id+'.photos.'+k,p);
 return list;
}
function photoList(d){return photoEntries(d).map(x=>x.photo)}
