import{a as e,i as t,o as n,t as r}from"./index-CuufarIo.js";import{n as i,t as a}from"./Panel-Deg1PEj6.js";import{a as o,c as s,n as c,r as l,s as u,t as d}from"./Controls-DpVmCZjC.js";import{t as f}from"./clipboard-CKY9DLfy.js";var p=n(e(),1),m=t();function h(){let e=r(),[t,n]=p.useState(`react`),[h,g]=p.useState(`./`),[_,v]=p.useState(`yes`),[y,b]=p.useState(`5173`),[x,S]=p.useState(`/api http://localhost:8000`),[C,w]=p.useState(`dist`),[T,E]=p.useState(`no`),[D,O]=p.useState(`es2020`),[k,A]=p.useState(`no`),j=p.useMemo(()=>{let e=t===`react`,n=t===`vue`,r=[`import { defineConfig } from 'vite'`,`import { fileURLToPath, URL } from 'node:url'`];e&&r.push(`import react from '@vitejs/plugin-react'`),n&&r.push(`import vue from '@vitejs/plugin-vue'`);let i=x.split(`
`).map(e=>e.trim()).filter(Boolean).map(e=>{let[t,n]=e.split(/\s+/);return`      '${t}': {
        target: '${n}',
        changeOrigin: true,
        rewrite: (path) => path.replace(/^${t}/, ''),
      },`}),a=[];return a.push(`  base: '${h}',`),e&&a.push(`  plugins: [react()],`),n&&a.push(`  plugins: [vue()],`),a.push(`  resolve: {${_===`yes`?`
    alias: { '@': fileURLToPath(new URL('./src', import.meta.url)) },
  },`:`
  },`}`),a.push(`  server: {
    port: ${y},
    host: true,${i.length?`
    proxy: {
${i.join(`
`)}
    },`:``}
  },`),a.push(`  build: {
    outDir: '${C}',
    sourcemap: ${T===`yes`?`true`:`false`},
    target: '${D}',${k===`yes`?`
    rollupOptions: {
      output: {
        manualChunks: {
          vendor: ['react', 'react-dom'],
        },
      },
    },`:``}
  },`),`${r.join(`
`)}

export default defineConfig({
${a.join(`
`)}
})
`},[t,h,_,y,x,C,T,D,k]);return m.jsxs(i,{title:`vite.config 生成`,description:`别名、开发代理、构建输出、分包策略一次配好，React 与 Vue 都支持`,children:[m.jsxs(a,{title:`基础`,children:[m.jsxs(`div`,{className:`grid2`,children:[m.jsx(c,{label:`框架插件`,children:m.jsx(u,{value:t,onChange:n,options:[{value:`react`,label:`React（@vitejs/plugin-react）`},{value:`vue`,label:`Vue 3（@vitejs/plugin-vue）`},{value:`none`,label:`无框架`}]})}),m.jsx(c,{label:`base`,hint:`GitHub Pages 项目页用 './'`,children:m.jsx(l,{value:h,onChange:g,placeholder:`./`})})]}),m.jsxs(`div`,{className:`grid2`,children:[m.jsx(c,{label:`@ 别名指向 src`,children:m.jsx(u,{value:_,onChange:v,options:[{value:`yes`,label:`启用`},{value:`no`,label:`不用`}]})}),m.jsx(c,{label:`开发端口`,children:m.jsx(l,{value:y,onChange:b,type:`number`,min:1024,max:65535})})]})]}),m.jsxs(a,{title:`开发代理`,action:m.jsx(`span`,{className:`chip`,children:`路径 目标地址`}),children:[m.jsx(s,{value:x,onChange:S,rows:4,placeholder:`/api http://localhost:8000`}),m.jsx(`div`,{className:`faint`,style:{fontSize:12,marginTop:6},children:"每行一条，例如 `/api http://localhost:8000` 表示把 /api 前缀的请求转发到后端并去掉前缀。"})]}),m.jsxs(a,{title:`构建`,children:[m.jsxs(`div`,{className:`grid2`,children:[m.jsx(c,{label:`输出目录`,children:m.jsx(l,{value:C,onChange:w,placeholder:`dist`})}),m.jsx(c,{label:`sourcemap`,children:m.jsx(u,{value:T,onChange:E,options:[{value:`no`,label:`不生成（生产推荐）`},{value:`yes`,label:`生成`}]})})]}),m.jsxs(`div`,{className:`grid2`,children:[m.jsx(c,{label:`编译目标`,children:m.jsx(u,{value:D,onChange:O,options:[{value:`es2020`,label:`es2020`},{value:`es2018`,label:`es2018（兼容更老）`},{value:`esnext`,label:`esnext（最新浏览器）`}]})}),m.jsx(c,{label:`依赖分包`,children:m.jsx(u,{value:k,onChange:A,options:[{value:`no`,label:`不分包`},{value:`yes`,label:`把 react 拆成 vendor`}]})})]})]}),m.jsxs(a,{title:`vite.config.ts`,children:[m.jsx(o,{value:j,rows:24}),m.jsx(`div`,{className:`row`,style:{marginTop:8},children:m.jsx(d,{onClick:async()=>{let t=await f(j);e(t?`已复制配置`:`复制失败`,t?`success`:`error`)},children:`复制`})})]}),m.jsx(a,{title:`说明`,children:m.jsxs(`ul`,{className:`faint`,style:{margin:0,paddingLeft:18,lineHeight:1.9,fontSize:13},children:[m.jsx(`li`,{children:"`base` 设成相对路径 `./` 时，站点部署到任意子目录都能跑，配合 HashRouter 最省心。"}),m.jsx(`li`,{children:`代理只对开发服务器的 XHR 生效，生产环境要由 Nginx 等反向代理处理同样的路径。`}),m.jsx(`li`,{children:"`host: true` 让局域网手机能访问，方便真机调试，公网暴露时注意别开。"}),m.jsx(`li`,{children:"`sourcemap` 生产开启会把源码暴露出去，需要调试时改成 `hidden` 并只上传到监控平台。"})]})})]})}export{h as default};