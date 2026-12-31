const json=(data,status=200)=>new Response(JSON.stringify(data),{status,headers:{'Content-Type':'application/json; charset=utf-8','Cache-Control':'no-store'}});
const uid=()=>crypto.randomUUID();
const goodId=id=>/^[a-f0-9-]{36}$/.test(id);
const hex=buf=>Array.from(new Uint8Array(buf),v=>v.toString(16).padStart(2,'0')).join('');
export default {async fetch(request,env){
 try {
  const url=new URL(request.url),path=url.pathname;
  if(path==='/')return new Response(PAGE,{headers:{'Content-Type':'text/html; charset=utf-8','Cache-Control':'no-store','X-Content-Type-Options':'nosniff'}});
  if(path==='/api/catalog')return json(CATALOG);
  if(path.startsWith('/original/')){const o=ORIGINALS[path.endsWith('/9395')?'Eaton 9395':path.endsWith('/R1')?'Eaton R1':path.endsWith('/force')?'force':path.endsWith('/marking')?'marking':path.endsWith('/marking-report')?'marking-report':''];if(!o)return new Response('Not found',{status:404});return new Response(Uint8Array.from(atob(o.b64),x=>x.charCodeAt(0)),{headers:{'Content-Type':'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet','Content-Disposition':"attachment; filename*=UTF-8''"+encodeURIComponent(o.filename),'Cache-Control':'private, max-age=86400'}});}

  if(path.startsWith('/drawing/')){let img=IMAGES[path.slice(9)];if(!img)return new Response('Not found',{status:404});return new Response(Uint8Array.from(atob(img.b64),x=>x.charCodeAt(0)),{headers:{'Content-Type':img.mime,'Cache-Control':'private, max-age=86400','X-Content-Type-Options':'nosniff'}});}
  if(path==='/api/photo'&&request.method==='POST'){
   let type=request.headers.get('Content-Type')||'';if(!['image/jpeg','image/png','image/webp','image/heic','image/heif'].includes(type))return json({error:'Chỉ hỗ trợ ảnh JPEG, PNG, WebP, HEIC'},400);
   if(Number(request.headers.get('content-length'))>10485760)return json({error:'Ảnh vượt 10 MB'},413);
   let data=await request.arrayBuffer();if(!data.byteLength||data.byteLength>10485760)return json({error:'Ảnh không hợp lệ hoặc vượt 10 MB'},400);
   const id=uid(),hash=hex(await crypto.subtle.digest('SHA-256',data)),created=new Date().toISOString();await env.BUCKET.put('photo/'+id,data,{httpMetadata:{contentType:type},customMetadata:{hash,created}});return json({id,hash,created,type,size:data.byteLength});
  }
  if(path.startsWith('/api/photo/')&&request.method==='GET'){
   const id=path.slice(11);if(!goodId(id))return new Response('Not found',{status:404});const file=await env.BUCKET.get('photo/'+id);if(!file)return new Response('Not found',{status:404});return new Response(file.body,{headers:{'Content-Type':file.httpMetadata?.contentType||'application/octet-stream','X-Content-Type-Options':'nosniff','Cache-Control':'private, max-age=3600'}});
  }
  if(path==='/api/records'&&request.method==='POST'){
   const d=await request.json();if(!d||typeof d!=='object'||!d.basic)return json({error:'Thiếu dữ liệu'},400);
   const ev=workflowEvaluate(d,CATALOG);const required=['order','pn','inspector'].filter(k=>!textVal(d.basic[k]));
   if(required.length)return json({error:'Thiếu: '+required.map(k=>BASIC_LABELS[k]).join('; '),issues:required.map(k=>({label:BASIC_LABELS[k],path:'basic.'+k,kind:'field',step:0,hint:'Bắt buộc để lưu và xuất Excel.'}))},400);
   if(ev.status==='NG'&&!textVal(d.holdReason))return json({error:'Thiếu lý do NG và hành động xử lý ở bước 4',issues:[{label:'异常处理与备注 / Lý do NG/HOLD và hành động xử lý',path:'holdReason',kind:'field',step:3,hint:'Ghi lý do để lưu và xuất hồ sơ bất thường.'}]},400);
   const photos=photoEntries(d);if(photos.length>600)return json({error:'Hồ sơ có '+photos.length+' ảnh (giới hạn 600). Cần chia theo phạm vi lấy mẫu.'},400);
   const hashes=new Map();
   for(const entry of photos){
    const p=entry.photo;
    if(!hasPhoto(p)){const issue=photoIssue(entry,d,'Ảnh không hợp lệ. Chụp/lưu lại ảnh đúng vị trí này.');return json({error:'Ảnh không hợp lệ: '+issue.label,issues:[issue]},400);}
    if(hashes.has(p.hash)){const issue=photoIssue(entry,d,'Ảnh trùng với '+hashes.get(p.hash)+'. Chụp ảnh riêng cho vị trí này.');return json({error:'Ảnh trùng tại '+issue.label,issues:[issue]},400);}
    hashes.set(p.hash,photoIssue(entry,d,'').label);
    const f=await env.BUCKET.head('photo/'+p.id);if(!f||f.customMetadata?.hash!==p.hash){const issue=photoIssue(entry,d,'Không tìm thấy ảnh gốc trên máy chủ. Chụp/lưu lại ảnh này.');return json({error:'Thiếu bằng chứng trên máy chủ: '+issue.label,issues:[issue]},400);}
   }
   const id=uid(),date=new Date().toISOString(),payload={...d,inspectorSignature:['Linh','Mùi','Lương','Giáp','Xuyến'].includes(d.basic.inspector)&&d.inspectorSignature===d.basic.inspector?d.inspectorSignature:'',reviewerSigned:d.reviewerSigned===true&&d.reviewer==='Zhang Yong',summary:ev,id,createdAt:date,version:d.process==='marking'?'QC-MARKING-1.0':'QC-CLINCH-2.0'};
   await env.DB.prepare('INSERT INTO inspections (id,created_at,order_no,part_no,project,inspector,status,payload) VALUES (?,?,?,?,?,?,?,?)').bind(id,date,d.basic.order,normPN(d.basic.pn),d.basic.project||'',d.basic.inspector,ev.status,JSON.stringify(payload)).run();return json({id,status:ev.status,createdAt:date});
  }
  if(path==='/api/records'&&request.method==='GET'){
   const out=await env.DB.prepare("SELECT id,created_at,order_no,part_no,project,inspector,status,COALESCE(json_extract(payload, '$.process'), 'clinch') AS process FROM inspections ORDER BY created_at DESC LIMIT 300").all();return json(out.results||[]);
  }
  if(path.startsWith('/api/records/')&&request.method==='GET'){
   const id=path.slice(13);if(!goodId(id))return json({error:'Không tìm thấy'},404);let row=await env.DB.prepare('SELECT payload FROM inspections WHERE id=?').bind(id).first();return row?json(JSON.parse(row.payload)):json({error:'Không tìm thấy'},404);
  }
  return new Response('Not found',{status:404});
 }catch(err){console.error(err);return json({error:'Máy chủ chưa thể xử lý yêu cầu. Vui lòng thử lại.'},500);}
}};
