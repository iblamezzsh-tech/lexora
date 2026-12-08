import { blankWord, normalize, bulkAdd, type WordContent, type State } from "./model";
import {STUDY_PACKS} from "./study-packs";
export const PACK_NAME="Academic essentials";
type Entry=[term:string,meaning:string,uzbek:string,pos:string,synonyms:string,example:string,collocations:string,family:string];
const entries:Entry[]=[
 ["mitigate","Make something less severe or harmful","yumshatmoq; kamaytirmoq","verb","alleviate, lessen","Governments must mitigate the effects of climate change.","mitigate risks; mitigate damage","mitigation (noun)"],
 ["substantial","Large or important in amount or degree","sezilarli; salmoqli","adjective","considerable, significant","The policy requires a substantial investment.","substantial evidence; substantial increase","substantially (adverb)"],
 ["allocate","Assign resources for a particular purpose","ajratmoq; taqsimlamoq","verb","assign, distribute","Schools allocate funds to improve facilities.","allocate resources; allocate time","allocation (noun)"],
 ["deteriorate","Become worse in quality or condition","yomonlashmoq","verb","worsen, decline","Air quality may deteriorate during winter.","conditions deteriorate; rapidly deteriorate","deterioration (noun)"],
 ["sustainable","Able to continue without exhausting resources","barqaror","adjective","viable, maintainable","Cities need sustainable transport systems.","sustainable development; sustainable energy","sustain (verb); sustainability (noun)"],
 ["compelling","Very convincing or persuasive","ishonarli; kuchli","adjective","persuasive, convincing","Researchers presented compelling evidence.","compelling argument; compelling reason","compel (verb)"],
 ["prevalent","Common or widespread in a particular place or time","keng tarqalgan","adjective","widespread, common","This pattern is prevalent in urban areas.","prevalent among; prevalent in","prevalence (noun)"],
 ["inevitable","Certain to happen or impossible to avoid","muqarrar","adjective","unavoidable, inescapable","Some degree of change is inevitable.","inevitable consequence; inevitable decline","inevitably (adverb)"],
 ["constrain","Limit or restrict something","cheklamoq","verb","restrict, limit","Financial pressures constrain public investment.","constrain growth; constrain choices","constraint (noun)"],
 ["facilitate","Make an action or process easier","osonlashtirmoq","verb","enable, assist","Digital tools facilitate collaboration between students.","facilitate access; facilitate learning","facilitation (noun)"],
 ["undermine","Gradually weaken something","zaiflashtirmoq","verb","weaken, erode","False information can undermine public trust.","undermine confidence; undermine stability","undermining (gerund)"],
 ["viable","Capable of working successfully","amalga oshirish mumkin bo‘lgan","adjective","feasible, workable","The team proposed a viable alternative.","viable solution; economically viable","viability (noun)"],
 ["disparity","A noticeable difference or inequality","tafovut; tengsizlik","noun","gap, inequality","The report highlights a disparity in income.","income disparity; regional disparity","disparate (adjective)"],
 ["resilient","Able to recover from difficulties","qiyinchiliklarga bardoshli","adjective","adaptable, robust","Communities must become more resilient to extreme weather.","resilient economy; resilient communities","resilience (noun)"],
 ["exacerbate","Make a problem or negative condition worse","yanada yomonlashtirmoq","verb","aggravate, worsen","Rising costs can exacerbate housing shortages.","exacerbate inequality; exacerbate a problem","exacerbation (noun)"],
 ["scrutinise","Examine something very carefully","sinchiklab tekshirmoq","verb","inspect, examine","Researchers scrutinise the available data.","scrutinise evidence; scrutinise findings","scrutiny (noun)"],
 ["coherent","Logical and consistent; easy to understand","izchil; mantiqiy","adjective","logical, consistent","The essay presents a coherent argument.","coherent argument; coherent policy","coherence (noun); coherently (adverb)"],
 ["incentive","Something that motivates a person to act","rag‘bat; turtki","noun","motivation, inducement","Tax reductions provide an incentive to invest.","financial incentive; incentive to invest","incentivise (verb)"],
 ["ambiguous","Open to more than one interpretation","noaniq; ikki ma’noli","adjective","unclear, equivocal","The instructions were ambiguous.","ambiguous statement; ambiguous meaning","ambiguity (noun); ambiguously (adverb)"],
 ["empirical","Based on observation or experience rather than theory alone","kuzatuv yoki tajribaga asoslangan","adjective","observational, evidence-based","The study provides empirical evidence for the theory.","empirical evidence; empirical research","empirically (adverb)"]
];
export const ACADEMIC_PACK:WordContent[]=entries.map(([term,meaning,uzbek,pos,synonyms,example,collocations,family])=>({...blankWord,term,meaning,definition:meaning,uzbek,pos,synonyms,example,collocations,family,collection:PACK_NAME,category:"General English",source:"Lexora curated starter pack"}));
export function packSuggestion(term:string){return ACADEMIC_PACK.find(w=>normalize(w.term)===normalize(term))??STUDY_PACKS.flatMap(p=>p.words).find(w=>normalize(w.term)===normalize(term));}
export function importPack(state:State,now:number,makeId:()=>string):State {
 const known=new Set(state.words.map(w=>normalize(w.term)));
 return bulkAdd(state,ACADEMIC_PACK.filter(w=>!known.has(normalize(w.term))),makeId,now).state;
}
