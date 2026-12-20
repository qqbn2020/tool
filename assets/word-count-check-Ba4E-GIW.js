import{t as e}from"./TextTool-tTyv5Dbd.js";import{i as t}from"./index-CbXG_JFM.js";var n=t(),r=[],i=(e,t)=>`总字符(含空格): ${e.length}
不含空格: ${e.replace(/\s/g,``).length}
中文字数: ${(e.match(/[\u4e00-\u9fa5]/g)||[]).length}
英文单词: ${(e.match(/[a-zA-Z]+/g)||[]).length}
行数: ${e.split(/\r?\n/).length}
段落数: ${e.split(/\n\s*\n/).filter(e=>e.trim()).length}`;function a(){return n.jsx(e,{description:`统计字数、字符数与段落数，辅助日更打卡。`,fields:r,transform:i})}export{a as default};