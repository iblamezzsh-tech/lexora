import "fake-indexeddb/auto";
import {test} from "node:test";
import assert from "node:assert/strict";
import {load,persist,localBackup,csvCell,validateBackup} from "../lib/storage";
import {blankWord,emptyState,saveWord} from "../lib/model";
test("normalised storage writes changed records, rejects stale revisions, and retains recovery snapshot",async()=>{
 const initial=await load();assert.equal(initial.words.length,0);
 const a=saveWord(initial,{...blankWord,term:"allocate",meaning:"assign"},"a",1700000000000);
 const saved=await persist(a,initial.revision,initial);
 const b=saveWord(saved,{...blankWord,term:"mitigate",meaning:"lessen"},"b",1700000000001);
 const next=await persist(b,saved.revision,saved);
 assert.equal((await load()).words.length,2);
 await assert.rejects(()=>persist(a,initial.revision,initial));
 assert.equal((await load()).revision,next.revision);
 assert.ok(await localBackup());
});
test("backup rejects out-of-range review and spreadsheet exports neutralise formula cells",()=>{
 const s=saveWord(emptyState(),{...blankWord,term:"x",meaning:"y"},"x",1700000000000);
 assert.throws(()=>validateBackup({...s,reviews:{x:{...s.reviews.x,interval:9999}}}));
 assert.equal(csvCell("=1+1"),'"\'=1+1"');
});
