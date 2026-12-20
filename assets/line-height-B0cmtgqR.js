import{t as e}from"./TextTool-tTyv5Dbd.js";import{i as t}from"./index-CbXG_JFM.js";var n=t(),r=[{key:`lh`,label:`行高`,def:`1.6`},{key:`ls`,label:`字距(px)`,def:`0.5`}],i=(e,t)=>`.text {
  line-height: ${t.lh};
  letter-spacing: ${t.ls}px;
}

/* 预览文字 */
${e||`示例文本 Example Text`}`;function a(){return n.jsx(e,{description:`生成 line-height 与 letter-spacing 的 CSS。`,fields:r,transform:i})}export{a as default};