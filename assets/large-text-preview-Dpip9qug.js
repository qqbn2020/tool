import{t as e}from"./TextTool-tTyv5Dbd.js";import{i as t}from"./index-CbXG_JFM.js";var n=t(),r=[{key:`scale`,label:`放大倍数`,def:`1.5`}],i=(e,t)=>`/* 大字模式 */
html { font-size: ${16*Number(t.scale)}px; }
body { line-height: 1.7; }

预览文本:
${e||`这是大字模式下的文本预览效果。`}`;function a(){return n.jsx(e,{description:`生成大字模式 CSS 供预览。`,fields:r,transform:i})}export{a as default};