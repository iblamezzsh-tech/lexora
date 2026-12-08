import { test } from "node:test";
import assert from "node:assert/strict";
import { blankWord, emptyState, saveWord, newReview, schedule, DAY, dueWords, startSession, record, question, spellingDiff, checkAnswer, removeWord } from "../lib/model";
import {parseDelimited,validateBackup} from "../lib/storage";
const now=1700000000000;
const sample=()=>saveWord(emptyState(),{...blankWord,term:"mitigate",meaning:"reduce",example:"We mitigate risks.",synonyms:"lessen",family:"mitigation (noun)"},"w1",now);
test("scheduling is deterministic and failures shorten the interval",()=>{const good=schedule(newReview(now),3,now);assert.equal(good.due,now+DAY);const easy=schedule(good,4,now);assert.ok(easy.interval>good.interval);assert.ok(schedule(easy,1,now).interval<1);assert.deepEqual(schedule(good,4,now),easy);});
test("same sense rejected; different meanings allowed",()=>{const s=sample();assert.throws(()=>saveWord(s,{...blankWord,term:"MITIGATE",meaning:"reduce"},"w2",now));assert.equal(saveWord(s,{...blankWord,term:"mitigate",meaning:"alleviate"},"w2",now).words.length,2);});
test("new limit, grading, double-submit and persisted history",()=>{let s=sample();assert.equal(dueWords({...s,settings:{...s.settings,newLimit:0}},now).length,0);s=startSession(s,"flashcard",5,now,"session",true);s=record(s,"session",0,3,"",now,"a1");assert.equal(s.session,null);assert.equal(s.attempts.length,1);assert.equal(dueWords(s,now).length,0);assert.throws(()=>record(s,"session",0,3,"",now,"a2"));assert.equal(removeWord(s,"w1").attempts.length,1);});
test("context, strict spelling and exact edits",()=>{const w=sample().words[0];assert.equal(question(w,"context")?.prompt,"We ______ risks.");assert.equal(checkAnswer("GOVERNMENT","government",true),false);assert.ok(spellingDiff("goverment","government").some(e=>e.kind==="missing"&&e.text==="n"));});
test("CSV quotes, TSV, manual input and backup validation",()=>{assert.deepEqual(parseDelimited('word,meaning\n"allocate","assign, distribute"'),[["allocate","assign, distribute"]]);assert.deepEqual(parseDelimited("word\tmeaning\nwordy\tverbose"),[["wordy","verbose"]]);assert.deepEqual(parseDelimited("allocate — assign"),[["allocate","assign"]]);assert.throws(()=>validateBackup({version:2}));assert.equal(validateBackup(sample()).words[0].term,"mitigate");});

import {ACADEMIC_PACK,importPack,packSuggestion} from "../lib/starter";
test("starter pack is optional, has twenty distinct contextual entries, and is idempotent",()=>{
 assert.equal(ACADEMIC_PACK.length,20);assert.equal(emptyState().words.length,0);
 assert.equal(packSuggestion("  MITIGATE ")?.term,"mitigate");
 let counter=0;const id=()=>"pack-"+(++counter);
 const first=importPack(emptyState(),now,id);assert.equal(first.words.length,20);
 assert.equal(importPack(first,now,id).words.length,20);
 assert.ok(first.words.every(w=>question(w,"context")!==null));
});
test("extra practice cannot postpone an upcoming scheduled review",()=>{
 let s=sample();s=startSession(s,"flashcard",1,now,"scheduled");s=record(s,"scheduled",0,3,"",now,"a1");
 const due=s.reviews.w1.due;s=startSession(s,"flashcard",1,now+1000,"extra");s=record(s,"extra",0,4,"",now+1000,"a2");assert.equal(s.reviews.w1.due,due);assert.equal(s.attempts.length,2);
});
