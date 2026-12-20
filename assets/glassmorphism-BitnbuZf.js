import{t as e}from"./TextTool-tTyv5Dbd.js";import{i as t}from"./index-CbXG_JFM.js";var n=t(),r=[{key:`blur`,label:`模糊度(px)`,def:`10`},{key:`alpha`,label:`透明度`,def:`0.15`}],i=(e,t)=>`.glass {
  background: rgba(255, 255, 255, ${t.alpha});
  backdrop-filter: blur(${t.blur}px);
  -webkit-backdrop-filter: blur(${t.blur}px);
  border: 1px solid rgba(255, 255, 255, 0.3);
  border-radius: 16px;
  box-shadow: 0 8px 32px rgba(0, 0, 0, 0.1);
}`;function a(){return n.jsx(e,{description:`生成玻璃拟态(毛玻璃)效果的 CSS。`,fields:r,transform:i})}export{a as default};