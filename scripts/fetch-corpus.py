"""Download the upstream Hadith and Tafsir files and check each one against data/import-manifest.json.

Usage: python3 scripts/fetch-corpus.py [destination]   (default: work/imports)
Only files whose SHA-256 matches the recorded digest are kept. Everything else is
listed and left out, so the app goes on reading those chapters from the pinned
upstream revision instead of a copy we could not verify.
"""
import hashlib,json,sys,time,urllib.request
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path
ROOT=Path(__file__).resolve().parents[1]
DEST=Path(sys.argv[1]) if len(sys.argv)>1 else ROOT/'work/imports'
TAFSIR='3dc9adbd08e899343a55ae1883fb32dc6fa2e480'
RAW='https://raw.githubusercontent.com/'
def address(path):
 p=path.split('/')
 if p[2]=='hadith':return f'{RAW}fawazahmed0/hadith-api/1/editions/{p[4]}-{p[3]}/sections/{p[5]}'
 if p[2]=='tafsir':return f'{RAW}spa5k/tafsir_api/{TAFSIR}/tafsir/{p[3]}/{p[4]}'
def load(entry):
 url=address(entry['path'])
 if not url:return entry['path'],'not fetched'
 for attempt in range(5):
  try:raw=urllib.request.urlopen(url,timeout=60).read();break
  except Exception as error:
   if attempt==4:return entry['path'],str(error)
   time.sleep(attempt+1)
 data=json.loads(raw)
 if '/tafsir/' in entry['path'] and isinstance(data,dict):data=data['ayahs']
 # The digests were taken from this compact form.
 body=(json.dumps(data,ensure_ascii=False,separators=(',',':'))+'\n').encode()
 if hashlib.sha256(body).hexdigest()!=entry['sha256']:return entry['path'],'digest differs'
 target=DEST/Path(*entry['path'].split('/')[2:]);target.parent.mkdir(parents=True,exist_ok=True);target.write_bytes(body)
 return entry['path'],'verified'
files=json.loads((ROOT/'data/import-manifest.json').read_text())['files']
with ThreadPoolExecutor(12) as pool:results=list(pool.map(load,files))
for path,state in results:
 if state!='verified':print(state,path)
print(sum(s=='verified' for _,s in results),'of',len(results),'files verified in',DEST)
