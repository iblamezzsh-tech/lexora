import {test,expect} from "@playwright/test";
import axe from "axe-core";
test("review representative pages in both themes and check layout",async({page},info)=>{
 await page.goto("/");await expect(page.getByRole("heading",{name:"Make words yours."})).toBeVisible();
 await page.getByRole("button",{name:/Add 20 words/}).click();await expect(page.getByRole("status")).toHaveText("Academic essentials added");
 async function capture(name:string){
   await page.evaluate(()=>document.fonts.ready);
   await expect.poll(()=>page.evaluate(()=>document.documentElement.scrollWidth<=window.innerWidth+1)).toBe(true);
   const shot=await page.screenshot({type:"jpeg",quality:70,animations:"disabled"});
   await info.attach(name,{body:shot,contentType:"image/jpeg"});
   if(process.env.LEXORA_CAPTURE_LOGS==="1"){const payload=shot.toString("base64");for(let i=0;i<payload.length;i+=5000)console.log("LEXORA_VISUAL:"+info.project.name+":"+name+":"+i/5000+":"+payload.slice(i,i+5000));console.log("LEXORA_VISUAL_END:"+info.project.name+":"+name+":"+payload.length);}
   await page.addScriptTag({content:axe.source});
   const issues=await page.evaluate(async()=>{const engine=(window as unknown as {axe:typeof axe}).axe;const result=await engine.run(document,{runOnly:{type:"rule",values:["color-contrast"]}});return result.violations.flatMap(v=>v.nodes.map(n=>({target:n.target,summary:n.failureSummary})));});
   console.log("LEXORA_CONTRAST:"+info.project.name+":"+name+":"+JSON.stringify(issues));
 }
 await capture("today");
 for(const section of ["Vocabulary","Practice","Progress"]){await page.getByRole("navigation").getByRole("button",{name:section}).click();await page.waitForTimeout(150);await capture(section.toLowerCase());}
 await page.getByRole("navigation").getByRole("button",{name:"Today"}).click();
 const theme=await page.locator("html").getAttribute("data-theme");await page.getByRole("button",{name:"Switch color theme"}).click();await expect(page.locator("html")).toHaveAttribute("data-theme",theme==="dark"?"light":"dark");await capture("today-alt");
});
