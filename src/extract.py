import openpyxl,sys,json,base64,os
from pathlib import Path
from collections import Counter
src=Path(sys.argv[1]); records=[]; groups=[]; images={}
for project,fn in [('Eaton 9395','9395压铆图示附件.xlsx'),('Eaton R1','图示附件R1.xlsx')]:
 w=openpyxl.load_workbook(src/fn,data_only=True); drawings={}
 for si,s in enumerate(w.worksheets[1:],1):
  keys=[]
  for j,img in enumerate(s._images):
   raw=img._data(); key=f'{project.replace(" ","-")}-{si}-{j+1}'; mime='image/'+('jpeg' if img.format.lower() in ('jpeg','jpg') else img.format.lower())
   images[key]={'mime':mime,'b64':base64.b64encode(raw).decode()}
   keys.append(key)
  drawings[s.title]=keys
  groups.append({'project':project,'sheet':s.title,'file':fn,'images':keys,'group':not s.title.isdigit()})
 for row in w.worksheets[0].iter_rows(min_row=2,values_only=True):
  _,pn,need=row[:3]; pn=str(pn); suffix=pn.split('-')[-1]
  sheet=next((x for x in drawings if x.isdigit() and int(x)==int(suffix)),None)
  link='exact' if sheet else 'none'
  if project=='Eaton R1' and not sheet and int(suffix) in [4440,4441,*range(4366,4382)]:
   sheet='拐棍排';link='group'
  if project=='Eaton R1' and not sheet and int(suffix) in range(4357,4366):
   sheet='压铆大长排';link='candidate'
  records.append({'project':project,'pn':pn,'need':str(need),'file':fn,'sheet':sheet,'link':link,'images':drawings.get(sheet,[])})
print('Parts',len(records),Counter((r['project'],r['need'],r['link']) for r in records),'sheets',len(groups),'images',len(images))
Path('src/catalog.json').write_text(json.dumps({'parts':records,'sheets':groups},ensure_ascii=False,separators=(',',':')))
Path('src/images.json').write_text(json.dumps(images,separators=(',',':')))
