import{a as e,i as t,o as n,t as r}from"./index-CuufarIo.js";import{n as i,t as a}from"./Panel-Deg1PEj6.js";import{a as o,n as s,o as c,r as l,s as u,t as d}from"./Controls-DpVmCZjC.js";import{t as f}from"./clipboard-CKY9DLfy.js";var p=n(e(),1),m=t(),h={fadeIn:`  from { opacity: 0; }
  to { opacity: 1; }`,slideUp:`  from { opacity: 0; transform: translateY(24px); }
  to { opacity: 1; transform: translateY(0); }`,slideRight:`  from { opacity: 0; transform: translateX(-24px); }
  to { opacity: 1; transform: translateX(0); }`,pop:`  0% { opacity: 0; transform: scale(0.8); }
  70% { transform: scale(1.04); }
  100% { opacity: 1; transform: scale(1); }`,shake:`  0%, 100% { transform: translateX(0); }
  20% { transform: translateX(-8px); }
  40% { transform: translateX(8px); }
  60% { transform: translateX(-5px); }
  80% { transform: translateX(5px); }`,spin:`  from { transform: rotate(0deg); }
  to { transform: rotate(360deg); }`,pulse:`  0%, 100% { opacity: 1; transform: scale(1); }
  50% { opacity: 0.6; transform: scale(0.96); }`,bounce:`  0%, 20%, 50%, 80%, 100% { transform: translateY(0); }
  40% { transform: translateY(-18px); }
  60% { transform: translateY(-8px); }`,flip:`  0% { transform: perspective(600px) rotateY(0deg); }
  100% { transform: perspective(600px) rotateY(180deg); }`,float:`  0%, 100% { transform: translateY(0); }
  50% { transform: translateY(-10px); }`},g=[{value:`fadeIn`,label:`淡入`},{value:`slideUp`,label:`上滑进入`},{value:`slideRight`,label:`右滑进入`},{value:`pop`,label:`弹入`},{value:`shake`,label:`抖动`},{value:`spin`,label:`旋转`},{value:`pulse`,label:`呼吸`},{value:`bounce`,label:`弹跳`},{value:`flip`,label:`翻转`},{value:`float`,label:`漂浮`}];function _(){let[e,t]=p.useState(`slideUp`),[n,_]=p.useState(`anim-slide-up`),[v,y]=p.useState(`400`),[b,x]=p.useState(`0`),[S,C]=p.useState(`cubic-bezier(0.22, 1, 0.36, 1)`),[w,T]=p.useState(`1`),[E,D]=p.useState(`normal`),[O,k]=p.useState(`both`),[A,j]=p.useState(0),M=r(),N=(n.trim()||`anim`).replace(/[^\w-]/g,`-`),P=p.useMemo(()=>`@keyframes ${N} {
${h[e]}
}

.animate {
  animation: ${N} ${Number(v)||400}ms ${S} ${Number(b)||0}ms ${Number(w)||1} ${E} ${O};
}`,[N,e,v,S,b,w,E,O]);return m.jsxs(i,{title:`CSS 关键帧生成`,description:`常用的入场、抖动、旋转动画，改参数就能用，附系统的「减少动效」兼容写法`,children:[m.jsx(a,{title:`动画`,action:m.jsx(d,{variant:`ghost`,onClick:()=>j(e=>e+1),children:`重播`}),children:m.jsxs(`div`,{style:{padding:28,background:`var(--surface-2)`,borderRadius:`var(--radius-md)`,display:`flex`,justifyContent:`center`,minHeight:130,alignItems:`center`},children:[m.jsx(`style`,{children:P}),m.jsx(`div`,{className:`animate`,style:{width:88,height:88,borderRadius:18,background:`linear-gradient(135deg, #6366f1, #06b6d4)`,display:`flex`,alignItems:`center`,justifyContent:`center`,color:`#fff`,fontSize:13,fontWeight:600,animationIterationCount:w===`infinite`?`infinite`:w},children:`Aa`},`${A}-${N}`)]})}),m.jsxs(a,{title:`参数`,children:[m.jsxs(`div`,{className:`row`,style:{gap:12,flexWrap:`wrap`,alignItems:`flex-end`},children:[m.jsx(s,{label:`动画类型`,inline:!0,children:m.jsx(u,{value:e,onChange:e=>t(e),options:g,ariaLabel:`动画类型`})}),m.jsx(s,{label:`类名`,inline:!0,hint:`同时作为 keyframes 名`,children:m.jsx(l,{value:n,onChange:_,ariaLabel:`类名`})}),m.jsx(s,{label:`时长（ms）`,inline:!0,children:m.jsx(l,{value:v,onChange:y,type:`number`,min:50,step:50,ariaLabel:`时长`,style:{width:100}})}),m.jsx(s,{label:`延迟（ms）`,inline:!0,children:m.jsx(l,{value:b,onChange:x,type:`number`,min:0,step:50,ariaLabel:`延迟`,style:{width:100}})})]}),m.jsxs(`div`,{className:`row`,style:{gap:12,flexWrap:`wrap`,alignItems:`flex-end`,marginTop:12},children:[m.jsx(s,{label:`缓动`,inline:!0,children:m.jsx(u,{value:S,onChange:C,ariaLabel:`缓动`,options:[{value:`ease`,label:`ease`},{value:`ease-in-out`,label:`ease-in-out`},{value:`linear`,label:`linear`},{value:`ease-out`,label:`ease-out`},{value:`cubic-bezier(0.22, 1, 0.36, 1)`,label:`easeOutQuint（推荐）`},{value:`cubic-bezier(0.34, 1.56, 0.64, 1)`,label:`回弹`}]})}),m.jsx(s,{label:`次数`,inline:!0,children:m.jsx(c,{value:w,onChange:e=>T(String(e)),options:[{value:`1`,label:`1 次`},{value:`3`,label:`3 次`},{value:`infinite`,label:`循环`}]})}),m.jsx(s,{label:`方向`,inline:!0,children:m.jsx(c,{value:E,onChange:e=>D(e),options:[{value:`normal`,label:`单向`},{value:`alternate`,label:`往复`}]})}),m.jsx(s,{label:`结束态`,inline:!0,children:m.jsx(c,{value:O,onChange:e=>k(e),options:[{value:`both`,label:`both`},{value:`forwards`,label:`forwards`},{value:`none`,label:`none`}]})})]})]}),m.jsx(a,{title:`代码`,action:m.jsx(d,{variant:`ghost`,onClick:()=>f(P).then(e=>M(e?`已复制`:`复制失败`,e?`success`:`error`)),children:`复制`}),children:m.jsx(o,{value:P,rows:14})}),m.jsxs(a,{title:`无障碍兼容（建议一起加）`,children:[m.jsx(o,{value:`@media (prefers-reduced-motion: reduce) {
  .animate {
    animation: none;
    opacity: 1;
    transform: none;
  }
}`,rows:7}),m.jsxs(`p`,{className:`faint`,style:{marginTop:10,lineHeight:1.8},children:[`前庭功能障碍用户对位移、旋转、缩放敏感，`,m.jsx(`code`,{className:`mono`,children:`prefers-reduced-motion`}),` 是系统级的「减少动效」开关。 另外长列表的入场动画别用 `,m.jsx(`code`,{className:`mono`,children:`animation-delay`}),` 逐个叠加，滚动到可视区再加类更流畅。`]})]})]})}export{_ as default};