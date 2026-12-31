"""Import user-owned original worksheet drawings and template; preserve all rendered annotations."""
from pathlib import Path
import json,base64,sys,zipfile,re,openpyxl,fitz
from lxml import etree as E
from PIL import Image
from io import BytesIO
root=Path(sys.argv[1])
drawing=root/'1.Eaton 1.5MW刻字位置.xlsx'; templ=root/'3-刻号检验记录.xlsx'; pdf=Path(sys.argv[2])
w=openpyxl.load_workbook(drawing,data_only=True); doc=fitz.open(pdf)
assert len(doc)==len(w.worksheets)==37
catalog=json.loads(Path('src/catalog.json').read_text());images=json.loads(Path('src/images.json').read_text());originals=json.loads(Path('src/originals.json').read_text())
markparts=[];marksheets=[]
ns={'xdr':'http://schemas.openxmlformats.org/drawingml/2006/spreadsheetDrawing','a':'http://schemas.openxmlformats.org/drawingml/2006/main'}
def add(pn,expected,dims,sheet,key,warning=''):
 markparts.append(dict(pn=pn,expected=expected,dimensions=[str(x) for x in dims],project='Eaton 1.5MW',sheet=sheet,images=[key],file=drawing.name,warning=warning))
with zipfile.ZipFile(drawing) as z:
 for i,s in enumerate(w.worksheets):
  key='marking-'+str(i+1); pg=doc[i]
  scale=min(2.2,2400/max(pg.rect.width,pg.rect.height))
  pix=pg.get_pixmap(matrix=fitz.Matrix(scale,scale),alpha=False)
  bf=BytesIO();Image.frombytes('RGB',(pix.width,pix.height),pix.samples).save(bf,format='JPEG',quality=88,optimize=True,subsampling=0)
  images[key]={'mime':'image/jpeg','b64':base64.b64encode(bf.getvalue()).decode()}
  marksheets.append({'project':'Eaton 1.5MW','sheet':s.title,'file':drawing.name,'images':[key],'group':s.title in ['长排','733-']})
  dr=E.fromstring(z.read(f'xl/drawings/drawing{i+1}.xml'))
  if s.title=='长排':
   for anch in dr:
    t=anch.xpath('.//a:t/text()',namespaces=ns)
    code=next((x for x in t if re.fullmatch(r'CJ314-\d{5}',x)),None)
    if code:add(code[2:],code,[x for x in t if re.fullmatch(r'\d+(?:\.\d+)?',x)],s.title,key,'还须核对标识 / Đối chiếu thêm ký hiệu in trên thanh theo hình gốc.')
  elif s.title=='733-':
   for row in range(20,29):
    pn=s[f'D{row}'].value;code=s[f'F{row}'].value
    add(pn,code,['81','5'],s.title,key,'表格刻字与示意图标识不同，必须核实 / Nội dung khắc lấy từ bảng đối ứng; mã minh họa trên hình khác, PQE cần xác minh trước khi sử dụng.')
  else:
   t=dr.xpath('//a:t/text()',namespaces=ns);code=next((x for x in t if re.fullmatch(r'CJ314-\d{5}',x)),None);assert code,(s.title,t)
   add(code[2:],code,[x for x in t if re.fullmatch(r'\d+(?:\.\d+)?',x)],s.title,key)
assert len(set(x['pn'] for x in markparts))==len(markparts)==53,len(markparts)
catalog['markingParts']=markparts;catalog['markingSheets']=marksheets
for key,p in [('marking',drawing),('marking-report',templ)]:originals[key]={'filename':p.name,'b64':base64.b64encode(p.read_bytes()).decode()}
# Store each unaltered workbook part, fill target cells at runtime only.
with zipfile.ZipFile(templ) as z: package={x:base64.b64encode(z.read(x)).decode() for x in z.namelist()}
Path('src/marking-report-template.json').write_text(json.dumps(package,separators=(',',':')))
for name,obj in [('catalog',catalog),('images',images),('originals',originals)]:Path('src/'+name+'.json').write_text(json.dumps(obj,ensure_ascii=False,separators=(',',':')))
print('Marking sheets',len(marksheets),'P/N',len(markparts),'total image entries',len(images),'first',markparts[0],'last',markparts[-1])
