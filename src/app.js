let activeStage='clinch',catalog={parts:[],sheets:[]},currentView='inspect',step=0,sample=1,openCheck=null,serverExportIssues=[],serverExportError='',records=[],recordFilter='',recordProcess='',recordProject='',libProject='',libFilter='',libNeed='',stream=null,uploading=0;
const $=s=>document.querySelector(s), esc=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c])),today=()=>new Intl.DateTimeFormat('en-CA',{timeZone:'Asia/Ho_Chi_Minh',year:'numeric',month:'2-digit',day:'2-digit'}).format(new Date());
function fresh(){return {process:activeStage,basic:{project:'',order:'',pn:'',name:'铜件',customer:'Eaton',lot:'',revision:'A/1',date:today(),orderQty:'',submittedQty:'',sampleQty:activeStage==='marking'?'1':'',inspector:''},marking:{},qrRaw:'',qrSource:'manual',workPhoto:null,orderConfirmed:false,drawingRef:'',drawingConfirmed:false,manualSheet:'',samples:{},lotChecks:{},holdReason:'',ncr:'',mrb:'',inspectorSignature:'',reviewer:'Zhang Yong',reviewerSigned:false,projectLocked:false};}
const draftKey=()=>activeStage==='marking'?'qc-marking-draft-v1':'qc-clinching-draft-v1';
function groupDraftKey(group){return draftKey()+'-'+(projectGroup(group)==='Eaton 9395'?'9395':'1.5MW');}
function readDraft(group=''){
 let next=fresh(),target=projectGroup(group);
 try{
  let old=target?JSON.parse(localStorage.getItem(groupDraftKey(target))):null;
  if(!old){const legacy=JSON.parse(localStorage.getItem(draftKey()));if(legacy?.basic&&(!target||projectGroup(legacy.basic.project)===target))old=legacy;}
  if(old?.basic)next={...next,...old,process:activeStage,basic:{...next.basic,...old.basic}};
 }catch(e){}
 next.reviewer='Zhang Yong';next.reviewerSigned=next.reviewerSigned===true;
 if(target){next.basic.project=stageProject(target,activeStage);next.projectLocked=true;}
 else if(projectGroup(next.basic.project))next.basic.project=stageProject(next.basic.project,activeStage);
 return next;
}
let d=readDraft();
const toast=(msg)=>{let t=$('#toast');t.textContent=msg;t.hidden=false;clearTimeout(window.toastTimer);window.toastTimer=setTimeout(()=>t.hidden=true,4200)};
function saveDraft(){try{localStorage.setItem(draftKey(),JSON.stringify(d));if(projectGroup(d.basic.project))localStorage.setItem(groupDraftKey(d.basic.project),JSON.stringify(d))}catch(e){toast('Không thể lưu nháp trên thiết bị này');}}
const val=(x)=>esc(x);
const pill=(code,msg)=>'<span class="pill '+esc(code.toLowerCase())+'">'+esc(msg??({pass:'OK 合格',ng:'NG 不合格',pending:'待检 / Chưa đủ',review:'待复核 / Chờ duyệt',na:'N/A 不适用',hold:'HOLD 暂停',REVIEW:'待复核 / Chờ PQE',NG:'NG 不合格',HOLD:'HOLD 暂停'}[code]||code))+'</span>';
const basicField=(id,label,placeholder='',type='text',cls='')=>'<label class="field '+cls+'">'+label+'<input data-basic="'+id+'" '+(id==='pn'?'list="pnlist" ':'')+'type="'+type+'" value="'+val(d.basic[id])+'" placeholder="'+esc(placeholder)+'" '+(type==='number'?'min="0" step="1" ':'')+'/></label>';
function selectField(label,key,options,value,attrs=''){return '<label class="field">'+label+'<select '+attrs+' data-key="'+esc(key)+'"><option value="">请选择 / Chọn</option>'+options.map(x=>'<option value="'+esc(x[0])+'" '+(value===x[0]?'selected':'')+'>'+esc(x[1])+'</option>').join('')+'</select></label>'}
const sectionHead=(num,cn,vi,desc='',action='')=>'<div class="sectionhead"><div class="sectiontitle"><span class="number">'+num+'</span><div><h2>'+cn+' · '+vi+'</h2><p>'+desc+'</p></div></div>'+action+'</div>';
const intro=(a,b,tag)=>'<div class="headline"><div><h1>'+a+'</h1><p>'+b+'</p></div>'+(tag?'<span class="pill muted">'+tag+'</span>':'')+'</div>';
function stageParts(){return activeStage==='marking'?(catalog.markingParts||[]):catalog.parts;}
function matchingPN(){return stageParts().find(x=>x.pn===normPN(d.basic.pn));}
function matched(){const p=matchingPN();return p&&(!d.basic.project||projectGroup(p.project)===projectGroup(d.basic.project))?p:undefined;}
function selectInspectionProject(group){
 if(uploading){toast('Đang tải ảnh');return;}
 const target=projectGroup(group);if(!target)return;
 if(projectGroup(d.basic.project)===target){d.projectLocked=true;saveDraft();render();return;}
 const currentGroup=projectGroup(d.basic.project);saveDraft();
 // If no family was selected yet, carry the current unnamed draft into a new family.
 let existing=null;try{existing=JSON.parse(localStorage.getItem(groupDraftKey(target)));}catch(e){}
 if(!currentGroup&&!existing?.basic){d.basic.project=stageProject(target,activeStage);d.projectLocked=true;}
 else d=readDraft(target);
 d.reviewerSigned=false;step=0;sample=1;openCheck=null;serverExportIssues=[];serverExportError='';saveDraft();render();
}
function projectTabs(selected=projectGroup(d.basic.project),kind='inspect'){
 const groups=['Eaton 9395','Eaton 1.5MW'];
 return '<div class="project-tabs" aria-label="项目 / Hạng mục"><span>项目 / Hạng mục</span>'+groups.map(g=>'<button type="button" class="project-tab '+(selected===g?'active':'')+'" data-project-tab="'+esc(g)+'" data-project-kind="'+kind+'" aria-pressed="'+(selected===g)+'">'+esc(g)+(g==='Eaton 1.5MW'?' <small>R1</small>':'')+'</button>').join('')+(kind!=='inspect'?'<button type="button" class="project-tab '+(!selected?'active':'')+'" data-project-tab="all" data-project-kind="'+kind+'">全部 / Tất cả</button>':'')+'</div>';
}

