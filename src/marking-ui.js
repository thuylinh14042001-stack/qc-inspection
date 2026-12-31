function markField(label,path,v,placeholder='',type='text'){
 return '<label class="field">'+esc(label)+inputValue(path,v,placeholder,type)+'</label>';
}
function markText(label,path,v,placeholder=''){
 return '<label class="field">'+esc(label)+'<textarea data-path="'+esc(path)+'" placeholder="'+esc(placeholder)+'">'+esc(v||'')+'</textarea></label>';
}
function markingOriginal(p){return projectGroup(p?.project||d.basic.project)==='Eaton 9395'?'https://chatgpt.com/library?file_id=libfile_88a4a2a0d4908191902c1c740c258a20&amp;account_id=personal':'/original/marking';}
function markingDrawingView(){
 const m=d.marking||{},p=markingPart(d,catalog),images=p?.images||[];
 return '<section class="card">'+sectionHead('02','刻字图纸核对','Đối chiếu bản vẽ khắc chữ','Dùng tài liệu khắc chữ đã được duyệt đúng P/N và phiên bản.')+
 '<div class="flex mark-justify"><strong>'+esc(d.basic.pn||'—')+' · '+esc(p?.project||'—')+' · '+esc(p?.sheet||'—')+'</strong><a class="secondary download-link" href="'+markingOriginal(p)+'" download>下载原始Excel / Tải Excel gốc</a><button class="secondary" onclick="switchView(&quot;drawings&quot;)">浏览图纸库 / Thư viện</button></div>'+
 (p?'<div class="banner '+(p.warning?'warn':'')+'">'+esc(p.warning||'图号与刻字图纸已匹配 / Đã liên kết P/N với bản vẽ khắc chữ. Kiểm phiên bản hiện hành trước khi xác nhận.')+'</div>':'<div class="banner warn">暂无该P/N刻字图纸 / Chưa có mã này trong file khắc chữ. Bổ sung tài liệu chính thức, không dùng bản ép tán làm chuẩn.</div>')+
 (images.length?drawTiles(images,p.sheet):'')+
 '<label class="field">受控刻字图纸依据 / Mã và phiên bản tài liệu khắc chữ<input data-top="drawingRef" value="'+esc(d.drawingRef)+'" placeholder="Mã bản vẽ, Rev, trang/hình"></label>'+
 (p?'':photoUI('marking.referencePhoto','刻字图示 / Ảnh trang bản vẽ có nội dung và kích thước khắc',m.referencePhoto))+
 (p?'<div class="mark-standard"><span>图纸刻字内容 / Mã khắc chuẩn</span><strong>'+esc(p.expected)+'</strong><small>图示尺寸 / Kích thước theo mũi tên: '+(p.dimensions.length?markPositionKeys(p,{}).map(k=>esc(markPositionNominal(p,{},k))+' ±3 mm').join(' · '):'按已确认图示录入 / Nhập theo hình đã xác nhận')+'</small></div>':markText('标准刻字内容 / Nội dung khắc chuẩn','marking.expected',m.expected,'Nhập nguyên văn nội dung theo tài liệu đã duyệt'))+
 '<label class="checkline"><input type="checkbox" data-top="drawingConfirmed" '+(d.drawingConfirmed?'checked':'')+'> 已核对料号、图纸版本、刻字内容、位置及方向 / Đã đối chiếu P/N, phiên bản, nội dung, vị trí và hướng khắc.</label></section>'+
 '<div class="actions"><button class="secondary" onclick="goStep(0)">基本信息 / Thông tin</button><button class="primary" onclick="goStep(2)">执行检验 / Bắt đầu kiểm</button></div>';
}
function markingCardState(c,r){
 return pill(r.code)+(r.missing.length?' <small class="muted-text">'+r.missing.length+' chỗ thiếu</small>':'');
}
function markingReference(show=false){
 const source=markingPart(d,catalog),ref=d.marking?.referencePhoto;
 const content=source?'<div class="small muted-text">'+esc(source.pn+' · '+source.sheet)+'</div>'+(source.warning?'<div class="banner warn">'+esc(source.warning)+'</div>':'')+drawTiles(source.images,source.sheet):ref?'<div class="drawingtile" onclick="zoomPhoto(\''+esc(ref.id)+'\')"><img loading="lazy" src="/api/photo/'+esc(ref.id)+'" alt="Bản vẽ đã tải"><div class="imagecap">图示 / Bản vẽ đã tải</div></div>':'<div class="banner warn">暂无图示 / Chưa có bản vẽ. Bổ sung ở bước đối chiếu.</div><button class="soft" onclick="goStep(1)">图纸核对 / Bổ sung bản vẽ</button>';
 return '<div class="mark-reference"><button class="soft" data-mark-reference="1">查看标准图纸 / Mở bản vẽ chuẩn</button>'+(show?content:'')+'</div>';
}
function openMarkingReference(){
 const source=markingPart(d,catalog),ref=d.marking?.referencePhoto;
 if(source)openDialog('<h2>'+esc(source.pn+' · '+source.sheet)+'</h2>'+(source.warning?'<div class="banner warn">'+esc(source.warning)+'</div>':'')+drawTiles(source.images,source.sheet));
 else if(ref)zoomPhoto(ref.id);
 else{toast('Chưa có bản vẽ chuẩn. Bổ sung tại bước 02.');goStep(1);}
}
function markSampleControls(){
 return '<div class="mark-sample-controls"><label class="field">首件数量 / Số lượng mẫu cần đo<input type="number" min="1" max="500" step="1" data-mark-sample-qty="1" value="'+esc(d.basic.sampleQty||'1')+'"></label><button class="soft" data-mark-add-sample="1">＋ 添加样品 / Thêm mẫu đo</button></div>';
}
function markRangeHTML(value){const range=markPositionRange(value);return range?'合格范围 / Phạm vi OK: <strong>'+esc(range.low)+' – '+esc(range.high)+' mm</strong>':'待确认标准 / Chưa xác định chuẩn';}
function markPointState(detail){const code=detail?.code||'pending';return pill(code,code==='pass'?'数值OK / Số đo OK':code==='ng'?'数值NG / Số đo NG':'待测 / Chờ đo');}
function markCodeSuggestionsHTML(){
 const actual=d.lotChecks?.mcorrect?.fields?.actual||'',expected=markExpected(d,catalog),suggestions=markCodeSuggestions(catalog,actual,expected);
 if(!suggestions.length)return markCode(actual).length>=2?'<div class="micro">无相似编码 / Không có mã tương tự trong thư viện. Giữ nguyên mã đọc thực tế.</div>':'';
 return '<div class="micro">选择实际读取的编码 / Chọn mã đúng với chữ đọc trên sản phẩm</div><div class="mark-code-options">'+suggestions.map(code=>'<button type="button" class="mark-code-option '+(markCode(actual)===code?'selected':'')+'" data-mark-code-option="'+esc(code)+'" aria-pressed="'+(markCode(actual)===code?'true':'false')+'"><span aria-hidden="true">'+(markCode(actual)===code?'☑':'☐')+'</span> <code>'+esc(code)+'</code></button>').join('')+'</div>';
}
function markCompareHTML(){
 const actual=d.lotChecks?.mcorrect?.fields?.actual||'',cmp=markCodeComparison(markExpected(d,catalog),actual);
 const msg=cmp.status==='pass'?'完全一致 / Trùng khớp hoàn toàn':cmp.status==='ng'?'不一致 / Không trùng khớp':'待比较 / Chờ nhập mã thực tế';
 const visible=ch=>ch===''?'—':ch===' '?'␣':ch==='\n'?'↵':ch;
 const row=key=>cmp.pairs.map(pair=>'<span class="mark-char '+(cmp.status==='pending'?'neutral':pair.match?'same':'diff')+(pair[key]===''?' missing':'')+'">'+esc(visible(pair[key]))+'</span>').join('');
 return '<div class="mark-compare-head"><strong>一致性对比 / So sánh đồng nhất</strong>'+pill(cmp.status,msg)+'</div>'+
  (cmp.status==='pending'?'<p class="micro">请输入实物字符 / Nhập mã đọc trực tiếp trên sản phẩm để đối chiếu.</p>':'<div class="mark-compare-grid"><div class="mark-compare-line"><span>标准 / Chuẩn</span><div class="mark-char-list">'+row('expected')+'</div></div><div class="mark-compare-line"><span>实物 / Thực tế</span><div class="mark-char-list">'+row('actual')+'</div></div></div>'+(cmp.truncated?'<p class="micro">Hiển thị 160 ký tự đầu; phán định vẫn so sánh toàn bộ mã.</p>':'')+'<p class="micro">'+(cmp.status==='ng'?'红色：不同、缺失或多余字符 / Màu đỏ: ký tự sai, thiếu hoặc thừa.':'字符、顺序、大小写一致 / Ký tự, thứ tự và chữ hoa/thường khớp.')+'</p>');
}
function markingCard(c,r){
 const e=d.lotChecks?.[c.id]||{},f=e.fields||{},p=e.photos||{},path='lotChecks.'+c.id;
 const source=markingPart(d,catalog),fixed=!!source?.dimensions?.length;let body='';
 if(['mheight','mlogo'].includes(c.id)){
  body='<div class="mark-guide"><div class="small"><strong>测量方法 / Cách đo</strong> · '+(c.id==='mheight'?'① 物料号 / Mã vật liệu · 6±1 mm':'② 标识 / Ký hiệu · 18±1 mm')+'</div><button type="button" class="mark-guide-image" onclick="zoomDrawing(\'marking-measure-guide\')"><img src="/drawing/marking-measure-guide" alt="Hướng dẫn đo chiều cao mã vật liệu và ký hiệu"></button></div>'+markingReference()+markSampleControls();
  for(let n=1;n<=markSampleCount(d);n++){
   const key=markHeightPhoto(n);
   body+='<div class="mark-dimension"><strong>'+esc(markSampleLabel(n))+'</strong><div class="grid">'+markField('实测值 mm / Số đo thực tế (mm)',path+'.fields.'+markHeightField(n),markHeightValue(f,n),'VD '+(c.id==='mheight'?'6.2':'18.5'),'decimal')+'</div>'+photoUI(path+'.photos.'+key,markSampleLabel(n)+' · '+c.photos[0][1],p[key])+'</div>';
  }
 }else if(c.id==='mposition'){
  body='<div class="banner">'+(fixed?'图纸标准自动匹配 / Kích thước chuẩn tự lấy từ các mũi tên bản vẽ; đối chiếu đúng điểm đo.':'按正式图纸录入 / Ghi từng kích thước từ bản vẽ khắc chữ đã xác nhận.')+' Hệ thống so sánh ±3 mm.</div>'+markingReference()+markSampleControls();
  const keys=markPositionKeys(source,f);
  for(const [i,k] of keys.entries()){
   const row=f.dimensions?.[k]||{},pre=path+'.fields.dimensions.'+k+'.';
   body+='<div class="mark-dimension"><div class="flex mark-justify"><strong>尺寸 '+(i+1)+' / Điểm đo '+(i+1)+'</strong>'+(!fixed&&keys.length>2?'<button class="linkbtn danger-text" data-mark-del="'+k+'">删除 / Xóa</button>':'')+'</div><div class="grid">'+(fixed?'<div class="field">图纸标准 / Chuẩn theo mũi tên<strong class="mark-nominal">'+esc(markPositionNominal(source,f,k))+' ± 3 mm</strong></div>':markField('点位 / Ký hiệu, mặt chuẩn',pre+'label',row.label,'VD X, Y hoặc ký hiệu bản vẽ')+markField('图纸标准 mm / Chuẩn bản vẽ (mm)',pre+'nominal',row.nominal,'Theo bản vẽ','decimal'))+'</div><div class="mark-range" id="mark-range-'+k+'">'+markRangeHTML(markPositionNominal(source,f,k))+'</div>';
   for(let n=1;n<=markSampleCount(d);n++){
    const key=markPositionPhoto(n,k);
    body+='<div class="mark-sample-row"><div class="flex mark-justify"><strong>'+esc(markSampleLabel(n))+'</strong><span id="mark-point-state-'+n+'-'+k+'">'+markPointState(r.details.find(x=>x.sample===n&&x.key===k))+'</span></div><div class="grid">'+markField('实测值 mm / Số đo thực tế (mm)',path+'.fields.'+markPositionField(n,k),markPositionValue(f,n,k),'Đo thực tế','decimal')+'</div>'+photoUI(path+'.photos.'+key,markSampleLabel(n)+' · Điểm '+(i+1)+' / Ảnh đo vị trí',p[key])+'</div>';
   }
   body+='</div>';
  }
  if(!fixed)body+='<button class="soft" data-mark-add="1">＋ 添加尺寸 / Thêm điểm đo</button>';
 }else{
  body=visualChoice(path+'.fields.visual',markVisualStatus(c.id,f,integer(d.basic.submittedQty)&&Number(d.basic.submittedQty)>0?Number(d.basic.submittedQty):null));
  if(c.id==='mcorrect'){
   body=markingReference(true)+'<div class="mark-code-panel"><div class="mark-standard"><span>图纸编码 / Mã trên bản vẽ</span><strong class="mark-code-value">'+esc(markExpected(d,catalog)||'尚未确认 / Chưa xác nhận chuẩn')+'</strong></div>'+markText('实物编码 / Mã thực tế',path+'.fields.actual',f.actual,'Gõ đúng mã đọc trực tiếp trên sản phẩm')+'<div id="mark-code-suggestions">'+markCodeSuggestionsHTML()+'</div><div id="mark-code-compare" class="mark-code-compare" aria-live="polite">'+markCompareHTML()+'</div></div>'+body+photoUI(path+'.photos.representative',c.photos[0][1],p.representative);
  }
 }

 return '<section class="card mark-card"><div class="mark-header"><span class="checknum">'+c.number+'</span>'+pill('p'+c.risk,'P'+c.risk)+'<div class="ctitle"><strong>'+esc(c.cn)+'</strong><small>'+esc(c.vi)+'</small></div><div id="mark-status-'+c.id+'">'+markingCardState(c,r)+'</div></div><div class="mark-meta"><span><strong>标准 / Chuẩn:</strong> '+esc(c.standard)+'</span><span><strong>频次 / Tần suất:</strong> '+esc(c.frequency)+'</span><span><strong>量检具 / Dụng cụ:</strong> '+esc(c.tool)+'</span></div>'+body+'<div id="mark-issues-'+c.id+'" class="inline-issues">'+r.issues.map(issueRow).join('')+'</div></section>';
}
function markingChecksView(){
 const ev=getSection();
 return '<div class="card">'+sectionHead('03','刻字检验','Checklist khắc chữ','1–3: mẫu đầu · 4–6: mỗi ca kiểm 100%')+
 '<div class="grid">'+markField('班次 / Ca sản xuất (tùy chọn)','marking.shift',d.marking?.shift,'VD A / B / Ca ngày')+'</div><div class="banner">隔离产品并启动异常反馈单 / Nếu phát hiện NG: cách ly sản phẩm và khởi động phiếu phản hồi bất thường.</div></div>'+
 MARK_CHECKS.map(c=>markingCard(c,ev.checks.find(r=>r.id===c.id))).join('')+'<div class="actions"><button class="secondary" onclick="goStep(1)">图纸核对 / Bản vẽ</button><button class="primary" onclick="goStep(3)">查看判定 / Xem kết quả</button></div>';
}
function refreshMarkingCards(){
 if(step!==2)return;
 const ev=getSection();for(const c of MARK_CHECKS){const r=ev.checks.find(x=>x.id===c.id);const el=$('#mark-status-'+c.id),issues=$('#mark-issues-'+c.id),ng=$('#mark-ng-'+c.id);if(el)el.innerHTML=markingCardState(c,r);if(issues)issues.innerHTML=r.issues.map(issueRow).join('');if(ng)ng.hidden=!(r.code==='ng'||d.lotChecks?.[c.id]?.photos?.ng);if(c.id==='mcorrect'){const suggestions=$('#mark-code-suggestions'),compare=$('#mark-code-compare');if(suggestions)suggestions.innerHTML=markCodeSuggestionsHTML();if(compare)compare.innerHTML=markCompareHTML();}if(c.id==='mposition'){for(const v of r.details){const range=$('#mark-range-'+v.key),status=$('#mark-point-state-'+v.sample+'-'+v.key);if(range)range.innerHTML=markRangeHTML(v.nominal);if(status)status.innerHTML=markPointState(v);}}}
}
let markLibFilter='';
function markingLibraryRows(){
 const parts=(catalog.markingParts||[]).filter(p=>(!libProject||projectGroup(p.project)===libProject)&&[p.pn,p.sheet,p.expected,p.project].join(' ').toLowerCase().includes(markLibFilter.toLowerCase()));
 return '<div class="tablewrap"><table class="table"><thead><tr><th>项目 / Hạng mục</th><th>P/N</th><th>图示 / Sheet</th><th>刻字内容 / Nội dung chuẩn</th><th>尺寸 / Kích thước (mm)</th><th>操作 / Thao tác</th></tr></thead><tbody>'+parts.map(p=>'<tr><td>'+esc(projectGroup(p.project))+'</td><td><code>'+esc(p.pn)+'</code></td><td>'+esc(p.sheet)+'</td><td>'+esc(p.expected)+'</td><td>'+(markPositionKeys(p,{}).filter(k=>p.dimensions.length).map(k=>esc(markPositionNominal(p,{},k))).join(' / ')||'核实图示 / Xác nhận hình áp dụng')+'</td><td><button class="soft" data-mark-library="'+esc(p.pn)+'">查看 / Xem</button></td></tr>').join('')+'</tbody></table></div><p class="micro">'+parts.length+' / '+(catalog.markingParts||[]).length+' P/N</p>';
}
function markingLibraryView(){
 const parts=(catalog.markingParts||[]).filter(x=>!libProject||projectGroup(x.project)===libProject),sheets=(catalog.markingSheets||[]).filter(x=>!libProject||projectGroup(x.project)===libProject);
 const originals=(!libProject||libProject==='Eaton 1.5MW'?'<a class="secondary download-link" href="/original/marking" download>Excel · Eaton 1.5MW</a>':'')+(!libProject||libProject==='Eaton 9395'?'<a class="secondary download-link" href="https://chatgpt.com/library?file_id=libfile_88a4a2a0d4908191902c1c740c258a20&amp;account_id=personal" target="_blank" rel="noopener">Excel gốc · Eaton 9395</a><a class="secondary download-link" href="/drawing/marking9395-1" target="_blank" rel="noopener">9395 目录 / Danh mục gốc</a>':'');
 return intro('刻字图纸库 / Thư viện bản vẽ khắc chữ','Toàn bộ hình, kích thước và ghi chú gốc theo sheet.','02 · 刻字')+'<div class="card">'+projectTabs(libProject,'library')+'<div class="flex mark-justify"><div><strong>'+parts.length+' P/N · '+sheets.length+' sheet</strong></div><div class="flex">'+originals+'</div></div><div class="searchbar"><input id="markLibFilter" value="'+esc(markLibFilter)+'" placeholder="搜索料号 / Tìm P/N, mã khắc, sheet"></div><div id="markDrawingList">'+markingLibraryRows()+'</div></div>';
}
