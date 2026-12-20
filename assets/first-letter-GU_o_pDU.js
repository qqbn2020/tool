import{t as e}from"./TextTool-tTyv5Dbd.js";import{i as t}from"./index-CbXG_JFM.js";var n=t(),r=[{key:`size`,label:`字号(em)`,def:`3`}],i=(e,t)=>`p::first-letter {
  float: left;
  font-size: ${t.size}em;
  line-height: 1;
  margin-right: 0.1em;
  font-weight: bold;
}

预览段落:
${e||`这是一个首字下沉的排版示例段落。`}`;function a(){return n.jsx(e,{description:`生成 CSS 首字下沉效果。`,fields:r,transform:i})}export{a as default};