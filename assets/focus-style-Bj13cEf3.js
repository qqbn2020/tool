import{t as e}from"./TextTool-tTyv5Dbd.js";import{i as t}from"./index-CbXG_JFM.js";var n=t(),r=[{key:`color`,label:`焦点色`,def:`#2563eb`}],i=(e,t)=>`/* 键盘焦点（无障碍）*/
:focus-visible {
  outline: 3px solid ${t.color};
  outline-offset: 2px;
  border-radius: 4px;
}

/* 移除鼠标点击的默认轮廓，保留键盘焦点 */
:focus:not(:focus-visible) {
  outline: none;
}`;function a(){return n.jsx(e,{description:`生成可访问的键盘焦点样式 CSS。`,fields:r,transform:i})}export{a as default};