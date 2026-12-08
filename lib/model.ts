export const MODES = ["flashcard","reverse","spelling","paraphrase","context","family","writing","mixed"] as const;
export type Mode = typeof MODES[number];
export type ExerciseMode = Exclude<Mode,"mixed">;
export type Rating = 1|2|3|4;
export type Theme = "light"|"dark"|"system";
export const CATEGORIES = ["General English","IELTS Reading","IELTS Writing","IELTS Listening","IELTS Speaking","SAT Reading and Writing"] as const;
export type Category = typeof CATEGORIES[number];
export interface WordContent {
  term:string; meaning:string; definition:string; uzbek:string; russian:string;
  pos:string; ipa:string; example:string; synonyms:string; antonyms:string;
  collocations:string; family:string; source:string; notes:string;
  collection:string; category:Category; favorite:boolean;
}
export interface Word extends WordContent { id:string; createdAt:number; updatedAt:number }
export interface Review { due:number; interval:number; repetitions:number; lapses:number; stage:"new"|"learning"|"review" }
export interface Attempt { id:string; wordId:string; at:number; mode:ExerciseMode; rating:Rating; correct:boolean; answer:string; expected:string; selfAssessed:boolean; }
export interface Question { wordId:string; mode:ExerciseMode; prompt:string; expected:string; options:string[] }
export interface Session { id:string; mode:Mode; questions:Question[]; index:number; startedAt:number }
export interface Settings { theme:Theme; goal:number; newLimit:number; strict:boolean }
export interface State { version:1; revision:number; words:Word[]; reviews:Record<string,Review>; attempts:Attempt[]; collections:string[]; settings:Settings; session:Session|null }
export const blankWord:WordContent = {term:"",meaning:"",definition:"",uzbek:"",russian:"",pos:"",ipa:"",example:"",synonyms:"",antonyms:"",collocations:"",family:"",source:"",notes:"",collection:"",category:"General English",favorite:false};
export const DEFAULT_SETTINGS:Settings = { theme:"system",goal:10,newLimit:10,strict:true };
export function emptyState():State { return {version:1,revision:0,words:[],reviews:{},attempts:[],collections:[],settings:{...DEFAULT_SETTINGS},session:null}; }
export const DAY = 86400000;
export const normalize = (s:string) => s.normalize("NFKC").trim().toLocaleLowerCase("en-US").replace(/\s+/g," ");
export const dayKey = (t:number) => { const d=new Date(t); return [d.getFullYear(),String(d.getMonth()+1).padStart(2,"0"),String(d.getDate()).padStart(2,"0")].join("-"); };
export function newReview(now:number):Review { return {due:now,interval:0,repetitions:0,lapses:0,stage:"new"}; }
export function schedule(previous:Review, rating:Rating, now:number):Review {
  const lapses=previous.lapses+(rating===1?1:0);
  const repetitions=rating===1?0:previous.repetitions+1;
  let interval:number;
  if(rating===1) interval=10/1440;
  else if(rating===2) interval=previous.stage==="review"?Math.max(1,previous.interval*1.2):1/24;
  else if(rating===3) interval=previous.stage==="review"?Math.max(3,previous.interval*2):1;
  else interval=previous.stage==="review"?Math.max(4,previous.interval*2.7):4;
  interval=Math.min(365,interval);
  return {due:now+Math.round(interval*DAY),interval,repetitions,lapses,stage:interval>=1?"review":"learning"};
}
export function saveWord(s:State,input:WordContent,id:string,now:number,editing=false):State {
  const term=input.term.trim(),meaning=input.meaning.trim();
  if(!term||!meaning) throw Error("Enter both an English word and its meaning.");
  if(term.length>180||meaning.length>2000) throw Error("Word or meaning is too long.");
  if(s.words.some(w=>w.id!==id&&normalize(w.term)===normalize(term)&&normalize(w.meaning)===normalize(meaning))) throw Error("This word and meaning are already saved.");
  const old=s.words.find(w=>w.id===id);
  if(editing&&!old) throw Error("This word no longer exists.");
  if(!editing&&old) throw Error("Duplicate identifier.");
  const item:Word={...input,term,meaning,id,createdAt:old?.createdAt??now,updatedAt:now};
  const changed=old&&(normalize(old.term)!==normalize(term)||normalize(old.meaning)!==normalize(meaning));
  const collections=input.collection&&!s.collections.includes(input.collection)?[...s.collections,input.collection]:s.collections;
  return {...s,collections,words:old?s.words.map(w=>w.id===id?item:w):[item,...s.words],reviews:{...s.reviews,[id]:changed||!old?newReview(now):s.reviews[id]},session:changed?null:s.session};
}
export function removeWord(s:State,id:string):State {
  const reviews={...s.reviews}; delete reviews[id];
  return {...s,words:s.words.filter(w=>w.id!==id),reviews,session:s.session?.questions.some(q=>q.wordId===id)?null:s.session};
}
export function dueWords(s:State,now:number):Word[] {
  const today=dayKey(now), seenToday=new Set<string>(), seenEarlier=new Set<string>();
  for(const a of s.attempts){const day=dayKey(a.at);if(day===today)seenToday.add(a.wordId);else if(day<today)seenEarlier.add(a.wordId);}
  const introducedToday=s.words.filter(w=>seenToday.has(w.id)&&!seenEarlier.has(w.id)).length;
  const limit=Math.max(0,s.settings.newLimit-introducedToday);
  const due=s.words.filter(w=>s.reviews[w.id]?.due<=now);
  const compare=(a:Word,b:Word)=>s.reviews[a.id].due-s.reviews[b.id].due||s.reviews[b.id].lapses-s.reviews[a.id].lapses||a.id.localeCompare(b.id);
  return [...due.filter(w=>s.reviews[w.id].stage!=="new").sort(compare),...due.filter(w=>s.reviews[w.id].stage==="new").sort(compare).slice(0,limit)];
}
const escapeRegex=(s:string)=>s.replace(/[.*+?^$${}()|[\]\\]/g,"\\$&");
export function question(w:Word,mode:ExerciseMode):Question|null {
  const base={wordId:w.id,mode,options:[] as string[]};
  if(mode==="flashcard") return {...base,prompt:w.term,expected:w.meaning};
  if(mode==="reverse"||mode==="spelling") return {...base,prompt:w.meaning,expected:w.term};
  if(mode==="paraphrase") {
    // User-curated equivalents are self-checked against the example, not assumed universally interchangeable.
    if(!w.synonyms.trim()||!w.example.trim()) return null;
    return {...base,prompt:w.example+" — paraphrase “"+w.term+"” in this context.",expected:w.synonyms};
  }
  if(mode==="context") {
    if(!w.example.trim()) return null;
    const pattern=new RegExp("(?<![\\p{L}\\p{N}])"+escapeRegex(w.term)+"(?![\\p{L}\\p{N}])","giu");
    const prompt=w.example.replace(pattern,"______");
    if(prompt===w.example) return null;
    return {...base,prompt,expected:w.term};
  }
  if(mode==="family") {
    if(!w.family.trim()) return null;
    return {...base,prompt:"Recall the related grammatical forms of "+w.term,expected:w.family};
  }
  return {...base,prompt:"Write a natural sentence using “"+w.term+"”.",expected:w.example||w.meaning};
}
export function startSession(s:State,mode:Mode,count:number,now:number,id:string,reviewOnly=false,collection=""):State {
  const modes:ExerciseMode[]=["spelling","reverse","context","paraphrase","family","flashcard"];
  const pool=(reviewOnly?dueWords(s,now):[...s.words].sort((a,b)=>s.reviews[b.id].lapses-s.reviews[a.id].lapses||s.reviews[a.id].due-s.reviews[b.id].due)).filter(w=>!collection||w.collection===collection);
  const questions:Question[]=[];
  for(const w of pool) {
    let q:Question|null;
    if(mode==="mixed") {
      const candidates=modes.map(m=>question(w,m)).filter((v):v is Question=>v!==null);
      const misses=(m:ExerciseMode)=>s.attempts.filter(a=>a.wordId===w.id&&a.mode===m&&!a.correct).length;
      const tries=(m:ExerciseMode)=>s.attempts.filter(a=>a.wordId===w.id&&a.mode===m).length;
      candidates.sort((a,b)=>misses(b.mode)-misses(a.mode)||tries(a.mode)-tries(b.mode));
      q=candidates[0]??null;
    } else q=question(w,mode);
    if(q) questions.push(q);
    if(questions.length>=count) break;
  }
  if(!questions.length) throw Error("No eligible words. Add vocabulary or the required example, synonyms, or word-family details.");
  return {...s,session:{id,mode,questions,index:0,startedAt:now}};
}
export function record(s:State,sessionId:string,index:number,rating:Rating,answer:string,now:number,id:string):State {
  const session=s.session;
  if(!session||session.id!==sessionId||session.index!==index) throw Error("This answer was already recorded or the session changed.");
  const q=session.questions[index],review=s.reviews[q.wordId];
  if(!review) throw Error("This word was removed.");
  const selfAssessed=["flashcard","paraphrase","family","writing"].includes(q.mode);
  const correct=selfAssessed?rating>=2:checkAnswer(answer,q.expected,s.settings.strict&&q.mode==="spelling");
  const attempt:Attempt={id,wordId:q.wordId,at:now,mode:q.mode,rating,correct,answer,expected:q.expected,selfAssessed};
  // Writing self-assessment is tracked but does not alter the memorisation schedule.
  const scheduled=schedule(review,correct?rating:1,now);
  const nextReviews=q.mode==="writing"||(correct&&review.due>now)?s.reviews:{...s.reviews,[q.wordId]:scheduled};
  const nextIndex=index+1;
  return {...s,reviews:nextReviews,attempts:[...s.attempts,attempt],session:nextIndex>=session.questions.length?null:{...session,index:nextIndex}};
}
export function checkAnswer(answer:string,expected:string,strict:boolean) {
  return strict?answer.trim().normalize("NFC")===expected.trim().normalize("NFC"):normalize(answer)===normalize(expected);
}
export function spellingDiff(actual:string,expected:string):{kind:"same"|"missing"|"extra"|"replace";text:string}[] {
  const a=Array.from(actual),b=Array.from(expected);
  const dp=Array.from({length:a.length+1},()=>Array<number>(b.length+1).fill(0));
  for(let i=0;i<=a.length;i++) dp[i][0]=i;
  for(let j=0;j<=b.length;j++) dp[0][j]=j;
  for(let i=1;i<=a.length;i++) for(let j=1;j<=b.length;j++) dp[i][j]=Math.min(dp[i-1][j]+1,dp[i][j-1]+1,dp[i-1][j-1]+(a[i-1]===b[j-1]?0:1));
  const edits:ReturnType<typeof spellingDiff>=[];
  let i=a.length,j=b.length;
  while(i||j) {
    if(i&&j&&a[i-1]===b[j-1]) {edits.push({kind:"same",text:a[--i]});j--;}
    else if(i&&j&&dp[i][j]===dp[i-1][j-1]+1) {edits.push({kind:"replace",text:a[i-1]+" → "+b[j-1]});i--;j--;}
    else if(j&&dp[i][j]===dp[i][j-1]+1) edits.push({kind:"missing",text:b[--j]});
    else edits.push({kind:"extra",text:a[--i]});
  }
  return edits.reverse();
}
export function streak(attempts:Attempt[],now:number):number {
  const dates=new Set(attempts.map(a=>dayKey(a.at)));const d=new Date(now);
  if(!dates.has(dayKey(d.getTime()))) d.setDate(d.getDate()-1);
  let n=0;while(dates.has(dayKey(d.getTime()))) {n++;d.setDate(d.getDate()-1);}return n;
}
