"""Preview by default. Notify only after a successful production build."""
import subprocess as sp,sys,re,xml.etree.ElementTree as ET
from pathlib import Path
from html.parser import HTMLParser

repo=Path.cwd()
domain='https://apocalypsecloset.com'
def git(*args):return sp.check_output(['git','-C',str(repo),*args])
def revision(value):
 assert re.fullmatch('[0-9a-f]{7,40}',value)
 return git('rev-parse','--verify',value+'^{commit}').decode().strip()
def sitemap(ref):
 files=git('ls-tree','--name-only',ref).decode().splitlines()
 urls=set()
 for file in files:
  if re.fullmatch(r'sitemap-[-a-z]+\.xml',file):
   urls.update(e.text for e in ET.fromstring(git('show',ref+':'+file)).findall('{*}url/{*}loc') if e.text.startswith(domain+'/'))
 if not urls:raise ValueError('No sitemap')
 return urls
class Page(HTMLParser):
 def __init__(self):
  super().__init__();self.canon=[];self.no=False;self.depth=0;self.words=[]
 def handle_starttag(self,t,a):
  d=dict(a)
  if t=='link' and d.get('rel')=='canonical':self.canon.append(d.get('href'))
  if t=='meta':
   if d.get('name','').lower() in ('robots','bingbot') and re.search('noindex|none',d.get('content',''),re.I):self.no=True
   if d.get('name')=='description':self.words.append(d.get('content',''))
  if t in ('nav','style','script','footer','aside'):self.depth+=1
 def handle_endtag(self,t):
  if t in ('nav','style','script','footer','aside'):self.depth=max(0,self.depth-1)
 def handle_data(self,data):
  if not self.depth:self.words.extend(data.split())
batch=sp.Popen(['git','-C',str(repo),'cat-file','--batch'],stdin=sp.PIPE,stdout=sp.PIPE)
def blob(ref,path):
 batch.stdin.write((ref+':'+path+'\n').encode())
 batch.stdin.flush()
 size=int(batch.stdout.readline().split()[-1])
 data=batch.stdout.read(size)
 assert batch.stdout.read(1)==b'\n'
 return data
def parse(ref,path):
 p=Page();p.feed(blob(ref,path).decode('utf8'));return p
a,b=map(revision,sys.argv[1:3]);old,new=sitemap(a),sitemap(b)
changed=git('diff','--no-renames','--name-only',a,b,'--','*.html').decode().splitlines()
expected={}
output={}
for path in changed:
 url=domain+'/'+re.sub(r'(^|/)index\.html$',r'\1',path)
 if url not in new:
  if url in old:output[url]='Review removal or redirect'
  continue
 page=parse(b,path)
 expected[url]=page.words
 if page.no or page.canon!=[url]:output[url]='Hold: robots/canonical'
 elif url not in old:output[url]='Review new'
 elif page.words!=parse(a,path).words:output[url]='Review content'
for url in old^new:output.setdefault(url,'Review sitemap change')
batch.stdin.close();assert batch.wait()==0

print(len(changed),len(output))

import json, os, urllib.request as http, time

def notify():
 if os.getenv('GITHUB_REPOSITORY')!='apocalypsecloset/doquochau.github.io' or os.getenv('GITHUB_REF')!='refs/heads/master' or os.getenv('GITHUB_SHA')!=b:
  raise RuntimeError('Unexpected deployment')
 urls=sorted(url for url,decision in output.items() if decision in ('Review new','Review content'))
 if not urls:
  print('No eligible content changes')
  return
 if len(urls)>20:
  raise RuntimeError('More than 20 pages changed. Review manually before notifying.')
 for _ in range(40):
  build=json.loads(sp.check_output(['gh','api','repos/apocalypsecloset/doquochau.github.io/pages/builds/latest']))
  if build['commit']==b and build['status']=='built':break
  if build['commit']==b and build['status']=='errored':raise RuntimeError('Pages failed')
  time.sleep(12)
 else:raise RuntimeError('Build is stale or pending')
 keys=[x[:-4] for x in git('ls-tree','--name-only',b).decode().splitlines() if re.fullmatch(r'[a-f0-9]{32}\.txt',x)]
 if len(keys)!=1:raise RuntimeError('Missing or ambiguous verification file')
 key=keys[0]
 headers={'User-Agent':'Mozilla/5.0 (compatible; ApocalypseClosetContentCheck/1.0; +https://apocalypsecloset.com/)'}
 with http.urlopen(http.Request(domain+'/'+key+'.txt',headers=headers),timeout=15) as r:
  if r.read().decode().strip()!=key:raise RuntimeError('Verification failed')
 for url in urls:
  if not re.fullmatch(r'https://apocalypsecloset\.com/[a-zA-Z0-9_./-]*',url) or '..' in url:raise RuntimeError('Unexpected URL')
  with http.urlopen(http.Request(url,headers=headers),timeout=15) as r:
   live=Page()
   live.feed(r.read().decode())
   if r.status!=200 or r.url!=url or live.no or live.canon!=[url] or re.search('noindex|none',r.headers.get('X-Robots-Tag',''),re.I) or live.words!=expected[url]:
    raise RuntimeError('Unexpected live content: '+url)
  data=json.dumps(dict(host='apocalypsecloset.com',key=key,urlList=[url])).encode()
  with http.urlopen(http.Request('https://api.indexnow.org/indexnow',data,{'Content-Type':'application/json'}),timeout=15) as r:
   print(url,r.status)
  time.sleep(2)

if sys.argv[3:]==['--notify']:notify()
