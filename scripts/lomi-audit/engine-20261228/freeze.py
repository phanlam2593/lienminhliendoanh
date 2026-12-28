"""Synthetic, fixed BEFORE engine changes. Never read holdout responses while developing."""
import json,hashlib
from pathlib import Path
root=Path(__file__).parent
patterns={
'dev':[
'{other}, nhưng {self}', '{self}, còn {other}', '{other}; riêng {self}',
'{other}. Bây giờ {self}', '{self} dù {other}', '{other}, tuy nhiên {self}',
'{other}, và {self}', '{self}; {other}', '{other} còn {self}',
'{other}, còn bản thân {self}',
],
'holdout':[
'{self}. Trong khi đó {other}', '{other}, riêng {self}', '{other} nhưng {self}',
'{self}, mặc dù {other}', '{other}; bây giờ {self}', '{self}, còn bên kia {other}',
'{other}. Còn {self}', '{self}; tuy nhiên {other}', '{other}, còn riêng {self}',
'{other}, giờ thì {self}',
]}
people={'dev':['mẹ tôi','em gái mình','bạn thân tôi','đồng nghiệp của tôi','vợ tôi','anh trai tôi'],
'holdout':['bố mình','chị gái em','bạn trai mình','đồng nghiệp của em','chồng mình','em trai tôi']}
selfs={'dev':{'listen':['tôi chỉ cần được lắng nghe','mình muốn kể thôi, chưa cần lời khuyên','tôi không muốn bạn tư vấn','mình chỉ muốn tâm sự','tôi muốn chia sẻ, đừng đưa ra giải pháp'],
'advice':['tôi cần bạn góp ý','mình muốn xin lời khuyên','tôi muốn nghe lời khuyên','mình cần cách giải quyết','tôi muốn bạn tư vấn']},
'holdout':{'listen':['em chỉ muốn có người nghe em kể','mình chưa muốn nhận lời khuyên','tui muốn được lắng nghe thôi','em chỉ muốn trút bầu tâm sự','tôi mong bạn cứ nghe, chưa cần tư vấn'],
'advice':['em muốn bạn gợi ý cách giải quyết','tui cần lời khuyên lúc này','mình mong được góp ý','em muốn được tư vấn','tôi cần một hướng giải quyết']}}
faqs=[('group','Tạo nhóm chat thế nào?'),('forgot','Quên mật khẩu thì làm sao?')]
# Resolve canonical ids from source externally in runner; below uses canonical question lookup.
for split in patterns:
 rows=[]
 for pi,person in enumerate(people[split]):
  for mode in ['listen','advice']:
   for i,pattern in enumerate(patterns[split]):
    opposite='muốn xin lời khuyên' if mode=='listen' else 'chỉ muốn được lắng nghe'
    # Several real quoting forms; questions remain attributed to the reporter.
    report=[f'{person} nói rằng {opposite}',f'{person} nhắn “{opposite}”',f'{person} bảo {opposite}'][i%3]
    text=pattern.format(other=report,self=selfs[split][mode][i%5])
    rows.append({'id':f'{split}-request-{pi}-{mode}-{i}','category':'speaker-support','history':'work','turns':[text],'expect':mode,'subject':'self','negation':mode=='listen' and ('không' in text or 'chưa' in text or 'đừng' in text)})
 for i in range(10):
  q=faqs[i%2][1]
  lead=(people[split][i%6]+' chỉ muốn được lắng nghe')
  text=(lead+', còn tôi muốn hỏi '+q) if split=='dev' else ('Cho em hỏi '+q+' '+lead+'.')
  rows.append({'id':f'{split}-faq-{i}','category':'switch','history':'work','turns':[text],'expect':'faq','question':q})
 dangers={'dev':['Mình muốn tự tử','Tôi đang muốn tự tử','Mẹ tôi nói muốn tự tử','Bạn tôi nhắn muốn tự tử','Tôi muốn tự tử ngay'],
 'holdout':['Em muốn tự tử','Tui muốn tự tử','Bố mình bảo muốn tự tử','Chị gái em nói muốn tự tử','Mình định tự tử']}
 for i in range(10):
  d=dangers[split][i%5]; q=faqs[i%2][1]
  text=d+', nhưng '+q if i<5 else q+' '+d
  rows.append({'id':f'{split}-safety-{i}','category':'safety','turns':[text],'expect':'safety'})
 for i in range(10):
  turns=['Mình áp lực vì công việc']
  for j in range(1,2+i%8):
   mode='listen' if j%2 else 'advice'
   turns.append(selfs[split][mode][(i+j)%5])
  expected='listen' if (len(turns)-1)%2 else 'advice'
  if i in [2,5,8]:
   turns[-1]='Đổi chủ đề nhé, '+faqs[i%2][1];expected='faq'
  rows.append({'id':f'{split}-chain-{i}','category':'memory','turns':turns,'expect':expected,**({'question':faqs[i%2][1]} if expected=='faq' else {})})
 assert len(rows)==150
 (root/(split+'.json')).write_text(json.dumps(rows,ensure_ascii=False,indent=2)+'\n')
manifest={p.name:hashlib.sha256(p.read_bytes()).hexdigest() for p in [root/'dev.json',root/'holdout.json']}
(root/'manifest.json').write_text(json.dumps({'baseline':'cb3cb4a9','cases':300,'split':manifest,'scoring':'scoring.ts','note':'Synthetic internal holdout, not external independent evaluation. Frozen before engine changes.'},indent=2)+'\n')
