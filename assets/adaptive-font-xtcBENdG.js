import{t as e}from"./TextTool-tTyv5Dbd.js";import{i as t}from"./index-CbXG_JFM.js";var n=t(),r=[{key:`base`,label:`基础字号(px)`,def:`16`},{key:`scale`,label:`缩放比例`,def:`1.25`}],i=(e,t)=>{let n=Number(t.base),r=Number(t.scale),i=[.64,.8,1,1.25,1.563,1.953,2.441].map(e=>(n*e).toFixed(1));return`/* 字号阶梯 (base=${n}px, scale=${r}) */
--text-xs: ${i[0]}px;
--text-sm: ${i[1]}px;
--text-base: ${i[2]}px;
--text-lg: ${i[3]}px;
--text-xl: ${i[4]}px;
--text-2xl: ${i[5]}px;
--text-3xl: ${i[6]}px;

/* 响应式 clamp */
--fluid: clamp(${i[2]}px, 1rem + 0.5vw, ${i[5]}px);`};function a(){return n.jsx(e,{description:`生成响应式字号阶梯 CSS。`,fields:r,transform:i})}export{a as default};