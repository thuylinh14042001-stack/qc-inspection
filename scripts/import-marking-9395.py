"""Import visually checked marking drawings; retain full sheet views; original remains in Library.
Usage: python scripts/import-marking-9395.py ORIGINAL.xlsx RENDER.pdf
"""
import base64, io, json, sys
from pathlib import Path
from PIL import Image
import fitz
import openpyxl
original=Path(sys.argv[1]); pdf=fitz.open(sys.argv[2])
workbook=openpyxl.load_workbook(original,read_only=True)
sheets=workbook.sheetnames
assert len(sheets)==len(pdf)==33
root=Path('src')
def read(key):return json.loads((root/(key+'.json')).read_text())
def write(key,val):(root/(key+'.json')).write_text(json.dumps(val,ensure_ascii=False,separators=(',',':')))
catalog,images,originals=map(read,['catalog','images','originals'])
project='Eaton 9395'
catalog['markingParts']=[p for p in catalog['markingParts'] if p['project']!=project]
catalog['markingSheets']=[p for p in catalog['markingSheets'] if p['project']!=project]
# Page order, P/N, horizontal/vertical position dimensions, as visually verified.
rows=[
('00872',55,50),('01420',40,7),('01565',30,6),('01728',85,10),('01731',270,10),('01729',70,8),('01732',90,50),
('02195',120,50),('02196',170,50),('02197',200,50),('02198',200,50),('02199',190,50),('02200',40,50),('02263',45,5),
('02279',660,50),('02280',660,50),('02281',660,50),('02282',660,50),('02309',120,50),('02310',160,50),
('02311',75,50),('02312',75,8),('02313',95,7),('02328',120,60),('02329',140,60),('02330',160,60),('02905',120,40),('02906',85,50)]
def iid(page):return f'marking9395-{page}'
def add(suffix, pages, dims, warning=''):
 pn='314-'+suffix
 p=dict(pn=pn, expected='CJ'+pn, dimensions=list(map(str,dims)),project=project,sheet=' / '.join(sheets[i-1] for i in pages),
 images=[iid(i) for i in pages],file=original.name,warning=warning)
 catalog['markingParts'].append(p)
 return p
for i,(suffix,x,y) in enumerate(rows,2):
 if suffix=='01420':
  add(suffix,[i,30],[], '两个图示尺寸不同：1420 (40, 7 mm)；01420 (37, 6 mm)。核实适用图示后录入。 / Hai hình có kích thước khác nhau: sheet 1420 (40, 7 mm); sheet 01420 (37, 6 mm). Xác nhận hình áp dụng trước khi nhập kích thước.')
 elif suffix=='02263':add(suffix,[i],[x,y],'折弯后刻字 / Khắc chữ sau khi uốn.')
 elif suffix=='02309':add(suffix,[i],[x,y],'使用夹具进行定位刻字 / Sử dụng đồ gá kiểm tra để định vị khi khắc laser.')
 else:add(suffix,[i],[x,y])
add('00893',[30],[12.5,5],'与314-01420同页，使用右侧图示。 / Chung sheet 01420; sử dụng hình bên phải.')
for i,suffix,x in [(31,'01541',43),(32,'01544',42),(33,'01558',50)]:add(suffix,[i],[x,10])
for i,sheet in enumerate(sheets,1):
 catalog['markingSheets'].append(dict(project=project,sheet=sheet,file=original.name,images=[iid(i)],group=i==30,index=i==1))
 # Full sheet. Keep resolution sufficient to zoom text on long bars.
 page=pdf[i-1]; scale=min(3.0,2500/max(page.rect.width,page.rect.height))
 pix=page.get_pixmap(matrix=fitz.Matrix(scale,scale),alpha=False)
 im=Image.frombytes('RGB',(pix.width,pix.height),pix.samples)
 buf=io.BytesIO();im.save(buf,'WEBP',quality=91,method=6)
 images[iid(i)]={'mime':'image/webp','b64':base64.b64encode(buf.getvalue()).decode()}
for key,val in [('catalog',catalog),('images',images),('originals',originals)]:write(key,val)
assert len(catalog['markingParts'])==85 and len(catalog['markingSheets'])==70
print('85 P/N, 70 sheets (33 Eaton 9395 including index), source workbook remains unchanged.')