function getSection(){return activeStage==='marking'&&typeof evaluateMarking==='function'?evaluateMarking(d,catalog):evaluate(d,catalog)}
function thumbnail(p,path){if(!p)return '';return '<div class="photoThumb"><img loading="lazy" src="/api/photo/'+esc(p.id)+'" onclick="zoomPhoto(\''+esc(p.id)+'\')" alt="Ảnh bằng chứng"><div><strong>已上传 / Đã lưu</strong><small>'+esc(new Date(p.created).toLocaleString('vi-VN',{timeZone:'Asia/Ho_Chi_Minh'}))+'</small><button class="linkbtn danger-text" data-remove="'+esc(path)+'">Xóa ảnh</button></div></div>';}
function getAt(path){let v=d;for(const k of path.split('.'))v=v?.[k];return v;}
function setAt(path,value){let keys=path.split('.'),v=d;for(const k of keys.slice(0,-1)){v[k]??={};v=v[k]}v[keys.at(-1)]=value;}
function photoUI(path,label,p){return '<div class="evidence-item"><label class="field">'+esc(label)+'</label><div class="uploadrow">'+thumbnail(p,path)+'<label class="uploadbox"><span style="font-size:26px">▣</span><div>'+ (p?'重新拍摄 / Chụp lại':'拍照 / Chụp ảnh')+'<small>Camera hoặc ảnh gốc · tối đa 10 MB</small></div><input type="file" accept="image/*" capture="environment" data-photo="'+esc(path)+'"></label></div></div>'}
const QC_STAFF=['Linh','Mùi','Lương','Giáp','Xuyến'];
function signaturePreview(key){const a=typeof INK_ASSETS!=='undefined'?INK_ASSETS[key]:null;return a?'<img alt="Chữ ký đã chọn" style="max-width:110px;max-height:42px;object-fit:contain;align-self:flex-start" src="data:image/png;base64,'+a.b64+'">':'';}
function inspectorSelector(){
 const current=d.basic.inspector||'',names=[...QC_STAFF,...(current&&!QC_STAFF.includes(current)?[current]:[])];
 return '<label class="field">检验员 / Người kiểm tra<select data-basic="inspector"><option value="">请选择签名 / Chọn tên & chữ ký</option>'+names.map(n=>'<option value="'+esc(n)+'" '+(current===n?'selected':'')+'>'+esc(n)+'</option>').join('')+'</select>'+signaturePreview(d.inspectorSignature===current?current:'')+'</label>';
}
function reviewerFields(){
 const chosen=d.reviewer==='Zhang Yong',signed=chosen&&d.reviewerSigned===true;
 return '<div class="reviewer-controls"><label class="field">审核员 / Người kiểm duyệt<select data-top="reviewer"><option value="">请选择 / Chọn người kiểm duyệt</option><option value="Zhang Yong" '+(chosen?'selected':'')+'>Zhang Yong</option></select></label><div class="reviewer-confirm"><label class="checkline"><input type="checkbox" data-top="reviewerSigned" '+(signed?'checked':'')+' '+(!chosen?'disabled':'')+'> 审核签名 / Xác nhận chữ ký người kiểm duyệt</label><small class="muted-text">Chỉ tích khi người kiểm duyệt đã xác nhận báo cáo.</small></div><div id="reviewerInkPreview">'+signaturePreview(signed?'reviewer':'')+'</div></div>';
}
function resetReviewer(){
 if(d.reviewerSigned){d.reviewerSigned=false;const box=$('[data-top="reviewerSigned"]');if(box)box.checked=false;const preview=$('#reviewerInkPreview');if(preview)preview.innerHTML='';}
}
function basicView(){
 const p=matched(),wrong=matchingPN()&&!p;
 return '<section class="card basiccard">'+sectionHead('01','基本信息','Thông tin cơ bản','订单号、图号可扫码或手动填写。 / Quét mã hoặc nhập tay.','<button class="scan" onclick="openScanner()">▣ 扫码录入 / Quét QR</button>')+
 '<div class="grid basicgrid">'+basicField('order','订单号 * / Mã đơn','Quét hoặc nhập mã đơn')+basicField('pn','产品图号 P/N * / Mã bản vẽ','Quét hoặc nhập P/N')+basicField('name','产品名称 / Tên sản phẩm','Mô tả sản phẩm','text','span2')+
 basicField('customer','客户 / Khách hàng')+basicField('lot','生产批号 * / Lô sản xuất','Lot / MO')+basicField('revision','图纸版本 / Phiên bản bản vẽ','A/1')+basicField('date','检验日期 / Ngày kiểm','','date')+
 basicField('orderQty','订单数量 / SL đơn','Số lượng đơn','number')+basicField('submittedQty','送检数量 / SL gửi kiểm','Số gửi kiểm','number')+basicField('sampleQty',activeStage==='marking'?'首件数量 / SL mẫu đầu':'抽检数量 * / SL mẫu','Số thực tế','number')+inspectorSelector()+'</div><datalist id="pnlist">'+stageParts().filter(x=>!d.projectLocked||!projectGroup(d.basic.project)||projectGroup(x.project)===projectGroup(d.basic.project)).map(x=>'<option value="'+esc(x.pn)+'">'+esc(projectGroup(x.project))+'</option>').join('')+'</datalist>'+
 '<p class="small muted-text">'+(p?esc(projectGroup(p.project)+' · '+p.pn)+(activeStage==='marking'?' · 刻字检验 / Kiểm khắc chữ':' · '+(p.need==='Y'?'需压铆 / Có ép tán':'无需压铆 / Không ép tán')):wrong?'⚠ P/N thuộc '+esc(projectGroup(matchingPN().project))+'; chọn đúng hạng mục ở trên. Không dùng bản vẽ nhóm khác.':'未关联到已维护的订单，请核对订单号；手动填写同样有效。 / Kiểm tra mã đơn, có thể nhập tay.')+'</p></section>'+
 '<section class="card">'+sectionHead('','完整工单','Ảnh toàn bộ công đơn','Lưu cả phiếu chứa QR; không chỉ lưu hình mã.')+
 '<div class="uploadrow">'+thumbnail(d.workPhoto,'workPhoto')+'<label class="uploadbox"><span style="font-size:29px">▣</span><div>拍摄完整工单 / Chụp công đơn<small>QR và toàn bộ thông tin đọc được</small></div><input type="file" accept="image/*" capture="environment" data-qrfile="true"></label></div>'+
 '<label class="checkline"><input type="checkbox" data-top="orderConfirmed" '+(d.orderConfirmed?'checked':'')+'> 已核对完整工单 / Đã đối chiếu mã đơn, mã hàng, lô và số lượng với công đơn.</label></section>'+
 '<div class="actions"><button class="secondary" onclick="saveDraft();toast(\'已保存草稿 / Đã lưu nháp\')">保存草稿 / Lưu nháp</button><button class="primary" onclick="goStep(1)">核对图纸 / Đối chiếu bản vẽ</button></div>';
}
function drawTiles(images,caption){return images?.length?'<div class="drawinggrid fullsheets">'+images.map((id,i)=>'<div class="drawingtile" onclick="zoomDrawing(\''+esc(id)+'\')"><img loading="lazy" src="/drawing/'+esc(id)+'" alt="Bản vẽ '+esc(caption)+'"><div class="imagecap">'+esc(caption)+' · 原始图示全页 / Toàn bộ sheet · Nhấn để phóng to</div></div>').join('')+'</div>':'<div class="empty">暂无单独图示 / Không có hình riêng cho mã này</div>';}
function originalLink(project){return project?'<a class="secondary download-link" href="/original/'+(project==='Eaton 9395'?'9395':'R1')+'" download>下载原始Excel / '+esc(projectGroup(project))+'</a>':''}
function drawingView(){
 const p=matched(),selected=catalog.sheets.find(x=>x.project===d.basic.project&&x.sheet===d.manualSheet),images=selected?.images||p?.images||[],sheet=selected?.sheet||p?.sheet||'';
 let alert=!p?'Mã chưa có trong danh mục. Kiểm tra lại P/N.':p.link==='mismatch'?'CẢNH BÁO: tên sheet và P/N in trong bản vẽ không khớp. Giữ nguyên tài liệu gốc; phải xác minh bản vẽ chính thức trước khi sử dụng.':p.link==='candidate'?'Chưa xác nhận ánh xạ P/N với bản vẽ nhóm. Cần kiểm tài liệu được duyệt.':p.link==='group'?'Hình nhóm: đối chiếu đúng P/N, vị trí và loại vít trên sheet.':p.need==='N'?'Danh mục ghi N — không ép tán. Xác minh thực tế và bản vẽ.':p.link==='exact'?'Khớp mã theo sheet. Kiểm tra phiên bản hiện hành.':'Không có sheet riêng trong tài liệu cung cấp.';
 return '<section class="card">'+sectionHead('02','图纸核对','Đối chiếu bản vẽ','','<button class="secondary" onclick="switchView(\'drawings\')">浏览图纸库 / Thư viện</button>')+
 '<div class="flex" style="justify-content:space-between"><div><strong>'+esc(d.basic.pn||'—')+'</strong> · '+esc(p?.project||'—')+'<p class="micro">'+esc(p?.file||'')+' / '+esc(sheet||'—')+'</p></div>'+originalLink(p?.project)+'</div><div class="banner '+(p?.link==='exact'?'':'warn')+'">'+esc(alert)+'</div>'+
 drawTiles(images,sheet)+
 '<details style="margin:12px 0"><summary>其他图示 / Đổi sheet tham chiếu</summary><label class="field"><select data-top="manualSheet"><option value="">按图号匹配 / Theo mã hàng</option>'+catalog.sheets.filter(x=>x.project===d.basic.project).map(x=>'<option value="'+esc(x.sheet)+'" '+(d.manualSheet===x.sheet?'selected':'')+'>'+esc(x.sheet)+'</option>').join('')+'</select></label></details>'+
 '<label class="field" style="margin-top:14px">受控图纸依据 / Tài liệu đối chiếu<input data-top="drawingRef" value="'+esc(d.drawingRef)+'" placeholder="Mã bản vẽ và phiên bản đã xác nhận"></label><label class="checkline"><input type="checkbox" data-top="drawingConfirmed" '+(d.drawingConfirmed?'checked':'')+'> 已对照料号、版本、位置、数量、方向及适用性 / Đã đối chiếu mã, phiên bản, vị trí, số lượng, hướng, loại vít.</label></section><div class="actions"><button class="secondary" onclick="goStep(0)">基本信息 / Thông tin</button><button class="primary" onclick="goStep(2)">执行检验 / Bắt đầu kiểm</button></div>';
}
function checkData(c){return (c.lot?d.lotChecks[c.id]:d.samples?.[sample]?.[c.id])||{};}
function checkPath(c){return c.lot?'lotChecks.'+c.id:'samples.'+sample+'.'+c.id}
function fieldUI(c,key,label,type,value){let path=checkPath(c)+'.fields.'+key;if(opt[type])return selectField(label,key,opt[type],value,'data-path="'+path+'"');return '<label class="field '+(type==='readings'?'span2':'')+'">'+esc(label)+(type==='readings'?'<textarea data-path="'+path+'" placeholder="A1:0.015; A2:0.020">'+esc(value)+'</textarea>':'<input data-path="'+path+'" '+(type==='int'||type==='number'?'type="number" min="0" step="'+(type==='int'?'1':'any')+'" ':'')+'value="'+esc(value)+'" placeholder="请输入 / Nhập dữ liệu thực tế">')+'</label>'}
function currentContext(){return {part:matched(),catalog};}
function currentResult(c){return result(c,checkData(c),currentContext());}
function inputValue(path,value,placeholder='Nhập thực tế',type='text',extra=''){return '<input data-path="'+esc(path)+'" '+((type==='number'||type==='int')?'type="number" min="0" step="'+(type==='int'?'1':'any')+'" inputmode="'+(type==='int'?'numeric':'decimal')+'"':'type="text" '+(type==='decimal'?'inputmode="decimal"':''))+' value="'+esc(value??'')+'" placeholder="'+esc(placeholder)+'" '+extra+'>'}
function quickRowState(c,row){
 const v=row?.actual;
 if(c.id==='material')return !textVal(v)?'pending':normalizeCode(v)===row.code?'pass':(row.uncertain&&normalizeCode(v)==='N/A'?'review':'ng');
 if(c.id==='position')return !integer(v)||row.qty===null?'pending':+v===+row.qty?'pass':'ng';
 if(row.skipped)return 'review';let n=decimal(v);return n===null||row.limit===null||row.limit===undefined?'pending':c.lot?n>row.limit?'pass':'ng':n<=row.limit?'pass':'ng';
}
function inlineState(c,row,key){return '<span id="inline-'+esc(c.id+'-'+key)+'">'+pill(quickRowState(c,row))+'</span>'}
function measurementUI(c,data,r,path){
 if(r.code==='na')return '<div class="banner">'+esc(r.message)+'</div>';
 let keys=measurementKeys(data.fields),v=data.fields?.values||{},label=c.id==='height'?'实测值 mm / số đo (VD 0.015; 0.020)':'实测值 mm / Số đo khe hở (VD 0.05; 0.10)',limit=c.id==='height'?0.02:0.1;
 return '<div class="measurement-list"><div class="flex" style="justify-content:space-between"><strong>'+label+'</strong><button class="soft" data-add-measure="'+c.id+'">＋ 添加测量 / Thêm ô</button></div>'+keys.map((k,i)=>'<div class="measure-row"><div class="measure-head"><label class="field">测量 '+(i+1)+' / Số đo '+(i+1)+inputValue(path+'.fields.values.'+k,v[k],c.id==='height'?'0.015':'0.050','decimal')+'</label><div class="measure-limit"><small>标准 / Chuẩn</small><strong>≤ '+limit+' mm</strong>'+inlineState(c,{actual:v[k],limit},k)+'</div>'+(keys.length>1?'<button class="icon-delete" data-del-measure="'+c.id+'|'+k+'" aria-label="Xóa số đo">×</button>':'')+'</div>'+photoUI(path+'.photos.measure-'+k,'测量照片 '+(i+1)+' / Ảnh số đo '+(i+1),data.photos?.['measure-'+k])+'</div>').join('')+'</div>';
}
function bomNotice(part){return part?.bomWarning?'<div class="banner warn">'+esc(part.bomWarning)+'</div>':''}
function materialUI(c,data,r,path){
 const part=matched(),bom=part?.bom||[],options=[...new Set([...(catalog.codeOptions||[]),...bom.map(x=>x.code)])];
 if(!bom.length)return '<div class="banner warn">BOM chưa liên kết với P/N. Cần xác nhận bản vẽ.</div>';
 return bomNotice(part)+'<datalist id="fastener-codes">'+options.map(code=>'<option value="'+esc(code)+'"></option>').join('')+(bom.some(row=>row.uncertain)?'<option value="N/A">待复核 / Chờ xác nhận</option>':'')+'</datalist><div class="bom-list">'+bom.map(row=>{
  let actual=data.fields?.codes?.[row.code];
  return '<div class="bom-row"><div class="bom-compare"><div class="bom-expected"><small>BOM要求 / Mã theo bản vẽ</small><strong>'+esc(row.label)+'</strong>'+(row.qty!=null?'<small>'+row.qty+' PCS</small>':'<small class="warn-text">数量待确认 / SL chưa rõ</small>')+'</div><label class="field">实物料号 / Mã thực tế'+inputValue(path+'.fields.codes.'+row.code,actual,row.uncertain?'Mã thực tế hoặc N/A':'Gõ mã vít thực tế','text','list="fastener-codes" autocomplete="off" autocapitalize="characters"')+'</label>'+inlineState(c,{...row,actual},row.code)+'</div>'+photoUI(path+'.photos.label-'+row.code,'标签与实物 / Ảnh nhãn & vít '+row.label,data.photos?.['label-'+row.code])+'</div>';
 }).join('')+'</div>';
}
function positionUI(c,data,r,path){
 const part=matched(),bom=part?.bom||[];
 if(!bom.length)return '<div class="banner warn">BOM chưa liên kết với P/N.</div>';
 return bomNotice(part)+'<div class="tablewrap bom-table"><table class="table"><thead><tr><th>螺钉料号 / Mã vít</th><th>图纸数量 / SL chuẩn</th><th>实物数量 / SL thực tế</th><th>判定</th></tr></thead><tbody>'+bom.map(row=>{
 const qty=row.qty??(integer(data.fields?.confirmedQty?.[row.code])?Number(data.fields.confirmedQty[row.code]):null),actual=data.fields?.counts?.[row.code];
 return '<tr><td><strong>'+esc(row.label)+'</strong></td><td>'+(row.qty===null?'<small>待确认 / Cần BOM</small>'+inputValue(path+'.fields.confirmedQty.'+row.code,data.fields?.confirmedQty?.[row.code],'SL BOM chính thức','int'):row.qty+' PCS')+'</td><td>'+inputValue(path+'.fields.counts.'+row.code,actual,'Đếm thực tế','int')+'</td><td>'+inlineState(c,{...row,qty,actual},row.code)+'</td></tr>';
 }).join('')+'</tbody></table></div>'+(bom.some(row=>row.qty===null)?'<label class="field">BOM依据 / Căn cứ số lượng cần PQE xác nhận'+inputValue(path+'.fields.bomRef',data.fields?.bomRef,'Mã tài liệu / phiên bản / trang')+'</label>':'');
}
function areasUI(c,data,path){return '<div class="area-group"><strong>区域 / Khu vực đã kiểm</strong><div class="area-options">'+AREA_OPTIONS.map(([key,label])=>'<label class="area-choice"><input type="checkbox" data-path="'+path+'.fields.areas.'+key+'" '+(data.fields?.areas?.[key]===true?'checked':'')+'><span>'+esc(label)+'</span></label>').join('')+'</div></div>'}
function forceUI(c,data,r,path){
 const part=matched(),bom=part?.bom||[],unit=c.unit;
 let top='<div class="force-source" data-force-source="'+c.id+'"><strong>标准来源 / Nguồn tiêu chuẩn</strong><span>'+esc(catalog.forceSource||'Workbook1.xlsx')+(part?.project==='Eaton R1'?' · R1 → 1.5MW (theo mã vít)':'')+' · <a href="/original/force" download>下载 / Excel gốc</a></span></div>'+bomNotice(part);
 top+=selectField('试验安排 / Tần suất thử','applicable',[['yes','本批试验 / Thử lô này'],['no','按控制计划未到期 / Chưa tới kỳ theo Control Plan']],data.applicable||'yes','data-path="'+path+'.applicable"');
 if(data.applicable==='no')return top+'<label class="field">不适用依据 / Căn cứ chưa tới kỳ (chờ xác minh)<textarea data-path="'+path+'.basis" placeholder="Mã Control Plan, tần suất, lần thử gần nhất">'+esc(data.basis||'')+'</textarea></label>';
 if(!bom.length)return top+'<div class="banner warn">Chưa có mã vít theo bản vẽ.</div>';
 return top+'<div class="bom-list">'+bom.map(row=>{
  const st=forceStandard(part,row.code,catalog),limit=st?.[c.id],actual=data.fields?.actuals?.[row.code];
  if(row.uncertain&&data.fields?.skip?.[row.code]===true)return '<div class="bom-row"><strong>'+esc(row.label)+'</strong><label class="checkline"><input type="checkbox" data-path="'+path+'.fields.skip.'+row.code+'" checked> 不适用 / Không áp dụng (chờ PQE)</label><label class="field">依据 / Căn cứ bản vẽ chính thức'+inputValue(path+'.fields.skipReason.'+row.code,data.fields?.skipReason?.[row.code], 'Mã tài liệu / phiên bản')+'</label></div>';
  return '<div class="bom-row"><div class="force-grid"><div><small>螺钉料号 / Mã vít</small><strong>'+esc(row.label)+'</strong><small>'+esc(st?st.project+' · '+st.combinations.join(', ')+' · t '+st.thicknesses.join('/')+' mm':'标准缺失 / Chưa có chuẩn')+'</small></div><div><small>标准 / Tiêu chuẩn</small><strong class="threshold">'+(st?'&gt; '+limit+' '+unit:'—')+'</strong></div><label class="field">实测值 / Thực đo ('+unit+')'+inputValue(path+'.fields.actuals.'+row.code,actual,'Nhập số đo','decimal')+'</label>'+inlineState(c,{code:row.code,limit,actual},row.code)+'</div>'+(row.uncertain?'<label class="checkline"><input type="checkbox" data-path="'+path+'.fields.skip.'+row.code+'"> 不适用 / Không áp dụng (cần căn cứ, PQE xác minh)</label>':'')+photoUI(path+'.photos.test-'+row.code,'试验照片 / Ảnh thử '+row.label,data.photos?.['test-'+row.code])+'</div>';
 }).join('')+'</div>';
}
function visualChoice(path,value){
 return '<fieldset class="visual-choice"><legend class="sr-only">外观判定 / Kết quả ngoại quan</legend>'+[['pass','OK / 合格 / Đạt'],['ng','NG / 不合格 / Không đạt']].map(([code,label])=>'<label class="visual-option '+code+'"><input type="radio" name="'+esc(path)+'" data-path="'+esc(path)+'" value="'+code+'" '+(value===code?'checked':'')+'><span>'+esc(label)+'</span></label>').join('')+'</fieldset>';
}
function checkCard(c){
 const data=checkData(c),r=currentResult(c),path=checkPath(c),open=openCheck===c.id;
 if(c.visual)return '<div class="checkcard open visual-card"><div class="checkhead riskborder'+c.risk+'"><span class="checknum">'+c.number+'</span>'+pill('p'+c.risk,'P'+c.risk)+'<div class="ctitle"><strong>'+esc(c.cn)+'</strong><small>'+esc(c.vi)+'</small></div><span id="status-'+c.id+'">'+pill(r.code)+'</span></div><div class="checkbody"><p class="method">'+esc(c.method)+'</p>'+visualChoice(path+'.fields.visual',clinchVisualStatus(c.id,data.fields))+'</div></div>';
 let body='';
 if(open){
  body='<div class="checkbody"><div class="riskinfo">风险 / Rủi ro: '+esc(c.riskText)+'</div><p class="method">'+esc(c.method)+'</p>';
  if(c.id==='height'||c.id==='gap')body+=measurementUI(c,data,r,path);
  if(c.id==='material')body+=materialUI(c,data,r,path);
  if(c.id==='position')body+=positionUI(c,data,r,path);
  if(c.lot)body+=forceUI(c,data,r,path);
  if(c.fields.length&&(!c.lot||data.applicable!=='no'))body+='<div class="grid" style="margin-top:14px">'+c.fields.map(x=>fieldUI(c,x[0],x[1],x[2],data.fields?.[x[0]]??'')).join('')+'</div>';
  body+='<div id="result-'+c.id+'" class="statusline">'+extraResult(c,r)+'</div>';
  if(c.photos.length)body+='<div class="evidence"><strong class="small">检验证据 / Bằng chứng kiểm tra</strong>'+c.photos.filter(x=>x[2]!=='ng'||r.code==='ng').map(x=>photoUI(path+'.photos.'+x[0],x[1],data.photos?.[x[0]])).join('')+'</div>';
  if(!['height','gap'].includes(c.id)&&r.code!=='na')body+='<details style="margin-top:12px"><summary>备注 / Ghi chú (nếu cần)</summary><div class="grid" style="margin-top:10px">'+fieldUI(c,'symbol','符号 / Ký hiệu',null,data.fields?.symbol||'')+fieldUI(c,'note','备注 / Ghi chú',null,data.fields?.note||'')+'</div></details>';
  body+='</div>';
 }
 return '<div class="checkcard '+(open?'open':'')+'"><button class="checkhead riskborder'+c.risk+'" data-opencheck="'+c.id+'"><span class="checknum">'+c.number+'</span>'+pill('p'+c.risk,'P'+c.risk)+'<div class="ctitle"><strong>'+esc(c.cn)+'</strong><small>'+esc(c.vi)+'</small></div><span class="end"><span id="status-'+c.id+'">'+pill(r.code)+'</span><span>'+(open?'−':'+')+'</span></span></button>'+body+'</div>';
}
// Missing-data navigation: a diagnostic view only; existing inspection rules are unchanged.
function issueTarget(issue){
 return esc(JSON.stringify({step:issue.step,path:issue.path||'',sample:issue.sample??null,id:issue.id||'',kind:issue.kind||'field'}));
}
function issueButton(issue){
 const buttonText=issue.kind==='photo'?'补拍 / Đến ô ảnh':issue.kind==='drawing'?'查看图纸 / Xem bản vẽ':issue.kind==='standard'?'查看标准 / Xem chuẩn':'补充 / Điền bổ sung';
 return '<button type="button" class="soft issue-go" data-issue-target="'+issueTarget(issue)+'">'+buttonText+'</button>';
}
function issueRow(issue){
 return '<div class="issue-row"><div class="issue-text"><div class="issue-label"><span class="issue-kind '+(issue.kind==='photo'?'photo':issue.kind==='drawing'||issue.kind==='standard'?'master':'')+'">'+(issue.kind==='photo'?'缺照片 / Thiếu ảnh':issue.kind==='drawing'||issue.kind==='standard'?'需PQE确认 / Cần PQE':'待补充 / Thiếu')+'</span><strong>'+esc(issue.label)+'</strong></div>'+(issue.hint?'<p>'+esc(issue.hint)+'</p>':'')+'</div>'+issueButton(issue)+'</div>';
}
function extraResult(c,r){
 const prefix=checkPath(c);
 const items=(r.issues||[]).map(i=>({...i,step:i.kind==='drawing'?1:2,path:i.kind==='drawing'?'drawingRef':i.path?prefix+'.'+i.path:'',sample:c.lot?'lot':sample,id:c.id}));
 let text=r.message||(r.max!=null?'MAX '+r.max.toFixed(3)+' mm · '+(c.id==='height'?'≤ 0.020':'≤ 0.100')+' mm':r.code==='review'?'待PQE复核 / Chờ PQE xác minh':r.code==='pending'?'待填写 / Chưa đủ':'已填写 / Đã khai báo');
 return '<div class="result-top"><span>'+esc(text)+(items.length?' · '+items.length+' 项待补充 / '+items.length+' chỗ thiếu':'')+'</span>'+pill(r.code)+'</div>'+(items.length?'<div class="inline-issues">'+items.map(issueRow).join('')+'</div>':'');
}
function jumpToIssue(issue){
 if(uploading){toast('Đang lưu ảnh, vui lòng chờ');return;}
 currentView='inspect';step=Number(issue.step);
 if(Number.isInteger(Number(issue.sample))&&Number(issue.sample)>0)sample=Number(issue.sample);
 if(step===2)openCheck=CHECKS.some(c=>c.id===issue.id)?issue.id:null;else openCheck=null;
 render();
 const path=issue.path||'';
 let el=null;
 if(path==='workPhoto')el=document.querySelector('[data-qrfile]');
 else if(path.startsWith('basic.'))el=document.querySelector('[data-basic="'+path.slice(6)+'"]');
 else if(['orderConfirmed','drawingConfirmed','drawingRef','holdReason','ncr','mrb'].includes(path))el=document.querySelector('[data-top="'+path+'"]');
 else if(path){el=[...document.querySelectorAll('[data-path],[data-photo]')].find(x=>x.dataset.path===path||x.dataset.photo===path);}
 if(!el&&issue.kind==='standard')el=document.querySelector('[data-force-source="'+issue.id+'"]');
 if(!el&&step===2&&openCheck)el=document.querySelector('[data-opencheck="'+openCheck+'"]');
 if(!el){window.scrollTo({top:0,behavior:'smooth'});return;}
 const target=issue.kind==='photo'?(el.closest('.evidence-item')||el.closest('.uploadbox')||el):el.closest('.field,.checkline,.area-choice')||el;
 target.classList.add('issue-focus');
 target.scrollIntoView({behavior:'smooth',block:'center'});
 if(el.type!=='file'&&typeof el.focus==='function')el.focus({preventScroll:true});
 setTimeout(()=>target.classList.remove('issue-focus'),3500);
}
function issueScope(i){
 if(i.sample==='lot')return activeStage==='marking'?'刻字检验 / Kiểm tra khắc chữ':'批次试验 / Thử lực theo lô';
 if(i.sample!=null)return '样品 '+i.sample+' / Mẫu '+i.sample;
 if(i.step===0)return '01 · 基本信息 / Thông tin công đơn';
 if(i.step===1)return '02 · 图纸核对 / Đối chiếu bản vẽ';
 return '04 · 检验判定 / Kết quả và nộp hồ sơ';
}
function issueCheck(i){
 const c=(activeStage==='marking'?MARK_CHECKS:CHECKS).find(x=>x.id===i.id);
 return c?'Mục '+c.number+' · '+c.vi:i.id==='noClinch'?'无需压铆 / Xác nhận không ép tán':'';
}
function exportBlockers(e){
 const blockers=[];
 for(const k of ['order','pn','inspector'])if(!textVal(d.basic[k]))blockers.push({label:BASIC_LABELS[k],step:0,path:'basic.'+k,kind:'field',hint:'此字段为保存/导出必填 / Bắt buộc để lưu hồ sơ và xuất Excel.'});
 if(e.status==='NG'&&!textVal(d.holdReason))blockers.push({label:'异常处理与备注 / Lý do NG/HOLD và hành động xử lý',step:3,path:'holdReason',kind:'field',hint:'保存NG需填写 / Chỉ bắt buộc nếu phát hiện NG.'});
 return blockers;
}
function missingPanel(e){
 const blockers=exportBlockers(e),items=e.issues||[],groups=new Map();
 for(const issue of items){const scope=issueScope(issue),name=issueCheck(issue);if(!groups.has(scope))groups.set(scope,new Map());const g=groups.get(scope);if(!g.has(name))g.set(name,[]);g.get(name).push(issue);}
 let out='<section class="missing-panel"><div class="missing-heading"><div><h3>待补充明细 / Chi tiết cần bổ sung</h3><p>按样品、检验项目及具体输入框定位 / Hiển thị đúng mẫu, mục, ô nhập hoặc ảnh.</p></div><span class="issue-count">'+items.length+' chỗ thiếu</span></div>';
 if(serverExportError)out+='<div class="export-block"><strong>保存/导出失败 / Lỗi khi lưu hoặc xuất</strong><p>'+esc(serverExportError)+'</p>'+serverExportIssues.map(issueRow).join('')+'</div>';
 if(blockers.length)out+='<div class="export-block"><strong>暂时无法保存或导出 / Chưa thể lưu và xuất Excel ('+blockers.length+' chỗ)</strong>'+blockers.map(issueRow).join('')+'</div>';
 if(!items.length&&!blockers.length&&!serverExportError)out+='<div class="banner">资料齐全 / Không còn trường hoặc ảnh bị thiếu.</div>';
 let idx=0;for(const [scope,g] of groups){
  const count=[...g.values()].reduce((a,x)=>a+x.length,0);
  out+='<details class="issue-group" '+(items.length<=30||idx<2?'open':'')+'><summary><span>'+esc(scope)+'</span><span class="issue-count">'+count+' thiếu</span></summary><div class="issue-group-body">'+[...g.entries()].map(([name,rows])=>(name?'<h4>'+esc(name)+'</h4>':'')+rows.map(issueRow).join('')).join('')+'</div></details>';idx++;
 }
 return out+'</section>';
}
function checksView(){
 const ev=getSection(),n=integer(d.basic.sampleQty)?Math.min(500,Number(d.basic.sampleQty)):0,isN=ev.part?.need==='N';
 if(n<1)return '<div class="card">'+sectionHead('03','过程检验','Checklist kiểm tra','Chưa có số lượng mẫu.')+'<div class="banner warn">Nhập số mẫu ở mục thông tin công đơn trước khi kiểm tra.</div><button class="primary" onclick="goStep(0)">返回基本信息 / Quay lại</button></div>';
 sample=Math.max(1,Math.min(sample,n));let sampleBtns='';
 for(let i=1;i<=n;i++){let cs=ev.checks.filter(x=>x.sample===i),state=cs.some(x=>x.code==='ng')?'fail':cs.length&&cs.every(x=>x.code!=='pending'&&!x.missing?.length)?'done':'';sampleBtns+='<button class="samplebtn '+(i===sample?'active ':'')+state+'" data-sample="'+i+'">'+i+'</button>'}
 let content='<section class="card">'+sectionHead('03','过程检验','Checklist kiểm tra','P1 trọng yếu · P2 chức năng/kích thước · P3 ngoại quan. Hệ thống phán định từ dữ liệu thực tế.')+'<div class="flex">'+pill('muted','P/N '+(d.basic.pn||'—'))+pill('muted','样品 / Mẫu '+sample+' / '+n)+ (isN?pill('muted','N 无需压铆'):pill('p1','需压铆 / Kiểm ép tán'))+'</div><div class="samplebar">'+sampleBtns+'<button class="soft" data-add-sample="1">＋ Thêm mẫu / 添加样品</button></div>';
 if(isN){let v=d.samples?.[sample]?.noClinch||{},p='samples.'+sample+'.noClinch';content+='<div class="banner">Excel ghi N, không yêu cầu ép tán. Xác minh thực tế đúng mã, không có chi tiết ép tán không được phép.</div>'+selectField('无压铆确认 / Kết quả đối chiếu','noClinch',[['none','无压铆，符合图纸 / Không ép, khớp tài liệu'],['found','发现异常压铆 / Phát hiện ép tán bất thường']],v.result,'data-path="'+p+'.result"')+photoUI(p+'.front','正面 / Ảnh mặt trước',v.front)+photoUI(p+'.back','背面 / Ảnh mặt sau',v.back);}
 else{content+='<p class="micro">1–8: kiểm từng mẫu · 9–10: thử lực theo lô.</p>'+CHECKS.map(checkCard).join('');}
 content+='</section>';
 if(isN)content+='<section class="card">'+CHECKS.map(c=>'<div class="checkhead riskborder'+c.risk+'"><span class="checknum">'+c.number+'</span><div class="ctitle"><strong>'+esc(c.cn)+'</strong><small>'+esc(c.vi)+'</small></div>'+pill('muted','N/A · Không ép tán')+'</div>').join('')+'</section>';
 content+='<div class="actions"><button class="secondary" onclick="goStep(1)">图纸核对 / Bản vẽ</button><button class="primary" onclick="goStep(3)">查看判定 / Xem kết quả</button></div>';return content;
}
function summaryHTML(){
 const e=getSection(),pct=e.total?Math.round(e.done/e.total*100):0;
 return '<h3>检验进度 / Tiến độ</h3><div class="stats"><div class="stat"><span>完成 / Xong</span><strong>'+e.done+'/'+e.total+'</strong></div><div class="stat"><span>NG</span><strong class="danger-text">'+e.ng+'</strong></div><div class="stat"><span>缺失 / Chỗ thiếu</span><strong>'+e.issues.length+'</strong></div></div><div class="progress"><div style="width:'+pct+'%"></div></div><div class="flex">'+pill(e.status)+'<span class="small muted-text">'+pct+'% hạng mục</span></div><div class="counts"><div class="minirow"><span>工单 / Công đơn</span>'+pill(d.orderConfirmed&&hasPhoto(d.workPhoto)?'pass':'pending',d.orderConfirmed&&hasPhoto(d.workPhoto)?'Đã có':'Thiếu')+'</div><div class="minirow"><span>图纸 / Bản vẽ</span>'+pill(d.drawingConfirmed&&textVal(d.drawingRef)&&(activeStage==='marking'?(e.part||hasPhoto(d.marking?.referencePhoto)):e.part)?'pass':'pending',d.drawingConfirmed&&textVal(d.drawingRef)&&(activeStage==='marking'?(e.part||hasPhoto(d.marking?.referencePhoto)):e.part)?'Đã đối chiếu':'Chưa đủ')+'</div><div class="minirow"><span>需复核 / Cần duyệt</span><strong>'+e.review+'</strong></div></div>'+(e.issues.length&&step===2?'<button class="soft full-issue-btn" onclick="goStep(3)">查看全部待补充 / Xem '+e.issues.length+' chỗ thiếu</button>':'')+'<p class="micro">Hồ sơ chỉ đề xuất trạng thái kiểm tra. PQE phải xác minh bằng chứng, tiêu chuẩn và quyết định chuyển công đoạn.</p>';
}
function submitView(){
 let e=getSection();
 return '<section class="card">'+sectionHead('04','检验判定','Kết quả và nộp hồ sơ','Kết quả được tính từ dữ liệu, không có nút tự chọn OK.')+'<div class="stats"><div class="stat"><span>检查项 / Hạng mục</span><strong>'+e.total+'</strong></div><div class="stat"><span>不合格 / NG</span><strong class="danger-text">'+e.ng+'</strong></div><div class="stat"><span>缺失 / Chỗ thiếu</span><strong>'+e.issues.length+'</strong></div></div><div class="banner '+(e.status==='NG'?'bad':e.status==='HOLD'?'warn':'')+'">'+(e.status==='NG'?'NG：隔离并通知PQE / Có đặc tính NG. Cách ly, thông báo PQE.':e.status==='HOLD'?'HOLD：检验资料不完整 / Thiếu thông tin hoặc bằng chứng, không được xác nhận đạt.':'待PQE复核：记录已齐全 / Hồ sơ đủ dữ liệu, chờ PQE xác minh; chưa phải lệnh xuất/chuyển công đoạn.')+'</div>'+
 '<div id="missingPanel">'+missingPanel(e)+'</div>'+
 '<label class="field">异常处理与备注 / Lý do NG/HOLD, cách ly, hành động tiếp theo (không có lỗi: tùy chọn)<textarea data-top="holdReason" placeholder="Ghi số lượng cách ly, người nhận thông báo, nguyên nhân ban đầu...">'+esc(d.holdReason)+'</textarea></label><div class="grid" style="margin-top:12px"><label class="field span2">NCR报告编号 / Mã số báo cáo NCR<input data-top="ncr" value="'+esc(d.ncr||'')+'"></label><label class="field span2">MRB处理结果 / Kết quả xử lý MRB<input data-top="mrb" value="'+esc(d.mrb||'')+'"></label></div><div class="banner">保存后生成只读记录 / Nộp hồ sơ tạo bản ghi lưu máy chủ. Không tự xác nhận xuất hàng. Bạn có thể mở lại trong lịch sử.</div><div class="actions"><button class="secondary" onclick="goStep(2)">返回检验 / Quay lại kiểm</button><button id="submitBtn" class="'+(e.status==='REVIEW'?'primary':'danger-btn')+'" onclick="submitRecord()">'+(e.status==='REVIEW'?'保存并导出Excel / Lưu & xuất Excel':'保存NG/HOLD并导出 / Lưu NG/HOLD & xuất Excel')+'</button></div></section>';
}
function draftExportButton(){return '<button class="secondary" data-export-draft="1">'+(activeStage==='marking'?'导出刻字Excel / Xuất Excel khắc chữ':'导出压铆Excel / Xuất Excel ép tán')+'</button>';}
function exportCurrentDraft(){
 if(uploading){toast('Đang lưu ảnh, vui lòng chờ');return;}
 saveDraft();downloadReport(draftExportRecord({...d,process:activeStage},catalog));
}
function inspectorView(){
 let e=getSection(),steps=[['工单信息','Công đơn'],['图纸核对','Bản vẽ'],['过程检验','Checklist'],['检验判定','Kết quả']];
 return (activeStage==='marking'?intro('刻字检验 / Kiểm tra khắc chữ','成品第二道工序 · 首件 + 每班100% / Mẫu đầu và kiểm 100% mỗi ca.','02 · 刻字'):intro('压铆检验 / Kiểm tra ép tán','成品第一道工序 · Kiểm tra bằng chứng, đối chiếu đúng P/N trước khi chuyển công đoạn.','01 · 压铆'))+'<div class="card report-toolbar">'+projectTabs()+reviewerFields()+'<div class="draft-export-bar">'+draftExportButton()+'<span class="micro">导出已填写数据 · 不提交 / Xuất dữ liệu đã điền (bản nháp, không nộp hồ sơ)</span></div></div><div class="steps">'+steps.map((x,i)=>'<button class="step '+(step===i?'active':'')+'" onclick="goStep('+i+')"><b>'+(i+1)+'</b><div>'+x[0]+'<small>'+x[1]+'</small></div></button>').join('')+'</div><div class="split '+(step<2?'fullwidth':'')+'"><div>'+(step===0?basicView():step===1?(activeStage==='marking'?markingDrawingView():drawingView()):step===2?(activeStage==='marking'?markingChecksView():checksView()):submitView())+'</div>'+(step>=2?'<aside class="summary card" id="summary">'+summaryHTML()+'</aside>':'')+'</div>';
}
function listDrawings(){
 let parts=catalog.parts.filter(x=>(!libProject||projectGroup(x.project)===libProject)&&(!libNeed||x.need===libNeed)&&(!libFilter||[x.pn,x.sheet,x.project].join(' ').toLowerCase().includes(libFilter.toLowerCase())));
 return '<div class="tablewrap"><table class="table"><thead><tr><th>项目 / Hạng mục</th><th>图号 P/N</th><th>是否压铆</th><th>图示附件 / Bản vẽ</th><th>操作 / Thao tác</th></tr></thead><tbody>'+parts.map(p=>'<tr><td>'+esc(projectGroup(p.project))+'</td><td><code>'+esc(p.pn)+'</code></td><td>'+pill(p.need==='Y'?'p1':'muted',p.need==='Y'?'Y · Có ép':'N · Không ép')+'</td><td>'+esc(p.sheet||'—')+' '+(['candidate','mismatch'].includes(p.link)?pill('hold','Cần xác minh'):p.link==='group'?pill('muted','Nhóm'):p.images.length?pill('pass',p.images.length+' ảnh'):'')+'</td><td><button class="soft" data-library-part="'+esc(p.project+'|'+p.pn)+'">查看 / Xem</button></td></tr>').join('')+'</tbody></table></div><p class="micro">'+parts.length+' / '+catalog.parts.length+' mã</p>';
}
function drawingsView(){
 return intro('图纸库 / Thư viện bản vẽ','Phân nhóm theo workbook gốc, tra cứu theo mã hàng, cờ Y/N và sheet.','106 P/N · 49 sheet')+'<div class="card">'+projectTabs(libProject,'library')+'<div class="flex" style="margin-bottom:14px">'+(libProject?originalLink(stageProject(libProject,'clinch')):originalLink('Eaton 9395')+originalLink('Eaton R1'))+'</div><div class="stats"><div class="stat"><span>Eaton 9395</span><strong>'+catalog.parts.filter(x=>x.project==='Eaton 9395').length+'</strong><span>26 mã Y / 18 mã N</span></div><div class="stat"><span>Eaton 1.5MW (R1)</span><strong>'+catalog.parts.filter(x=>x.project==='Eaton R1').length+'</strong><span>39 mã Y / 23 mã N</span></div><div class="stat"><span>图示 / Sheet</span><strong>'+catalog.sheets.length+'</strong><span>Toàn bộ sheet Excel</span></div></div><div class="searchbar" style="margin-top:16px"><input id="libFilter" placeholder="搜索图号 / Tìm P/N, nhóm, sheet" value="'+esc(libFilter)+'"><select id="libProject"><option value="">全部项目 / Tất cả hạng mục</option>'+['Eaton 9395','Eaton 1.5MW'].map(x=>'<option '+(libProject===x?'selected':'')+'>'+x+'</option>').join('')+'</select><select id="libNeed"><option value="">全部 / Tất cả</option><option value="Y" '+(libNeed==='Y'?'selected':'')+'>Y 有压铆</option><option value="N" '+(libNeed==='N'?'selected':'')+'>N 无压铆</option></select></div><div id="drawingList">'+listDrawings()+'</div></div><div class="card"><h2>分组图示 / Hình ảnh nhóm</h2>'+catalog.sheets.filter(x=>x.group&&(!libProject||projectGroup(x.project)===libProject)).map(s=>'<div style="margin-bottom:20px"><h3>'+esc(s.sheet)+'</h3><p class="micro">'+esc(s.file)+'</p>'+drawTiles(s.images,s.sheet)+'</div>').join('')+'</div>';
}
function filteredHistory(){return records.filter(r=>(!recordProject||projectGroup(r.project)===recordProject)&&(!recordProcess||(r.process==='marking'?'marking':'clinch')===recordProcess)&&[r.order_no,r.part_no,r.project,projectGroup(r.project),r.inspector,r.status,r.process==='marking'?'02 刻字 Khắc chữ':'01 压铆 Ép tán'].join(' ').toLowerCase().includes(recordFilter.toLowerCase()));}
function historyTable(){let rows=filteredHistory();return rows.length?'<div class="tablewrap"><table class="table"><thead><tr><th>时间 / Ngày giờ</th><th>工序 / Công đoạn</th><th>订单 / Công đơn</th><th>P/N</th><th>项目 / Hạng mục</th><th>检验员 / Người kiểm</th><th>结果 / Kết quả</th><th></th></tr></thead><tbody>'+rows.map(r=>'<tr><td>'+esc(new Date(r.created_at).toLocaleString('vi-VN',{timeZone:'Asia/Ho_Chi_Minh'}))+'</td><td>'+pill('muted',r.process==='marking'?'02 刻字':'01 压铆')+'</td><td>'+esc(r.order_no)+'</td><td><code>'+esc(r.part_no)+'</code></td><td>'+esc(projectGroup(r.project)||r.project)+'</td><td>'+esc(r.inspector)+'</td><td>'+pill(r.status)+'</td><td><button class="soft" data-record="'+esc(r.id)+'">查看 / Xem</button> <button class="soft" data-record-excel="'+esc(r.id)+'">Excel</button></td></tr>').join('')+'</tbody></table></div>':'<div class="empty">暂无检验记录 / Chưa có bản ghi phù hợp.</div>'}
function historyView(){return intro('检验记录 / Lịch sử kiểm tra','Truy xuất công đơn, người kiểm, bản vẽ, kết quả và toàn bộ bằng chứng.','Hồ sơ máy chủ')+'<div class="card">'+projectTabs(recordProject,'history')+'<div class="actions"><select id="recProcess" aria-label="工序 / Công đoạn"><option value="">全部工序 / Tất cả công đoạn</option><option value="clinch" '+(recordProcess==='clinch'?'selected':'')+'>01 压铆 / Ép tán</option><option value="marking" '+(recordProcess==='marking'?'selected':'')+'>02 刻字 / Khắc chữ</option></select><input id="recFilter" style="max-width:450px" placeholder="Tìm công đơn, mã hàng, người kiểm, NG..." value="'+esc(recordFilter)+'"><div class="flex"><button class="secondary" onclick="loadHistory()">刷新 / Làm mới</button><button class="secondary" onclick="exportCSV()">导出CSV / Xuất CSV</button></div></div><div id="historyList">'+historyTable()+'</div></div>'}
function render(){
 $('#view').innerHTML=currentView==='inspect'?inspectorView():currentView==='drawings'?(activeStage==='marking'?markingLibraryView():drawingsView()):historyView();
 document.querySelectorAll('.nav').forEach(n=>n.classList.toggle('active',n.dataset.view===(currentView==='inspect'&&activeStage==='marking'?'marking':currentView)));
 $('#topTitle').textContent=currentView==='inspect'?(activeStage==='marking'?'刻字工序 · Kiểm tra khắc chữ':'压铆工序 · Kiểm tra ép tán'):currentView==='drawings'?'图纸库 · Bản vẽ':'检验记录 · Hồ sơ';
}
function updateSummary(){if(currentView!=='inspect')return;let el=$('#summary');if(el)el.innerHTML=summaryHTML();if(step===3){const mp=$('#missingPanel');if(mp)mp.innerHTML=missingPanel(getSection());}if(activeStage==='marking'){refreshMarkingCards();return;}if(step===2&&openCheck){let c=CHECKS.find(x=>x.id===openCheck);if(c){const r=currentResult(c);let s=$('#status-'+c.id),v=$('#result-'+c.id);if(s)s.innerHTML=pill(r.code);if(v)v.innerHTML=extraResult(c,r);for(const row of r.details||[]){let key=row.key||row.code,el=document.getElementById('inline-'+c.id+'-'+key);if(el)el.innerHTML=pill(quickRowState(c,row));}}}}
function goStep(n){if(uploading){toast('Đang lưu ảnh, vui lòng chờ');return;}if(n<3&&d.reviewerSigned){d.reviewerSigned=false;saveDraft();}step=n;openCheck=null;render();window.scrollTo({top:0,behavior:'smooth'});}
function activateStage(v){if(uploading){toast('Đang tải ảnh');return;}const next=v==='marking'?'marking':'clinch';if(next!==activeStage){const group=projectGroup(d.basic.project);saveDraft();activeStage=next;d=readDraft(group);step=0;sample=1;openCheck=null;serverExportIssues=[];serverExportError='';}switchView('inspect');}
function switchView(v){if(v==='drawings'&&projectGroup(d.basic.project))libProject=projectGroup(d.basic.project);if(uploading){toast('Đang tải ảnh');return;}currentView=v;document.querySelector('.sidebar').classList.remove('mobile-open');render();if(v==='history')loadHistory();window.scrollTo(0,0);}
function zoomDrawing(id){openDialog('<div class="flex" style="margin-bottom:10px"><a class="secondary download-link" href="/drawing/'+esc(id)+'" target="_blank">查看原尺寸 / Mở ảnh đầy đủ</a></div><img class="zoomimg" src="/drawing/'+esc(id)+'" alt="Bản vẽ gốc" onclick="this.style.maxHeight=this.style.maxHeight===\'none\'?\'79vh\':\'none\'">');}
function zoomPhoto(id){openDialog('<img class="zoomimg" src="/api/photo/'+esc(id)+'" alt="Ảnh bằng chứng">');}
function openDialog(html){stopCam();$('#dialogBody').innerHTML=html;let el=$('#dialog');if(!el.open)el.showModal();}
function stopCam(){if(stream){stream.getTracks().forEach(t=>t.stop());stream=null}}
$('#dialog').addEventListener('close',stopCam);
function openPart(p){openDialog('<h2>'+esc(projectGroup(p.project)+' · '+p.pn)+'</h2><div class="flex">'+pill(p.need==='Y'?'p1':'muted',p.need==='Y'?'Y · Có ép tán':'N · Không ép tán')+'<span>'+esc(p.file+' / '+(p.sheet||'Không có sheet riêng'))+'</span></div>'+(['candidate','mismatch'].includes(p.link)?'<div class="banner warn">Cần xác minh mã trên tài liệu gốc trước khi sử dụng.</div>':'')+drawTiles(p.images,p.sheet||'')+'<div class="actions"><button class="primary" data-use-part="'+esc(p.project+'|'+p.pn)+'">使用图号 / Dùng mã này</button></div>');}
function formPartChanged(){serverExportIssues=[];serverExportError='';d.basic.pn=normPN(d.basic.pn);let candidate=matchingPN();if(!d.projectLocked&&candidate)d.basic.project=candidate.project;let p=matched();if(p)d.basic.project=p.project;d.drawingConfirmed=false;d.drawingRef=p&&(activeStage==='marking'||p.link==='exact')?(p.pn+' / '+d.basic.revision+' / '+p.sheet):'';d.manualSheet='';d.orderConfirmed=false;d.samples={};d.lotChecks={};if(activeStage==='marking')d.marking={};sample=1;openCheck=null;saveDraft();}
function setMarkSampleCount(value){
 if(uploading){toast('Đang lưu ảnh, vui lòng chờ');render();return;}
 const n=Number(value),old=markSampleCount(d),qty=Number(d.basic.submittedQty);
 if(!Number.isInteger(n)||n<1||n>500||(qty>0&&n>qty)){toast('Số mẫu phải từ 1 đến 500 và không vượt SL gửi kiểm.');render();return;}
 if(n<old){
  if(!confirm('Giảm số mẫu sẽ xóa số đo và ảnh của mẫu '+(n+1)+' đến '+old+'. Tiếp tục?')){render();return;}
  for(const id of ['mheight','mlogo','mposition']){
   const e=d.lotChecks?.[id];if(!e)continue;
   for(let i=n+1;i<=old;i++){
    delete e.fields?.measurements?.[i];delete e.fields?.samplePositions?.[i];delete e.photos?.[markHeightPhoto(i)];
    for(const k of Object.keys(e.photos||{}))if(k.startsWith('position-'+i+'-'))delete e.photos[k];
   }
  }
 }
 d.basic.sampleQty=String(n);clearExportIssue('basic.sampleQty');saveDraft();render();
}
function resetPartIfNeeded(key,newValue){if(d.basic[key]!==newValue&&['pn','project','order','lot'].includes(key)&&(Object.keys(d.samples||{}).length||Object.keys(d.lotChecks||{}).length||(activeStage==='marking'&&Object.keys(d.marking||{}).length))){if(!confirm('Đổi mã hàng sẽ xóa checklist nháp cũ để tránh ghép sai bằng chứng. Tiếp tục?')){render();return false;}}return true}
document.addEventListener('input',e=>{
 const el=e.target;if((el.dataset.basic||el.dataset.path||el.dataset.top)&&el.dataset.top!=='reviewerSigned'){resetReviewer();}if(el.id==='markLibFilter'){markLibFilter=el.value;$('#markDrawingList').innerHTML=markingLibraryRows();return;}if(el.id==='libFilter'){libFilter=el.value;$('#drawingList').innerHTML=listDrawings();return;}if(el.id==='recFilter'){recordFilter=el.value;$('#historyList').innerHTML=historyTable();return;}
 if(activeStage==='marking'&&el.dataset.basic==='sampleQty')return;
 if(el.dataset.basic&&el.tagName!=='SELECT'&&!['pn','order','lot'].includes(el.dataset.basic)){let k=el.dataset.basic;d.basic[k]=el.value;if(['order','lot','orderQty','submittedQty'].includes(k))d.orderConfirmed=false;if(k==='revision'){d.drawingConfirmed=false;d.drawingRef='';if(activeStage==='marking'){d.marking={};d.lotChecks={};d.drawingRef=matched()?(d.basic.pn+' / '+d.basic.revision+' / '+matched().sheet):'';}}saveDraft();updateSummary();return;}
 if(el.dataset.path&&el.tagName!=='SELECT'){clearExportIssue(el.dataset.path);if(el.dataset.path==='marking.expected'){d.drawingConfirmed=false;const check=$('[data-top="drawingConfirmed"]');if(check)check.checked=false;}setAt(el.dataset.path,el.type==='checkbox'?el.checked:el.value);saveDraft();updateSummary();}
 if(el.dataset.top&&el.type!=='checkbox'&&el.tagName!=='SELECT'){d[el.dataset.top]=el.value;if(activeStage==='marking'&&el.dataset.top==='drawingRef'){d.drawingConfirmed=false;const check=$('[data-top="drawingConfirmed"]');if(check)check.checked=false;}clearExportIssue(el.dataset.top);saveDraft();updateSummary();}
 if(el.hasAttribute('data-raw')){d.qrRaw=el.value;saveDraft();}
});
document.addEventListener('change',async e=>{
 let el=e.target;if((el.dataset.basic||el.dataset.path||el.dataset.top||el.dataset.photo||el.dataset.qrfile)&&el.dataset.top!=='reviewerSigned'){resetReviewer();}
 if(el.id==='recProcess'){recordProcess=el.value;$('#historyList').innerHTML=historyTable();return;}
 if(el.id==='libProject'||el.id==='libNeed'){if(el.id==='libProject'){libProject=projectGroup(el.value);render();}else{libNeed=el.value;$('#drawingList').innerHTML=listDrawings();}return;}
 if(activeStage==='marking'&&(el.dataset.markSampleQty||el.dataset.basic==='sampleQty')){setMarkSampleCount(el.value);return;}
 if(el.dataset.basic){clearExportIssue('basic.'+el.dataset.basic);let k=el.dataset.basic,v=k==='pn'?normPN(el.value):el.value;if(!resetPartIfNeeded(k,v))return;let oldValue=d.basic[k],changed=oldValue!==v;d.basic[k]=v;if(k==='inspector'){d.inspectorSignature=QC_STAFF.includes(v)?v:'';d.reviewerSigned=false;}if(changed&&['pn','project'].includes(k))formPartChanged();else if(changed&&['order','lot'].includes(k)){d.samples={};d.lotChecks={};if(activeStage==='marking'){d.marking={};d.drawingRef=matched()?(d.basic.pn+' / '+d.basic.revision+' / '+matched().sheet):'';d.drawingConfirmed=false;}d.orderConfirmed=false;if(textVal(oldValue))d.workPhoto=null;sample=1;saveDraft();}else saveDraft();render();return;}
 if(el.dataset.top){let k=el.dataset.top;d[k]=el.type==='checkbox'?el.checked:el.value;if(k==='reviewer')d.reviewerSigned=false;if(k==='manualSheet'){d.drawingConfirmed=false;d.drawingRef='';}saveDraft();render();return;}
 if(el.dataset.path&&(el.tagName==='SELECT'||el.type==='checkbox'||el.type==='radio')){setAt(el.dataset.path,el.type==='checkbox'?el.checked:el.value);saveDraft();render();return;}
 if(el.dataset.photo&&el.files?.[0]){await handlePhoto(el.files[0],el.dataset.photo,false);return;}
 if(el.dataset.qrfile&&el.files?.[0]){await handlePhoto(el.files[0],'workPhoto',true);return;}
});
document.addEventListener('click',e=>{
 let b=e.target.closest('button');if(!b)return;if(b.dataset.addSample||b.dataset.addMeasure||b.dataset.markAddSample||b.dataset.markAdd||b.dataset.markDel||b.dataset.markCodeOption||b.dataset.remove||b.dataset.usePart||b.dataset.markUse){resetReviewer();saveDraft();}
 if(b.dataset.projectTab){const group=projectGroup(b.dataset.projectTab),kind=b.dataset.projectKind;if(kind==='inspect')selectInspectionProject(group);else if(kind==='library'){libProject=group;render();}else if(kind==='history'){recordProject=group;render();}return;}
 if(b.dataset.issueTarget){jumpToIssue(JSON.parse(b.dataset.issueTarget));return;}
 if(b.dataset.view){if(['inspect','marking'].includes(b.dataset.view))activateStage(b.dataset.view);else switchView(b.dataset.view);return;}
 if(b.dataset.exportDraft){exportCurrentDraft();return;}
 if(b.dataset.recordExcel){downloadHistoryExcel(b.dataset.recordExcel);return;}
 if(b.dataset.markCodeOption&&activeStage==='marking'){const code=b.dataset.markCodeOption,typed=d.lotChecks?.mcorrect?.fields?.actual||'';if(!markCodeSuggestions(catalog,typed,markExpected(d,catalog)).includes(code))return;setAt('lotChecks.mcorrect.fields.actual',code);clearExportIssue('lotChecks.mcorrect.fields.actual');saveDraft();render();return;}
 if(b.dataset.markReference){openMarkingReference();return;}
 if(b.dataset.markAddSample){setMarkSampleCount(markSampleCount(d)+1);return;}
 if(b.dataset.markLibrary){const p=(catalog.markingParts||[]).find(x=>x.pn===b.dataset.markLibrary);if(p){openDialog('<h2>'+esc(p.pn+' · '+p.sheet)+'</h2>'+drawTiles(p.images,p.sheet)+'<div class="actions"><button class="primary" data-mark-use="'+esc(p.pn)+'">使用图号 / Dùng mã này</button></div>');}return;}if(b.dataset.markUse){const pn=b.dataset.markUse,part=stageParts().find(x=>x.pn===pn);if(part&&projectGroup(d.basic.project)!==projectGroup(part.project))selectInspectionProject(part.project);if(!resetPartIfNeeded('pn',pn))return;d.basic.pn=pn;formPartChanged();$('#dialog').close();switchView('inspect');goStep(1);return;}if(b.dataset.markAdd){if(markingPart(d,catalog)?.dimensions?.length)return;const f=d.lotChecks?.mposition?.fields||{},keys=markKeys(f);if(keys.length>=50){toast('Tối đa 50 kích thước');return;}for(const k of keys)if(!f.dimensions?.[k])setAt('lotChecks.mposition.fields.dimensions.'+k,{});setAt('lotChecks.mposition.fields.dimensions.'+(Math.max(...keys.map(Number))+1),{});saveDraft();render();return;}
 if(b.dataset.markDel){if(markingPart(d,catalog)?.dimensions?.length)return;const k=b.dataset.markDel;if(!confirm('Xóa kích thước và ảnh đo này?'))return;delete d.lotChecks?.mposition?.fields?.dimensions?.[k];delete d.lotChecks?.mposition?.photos?.['position-'+k];for(let n=2;n<=markSampleCount(d);n++){delete d.lotChecks?.mposition?.fields?.samplePositions?.[n]?.[k];delete d.lotChecks?.mposition?.photos?.[markPositionPhoto(n,k)];}saveDraft();render();return;}
 if(b.dataset.opencheck){openCheck=openCheck===b.dataset.opencheck?null:b.dataset.opencheck;render();if(openCheck)document.querySelector('[data-opencheck="'+openCheck+'"]')?.scrollIntoView({block:'nearest'});return;}
 if(b.dataset.sample){sample=Number(b.dataset.sample);openCheck=null;render();return;}
 if(b.dataset.addSample){let n=Number(d.basic.sampleQty)||0;if(n>=500||n>=Number(d.basic.submittedQty)){toast('Số mẫu không thể lớn hơn số gửi kiểm (tối đa 500)');return;}d.basic.sampleQty=String(n+1);sample=n+1;openCheck=null;saveDraft();render();return;}
 if(b.dataset.addMeasure){if(uploading){toast('Đang lưu ảnh');return;}const c=CHECKS.find(x=>x.id===b.dataset.addMeasure);if(!c)return;const path=checkPath(c),f=checkData(c).fields||{},keys=measurementKeys(f);if(keys.length>=100){toast('Tối đa 100 điểm đo mỗi mẫu');return;}for(const k of keys)if(f.values?.[k]===undefined)setAt(path+'.fields.values.'+k,'');setAt(path+'.fields.values.'+(Math.max(...keys.map(Number))+1),'');saveDraft();render();return;}
 if(b.dataset.delMeasure){if(uploading){toast('Đang lưu ảnh');return;}const [id,key]=b.dataset.delMeasure.split('|'),c=CHECKS.find(x=>x.id===id);if(!c)return;let e=checkData(c);delete e.fields?.values?.[key];delete e.photos?.['measure-'+key];saveDraft();render();return;}

 if(b.dataset.remove){setAt(b.dataset.remove,null);clearExportIssue(b.dataset.remove);if(b.dataset.remove==='workPhoto')d.orderConfirmed=false;if(b.dataset.remove==='marking.referencePhoto')d.drawingConfirmed=false;saveDraft();render();return;}
 if(b.dataset.libraryPart){let [proj,pn]=b.dataset.libraryPart.split('|');let p=catalog.parts.find(x=>x.project===proj&&x.pn===pn);if(p)openPart(p);return;}
 if(b.dataset.usePart){let [proj,pn]=b.dataset.usePart.split('|');if(projectGroup(d.basic.project)!==projectGroup(proj))selectInspectionProject(proj);if(!resetPartIfNeeded('pn',pn))return;d.basic.project=proj;d.basic.pn=pn;formPartChanged();$('#dialog').close();switchView('inspect');goStep(1);return;}
 if(b.dataset.record){openRecord(b.dataset.record);return;}
});
$('#newRecord').onclick=()=>{if(confirm('Tạo công đơn mới? Bản nháp của hạng mục hiện tại sẽ được thay thế.')){const group=projectGroup(d.basic.project);d=fresh();if(group){d.basic.project=stageProject(group,activeStage);d.projectLocked=true;}serverExportIssues=[];serverExportError='';sample=1;step=0;openCheck=null;saveDraft();switchView('inspect');}};
async function api(path,options){let response=await fetch(path,options);if(!response.ok){let info;try{info=await response.json()}catch(e){}const err=new Error(info?.error||'Không kết nối được máy chủ ('+response.status+')');err.issues=Array.isArray(info?.issues)?info.issues:[];throw err;}return response.json()}
function clearExportIssue(path){if(serverExportIssues.some(x=>x.path===path)){serverExportIssues=serverExportIssues.filter(x=>x.path!==path);if(!serverExportIssues.length)serverExportError='';}}

