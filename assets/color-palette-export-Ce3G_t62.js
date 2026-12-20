import{t as e}from"./TextTool-tTyv5Dbd.js";import{i as t}from"./index-CbXG_JFM.js";var n=t(),r=[{key:`fmt`,label:`格式`,def:`css`,options:[{value:`css`,label:`CSS 变量`},{value:`json`,label:`JSON`},{value:`scss`,label:`SCSS`}]}],i=(e,t)=>{let n=e.split(/\r?\n/).map(e=>e.trim()).filter(e=>e).map((e,t)=>[t,e]);return t.fmt===`json`?JSON.stringify(n.map(([e,t])=>({name:`color`+e,value:t})),null,2):t.fmt===`scss`?n.map(([e,t])=>`$color-${e}: ${t};`).join(`
`):`:root {
`+n.map(([e,t])=>`  --color-${e}: ${t};`).join(`
`)+`
}`};function a(){return n.jsx(e,{description:`把一组颜色导出为 CSS 变量、JSON 等格式。`,placeholder:`每行一个颜色，如 #FF0000`,fields:r,transform:i})}export{a as default};