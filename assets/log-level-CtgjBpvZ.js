import{t as e}from"./TextTool-tTyv5Dbd.js";import{i as t}from"./index-CbXG_JFM.js";var n=t(),r=[],i=(e,t)=>`DEBUG  — 调试信息，开发期详细输出
INFO   — 常规信息，程序正常运行记录
WARN   — 警告，可能出现问题但不影响运行
ERROR  — 错误，某功能失败需关注
FATAL  — 致命错误，程序可能崩溃
TRACE  — 最细粒度追踪，比 DEBUG 更详细

级别从低到高: TRACE < DEBUG < INFO < WARN < ERROR < FATAL
生产环境通常设为 INFO 或 WARN。`;function a(){return n.jsx(e,{description:`说明常见日志级别的含义与使用场景。`,fields:r,transform:i})}export{a as default};