async function handlePhoto(file,path,decode){
 if(!file||file.size>10485760){toast('Ảnh không hợp lệ hoặc quá 10 MB');return;}
 uploading++;toast('Đang lưu ảnh gốc trên máy chủ…');
 try{let type=file.type;if(!type||!type.startsWith('image/'))type='image/jpeg';let p=await api('/api/photo',{method:'POST',headers:{'Content-Type':type},body:file});
 if(photoList(d).some(x=>x.hash===p.hash&&x.id!==getAt(path)?.id)){toast('Ảnh trùng tại '+photoLocation(path)+'. Chụp ảnh riêng cho đúng vị trí này.');return;}
 setAt(path,p);clearExportIssue(path);if(path==='marking.referencePhoto')d.drawingConfirmed=false;if(path==='workPhoto'){d.orderConfirmed=false;if(decode)await decodeImage(file);}
 saveDraft();render();toast('已保存照片 / Đã lưu ảnh đầy đủ');
 }catch(error){toast(error.message)}finally{uploading--;}
}
function scanSupported(){return 'BarcodeDetector' in window;}
async function decodeImage(blob){
 if(!scanSupported()){toast('Trình duyệt không hỗ trợ đọc QR từ ảnh. Dùng máy quét USB, ứng dụng QR trên điện thoại hoặc nhập tay.');return;}
 try{let bmp=await createImageBitmap(blob);let det=new BarcodeDetector({formats:['qr_code']});let codes=await det.detect(bmp);bmp.close();if(!codes.length){toast('Không đọc được QR. Chụp rõ cả phiếu hoặc nhập tay.');return;}applyQR(codes[0].rawValue,'image');}catch(e){toast('Không thể giải mã QR từ ảnh này. Nhập tay hoặc dán nội dung QR.');}
}
function openScanner(){openDialog('<h2>扫码录入 / Quét mã QR</h2><p class="method">Đưa toàn bộ công đơn vào khung, đảm bảo cả QR và thông tin đều nhìn rõ. Ảnh lưu sẽ là toàn bộ khung.</p><video id="scanVideo" autoplay muted playsinline></video><div class="actions"><button class="secondary" onclick="startCamera()">启动相机 / Bật camera</button><button class="primary" onclick="captureWorkOrder()">拍照并识别 / Chụp đầy đủ & quét QR</button></div><div class="banner '+(scanSupported()?'':'warn')+'">'+(scanSupported()?'Thiết bị hỗ trợ BarcodeDetector.':'Trình duyệt chưa hỗ trợ giải QR trực tiếp. Vẫn có thể chụp ảnh bằng camera. Dán dữ liệu từ app quét QR hoặc máy quét USB.')+'</div><label class="field">扫码枪或手工录入 / Máy quét USB hoặc dán QR<textarea id="scannerText" autofocus placeholder="Nhập dữ liệu QR">'+esc(d.qrRaw)+'</textarea></label><div class="actions"><button class="secondary" onclick="document.getElementById(\'dialog\').close()">关闭 / Đóng</button><button class="primary" onclick="applyQR(document.getElementById(\'scannerText\').value,\'scanner\');document.getElementById(\'dialog\').close();render()">解析 / Phân tích QR</button></div>');startCamera();}
async function startCamera(){if(stream)return;try{stream=await navigator.mediaDevices.getUserMedia({video:{facingMode:{ideal:'environment'},width:{ideal:1920},height:{ideal:1080}},audio:false});let v=$('#scanVideo');if(!v){stopCam();return;}v.srcObject=stream;await v.play()}catch(e){toast('Không mở được camera. Hãy cấp quyền hoặc tải ảnh toàn bộ công đơn.');}}
async function captureWorkOrder(){let v=$('#scanVideo');if(!v?.videoWidth){toast('Camera chưa sẵn sàng');return;}let c=document.createElement('canvas');c.width=v.videoWidth;c.height=v.videoHeight;c.getContext('2d').drawImage(v,0,0);let blob=await new Promise(resolve=>c.toBlob(resolve,'image/jpeg',.94));$('#dialog').close();await handlePhoto(blob,'workPhoto',true);}
const alias={order:['order','order_no','orderno','orderNumber','订单号','工单号','订单编号','workorder','work_order'],pn:['pn','partno','part_no','partNumber','产品图号','图号','产品料号','客户物料号','物料号','P/N'],name:['name','productName','product_name','产品名称','产品名'],lot:['lot','batch','batchNo','批次','生产批号','批号','MO','workno','work号'],revision:['revision','rev','图纸版本','版本'],orderQty:['quantity','qty','orderQty','订单数量','工单数量','工单数'],submittedQty:['submittedQty','送检数量'],customer:['customer','客户'],project:['project','项目','hạng mục']};
function parseQR(raw){
 let map={},obj;try{obj=JSON.parse(raw)}catch(e){}
 if(obj&&typeof obj==='object'&&!Array.isArray(obj)){for(let [k,v] of Object.entries(obj))if(['number','string'].includes(typeof v))map[k.toLowerCase()]=String(v)}
 try{let u=new URL(raw);for(let [k,v] of u.searchParams)map[k.toLowerCase()]=v;}catch(e){}
 for(const line of raw.split(/[\n\r;；|&]+/)){let m=line.match(/^\s*([^:=：]+)\s*[:=：]\s*(.+?)\s*$/);if(m)map[m[1].trim().toLowerCase()]=m[2].trim();}
 let found={};for(const [k,aliases] of Object.entries(alias))for(let a of aliases){if(map[a.toLowerCase()]!==undefined){found[k]=map[a.toLowerCase()];break;}}
 if(!found.pn){let m=raw.match(/314[-\s]?\d{5}(?:-[A-Za-z0-9]+)?/i);if(m)found.pn=m[0];}
 if(found.pn)found.pn=normPN(found.pn);
 if(found.project){found.project=stageProject(found.project,activeStage);if(!found.project)delete found.project;}
 if(!found.order&&/^\d{10,15}$/.test(raw.trim()))found.order=raw.trim();
 return found;
}
function applyQR(raw,source='manual'){
 if(!raw.trim()){toast('Chưa có dữ liệu QR');return;}d.qrRaw=raw.trim();d.qrSource=source;let fields=parseQR(raw);if(d.projectLocked&&fields.project&&projectGroup(fields.project)!==projectGroup(d.basic.project)){delete fields.project;toast('QR khác hạng mục đã chọn; kiểm tra lại P/N và hạng mục.');}let key=['pn','project','order','lot'].find(k=>fields[k]&&fields[k]!==d.basic[k])||null;
 let priorKeyValue=key?d.basic[key]:'';if(key&&!resetPartIfNeeded(key,fields[key])){saveDraft();return;}
 Object.assign(d.basic,fields);if(key){formPartChanged();if(source!=='image'&&textVal(priorKeyValue)&&['order','lot'].includes(key))d.workPhoto=null;}d.orderConfirmed=false;saveDraft();render();toast(Object.keys(fields).length?'Đã tách '+Object.keys(fields).length+' trường. Hãy xác minh theo công đơn.':'QR đã lưu nguyên văn, không có trường có thể nhận diện chắc chắn. Nhập tay các thông tin.');
}
function parseRaw(){applyQR(d.qrRaw,'manual')}
async function submitRecord(){
 if(uploading){toast('Đang tải ảnh');return;}let e=getSection();
 const blocking=exportBlockers(e);if(blocking.length){toast('Chưa xuất được: '+blocking.map(x=>x.label.split(' / ').at(-1)).join('; '));document.querySelector('#missingPanel .export-block')?.scrollIntoView({behavior:'smooth',block:'center'});return;}
 if(!confirm(e.status==='REVIEW'?'Nộp hồ sơ chờ PQE xác minh?':'Lưu hồ sơ NG/HOLD chưa được phép chuyển công đoạn?'))return;
 serverExportIssues=[];serverExportError='';updateSummary();let btn=$('#submitBtn');btn.disabled=true;btn.textContent='Đang lưu…';
 try{let r=await api('/api/records',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(d)});toast('已保存 / Đã lưu hồ sơ '+r.id.slice(0,8));await downloadReport({...d,id:r.id,summary:e});const group=projectGroup(d.basic.project);d=fresh();if(group){d.basic.project=stageProject(group,activeStage);d.projectLocked=true;}saveDraft();step=0;openCheck=null;sample=1;switchView('history');}catch(err){serverExportIssues=err.issues||[];serverExportError=err.message||'Không thể lưu hồ sơ. Vui lòng thử lại.';toast(serverExportError);btn.disabled=false;btn.textContent='重新提交 / Nộp lại';updateSummary();}
}
async function loadHistory(){try{records=await api('/api/records');if(currentView==='history')$('#historyList').innerHTML=historyTable();}catch(e){toast(e.message);if(currentView==='history')$('#historyList').innerHTML='<div class="banner warn">Không tải được dữ liệu trên máy chủ. Nhấn làm mới để thử lại.</div>'}}
function exportFile(content,filename,mime){let blob=new Blob([content],{type:mime});let u=URL.createObjectURL(blob),a=document.createElement('a');a.href=u;a.download=filename;a.click();setTimeout(()=>URL.revokeObjectURL(u),1000);}
function exportCSV(){let keys=['created_at','process','order_no','part_no','project','inspector','status','id'];let quote=v=>'"'+String(v??'').replace(/"/g,'""')+'"';let data=[keys.join(','),...filteredHistory().map(x=>keys.map(k=>quote(x[k])).join(','))].join('\r\n');exportFile('\ufeff'+data,'QC-'+(recordProcess==='marking'?'刻字':recordProcess==='clinch'?'压铆':'成品')+'-检验记录.csv','text/csv;charset=utf-8')}
async function downloadHistoryExcel(id){try{const r=await api('/api/records/'+id);await downloadReport(r);}catch(e){toast(e.message);}}
async function openRecord(id){try{let r=await api('/api/records/'+id);let summary=r.summary||{};let rows=Object.entries(r.basic||{}).map(([k,v])=>'<div class="minirow"><span>'+esc(k)+'</span><strong>'+esc(v)+'</strong></div>').join('');let items=(summary.checks||[]).map(s=>'<div class="minirow"><span>'+(s.sample==='lot'?(r.process==='marking'?'刻字 / Khắc chữ':'Lô'):'Mẫu '+s.sample)+' · '+esc((r.process==='marking'?MARK_CHECKS:CHECKS).find(c=>c.id===s.id)?.vi||'Không ép tán')+'</span>'+pill(s.code)+'</div>').join('');openDialog('<h2>'+ (r.process==='marking'?'02 · 刻字':'01 · 压铆')+' · 检验记录 / Hồ sơ '+esc(r.id.slice(0,8))+'</h2><div class="flex">'+pill(summary.status||'HOLD')+'<span>'+esc(r.createdAt)+'</span></div><div class="grid" style="grid-template-columns:1fr 1fr;gap:8px">'+rows+'</div><h3>判定 / Kết quả</h3>'+items+'<h3>工单与照片 / Bằng chứng ảnh</h3><div class="drawinggrid">'+photoList(r).map(p=>'<div class="drawingtile" onclick="zoomPhoto(\''+esc(p.id)+'\')"><img loading="lazy" src="/api/photo/'+esc(p.id)+'"><div class="imagecap">'+esc(new Date(p.created).toLocaleString('vi-VN'))+'</div></div>').join('')+'</div><details style="margin-top:15px"><summary>检验原始数据 / Dữ liệu chi tiết</summary><pre class="recorddetail">'+esc(JSON.stringify(r,null,2))+'</pre></details><div class="actions"><button class="primary" id="recordExcel">导出 Excel / Xuất Excel</button><button class="secondary" id="recordExport">导出JSON / Xuất dữ liệu</button><button class="primary" id="recordZip">下载完整档案 / Tải ZIP (ảnh + dữ liệu)</button><button class="soft" id="recordFolder">保存到共享目录 / Lưu vào thư mục chung</button></div>');$('#recordExcel').onclick=()=>downloadReport(r);$('#recordExport').onclick=()=>exportFile(JSON.stringify(r,null,2),'QC-'+id.slice(0,8)+'.json','application/json');$('#recordZip').onclick=()=>exportRecordBundle(r,false);$('#recordFolder').onclick=()=>exportRecordBundle(r,true);}catch(e){toast(e.message);}}
(async()=>{try{catalog=await api('/api/catalog');$('#connection').textContent='在线 / Online';$('#connection').className='pill pass';if(d.basic.pn){let p=matchingPN();if(p&&!d.projectLocked)d.basic.project=p.project;}render();}catch(e){$('#connection').textContent='Mất kết nối';toast(e.message);render();}})();
// Write an uncompressed ZIP so evidence remains byte-for-byte original.
const crcTable=Uint32Array.from({length:256},(_,n)=>{for(let i=0;i<8;i++)n=n&1?0xedb88320^(n>>>1):n>>>1;return n>>>0;});
function crc32(bytes){let c=0xffffffff;for(const b of bytes)c=crcTable[(c^b)&255]^(c>>>8);return (c^0xffffffff)>>>0;}
function zipFiles(files){
 let enc=new TextEncoder(),parts=[],central=[],offset=0,centralSize=0;
 for(const file of files){
  const name=enc.encode(file.name),data=file.data,crc=crc32(data),lh=new Uint8Array(30+name.length),lv=new DataView(lh.buffer);
  lv.setUint32(0,0x04034b50,true);lv.setUint16(4,20,true);lv.setUint16(6,0x800,true);lv.setUint32(14,crc,true);lv.setUint32(18,data.length,true);lv.setUint32(22,data.length,true);lv.setUint16(26,name.length,true);lh.set(name,30);parts.push(lh,data);
  const ch=new Uint8Array(46+name.length),cv=new DataView(ch.buffer);cv.setUint32(0,0x02014b50,true);cv.setUint16(4,20,true);cv.setUint16(6,20,true);cv.setUint16(8,0x800,true);cv.setUint32(16,crc,true);cv.setUint32(20,data.length,true);cv.setUint32(24,data.length,true);cv.setUint16(28,name.length,true);cv.setUint32(42,offset,true);ch.set(name,46);central.push(ch);centralSize+=ch.length;offset+=lh.length+data.length;
 }
 const end=new Uint8Array(22),ev=new DataView(end.buffer);ev.setUint32(0,0x06054b50,true);ev.setUint16(8,files.length,true);ev.setUint16(10,files.length,true);ev.setUint32(12,centralSize,true);ev.setUint32(16,offset,true);return new Blob([...parts,...central,end],{type:'application/zip'});
}
const safeName=s=>String(s??'').replace(/[\\/:*?"<>|\x00-\x1F]/g,'_').replace(/[ .]+$/g,'').slice(0,90)||'record';
function namedPhotos(r){let list=[];if(r.workPhoto)list.push(['00-完整工单',r.workPhoto]);if(r.marking?.referencePhoto)list.push(['02-刻字图纸',r.marking.referencePhoto]);for(const [n,s] of Object.entries(r.samples||{}))for(const [id,e] of Object.entries(s||{})){if(id==='sampleTag')continue;if(id==='noClinch'){for(let k of ['front','back'])if(e[k])list.push(['Mẫu-'+n+'-noClinch-'+k,e[k]]);}else for(const [k,p] of Object.entries(e.photos||{}))if(p)list.push(['Mẫu-'+n+'-'+id+'-'+k,p]);}for(const [id,e] of Object.entries(r.lotChecks||{}))for(const [k,p] of Object.entries(e.photos||{}))if(p)list.push(['Lô-'+id+'-'+k,p]);return list;}
async function exportRecordBundle(r,toFolder){
 let root=null,base=(r.process==='marking'?'02-刻字-':'01-压铆-')+safeName(projectGroup(r.basic.project)||r.basic.project)+'-'+safeName(r.basic.order)+'-'+safeName(r.basic.pn)+'-'+safeName(r.basic.date)+'-'+r.id.slice(0,8);
 try{
  if(toFolder){if(!window.showDirectoryPicker){toast('Trình duyệt không cho ghi thư mục trực tiếp. Tải ZIP rồi giải nén vào ổ chung.');return;}
   root=await window.showDirectoryPicker({mode:'readwrite'});root=await root.getDirectoryHandle(base,{create:true});
  }
  toast('Đang thu thập hồ sơ và ảnh gốc…');const enc=new TextEncoder(),files=[{name:'inspection.json',data:enc.encode(JSON.stringify(r,null,2))},{name:reportName(r),data:new Uint8Array(await makeReport(r).arrayBuffer())}];
  let photos=namedPhotos(r),total=0;
  for(const [label,p] of photos){const response=await fetch('/api/photo/'+p.id);if(!response.ok)throw Error('Không tải được ảnh '+label);let data=new Uint8Array(await response.arrayBuffer());total+=data.length;if(total>350*1024*1024)throw Error('Hồ sơ quá lớn để xuất một lần.');let ext=({'image/jpeg':'jpg','image/png':'png','image/webp':'webp','image/heic':'heic','image/heif':'heif'})[p.type]||'img';files.push({name:safeName(label)+'-'+p.id.slice(0,8)+'.'+ext,data});}
  if(root){for(const f of files){let handle=await root.getFileHandle(f.name,{create:true}),writer=await handle.createWritable();await writer.write(f.data);await writer.close();}toast('Đã lưu '+files.length+' file vào thư mục '+base);}
  else {let blob=zipFiles(files),url=URL.createObjectURL(blob),a=document.createElement('a');a.href=url;a.download=base+'.zip';a.click();setTimeout(()=>URL.revokeObjectURL(url),3000);toast('Đã tạo ZIP gồm '+files.length+' file. Chọn ổ chung khi lưu hoặc giải nén vào đó.');}
 }catch(err){if(err.name==='AbortError')return;toast('Lưu hồ sơ không thành công: '+err.message+' — hãy thử tải ZIP.');}
}
