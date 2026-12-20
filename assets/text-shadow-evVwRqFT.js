import{t as e}from"./TextTool-tTyv5Dbd.js";import{i as t}from"./index-CbXG_JFM.js";var n=t(),r=[{key:`color`,label:`阴影色`,def:`#000000`},{key:`x`,label:`X 偏移`,def:`2`},{key:`y`,label:`Y 偏移`,def:`2`}],i=(e,t)=>`.art-text {
  text-shadow: ${t.x}px ${t.y}px 4px ${t.color};
  font-weight: bold;
  font-size: 2em;
}

/* 描边效果 */
.stroke {
  -webkit-text-stroke: 1px ${t.color};
  color: transparent;
}

预览: ${e||`Art Text`}`;function a(){return n.jsx(e,{description:`生成文字阴影与描边效果 CSS。`,fields:r,transform:i})}export{a as default};