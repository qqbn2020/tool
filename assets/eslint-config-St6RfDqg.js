import{a as e,i as t,o as n,t as r}from"./index-BY1Lsnx7.js";import{n as i,t as a}from"./Panel-Blk4NNCs.js";import{a as o,c as s,n as c,s as l,t as u}from"./Controls-DIc7ruY4.js";import{t as d}from"./clipboard-CKY9DLfy.js";var f=n(e(),1),p=t();function m(){let e=r(),[t,n]=f.useState(`react-ts`),[m,h]=f.useState(`yes`),[g,_]=f.useState(`all`),[v,y]=f.useState(`dist
node_modules
coverage
*.config.js`),b=f.useMemo(()=>{let e=t.includes(`ts`),n=t.startsWith(`react`),r=t===`vue`,i=[`eslint`,`@eslint/js`,`globals`];e&&i.push(`typescript-eslint`),n&&i.push(`eslint-plugin-react-hooks`,`eslint-plugin-react-refresh`),r&&i.push(`eslint-plugin-vue`,`vue-eslint-parser`),m===`yes`&&i.push(`eslint-config-prettier`);let a=[`import js from '@eslint/js'`,`import globals from 'globals'`];e&&a.push(`import tseslint from 'typescript-eslint'`),n&&a.push(`import reactHooks from 'eslint-plugin-react-hooks'`,`import reactRefresh from 'eslint-plugin-react-refresh'`),r&&a.push(`import pluginVue from 'eslint-plugin-vue'`),m===`yes`&&a.push(`import prettier from 'eslint-config-prettier'`);let o=[`{
    ignores: [${v.split(`
`).map(e=>e.trim()).filter(Boolean).map(e=>`'${e}'`).join(`, `)}],
  }`,`js.configs.recommended`];e&&o.push(`...tseslint.configs.${g===`all`?`recommendedTypeChecked`:`recommended`}`),r&&o.push(`...pluginVue.configs['flat/essential']`);let s=[];n&&s.push(`'react-hooks/rules-of-hooks': 'error'`,`'react-hooks/exhaustive-deps': 'warn'`,`'react-refresh/only-export-components': ['warn', { allowConstantExport: true }]`),s.push(`'no-unused-vars': 'off'`,`'no-console': ['warn', { allow: ['warn', 'error'] }]`),g!==`all`&&s.push(`'@typescript-eslint/no-explicit-any': 'warn'`);let c=[];n&&c.push(`react-hooks`,`react-refresh`),r&&c.push(`vue`),o.push(`{
    files: [${e?`'**/*.{ts,tsx}'`:`'**/*.{js,jsx}'`}${r?`, '**/*.vue'`:``}],
    languageOptions: {
      ecmaVersion: 2022,
      sourceType: 'module',
      globals: { ...globals.browser, ...globals.node }${e?`,
      parserOptions: { projectService: true }`:``},
    },${c.length?`
    plugins: { ${c.map(e=>`'${e}': ${e.replace(/-(\w)/g,(e,t)=>t.toUpperCase())}`).join(`, `)} },`:``}
    rules: {
      ${s.join(`,
      `)},
    },
  }`),m===`yes`&&o.push(`prettier`);let l=`${a.join(`
`)}

export default [
  ${o.join(`,
  `)}
]
`;return`# 安装依赖
npm i -D ${i.join(` `)}

# package.json
"scripts": { "lint": "eslint .", "lint:fix": "eslint . --fix" }

# eslint.config.js
${l}`},[t,m,g,v]);return p.jsxs(i,{title:`ESLint Flat Config 生成`,description:`ESLint 9 起默认用扁平配置，这里按技术栈拼好 eslint.config.js 与依赖安装命令`,children:[p.jsxs(a,{title:`项目类型`,children:[p.jsxs(`div`,{className:`grid2`,children:[p.jsx(c,{label:`技术栈`,children:p.jsx(l,{value:t,onChange:n,options:[{value:`react-ts`,label:`React + TypeScript`},{value:`vue-ts`,label:`Vue 3 + TypeScript`},{value:`node-ts`,label:`Node + TypeScript`},{value:`vanilla`,label:`纯 JS / 浏览器`}]})}),p.jsx(c,{label:`类型检查强度`,children:p.jsx(l,{value:g,onChange:_,options:[{value:`all`,label:`recommendedTypeChecked（更严）`},{value:`base`,label:`recommended（基础）`}]})})]}),p.jsx(c,{label:`接入 Prettier`,hint:`关掉与格式化冲突的规则`,children:p.jsx(l,{value:m,onChange:h,options:[{value:`yes`,label:`是（追加 eslint-config-prettier）`},{value:`no`,label:`否`}]})}),p.jsx(c,{label:`忽略列表`,hint:`一行一个目录或文件模式`,children:p.jsx(s,{value:v,onChange:y,rows:4})})]}),p.jsxs(a,{title:`配置与命令`,children:[p.jsx(o,{value:b,rows:30}),p.jsx(`div`,{className:`row`,style:{marginTop:8},children:p.jsx(u,{onClick:async()=>{let t=await d(b);e(t?`已复制配置`:`复制失败`,t?`success`:`error`)},children:`复制`})})]}),p.jsx(a,{title:`说明`,children:p.jsxs(`ul`,{className:`faint`,style:{margin:0,paddingLeft:18,lineHeight:1.9,fontSize:13},children:[p.jsx(`li`,{children:"扁平配置不再用 `.eslintrc`，也不再有 `extends` 字符串，全部改成数组展开配置对象。"}),p.jsx(`li`,{children:"`recommendedTypeChecked` 需要 `parserOptions.projectService`，会让 lint 变慢但能查出更多类型问题。"}),p.jsx(`li`,{children:"同时用 Prettier 时务必把 `eslint-config-prettier` 放在数组最后，否则格式规则会互相打架。"}),p.jsx(`li`,{children:"CI 里建议跑 `eslint . --max-warnings=0`，本地开发保留 warn 更顺手。"})]})})]})}export{m as default};