import{t as e}from"./QrTool-D2l7EEU0.js";import{i as t}from"./index-CbXG_JFM.js";var n=t(),r=[{key:`title`,label:`事件标题`,def:``},{key:`start`,label:`开始时间（如 20260101T090000Z）`,def:``},{key:`end`,label:`结束时间`,def:``},{key:`loc`,label:`地点`,def:``}],i=e=>`BEGIN:VEVENT
SUMMARY:`+e.title+`
DTSTART:`+e.start+`
DTEND:`+e.end+`
LOCATION:`+e.loc+`
END:VEVENT`;function a(){return n.jsx(e,{description:`生成日历事件二维码（iCalendar 格式）。`,fields:r,build:i})}export{a as default};