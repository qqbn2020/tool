import{a as e,i as t,o as n,t as r}from"./index-CbXG_JFM.js";import{n as i,t as a}from"./Panel-BjYxnMol.js";import{a as o,n as s,r as c,s as l,t as u}from"./Controls-CrYw3FbF.js";import{t as d}from"./clipboard-CKY9DLfy.js";var f=n(e(),1),p=t(),m=`@keyframes ld-spin { to { transform: rotate(360deg); } }
@keyframes ld-pulse { 0%, 100% { transform: scale(0.62); opacity: 0.55; } 50% { transform: scale(1); opacity: 1; } }
@keyframes ld-bounce { 0%, 80%, 100% { transform: translateY(0); opacity: 0.45; } 40% { transform: translateY(-70%); opacity: 1; } }
@keyframes ld-bar { 0%, 100% { transform: scaleY(0.35); } 50% { transform: scaleY(1); } }
@keyframes ld-flip { 0% { transform: rotateY(0); } 50% { transform: rotateY(180deg); } 100% { transform: rotateY(360deg); } }
@keyframes ld-wave { 0%, 100% { height: 22%; opacity: 0.55; } 50% { height: 100%; opacity: 1; } }
@keyframes ld-slide { 0% { transform: translateX(-110%); } 100% { transform: translateX(260%); } }`,h=[{id:`ring`,name:`圆环旋转`,hint:`最通用，边框转圈，成本极低`,html:`<div class="ld-ring"></div>`,css:`.ld-ring {
  width: 40px;
  height: 40px;
  border-radius: 50%;
  border: 4px solid var(--ld-track);
  border-top-color: var(--ld-color);
  animation: ld-spin var(--ld-speed) linear infinite;
}`},{id:`dual`,name:`双环反向`,hint:`两层圆环反向转，适合卡片内加载`,html:`<div class="ld-dual"></div>`,css:`.ld-dual {
  position: relative;
  width: 40px;
  height: 40px;
}
.ld-dual::before,
.ld-dual::after {
  content: '';
  position: absolute;
  inset: 0;
  border-radius: 50%;
  border: 3px solid transparent;
  border-top-color: var(--ld-color);
  animation: ld-spin var(--ld-speed) linear infinite;
}
.ld-dual::after {
  inset: 8px;
  border-top-color: transparent;
  border-bottom-color: var(--ld-color);
  animation-direction: reverse;
  animation-duration: calc(var(--ld-speed) * 1.35);
}`},{id:`dots`,name:`三点跳动`,hint:`聊天、提交等轻量场景`,html:`<div class="ld-dots"><span></span><span></span><span></span></div>`,css:`.ld-dots {
  display: flex;
  gap: 8px;
}
.ld-dots span {
  width: 10px;
  height: 10px;
  border-radius: 50%;
  background: var(--ld-color);
  animation: ld-bounce var(--ld-speed) ease-in-out infinite;
}
.ld-dots span:nth-child(2) { animation-delay: 0.15s; }
.ld-dots span:nth-child(3) { animation-delay: 0.3s; }`},{id:`pulse`,name:`圆点脉冲`,hint:`呼吸式缩放，适合状态指示`,html:`<div class="ld-pulse"></div>`,css:`.ld-pulse {
  width: 18px;
  height: 18px;
  border-radius: 50%;
  background: var(--ld-color);
  animation: ld-pulse var(--ld-speed) ease-in-out infinite;
}`},{id:`bars`,name:`柱状律动`,hint:`五根柱子依次伸缩`,html:`<div class="ld-bars"><span></span><span></span><span></span><span></span><span></span></div>`,css:`.ld-bars {
  display: flex;
  align-items: flex-end;
  gap: 4px;
  height: 36px;
}
.ld-bars span {
  width: 6px;
  height: 100%;
  border-radius: 3px;
  background: var(--ld-color);
  transform-origin: bottom;
  animation: ld-bar var(--ld-speed) ease-in-out infinite;
}
.ld-bars span:nth-child(2) { animation-delay: 0.1s; }
.ld-bars span:nth-child(3) { animation-delay: 0.2s; }
.ld-bars span:nth-child(4) { animation-delay: 0.3s; }
.ld-bars span:nth-child(5) { animation-delay: 0.4s; }`},{id:`flip`,name:`方块翻转`,hint:`3D 翻转，活泼但不吵`,html:`<div class="ld-flip"></div>`,css:`.ld-flip {
  width: 32px;
  height: 32px;
  border-radius: 6px;
  background: var(--ld-color);
  animation: ld-flip calc(var(--ld-speed) * 2) ease-in-out infinite;
}`},{id:`grid`,name:`九宫格`,hint:`方点呼吸，适合网格类界面`,html:`<div class="ld-grid"><span></span><span></span><span></span><span></span><span></span><span></span><span></span><span></span><span></span></div>`,css:`.ld-grid {
  display: grid;
  grid-template-columns: repeat(3, 10px);
  gap: 4px;
}
.ld-grid span {
  width: 10px;
  height: 10px;
  border-radius: 2px;
  background: var(--ld-color);
  animation: ld-pulse var(--ld-speed) ease-in-out infinite;
}
.ld-grid span:nth-child(2n) { animation-delay: 0.12s; }
.ld-grid span:nth-child(3n) { animation-delay: 0.24s; }`},{id:`wave`,name:`声波`,hint:`高度波动，语音、音频场景`,html:`<div class="ld-wave"><span></span><span></span><span></span><span></span><span></span><span></span><span></span></div>`,css:`.ld-wave {
  display: flex;
  align-items: center;
  gap: 3px;
  height: 36px;
}
.ld-wave span {
  width: 5px;
  height: 30%;
  border-radius: 2px;
  background: var(--ld-color);
  animation: ld-wave var(--ld-speed) ease-in-out infinite;
}
.ld-wave span:nth-child(2) { animation-delay: 0.08s; }
.ld-wave span:nth-child(3) { animation-delay: 0.16s; }
.ld-wave span:nth-child(4) { animation-delay: 0.24s; }
.ld-wave span:nth-child(5) { animation-delay: 0.32s; }
.ld-wave span:nth-child(6) { animation-delay: 0.4s; }
.ld-wave span:nth-child(7) { animation-delay: 0.48s; }`},{id:`progress`,name:`不确定进度条`,hint:`顶部或页面内的长条加载`,html:`<div class="ld-progress"></div>`,css:`.ld-progress {
  position: relative;
  width: 120px;
  height: 6px;
  border-radius: 3px;
  background: var(--ld-track);
  overflow: hidden;
}
.ld-progress::after {
  content: '';
  position: absolute;
  top: 0;
  bottom: 0;
  width: 40%;
  border-radius: 3px;
  background: var(--ld-color);
  animation: ld-slide calc(var(--ld-speed) * 1.6) ease-in-out infinite;
}`},{id:`conic`,name:`环形进度`,hint:`锥形渐变加遮罩，类似上传进度`,html:`<div class="ld-conic"></div>`,css:`.ld-conic {
  width: 40px;
  height: 40px;
  border-radius: 50%;
  background: conic-gradient(var(--ld-color) 0 70%, var(--ld-track) 0);
  -webkit-mask: radial-gradient(farthest-side, transparent calc(100% - 5px), #000 0);
  mask: radial-gradient(farthest-side, transparent calc(100% - 5px), #000 0);
  animation: ld-spin var(--ld-speed) linear infinite;
}`}],g=(e,t)=>`.loader {
  --ld-color: ${e};
  --ld-track: color-mix(in srgb, ${e} 16%, transparent);
  --ld-speed: ${t};
}`;function _(){let e=r(),[t,n]=f.useState(`#6366f1`),[_,v]=f.useState(`1s`),[y,b]=f.useState(100),[x,S]=f.useState(`ring`),C=h.find(e=>e.id===x)??h[0],w=f.useMemo(()=>`${g(t,_)}

${m}

${C.css}`,[t,_,C]),T={display:`flex`,alignItems:`center`,justifyContent:`center`,minHeight:96,position:`relative`},E={"--ld-color":t,"--ld-track":`color-mix(in srgb, ${t} 16%, transparent)`,"--ld-speed":_};return p.jsxs(i,{title:`CSS 加载动画`,description:`10 种纯 CSS 加载动画，调好颜色和速度后直接复制，无需图片与 JS`,children:[p.jsx(`style`,{children:`${m}
${h.map(e=>e.css).join(`
`)}`}),p.jsxs(a,{title:`全局参数`,action:p.jsxs(`span`,{className:`chip`,children:[h.length,` 种`]}),children:[p.jsxs(`div`,{className:`grid2`,children:[p.jsx(s,{label:`主色`,hint:`支持 #hex / rgb / hsl`,children:p.jsx(c,{value:t,onChange:n,placeholder:`#6366f1`})}),p.jsx(s,{label:`单周期时长`,children:p.jsx(l,{value:_,onChange:v,options:[{value:`0.6s`,label:`0.6s（很快）`},{value:`0.8s`,label:`0.8s`},{value:`1s`,label:`1s（推荐）`},{value:`1.4s`,label:`1.4s`},{value:`2s`,label:`2s（舒缓）`}]})})]}),p.jsx(s,{label:`预览缩放 ${y}%`,hint:`只影响预览，代码里请按设计稿改尺寸`,children:p.jsx(`input`,{type:`range`,min:60,max:160,step:5,value:y,onChange:e=>b(Number(e.target.value)),style:{width:`100%`}})})]}),p.jsx(a,{title:`选择动画`,children:p.jsx(`div`,{style:{display:`grid`,gridTemplateColumns:`repeat(auto-fill, minmax(150px, 1fr))`,gap:10},children:h.map(e=>p.jsxs(`button`,{type:`button`,onClick:()=>S(e.id),style:{cursor:`pointer`,textAlign:`center`,padding:`12px 8px`,borderRadius:`var(--radius-md)`,border:`1px solid ${e.id===x?`var(--accent)`:`var(--border)`}`,background:e.id===x?`color-mix(in srgb, var(--accent) 10%, var(--surface))`:`var(--surface-2)`,color:`var(--text)`},children:[p.jsx(`div`,{style:T,children:p.jsx(`div`,{style:{...E,transform:`scale(${y/100})`},children:p.jsx(`div`,{dangerouslySetInnerHTML:{__html:e.html}})})}),p.jsx(`div`,{style:{fontSize:13,fontWeight:600},children:e.name}),p.jsx(`div`,{className:`faint`,style:{fontSize:11,marginTop:2},children:e.id})]},e.id))})}),p.jsxs(a,{title:`${C.name} · 代码`,action:p.jsx(`span`,{className:`chip`,children:C.hint}),children:[p.jsx(o,{value:w,rows:18}),p.jsxs(`div`,{className:`row`,style:{marginTop:8},children:[p.jsx(u,{onClick:async()=>{let t=await d(w);e(t?`已复制 CSS`:`复制失败`,t?`success`:`error`)},children:`复制 CSS`}),p.jsx(u,{variant:`ghost`,onClick:async()=>{let t=await d(C.html);e(t?`已复制 HTML`:`复制失败`,t?`success`:`error`)},children:`复制 HTML`})]})]}),p.jsx(a,{title:`使用提示`,children:p.jsxs(`ul`,{className:`faint`,style:{margin:0,paddingLeft:18,lineHeight:1.9,fontSize:13},children:[p.jsx(`li`,{children:"动画只改 `transform` 与 `opacity` 时走合成层，不会触发重排，长列表页也稳。"}),p.jsx(`li`,{children:"`--ld-track` 用 `color-mix` 从主色派生，换主色时底环自动跟着变浅，不用手调。"}),p.jsx(`li`,{children:"系统开了「减少动态效果」时，建议加 `@media (prefers-reduced-motion: reduce)` 把 `animation-duration` 拉长或改成静态指示。"}),p.jsx(`li`,{children:`加载超过 1 秒的界面最好配文案（「正在加载…」），别只留一个转圈。`})]})})]})}export{_ as default};