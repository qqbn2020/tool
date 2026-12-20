import{a as e,i as t,o as n,t as r}from"./index-BY1Lsnx7.js";import{n as i,t as a}from"./Panel-Blk4NNCs.js";import{a as o,n as s,r as c,s as l,t as u}from"./Controls-DIc7ruY4.js";import{t as d}from"./clipboard-CKY9DLfy.js";var f=n(e(),1),p=t();function m(e){return e>=1024**3?`${(e/1024**3).toFixed(2)} GB`:`${Math.round(e/1024**2)} MB`}function h(){let e=r(),[t,n]=f.useState(`16`),[h,g]=f.useState(`200`),[_,v]=f.useState(`8`),[y,b]=f.useState(`oltp`),[x,S]=f.useState(`safe`),C=f.useMemo(()=>{let e=(Number(t)||16)*1024**3,n=Number(h)||200,r=Math.floor(e*(y===`olap`?.75:.65)/1024**2)*1024**2,i=Math.max(1,Math.min(8,Math.round(r/1024**3)||1)),a=Math.min(2*1024**3,Math.max(128*1024**2,Math.floor(r/4))),o=64*1024**2,s=n*o,c=r+s+512*1024**2;return{ram:e,conn:n,bufferPool:r,instances:i,logFileSize:a,perConn:o,connMemory:s,total:c,fits:c<=e*.85}},[t,h,y]),w=f.useMemo(()=>{let e=Math.round(C.bufferPool/1024**2),t=Math.round(C.logFileSize/1024**2),n=_===`8`?`utf8mb4_0900_ai_ci`:`utf8mb4_general_ci`;return`[mysqld]
# ===== 连接 =====
max_connections = ${C.conn}
max_connect_errors = 100000
wait_timeout = 600
interactive_timeout = 600

# ===== InnoDB 内存与日志 =====
innodb_buffer_pool_size = ${e}M
innodb_buffer_pool_instances = ${C.instances}
innodb_log_file_size = ${t}M
innodb_log_buffer_size = 32M
innodb_flush_log_at_trx_commit = ${x===`safe`?1:2}
innodb_flush_method = O_DIRECT
innodb_io_capacity = 2000
innodb_io_capacity_max = 4000
innodb_read_io_threads = 8
innodb_write_io_threads = 8
innodb_file_per_table = 1

# ===== 单连接缓冲（别调太大，乘以连接数很吃内存） =====
sort_buffer_size = 2M
join_buffer_size = 4M
read_buffer_size = 1M
read_rnd_buffer_size = 512K
tmp_table_size = 64M
max_heap_table_size = 64M

# ===== 表缓存与元数据 =====
table_open_cache = ${Math.max(400,C.conn*4)}
table_definition_cache = ${Math.max(400,C.conn*2)}
open_files_limit = 65535

# ===== 字符集 =====
character-set-server = utf8mb4
collation-server = ${n}
skip-name-resolve

# ===== 慢查询与日志 =====
slow_query_log = 1
slow_query_log_file = /var/log/mysql/slow.log
long_query_time = ${y===`olap`?2:1}
log_queries_not_using_indexes = 0
min_examined_row_limit = 1000

# ===== 其他 =====
sql_mode = STRICT_TRANS_TABLES,NO_ZERO_IN_DATE,NO_ZERO_DATE,ERROR_FOR_DIVISION_BY_ZERO,NO_ENGINE_SUBSTITUTION
max_allowed_packet = 64M
default_time_zone = '+08:00'
`},[C,_,y,x]);return p.jsxs(i,{title:`my.cnf 参数建议`,description:`按机器内存和连接数推算出缓冲池、日志大小与连接缓冲，附内存占用核算`,children:[p.jsxs(a,{title:`服务器信息`,children:[p.jsxs(`div`,{className:`grid2`,children:[p.jsx(s,{label:`物理内存 (GB)`,children:p.jsx(c,{value:t,onChange:n,type:`number`,min:1,max:512})}),p.jsx(s,{label:`最大连接数`,children:p.jsx(c,{value:h,onChange:g,type:`number`,min:10,max:5e3})})]}),p.jsxs(`div`,{className:`grid2`,children:[p.jsx(s,{label:`MySQL 版本`,children:p.jsx(l,{value:_,onChange:v,options:[{value:`8`,label:`MySQL 8.x`},{value:`57`,label:`MySQL 5.7`}]})}),p.jsx(s,{label:`业务类型`,children:p.jsx(l,{value:y,onChange:b,options:[{value:`oltp`,label:`OLTP 在线交易（缓冲池 65%）`},{value:`olap`,label:`OLAP 分析查询（缓冲池 75%）`}]})})]}),p.jsx(s,{label:`持久性偏好`,children:p.jsx(l,{value:x,onChange:S,options:[{value:`safe`,label:`安全优先（每次提交刷盘、不丢数据）`},{value:`fast`,label:`性能优先（可能丢 1 秒数据）`}]})})]}),p.jsxs(a,{title:`内存核算`,children:[p.jsx(`table`,{className:`data-table`,children:p.jsxs(`tbody`,{children:[p.jsxs(`tr`,{children:[p.jsx(`th`,{children:`缓冲池`}),p.jsx(`td`,{children:m(C.bufferPool)}),p.jsx(`th`,{children:`实例数`}),p.jsx(`td`,{children:C.instances})]}),p.jsxs(`tr`,{children:[p.jsx(`th`,{children:`连接缓冲合计`}),p.jsx(`td`,{children:m(C.connMemory)}),p.jsx(`th`,{children:`估算总占用`}),p.jsx(`td`,{children:m(C.total)})]}),p.jsxs(`tr`,{children:[p.jsx(`th`,{children:`物理内存`}),p.jsx(`td`,{children:m(C.ram)}),p.jsx(`th`,{children:`是否安全`}),p.jsx(`td`,{style:{color:C.fits?`var(--success)`:`var(--danger)`},children:C.fits?`有余量`:`偏紧，建议降连接数或缓冲池`})]})]})}),p.jsx(`div`,{className:`faint`,style:{fontSize:12,marginTop:8},children:`按每连接约 64MB 缓冲估算；连接数很大时应配合连接池（如 ProxySQL）而不是直接调大 max_connections。`})]}),p.jsxs(a,{title:`my.cnf`,children:[p.jsx(o,{value:w,rows:30}),p.jsx(`div`,{className:`row`,style:{marginTop:8},children:p.jsx(u,{onClick:async()=>{let t=await d(w);e(t?`已复制配置`:`复制失败`,t?`success`:`error`)},children:`复制`})})]}),p.jsx(a,{title:`说明`,children:p.jsxs(`ul`,{className:`faint`,style:{margin:0,paddingLeft:18,lineHeight:1.9,fontSize:13},children:[p.jsx(`li`,{children:"`innodb_buffer_pool_size` 是唯一最值得调的参数，一般给物理内存的 60%–75%，剩下留给系统与其他进程。"}),p.jsx(`li`,{children:"`innodb_log_file_size` 太小会导致频繁检查点，写入抖动明显；现代 MySQL 8.0.30+ 用 `innodb_redo_log_capacity` 管理，单文件参数只影响兼容。"}),p.jsx(`li`,{children:"`sort_buffer_size` 这类是「每个连接」开销，设成 64M 再乘 500 连接就会 OOM，保持 1–4M。"}),p.jsx(`li`,{children:"改完用 `systemctl restart mysql`，重启前最好先 `SHOW ENGINE INNODB STATUS` 记录基线。"})]})})]})}export{h as default};