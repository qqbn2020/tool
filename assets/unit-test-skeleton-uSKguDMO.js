import{t as e}from"./TextTool-tTyv5Dbd.js";import{i as t}from"./index-CbXG_JFM.js";var n=t(),r=[{key:`framework`,label:`框架`,def:`jest`,options:[{value:`jest`,label:`Jest`},{value:`vitest`,label:`Vitest`},{value:`mocha`,label:`Mocha`}]}],i=(e,t)=>{let n=e.split(/\r?\n/).map(e=>e.trim()).filter(e=>e);return(t.framework===`jest`?`const { test, expect } = require('@jest/globals')`:t.framework===`vitest`?`import { test, expect } from 'vitest'`:`const { describe, it } = require('mocha')`)+`

`+n.map(e=>`test('${e} 应正确工作', () => {
  // TODO: 准备输入与期望值
  // const result = ${e}(/* args */)
  // expect(result).toBe(/* expected */)
})`).join(`

`)};function a(){return n.jsx(e,{description:`根据函数名生成测试代码骨架。`,fields:r,transform:i})}export{a as default};