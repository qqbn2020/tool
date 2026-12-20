import{a as e,i as t,o as n,t as r}from"./index-CQwwT3MO.js";import{n as i,t as a}from"./Panel-BcwpMtVG.js";import{a as o,n as s,o as c,r as l,t as u}from"./Controls-C8UpyiYa.js";import{t as d}from"./clipboard-CKY9DLfy.js";var f=n(e(),1),p=t();function m(){let[e,t]=f.useState(`auto-fit`),[n,m]=f.useState(`220`),[h,g]=f.useState(`16`),[_,v]=f.useState(`3`),[y,b]=f.useState(`6`),[x,S]=f.useState(`280`),C=r(),w=f.useMemo(()=>{let t=Number(h)||0,r=Math.max(1,Math.min(12,Number(_)||3)),i=e===`auto-fit`||e===`auto-fill`?`repeat(${e}, minmax(${Number(n)||220}px, 1fr))`:e===`fixed`?`repeat(${r}, minmax(0, 1fr))`:`${Number(x)||280}px minmax(0, 1fr)`;return{template:i,css:`.grid {
  display: grid;
  grid-template-columns: ${i};
  gap: ${t}px;
  align-items: start;
}

.grid > * { min-width: 0; }`,responsive:`.grid {
  display: grid;
  grid-template-columns: repeat(1, minmax(0, 1fr));
  gap: ${Math.max(8,t-4)}px;
}

@media (min-width: 640px) {
  .grid { grid-template-columns: repeat(${e===`fixed`?Math.min(2,r):2}, minmax(0, 1fr)); }
}

@media (min-width: 1024px) {
  .grid { grid-template-columns: ${i}; }
}`}},[e,n,h,_,x]),T=Math.max(1,Math.min(24,Number(y)||6));return p.jsxs(i,{title:`CSS Grid 生成器`,description:`auto-fit + minmax 是最省心的响应式栅格：容器多宽都自动排列，不用写断点`,children:[p.jsx(a,{title:`布局`,action:p.jsx(c,{value:e,onChange:e=>t(e),options:[{value:`auto-fit`,label:`auto-fit`},{value:`auto-fill`,label:`auto-fill`},{value:`fixed`,label:`固定列数`},{value:`sidebar`,label:`侧栏 + 主区`}]}),children:p.jsxs(`div`,{className:`row`,style:{gap:12,flexWrap:`wrap`,alignItems:`flex-end`},children:[(e===`auto-fit`||e===`auto-fill`)&&p.jsx(s,{label:`最小列宽（px）`,inline:!0,children:p.jsx(l,{value:n,onChange:m,type:`number`,min:80,step:20,ariaLabel:`最小列宽`})}),e===`fixed`&&p.jsx(s,{label:`列数`,inline:!0,children:p.jsx(l,{value:_,onChange:v,type:`number`,min:1,max:12,ariaLabel:`列数`})}),e===`sidebar`&&p.jsx(s,{label:`侧栏宽度（px）`,inline:!0,children:p.jsx(l,{value:x,onChange:S,type:`number`,min:120,step:20,ariaLabel:`侧栏宽度`})}),p.jsx(s,{label:`间距（px）`,inline:!0,children:p.jsx(l,{value:h,onChange:g,type:`number`,min:0,step:4,ariaLabel:`间距`})}),p.jsx(s,{label:`预览块数`,inline:!0,children:p.jsx(l,{value:y,onChange:b,type:`number`,min:1,max:24,ariaLabel:`块数`})})]})}),p.jsx(a,{title:`预览`,children:p.jsx(`div`,{style:{padding:16,background:`#f1f5f9`,borderRadius:`var(--radius-md)`},children:p.jsx(`div`,{style:{display:`grid`,gridTemplateColumns:w.template,gap:`${Number(h)||0}px`},children:Array.from({length:T},(e,t)=>p.jsx(`div`,{style:{background:`#fff`,border:`1px solid #cbd5e1`,borderRadius:10,padding:`18px 10px`,textAlign:`center`,color:`#475569`,fontSize:13,fontWeight:600},children:t+1},t))})})}),p.jsx(a,{title:`代码`,action:p.jsx(u,{variant:`ghost`,onClick:()=>d(w.css).then(e=>C(e?`已复制`:`复制失败`,e?`success`:`error`)),children:`复制`}),children:p.jsx(o,{value:w.css,rows:10})}),p.jsxs(a,{title:`带断点的版本`,children:[p.jsx(o,{value:w.responsive,rows:14}),p.jsxs(`p`,{className:`faint`,style:{marginTop:10,lineHeight:1.8},children:[p.jsx(`code`,{className:`mono`,children:`auto-fit`}),` 会把空轨道折叠掉、卡片撑满；`,p.jsx(`code`,{className:`mono`,children:`auto-fill`}),` 保留空轨道、 卡片维持最小宽度。子元素加 `,p.jsx(`code`,{className:`mono`,children:`min-width: 0`}),` 可以避免长英文 / 代码撑破格子。`]})]})]})}export{m as default};