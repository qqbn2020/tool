import{t as e}from"./TextTool-tTyv5Dbd.js";import{i as t}from"./index-CbXG_JFM.js";var n=t(),r=[{key:`mode`,label:`排版方式`,def:`vertical`,options:[{value:`vertical`,label:`竖排`},{value:`circle`,label:`环形`}]}],i=(e,t)=>t.mode===`vertical`?`.vertical-text {
  writing-mode: vertical-rl;
  text-orientation: upright;
  letter-spacing: 0.2em;
}

预览:
${e||`中文竖排排版`}`:`.circle-text {
  writing-mode: vertical-rl;
  transform: rotate(180deg);
  border-radius: 50%;
}

注: 复杂环形文字建议使用 SVG textPath。`;function a(){return n.jsx(e,{description:`生成竖排、弧形等文字排版 CSS。`,fields:r,transform:i})}export{a as default};