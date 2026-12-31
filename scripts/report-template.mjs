import { Workbook, SpreadsheetFile } from '@oai/artifact-tool';
import fs from 'node:fs';
const root=process.cwd();
const checks=new Function(fs.readFileSync(root+'/src/checks.js','utf8')+';return CHECKS')();
const w=Workbook.create();const sh=w.worksheets.add('压铆检验记录');
const all=sh.getRange('A1:L20');all.format.font={name:'Arial',size:10,color:'#000000'};all.format.fill='#FFFFFF';all.format.wrapText=true;all.format.verticalAlignment='center';all.format.horizontalAlignment='center';
let widths=[90,43,52,265,100,100,100,100,100,66,66,176];
for(let i=0;i<12;i++){const c=String.fromCharCode(65+i);sh.getRange(c+':'+c).format.columnWidthPx=widths[i]}
const heights=[24,24,38,38,43,23,57,48,58,53,51,77,69,62,48,48,36,33,54,22];
for(let i=0;i<20;i++)sh.getRange('A'+(i+1)+':L'+(i+1)).format.rowHeightPx=heights[i];
function cell(addr,v){sh.getRange(addr).values=[[v]];}
function merge(addr,v){let r=sh.getRange(addr);r.merge();cell(addr.split(':')[0],v);}
let border={preset:'all',style:'thin',color:'#000000'};
sh.getRange('A3:L19').format.borders=border;
merge('A1:L2','压铆检验记录\nBiên bản kiểm tra ép đinh tán');
sh.getRange('A1:L2').format.font={name:'Arial',size:16,bold:true,color:'#000000'};
for(let [addr,v] of Object.entries({'A3:B3':'客户\nKhách hàng','C3:D3':'__CUST__','E3:F3':'样品品名\nMô tả','G3:H3':'__NAME__','I3:J3':'样品数量\nSố lượng mẫu','K3:L3':'__TOTAL__','A4:B4':'图号\nSố bản vẽ','C4:D4':'__PN__','E4:F4':'检验日期\nNgày kiểm tra','G4:H4':'__DATE__','I4:J4':'抽检数量\nKích thước mẫu','K4:L4':'__SAMPLES__','A5:A6':'Mục kiểm tra\n检验项目','B5:B6':'STT\n序号','C5:C6':'Ký hiệu\n符号','D5:D6':'Tiêu chuẩn kiểm tra\n检验标准','E5:I5':'Kết quả kiểm tra/giá trị số\n检查结果/数值','J5:K5':'Kết quả phán định\n结果判定','L5:L6':'Ghi chú\n备注','A7:A16':'Kiểm tra ngoại quan\n外观检测','A17:I17':'__OVERALL__','A18:I18':'__INSPECTOR__','J17:L19':'__NCRMRB__','A19:I19':'Lưu ý: Nếu đánh giá là không đạt, vui lòng đính kèm báo cáo NCR ở phía sau báo cáo.\n注意 :判定为不合格, NCR报告请附在报告后面。','H20:L20':'Mã số biểu mẫu  表单编号：G-ZL-D101-A'})){merge(addr,v);if(!addr.startsWith('A1')&&!addr.includes('20'))sh.getRange(addr).format.borders={preset:'outside',style:'thin',color:'#000000'};}
for(let i=0;i<5;i++)cell(String.fromCharCode(69+i)+'6','__TAG'+(i+1)+'__');
cell('J6','OK');cell('K6','NG');
for(let i=0;i<10;i++){let row=7+i,c=checks[i];cell('B'+row,i+1);cell('C'+row,'__SY'+(i+1)+'__');cell('D'+row,c.cn+'\n'+c.vi);for(let j=0;j<5;j++)cell(String.fromCharCode(69+j)+row,'__R'+(i+1)+'S'+(j+1)+'__');cell('J'+row,'__OK'+(i+1)+'__');cell('K'+row,'__NG'+(i+1)+'__');cell('L'+row,'__NOTE'+(i+1)+'__');}
sh.getRange('D7:D16').format.horizontalAlignment='left';sh.getRange('L7:L16').format.horizontalAlignment='left';sh.getRange('A17:I19').format.horizontalAlignment='left';sh.getRange('J17:L19').format.horizontalAlignment='left';sh.getRange('H20:L20').format.horizontalAlignment='right';sh.getRange('H20:L20').format.font={size:9,name:'Arial'};
const out=await SpreadsheetFile.exportXlsx(w);await out.save('/tmp/qc-template/template.xlsx');
try{let img=await w.render({sheetName:'压铆检验记录',range:'A1:L20',scale:1});fs.writeFileSync('/tmp/qc-template/template.png',new Uint8Array(await img.arrayBuffer()));}catch(e){console.log('render',e.message)}
