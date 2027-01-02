import {readCommentary} from './tafsir-reader';
import {Source,Locale} from './types';
import {searchSources,verseSource,retrieve,duas,hadith} from './sources';
import {concepts,normalize,spellings,stem,tokens} from './rank';
import catalog from '@/data/catalog.json';
import tafsirEditions from '@/data/tafsirs.json';
import kalmas from '@/data/kalmas.json';
export {catalog,tafsirEditions};
type Reader=<T=any>(path:string)=>Promise<T|null>;
export function corpus(reader:Reader){
async function source(id:string):Promise<Source|null>{
 if(id.startsWith('kalma:'))return kalmas.find(s=>s.id===id) as Source||null;
 const q=id.match(/^(quran|dua):(\d+):(\d+)$/);if(q){const s=verseSource(+q[2],+q[3]);return s?{...s,id,kind:q[1] as 'quran'|'dua'}:null;}
 if(id.startsWith('dua:hisn:'))return duas.find(s=>s.id===id)||null;
 const h=id.match(/^hadith:(bukhari|muslim|abudawud|tirmidhi|nasai|ibnmajah):(\d+(?:\.\d+)?)$/);if(h){const rows=await reader<Source[]>(`hadith/${h[1]}/${Math.floor(Number(h[2])/100)}.json`);return rows?.find(s=>s.id===id)||hadith.find(s=>s.id===id)||null;}
 const t=id.match(/^tafsir:([a-z-]+):(\d+):(\d+)$/);if(t){const edition=tafsirEditions.find(e=>e.slug===t[1]);if(!edition||!verseSource(+t[2],+t[3]))return null;const data=await reader<any>(`tafsir/${t[1]}/${t[2]}.json`);const text=data?.texts?.[data?.ayahs?.[t[3]]]||await readCommentary(edition.slug,+t[2],+t[3]);if(!text)return null;return {id,kind:'tafsir',title:`${edition.name} ${t[2]}:${t[3]}`,arabic:edition.language==='ar'?text:'',en:edition.language==='en'?text:'',ur:edition.language==='ur'?text:undefined,url:`/tafsir/${t[1]}/${t[2]}/${t[3]}`,sourceUrl:edition.source,surah:+t[2],ayah:+t[3],textLanguage:edition.language as Locale,edition:edition.name};}
 return null;
}
async function tafsirs(s:number,a:number,language?:string){const candidates=tafsirEditions.filter(e=>!language||e.language===language);return (await Promise.all(candidates.map(e=>source(`tafsir:${e.slug}:${s}:${a}`)))).filter(Boolean) as Source[];}
const shard=(word:string)=>[...word].reduce((n,c)=>n+c.charCodeAt(0),0)%256;
/** Rank the packed Hadith and Tafsir index by how rare and how complete a match is. */
async function deep(query:string,kind:string,limit:number):Promise<Source[]>{
 const ideas=concepts(query);if(!ideas.length)return [];
 const forms=ideas.map(spellings);
 const numbers=[...new Set(forms.flat().map(shard))];
 const [ids,lengths,...loaded]=await Promise.all([reader<string[]>('search/ids.json'),reader<number[]>('search/lengths.json'),...numbers.map(n=>reader<Record<string,number[]>>(`search/${n}.json`))]);
 if(!ids)return [];
 const shards=new Map(numbers.map((n,i)=>[n,loaded[i]]));
 const scores=new Map<number,{score:number;matched:number}>();
 const weights=forms.map(words=>{const docs=new Set<number>();for(const word of words)for(const id of shards.get(shard(word))?.[word]||[])docs.add(id);const idf=docs.size?Math.log(1+ids.length/docs.size):0;for(const id of docs){if(!ids[id])continue;const row=scores.get(id)||{score:0,matched:0};row.score+=idf;row.matched++;scores.set(id,row);}return idf;});
 const wanted=(id:string)=>kind==='all'?id.startsWith('hadith:'):id.startsWith(kind+':');
 const need=ideas.length>3?2:1;
 // The index stores which records hold a word, not how often. Short records
 // are likelier to be about it, so they go first into the closer reading below.
 const best=[...scores].filter(([id,row])=>wanted(ids[id])&&row.matched>=need)
  .map(([id,row])=>({id:ids[id],score:row.score*(.5+.5*row.matched/ideas.length)/(.55+.45*Math.max(25,lengths?.[id]??90)/90)}))
  .sort((x,y)=>y.score-x.score).slice(0,Math.min(90,Math.max(60,limit*3)));
 const records=(await Promise.all(best.map(row=>source(row.id)))).filter((x):x is Source=>!!x);
 const stems=ideas.map(idea=>new Set(idea.stems));
 const seen=new Set<string>();
 return records.map(record=>{
  const text=record.en||record.ur||record.arabic,words=tokens(text).map(stem);
  const title=new Set(tokens(record.book||'').map(stem));
  // What the Prophet said usually follows "said"; a match there is the point
  // of the narration, not a detail of its setting.
  let value=0,matched=0;
  stems.forEach((set,i)=>{let count=0,early=false;words.forEach((word,at)=>{if(set.has(word)){count++;if(at<60)early=true;}});
   const other=count?0:tokens([record.ur,record.arabic].filter(Boolean).join(' ')).some(word=>set.has(stem(word)))?1:0;
   const titled=[...set].some(word=>title.has(word));if(!count&&!other&&!titled)return;matched++;
   const n=count||other*.8;value+=weights[i]*((n*2.2)/(n+1.2*(.35+.65*words.length/95))*(early?1.12:1)+(titled?.55:0));});
  const col=record.collection;
  return {record,score:value*(.5+.5*matched/ideas.length)*(col==='bukhari'||col==='muslim'?1.07:1)*(words.length<14?.6:1)};})
  .sort((x,y)=>y.score-x.score)
  // The same narration is often recorded twice in one collection.
  .filter(({record})=>{const key=normalize(record.en||record.arabic||record.ur||'').replace(/^narrated [^:]{2,60}:/,'').replace(/[^a-z\u0600-\u06ff]/g,'').slice(0,90);if(seen.has(key))return false;seen.add(key);return true;})
  .map(x=>x.record).slice(0,limit);
}
async function search(query:string,kind='all',limit=60):Promise<Source[]>{
 const exact=query.trim().match(/^(?:(?:sahih|sunan|jami)\s+)?(?:al[- ]?|at[- ]?|an[- ]?|abu |abi |ibn )?(bukhari|muslim|abudawud|dawud|dawood|tirmidhi|tirmizi|nasai|ibnmajah|majah)[\s:#]+(?:(?:hadith|no\.?|number)\s*)?(\d+(?:\.\d+)?)$/i);
 if(exact){const name=exact[1].toLowerCase(),col=({dawud:'abudawud',dawood:'abudawud',tirmizi:'tirmidhi',majah:'ibnmajah'} as Record<string,string>)[name]||name;const s=await source(`hadith:${col}:${exact[2]}`);return s?[s]:[];}
 const local=kind==='tafsir'||kind==='hadith'?[]:searchSources(query,Math.max(limit,100)).filter(s=>kind==='all'||s.kind===kind);
 if(kind==='quran'||kind==='dua')return local.slice(0,limit);
 const found=await deep(query,kind,kind==='all'?24:limit);
 // The small bundled set still answers if the packed library is missing.
 const spare=found.length||kind==='tafsir'?[]:searchSources(query,200).filter(s=>s.kind==='hadith');
 const seen=new Set<string>();
 return [...local.filter(s=>s.kind==='quran').slice(0,24),...local.filter(s=>s.kind==='dua').slice(0,12),...found,...spare].filter(s=>{if(seen.has(s.id))return false;seen.add(s.id);return true}).slice(0,limit);
}
async function collectionPage(col:string,book?:string,page=1){const c=catalog.find(c=>c.id===col);if(!c)return null;// Unsorted records sit in "book 0", so the full list follows record numbers instead.
 const entries=book?c.books.filter(b=>b.id===book).flatMap(b=>b.ids):c.books.flatMap(b=>b.ids).sort((a,b)=>Number(a)-Number(b));const start=(page-1)*20;let records=(await Promise.all(entries.slice(start,start+20).map(id=>source(`hadith:${col}:${id}`)))).filter(Boolean) as Source[];let total=entries.length;
 if(!records.length){const inline=hadith.filter(h=>h.collection===col&&(!book||String(h.bookId||h.reference?.book||'')===book));total=inline.length;records=inline.slice(start,start+20);}
 return {collection:c,records,total,page,pages:Math.max(1,Math.ceil(total/20))};}
async function retrieveFull(question:string,context:string|undefined,mode:string,language:Locale){const selected=context?await source(context):null;let sources:Source[]=[];if(selected)sources.push(selected);
 const raw=retrieve(question);sources.push(...raw.filter(s=>s.kind!=='hadith'));const clean=question.replace(/\b(what|does|the|say|about|find|explain|which|discusses|please|give|verses|mean|meaning|is|in|urdu|english|me)\b/gi,' ').replace(/(?:کے بارے میں|کی وضاحت کریں|تلاش کریں|ما معنى|اشرح|أعطني)/g,' ').trim();
 if(mode==='tafsir'||mode==='explain'||selected?.kind==='quran'){const first=sources.find(s=>s.surah&&s.ayah);if(first)sources.push(...await tafsirs(first.surah!,first.ayah!,language));}
 sources.push(...await search(clean,mode==='hadith'?'hadith':mode==='tafsir'?'tafsir':'all',8));const ids=new Set<string>();return sources.filter(s=>{if(ids.has(s.id))return false;if(mode==='hadith'&&s.kind!=='hadith')return false;if(mode==='tafsir'&&s.kind!=='tafsir')return false;ids.add(s.id);return true}).slice(0,10);
}
return {source,search,tafsirs,collectionPage,retrieve:retrieveFull};
}
