import{t as e}from"./TextTool-tTyv5Dbd.js";import{i as t}from"./index-CbXG_JFM.js";var n=t(),r=[],i=(e,t)=>e.split(/\n\s*\n/).map(e=>e.trim()).filter(e=>e).map((e,t)=>`【卡片 ${String(t+1).padStart(2,`0`)}】
${e}`).join(`

---

`);function a(){return n.jsx(e,{description:`把素材按空行切成卡片并编号。`,fields:r,transform:i})}export{a as default};