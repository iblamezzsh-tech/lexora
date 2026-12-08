import { emptyState, DEFAULT_SETTINGS, CATEGORIES, blankWord, MODES, type State, type Word, type Review, type Attempt, type Settings, type Session } from "./model";
const DB="lexora", STORE="workspace", KEY="state";
const open=():Promise<IDBDatabase>=>new Promise((resolve,reject)=>{
  const request=indexedDB.open(DB,1);
  request.onupgradeneeded=()=>{if(!request.result.objectStoreNames.contains(STORE)) request.result.createObjectStore(STORE);};
  request.onsuccess=()=>resolve(request.result);request.onerror=()=>reject(request.error);request.onblocked=()=>reject(Error("Close other Lexora tabs and try again."));
});
export async function load():Promise<State> {
  const db=await open();
  try {return await new Promise<State>((resolve,reject)=>{
    const req=db.transaction(STORE,"readonly").objectStore(STORE).get(KEY);
    req.onsuccess=()=>{try{resolve(req.result===undefined?emptyState():validateBackup(req.result));}catch(e){reject(e);}};
    req.onerror=()=>reject(req.error);
  });} finally {db.close();}
}
export async function persist(state:State,expected:number):Promise<State> {
  const db=await open(); const next={...state,revision:expected+1};
  try {return await new Promise<State>((resolve,reject)=>{
    const tx=db.transaction(STORE,"readwrite"),store=tx.objectStore(STORE);
    const req=store.get(KEY);let reason:Error|undefined;
    req.onsuccess=()=>{if((req.result?.revision??0)!==expected){reason=Error("Another tab changed your data. Reload before continuing.");tx.abort();return;}store.put(next,KEY);};
    tx.oncomplete=()=>resolve(next);tx.onerror=()=>reject(reason??tx.error);tx.onabort=()=>reject(reason??tx.error??Error("Save aborted."));
  });} finally {db.close();}
}
const object=(v:unknown):v is Record<string,unknown>=>!!v&&typeof v==="object"&&!Array.isArray(v);
const finite=(v:unknown):v is number=>typeof v==="number"&&Number.isFinite(v)&&v>=0;
const str=(v:unknown):v is string=>typeof v==="string";
const rating=(v:unknown)=>[1,2,3,4].includes(v as number);
export function validateBackup(raw:unknown):State {
  if(!object(raw)||raw.version!==1||!Array.isArray(raw.words)||!object(raw.reviews)||!Array.isArray(raw.attempts)||!Array.isArray(raw.collections)||!object(raw.settings)) throw Error("Unsupported or invalid Lexora backup.");
  const words:Word[]=raw.words.map(w=>{
    if(!object(w)||!str(w.id)||!w.id||["__proto__","constructor","prototype"].includes(w.id)||!finite(w.createdAt)||!finite(w.updatedAt)||!str(w.term)||!w.term.trim()||w.term.length>180||!str(w.meaning)||!w.meaning.trim()||w.meaning.length>2000) throw Error("Invalid vocabulary entry.");
    for(const k of Object.keys(blankWord)) if(k!=="favorite"&&k!=="category"&&!str(w[k])) throw Error("Invalid vocabulary field: "+k);
    if(typeof w.favorite!=="boolean"||!CATEGORIES.includes(w.category as Word["category"])) throw Error("Invalid word category.");
    return w as unknown as Word;
  });
  if(new Set(words.map(w=>w.id)).size!==words.length) throw Error("Duplicate word identifiers.");
  const reviews:Record<string,Review>=Object.create(null);
  for(const w of words) {
    if(!Object.hasOwn(raw.reviews,w.id)) throw Error("Missing review state.");
    const r=raw.reviews[w.id];
    if(!object(r)||!finite(r.due)||!finite(r.interval)||!finite(r.repetitions)||!finite(r.lapses)||!["new","learning","review"].includes(r.stage as string)) throw Error("Invalid review state.");
    reviews[w.id]=r as unknown as Review;
  }
  const attempts:Attempt[]=raw.attempts.map(a=>{
    if(!object(a)||!str(a.id)||!str(a.wordId)||!finite(a.at)||!MODES.slice(0,-1).includes(a.mode as Attempt["mode"])||!rating(a.rating)||typeof a.correct!=="boolean"||typeof a.selfAssessed!=="boolean"||!str(a.answer)||!str(a.expected)) throw Error("Invalid review history.");
    return a as unknown as Attempt;
  });
  if(new Set(attempts.map(a=>a.id)).size!==attempts.length||!raw.collections.every(str)) throw Error("Invalid history or collections.");
  const s=raw.settings;
  const settings:Settings={...DEFAULT_SETTINGS,theme:["light","dark","system"].includes(s.theme as string)?s.theme as Settings["theme"]:"system",goal:finite(s.goal)?Math.max(1,Math.min(200,Math.round(s.goal))):10,newLimit:finite(s.newLimit)?Math.min(100,Math.round(s.newLimit)):10,strict:typeof s.strict==="boolean"?s.strict:true};
  let session:Session|null=null;
  const z=raw.session;
  if(object(z)&&str(z.id)&&MODES.includes(z.mode as Session["mode"])&&finite(z.startedAt)&&finite(z.index)&&Number.isInteger(z.index)&&Array.isArray(z.questions)&&z.index<z.questions.length&&z.questions.every(q=>object(q)&&str(q.wordId)&&words.some(w=>w.id===q.wordId)&&MODES.slice(0,-1).includes(q.mode as Attempt["mode"])&&str(q.prompt)&&str(q.expected)&&Array.isArray(q.options)&&q.options.every(str))) session=z as unknown as Session;
  return {version:1,revision:finite(raw.revision)?raw.revision:0,words,reviews,attempts,collections:[...new Set(raw.collections)],settings,session};
}
export function parseDelimited(input:string):[string,string][] {
  const text=input.replace(/^\uFEFF/,"").trim();if(!text)return [];
  if(!text.includes("\t")&&!text.includes(",")&&text.includes(" — ")) return text.split(/\r?\n/).map(line=>{const i=line.indexOf(" — ");if(i<0)throw Error("Use word — meaning on each line.");return [line.slice(0,i).trim(),line.slice(i+3).trim()];});
  const delimiter=text.includes("\t")?"\t":",";
  const rows:string[][]=[];let row:string[]=[],cell="",quoted=false;
  for(let i=0;i<text.length;i++){const c=text[i];if(c==='"'){if(quoted&&text[i+1]==='"'){cell+='"';i++;}else quoted=!quoted;}else if(!quoted&&c===delimiter){row.push(cell);cell="";}else if(!quoted&&(c==="\n"||c==="\r")){if(c==="\r"&&text[i+1]==="\n")i++;row.push(cell);rows.push(row);row=[];cell="";}else cell+=c;}
  if(quoted)throw Error("Unclosed quote in import.");
  row.push(cell);rows.push(row);
  if(["word","term","english"].includes(rows[0][0].trim().toLowerCase()))rows.shift();
  return rows.filter(r=>r.some(c=>c.trim())).map(r=>{if(r.length!==2||!r[0].trim()||!r[1].trim())throw Error("Each row needs exactly two nonempty fields.");return [r[0].trim(),r[1].trim()];});
}
export function exportFile(name:string,content:string,type:string) {
  const url=URL.createObjectURL(new Blob([content],{type}));const a=document.createElement("a");a.href=url;a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);
}
