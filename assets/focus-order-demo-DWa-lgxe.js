import{t as e}from"./TextTool-tTyv5Dbd.js";import{i as t}from"./index-CbXG_JFM.js";var n=t(),r=[],i=(e,t)=>(e.match(/<(a|button|input|select|textarea)\b[^>]*>/gi)||[]).map((e,t)=>`${t+1}. ${e.slice(0,100)}`).join(`
`)||`未发现可聚焦元素

提示: <a href>、<button>、<input> 等可聚焦；避免用 tabindex>0 打乱自然顺序。`;function a(){return n.jsx(e,{description:`列出可用键盘聚焦的 HTML 元素。`,fields:r,transform:i})}export{a as default};