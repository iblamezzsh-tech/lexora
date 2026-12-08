import type {Session} from "./model";
const KEY="lexora.study-draft";
type Draft={id:string;index:number;answer:string;shown:boolean};
export function getDraft(session:Session):{answer:string;shown:boolean}{
 try{const raw=localStorage.getItem(KEY);if(raw){const value=JSON.parse(raw) as Draft;if(value.id===session.id&&value.index===session.index&&typeof value.answer==="string"&&typeof value.shown==="boolean")return {answer:value.answer.slice(0,2000),shown:value.shown};}}catch{/* IndexedDB session remains the fallback. */}
 return {answer:session.draft??"",shown:session.revealed??false};
}
export function setDraft(session:Session,answer:string,shown:boolean):boolean{
 try{localStorage.setItem(KEY,JSON.stringify({id:session.id,index:session.index,answer:answer.slice(0,2000),shown} satisfies Draft));return true;}catch{return false;}
}
