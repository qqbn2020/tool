import{t as e}from"./TextTool-tTyv5Dbd.js";import{i as t}from"./index-CbXG_JFM.js";var n=t(),r=[],i=(e,t)=>`浏览器上报信息（本工具需浏览器环境）：

请在页面运行时查看。若你在编辑器中预览，UA 信息不可用。

可获取项:
- navigator.userAgent
- navigator.language
- screen 分辨率
- Intl 时区
- 设备像素比
- 是否支持触摸

注: 本工具为静态说明，实际检测请在浏览器打开。`;function a(){return n.jsx(e,{description:`查看浏览器上报的 UA、语言、时区等信息。`,fields:r,transform:i,notes:`此为离线说明版，静态构建下无法读取真实浏览器信息。`})}export{a as default};