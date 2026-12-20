import{t as e}from"./TextTool-tTyv5Dbd.js";import{i as t}from"./index-CbXG_JFM.js";var n=t(),r=[{key:`bg`,label:`背景色`,def:`#e0e5ec`},{key:`dist`,label:`距离(px)`,def:`9`}],i=(e,t)=>`.neu {
  background: ${t.bg};
  border-radius: 20px;
  box-shadow: ${t.dist}px ${t.dist}px 16px #a3b1c6, ${t.dist}px ${t.dist}px 16px #ffffff;
}
.neu-pressed {
  box-shadow: inset ${t.dist}px ${t.dist}px 16px #a3b1c6, inset -${t.dist}px -${t.dist}px 16px #ffffff;
}`;function a(){return n.jsx(e,{description:`生成新拟态(Neumorphism)阴影 CSS。`,fields:r,transform:i})}export{a as default};