import {readCommentary} from './tafsir-reader';
import {Source,Locale} from './types';
import {searchSources,verseSource,retrieve,duas,hadith} from './sources';
import {concepts,spellings,stem,tokens} from './rank';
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
 const [ids,...loaded]=await Promise.all([reader<string[]>('search/ids.json'),...numbers.map(n=>reader<Record<string,number[]>>(`search/${n}.json`))]);
 if(!ids)return [];
 const shards=new Map(numbers.map((n,i)=>[n,loaded[i]]));
 const scores=new Map<number,{score:number;matched:number}>();
 for(const words of forms){const docs=new Set<number>();for(const word of words)for(const id of shards.get(shard(word))?.[word]||[])docs.add(id);if(!docs.size)continue;const idf=Math.log(1+ids.length/docs.size);for(const id of docs){if(!ids[id])continue;const row=scores.get(id)||{score:0,matched:0};row.score+=idf;row.matched++;scores.set(id,row);}}
 const wanted=(id:string)=>kind==='all'?id.startsWith('hadith:'):id.startsWith(kind+':');
 const need=ideas.length>3?2:1;
 const best=[...scores].filter(([id,row])=>wanted(ids[id])&&row.matched>=need)
  .map(([id,row])=>({id:ids[id],score:row.score*(.5+.5*row.matched/ideas.length)*(/^hadith:(?:bukhari|muslim):/.test(ids[id])?1.08:1)}))
  .sort((x,y)=>y.score-x.score).slice(0,Math.min(60,Math.max(24,limit*2)));
 const rows=(await Promise.all(best.map(async row=>({row,record:await source(row.id)})))).filter((x):x is {row:typeof best[number];record:Source}=>!!x.record);
 // A short narration that is about the question beats a long one that mentions it.
 const stems=ideas.map(idea=>new Set(idea.stems));
 return rows.map(({row,record})=>{const words=tokens([record.en,record.ur,record.arabic].filter(Boolean).join(' ')).map(stem);let hits=0;for(const word of words)if(stems.some(set=>set.has(word)))hits++;const density=hits/Math.sqrt(words.length+40);return {record,score:row.score*(.7+Math.min(1,density))};})
  .sort((x,y)=>y.score-x.score).map(x=>x.record).slice(0,limit);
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
async function collectionPage(col:string,book?:string,page=1){const c=catalog.find(c=>c.id===col);if(!c)return null;const entries=(book?c.books.filter(b=>b.id===book):c.books).flatMap(b=>b.ids);const start=(page-1)*20;let records=(await Promise.all(entries.slice(start,start+20).map(id=>source(`hadith:${col}:${id}`)))).filter(Boolean) as Source[];let total=entries.length;
 if(!records.length){const inline=hadith.filter(h=>h.collection===col&&(!book||String(h.bookId||h.reference?.book||'')===book));total=inline.length;records=inline.slice(start,start+20);}
 return {collection:c,records,total,page,pages:Math.max(1,Math.ceil(total/20))};}
async function retrieveFull(question:string,context:string|undefined,mode:string,language:Locale){const selected=context?await source(context):null;let sources:Source[]=[];if(selected)sources.push(selected);
 const raw=retrieve(question);sources.push(...raw.filter(s=>s.kind!=='hadith'));const clean=question.replace(/\b(what|does|the|say|about|find|explain|which|discusses|please|give|verses|mean|meaning|is|in|urdu|english|me)\b/gi,' ').replace(/(?:کے بارے میں|کی وضاحت کریں|تلاش کریں|ما معنى|اشرح|أعطني)/g,' ').trim();
 if(mode==='tafsir'||mode==='explain'||selected?.kind==='quran'){const first=sources.find(s=>s.surah&&s.ayah);if(first)sources.push(...await tafsirs(first.surah!,first.ayah!,language));}
 sources.push(...await search(clean,mode==='hadith'?'hadith':mode==='tafsir'?'tafsir':'all',8));const ids=new Set<string>();return sources.filter(s=>{if(ids.has(s.id))return false;if(mode==='hadith'&&s.kind!=='hadith')return false;if(mode==='tafsir'&&s.kind!=='tafsir')return false;ids.add(s.id);return true}).slice(0,10);
}
return {source,search,tafsirs,collectionPage,retrieve:retrieveFull};
}
