"use strict";
const KEY = "athr-study-90-v1";
const BRANCHES = {
  science: ["اللغة العربية","اللغة الإنجليزية","الفيزياء","الكيمياء","الأحياء","الجيولوجيا"],
  math: ["اللغة العربية","اللغة الإنجليزية","الفيزياء","الكيمياء","الرياضيات البحتة","الرياضيات التطبيقية"],
  arts: ["اللغة العربية","اللغة الإنجليزية","التاريخ","الجغرافيا","الفلسفة والمنطق","علم النفس والاجتماع"]
};
const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2,7);
const todayISO = () => { const d=new Date(); return d.getFullYear()+"-"+String(d.getMonth()+1).padStart(2,"0")+"-"+String(d.getDate()).padStart(2,"0"); };
let state = load();
let viewDay = currentDay();

function defaults(){
  return { name:"", branch:"science", subjects:[...BRANCHES.science], theme:"shababi",
    startDate: todayISO(), tasks:{}, days:{}, reviews:[], errors:[], exams:[],
    lastBackup:null, remMorning:true, remMorningTime:"07:00", remEvening:true, remEveningTime:"21:00",
    reminded:{} };
}
function load(){
  try{ const s = JSON.parse(localStorage.getItem(KEY)); if(s && s.subjects) return Object.assign(defaults(), s); }catch(e){}
  return defaults();
}
function save(){
  const el = document.getElementById("saveState");
  try{ localStorage.setItem(KEY, JSON.stringify(state)); el.textContent = "تم الحفظ ✓"; }
  catch(e){ el.textContent = "تعذر الحفظ ⚠️"; }
}
function startDateObj(){ const [y,m,d]=state.startDate.split("-").map(Number); return new Date(y,m-1,d); }
function dateOfDay(n){ const d=startDateObj(); d.setDate(d.getDate()+n-1); return d; }
function currentDay(){
  const diff = Math.floor((new Date(todayISO()) - new Date(state.startDate)) / 86400000) + 1;
  return Math.min(90, Math.max(1, diff));
}
function fmtDate(d){ return d.toLocaleDateString("ar-EG",{weekday:"long",day:"numeric",month:"long"}); }
function esc(s){ return String(s??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c])); }
const $ = id => document.getElementById(id);
function tasksOf(day){ return state.tasks[day] || []; }
function dayData(day){ if(!state.days[day]) state.days[day]={sleep:0,water:0,focus:0,proud:"",notes:""}; return state.days[day]; }

function render(){
  document.body.dataset.theme = state.theme;
  document.querySelectorAll("[data-theme-btn]").forEach(b=>b.classList.toggle("active", b.dataset.themeBtn===state.theme));
  $("subtitle").textContent = state.name ? "أهلا " + state.name + "، كمّل يا بطل" : "لطلاب الثانوية العامة";
  renderHome(); renderDay(); renderReviews(); renderErrors(); renderExams(); renderSettings(); checkBanners();
}

function taskHTML(t, day){
  return `<div class="item ${t.done?"done":""}">
    <input type="checkbox" ${t.done?"checked":""} onchange="toggleTask(${day},'${t.id}',this.checked)">
    <div class="grow"><div class="title">${esc(t.lesson)}</div>
    <span class="tag">${esc(t.subject)}</span>${t.time?`<span class="tag">${esc(t.time)}</span>`:""}<span class="tag">${esc(t.priority)}</span></div>
    <button class="del" onclick="deleteTask(${day},'${t.id}')" aria-label="حذف">✕</button></div>`;
}
function renderHome(){
  const today = currentDay();
  $("dayNum").textContent = `اليوم ${today} من 90`;
  const week = Math.ceil(today/7);
  $("weekInfo").textContent = `الأسبوع ${week} من 13${week===13?" (الأخير، 6 أيام)":""} - ${fmtDate(dateOfDay(today))}`;
  let total=0, done=0;
  Object.values(state.tasks).forEach(list=>list.forEach(t=>{total++; if(t.done)done++;}));
  $("overallBar").style.width = (total? Math.round(done/total*100):0) + "%";
  const tt = tasksOf(today);
  $("statToday").textContent = (tt.length? Math.round(tt.filter(t=>t.done).length/tt.length*100):0) + "%";
  const due = state.reviews.filter(r=>!r.done && r.dueDay<=today);
  $("statReviews").textContent = due.length;
  $("statErrors").textContent = state.errors.length;
  $("statExams").textContent = state.exams.length ? Math.round(state.exams.reduce((a,e)=>a+e.score/e.total*100,0)/state.exams.length)+"%" : "-";
  $("todayTasks").innerHTML = tt.length ? tt.map(t=>taskHTML(t,today)).join("") : `<div class="empty">لسه ما فيش مهام النهارده، ضيف أول مهمة من صفحة يومي</div>`;
  $("todayReviews").innerHTML = due.length ? due.map(reviewHTML).join("") : `<div class="empty">ما فيش مراجعات مستحقة النهارده 🎉</div>`;
}
function renderDay(){
  $("dayTitle").textContent = `اليوم ${viewDay} من 90`;
  $("dayDate").textContent = fmtDate(dateOfDay(viewDay)) + ` - الأسبوع ${Math.ceil(viewDay/7)}`;
  const list = tasksOf(viewDay);
  $("dayTasks").innerHTML = list.length ? list.map(t=>taskHTML(t,viewDay)).join("") : `<div class="empty">ما فيش مهام في اليوم ده لسه</div>`;
  fillSubjects($("taskSubject"));
  const d = dayData(viewDay);
  $("c-sleep").textContent=d.sleep; $("c-water").textContent=d.water; $("c-focus").textContent=d.focus;
  if(document.activeElement!==$("proud")) $("proud").value=d.proud||"";
  if(document.activeElement!==$("dayNotes")) $("dayNotes").value=d.notes||"";
}
function reviewHTML(r){
  const today=currentDay();
  const when = r.done ? "خلصت" : r.dueDay<today ? `متأخرة من اليوم ${r.dueDay}` : r.dueDay===today ? "النهارده" : `اليوم ${r.dueDay} - ${fmtDate(dateOfDay(r.dueDay))}`;
  return `<div class="item ${r.done?"done":""}">
    <input type="checkbox" ${r.done?"checked":""} onchange="toggleReview('${r.id}',this.checked)">
    <div class="grow"><div class="title">${esc(r.lesson)}</div>
    <span class="tag">${esc(r.subject)}</span><span class="tag">مراجعة بعد ${r.after} ${r.after===1?"يوم":"أيام"}</span><span class="tag">${when}</span></div>
    ${r.done?"":`<button class="small" onclick="postponeReview('${r.id}')">لم يثبت</button>`}
    <button class="del" onclick="deleteReview('${r.id}')" aria-label="حذف">✕</button></div>`;
}
function renderReviews(){
  const today=currentDay();
  const due=state.reviews.filter(r=>!r.done&&r.dueDay<=today).sort((a,b)=>a.dueDay-b.dueDay);
  const up=state.reviews.filter(r=>!r.done&&r.dueDay>today).sort((a,b)=>a.dueDay-b.dueDay);
  const done=state.reviews.filter(r=>r.done);
  $("dueReviews").innerHTML=due.length?due.map(reviewHTML).join(""):`<div class="empty">ما فيش مراجعات مستحقة 🎉</div>`;
  $("upcomingReviews").innerHTML=up.length?up.map(reviewHTML).join(""):`<div class="empty">ما فيش مراجعات جاية، علّم على درس خلصته وهيظهر هنا لوحده</div>`;
  $("doneReviews").innerHTML=done.length?done.map(reviewHTML).join(""):`<div class="empty">لسه ما خلصتش مراجعات</div>`;
}
function fillSubjects(sel, keepAll){
  const cur=sel.value;
  sel.innerHTML=(keepAll?`<option value="">كل المواد</option>`:"")+state.subjects.map(s=>`<option>${esc(s)}</option>`).join("");
  if([...sel.options].some(o=>o.value===cur)) sel.value=cur;
}
function renderErrors(){
  fillSubjects($("errSubject")); fillSubjects($("filterSubject"), true);
  const counts={}; state.errors.forEach(e=>counts[e.type]=(counts[e.type]||0)+1);
  const top=Object.entries(counts).sort((a,b)=>b[1]-a[1])[0];
  $("errorSummary").textContent = state.errors.length ? `أكتر نوع خطأ بيتكرر معاك: ${top[0]} (${top[1]} مرة). راجعه كويس قبل الامتحان.` : "سجل أخطاءك هنا عشان ما تتكررش.";
  const fs=$("filterSubject").value, ft=$("filterType").value;
  const list=state.errors.filter(e=>(!fs||e.subject===fs)&&(!ft||e.type===ft));
  $("errorList").innerHTML=list.length?list.map(e=>`<div class="item ${e.reviewed?"done":""}">
    <input type="checkbox" ${e.reviewed?"checked":""} onchange="toggleError('${e.id}',this.checked)" title="راجعته">
    <div class="grow"><div class="title">${esc(e.desc)}</div>
    ${e.rule?`<div class="muted">القاعدة الصحيحة: ${esc(e.rule)}</div>`:""}
    <span class="tag">${esc(e.subject)}</span><span class="tag">${esc(e.type)}</span></div>
    <button class="del" onclick="deleteError('${e.id}')" aria-label="حذف">✕</button></div>`).join("")
    :`<div class="empty">ما فيش أخطاء مطابقة</div>`;
}
function renderExams(){
  fillSubjects($("examSubject"));
  const list=[...state.exams].sort((a,b)=>(a.date||"").localeCompare(b.date||""));
  $("examList").innerHTML=list.length?list.map(e=>`<div class="item">
    <div class="grow"><div class="title">${esc(e.name||"امتحان")} - ${Math.round(e.score/e.total*100)}%</div>
    <span class="tag">${esc(e.subject)}</span><span class="tag">${e.score} من ${e.total}</span>${e.date?`<span class="tag">${esc(e.date)}</span>`:""}</div>
    <button class="del" onclick="deleteExam('${e.id}')" aria-label="حذف">✕</button></div>`).join("")
    :`<div class="empty">لسه ما سجلتش امتحانات</div>`;
}
function renderSettings(){
  if(document.activeElement!==$("setName")) $("setName").value=state.name||"";
  $("setStart").value=state.startDate; $("setBranch").value=state.branch;
  $("subjectList").innerHTML=state.subjects.map(s=>`<span class="subject-chip">${esc(s)}<button onclick="removeSubject('${esc(s).replace(/'/g,"\\'")}')" aria-label="حذف مادة">✕</button></span>`).join("");
  $("remMorning").checked=state.remMorning; $("remMorningTime").value=state.remMorningTime;
  $("remEvening").checked=state.remEvening; $("remEveningTime").value=state.remEveningTime;
  $("lastBackup").textContent = state.lastBackup ? "آخر نسخة احتياطية: " + new Date(state.lastBackup).toLocaleDateString("ar-EG") : "لسه ما عملتش نسخة احتياطية";
}
function checkBanners(){
  const ua=navigator.userAgent||"";
  if(/FBAN|FBAV|Instagram|WhatsApp|Messenger/i.test(ua)) $("inapp").hidden=false;
  const weekAgo=Date.now()-7*86400000;
  const hasData=Object.keys(state.tasks).length||state.errors.length||state.exams.length;
  $("backupBanner").hidden = !(hasData && (!state.lastBackup || state.lastBackup<weekAgo));
  // تنبيه داخل التطبيق
  const now=new Date(); const hm=String(now.getHours()).padStart(2,"0")+":"+String(now.getMinutes()).padStart(2,"0");
  const key=todayISO();
  let msg="";
  if(state.remMorning && hm>=state.remMorningTime && state.reminded[key+"m"]!==1){ msg="🌅 صباح الخير! خطة النهارده جاهزة، افتح مهامك وابدأ بأهم مهمة."; state.reminded[key+"m"]=1; }
  if(state.remEvening && hm>=state.remEveningTime && state.reminded[key+"e"]!==1){ msg="🌙 قبل ما تنام: علّم على اللي خلصته، وراجع مراجعات بكرة، وسجل أخطاء النهارده."; state.reminded[key+"e"]=1; }
  if(msg){ const b=$("reminderBanner"); b.innerHTML=esc(msg)+` <button class="small ghost" onclick="this.parentElement.hidden=true">تمام</button>`; b.hidden=false; save(); }
}

// أفعال المهام والمراجعات
window.toggleTask=(day,id,checked)=>{
  const t=tasksOf(day).find(x=>x.id===id); if(!t)return;
  t.done=checked;
  if(checked && t.lesson){
    [1,3,7].forEach(after=>{
      if(day+after<=90 && !state.reviews.some(r=>r.taskId===id&&r.after===after))
        state.reviews.push({id:uid(),taskId:id,subject:t.subject,lesson:t.lesson,after,dueDay:day+after,done:false});
    });
  }
  save(); render();
};
window.deleteTask=(day,id)=>{ state.tasks[day]=tasksOf(day).filter(x=>x.id!==id); save(); render(); };
window.toggleReview=(id,checked)=>{ const r=state.reviews.find(x=>x.id===id); if(r)r.done=checked; save(); render(); };
window.postponeReview=(id)=>{ const r=state.reviews.find(x=>x.id===id); if(r)r.dueDay=Math.min(90,currentDay()+1); save(); render(); };
window.deleteReview=(id)=>{ state.reviews=state.reviews.filter(x=>x.id!==id); save(); render(); };
window.toggleError=(id,checked)=>{ const e=state.errors.find(x=>x.id===id); if(e)e.reviewed=checked; save(); render(); };
window.deleteError=(id)=>{ state.errors=state.errors.filter(x=>x.id!==id); save(); render(); };
window.deleteExam=(id)=>{ state.exams=state.exams.filter(x=>x.id!==id); save(); render(); };
window.removeSubject=(s)=>{ if(state.subjects.length<=1)return alert("لازم مادة واحدة على الأقل"); state.subjects=state.subjects.filter(x=>x!==s); save(); render(); };

function exportBackup(){
  state.lastBackup=Date.now(); save();
  const blob=new Blob([JSON.stringify(state,null,2)],{type:"application/json"});
  const a=document.createElement("a"); a.href=URL.createObjectURL(blob);
  a.download="نسخة-بلانر-90-يوم-"+todayISO()+".json"; a.click();
  setTimeout(()=>URL.revokeObjectURL(a.href),2000); render();
}
function downloadIcs(){
  const pad=n=>String(n).padStart(2,"0");
  const stamp=d=>d.getFullYear()+pad(d.getMonth()+1)+pad(d.getDate());
  let events="";
  const mk=(day,time,title,desc)=>{
    const [h,m]=time.split(":").map(Number); const d=dateOfDay(day);
    events+=`BEGIN:VEVENT\r\nUID:${uid()}-${day}@athr90\r\nDTSTART:${stamp(d)}T${pad(h)}${pad(m)}00\r\nDTEND:${stamp(d)}T${pad(h)}${pad(m+15>59?59:m+15)}00\r\nSUMMARY:${title}\r\nDESCRIPTION:${desc}\r\nBEGIN:VALARM\r\nTRIGGER:PT0M\r\nACTION:DISPLAY\r\nDESCRIPTION:${title}\r\nEND:VALARM\r\nEND:VEVENT\r\n`;
  };
  for(let day=1;day<=90;day++){
    if(state.remMorning) mk(day,state.remMorningTime,`بلانر 90 يوم: خطة اليوم ${day}`,"افتح البلانر وابدأ بأهم مهمة النهارده");
    if(state.remEvening) mk(day,state.remEveningTime,`بلانر 90 يوم: مراجعة اليوم ${day}`,"علّم على اللي خلصته وسجل أخطاء النهارده");
  }
  const ics="BEGIN:VCALENDAR\r\nVERSION:2.0\r\nPRODID:-//Athr//Study90//AR\r\n"+events+"END:VCALENDAR\r\n";
  const a=document.createElement("a");
  a.href=URL.createObjectURL(new Blob([ics],{type:"text/calendar"}));
  a.download="تنبيهات-بلانر-90-يوم.ics"; a.click();
  setTimeout(()=>URL.revokeObjectURL(a.href),2000);
}

document.addEventListener("DOMContentLoaded",()=>{
  document.querySelectorAll("#bottomNav button").forEach(b=>b.onclick=()=>{
    document.querySelectorAll("#bottomNav button").forEach(x=>x.classList.toggle("active",x===b));
    document.querySelectorAll(".tab").forEach(t=>t.classList.toggle("active",t.id==="tab-"+b.dataset.tab));
    window.scrollTo(0,0);
  });
  document.querySelectorAll("[data-goto]").forEach(b=>b.onclick=()=>document.querySelector(`#bottomNav [data-tab="${b.dataset.goto}"]`).click());
  $("prevDay").onclick=()=>{viewDay=Math.max(1,viewDay-1);renderDay();};
  $("nextDay").onclick=()=>{viewDay=Math.min(90,viewDay+1);renderDay();};
  $("jumpBtn").onclick=()=>{const v=parseInt($("jumpDay").value);if(v>=1&&v<=90){viewDay=v;renderDay();}};
  $("addTask").onclick=()=>{
    const lesson=$("taskLesson").value.trim(); if(!lesson)return alert("اكتب اسم الدرس أو المهمة");
    if(!state.tasks[viewDay])state.tasks[viewDay]=[];
    state.tasks[viewDay].push({id:uid(),subject:$("taskSubject").value,lesson,time:$("taskTime").value.trim(),priority:$("taskPriority").value,done:false});
    $("taskLesson").value="";$("taskTime").value=""; save(); render();
  };
  document.querySelectorAll("[data-count]").forEach(b=>b.onclick=()=>{
    const [k,delta]=b.dataset.count.split("|"); const d=dayData(viewDay);
    const max=k==="focus"?10:k==="sleep"?16:20;
    d[k]=Math.min(max,Math.max(0,(d[k]||0)+Number(delta))); save(); renderDay();
  });
  $("proud").oninput=e=>{dayData(viewDay).proud=e.target.value;save();};
  $("dayNotes").oninput=e=>{dayData(viewDay).notes=e.target.value;save();};
  $("addError").onclick=()=>{
    const desc=$("errDesc").value.trim(); if(!desc)return alert("اكتب الخطأ اللي وقعت فيه");
    state.errors.push({id:uid(),subject:$("errSubject").value,type:$("errType").value,desc,rule:$("errRule").value.trim(),reviewed:false});
    $("errDesc").value="";$("errRule").value=""; save(); render();
  };
  $("filterSubject").onchange=renderErrors; $("filterType").onchange=renderErrors;
  $("addExam").onclick=()=>{
    const score=Number($("examScore").value), total=Number($("examTotal").value);
    if(!total||total<=0||score<0||score>total)return alert("اكتب درجة صحيحة ودرجة كلية أكبر من صفر");
    state.exams.push({id:uid(),subject:$("examSubject").value,name:$("examName").value.trim(),date:$("examDate").value,score,total});
    $("examName").value="";$("examScore").value="";$("examTotal").value=""; save(); render();
  };
  $("lateBtn").onclick=()=>{
    const today=currentDay(); const late=[];
    for(let d=1;d<today;d++) tasksOf(d).forEach(t=>{if(!t.done)late.push({from:d,task:t});});
    if(!late.length)return alert("ما فيش مهام متأخرة، أنت ماشي على الخطة 🎉");
    if(!confirm(`عندك ${late.length} مهمة ما خلصتش من أيام فاتت. أعيد توزيعها على الأيام الجاية؟`))return;
    late.forEach(({from,task})=>{ state.tasks[from]=tasksOf(from).filter(x=>x.id!==task.id); });
    const span=Math.max(1,Math.min(7,90-today+1));
    late.forEach(({task},i)=>{
      const target=Math.min(90,today+(i%span));
      if(!state.tasks[target])state.tasks[target]=[];
      state.tasks[target].push(task);
    });
    save(); render(); alert(`اتوزعت ${late.length} مهمة على ${span} أيام جاية. كمّل يا بطل 💪`);
  };
  $("setName").oninput=e=>{state.name=e.target.value;save();$("subtitle").textContent=state.name?"أهلا "+state.name+"، كمّل يا بطل":"لطلاب الثانوية العامة";};
  $("setStart").onchange=e=>{if(e.target.value){state.startDate=e.target.value;viewDay=currentDay();save();render();}};
  $("setBranch").onchange=e=>{
    if(!confirm("تغيير الشعبة هيبدل قائمة المواد. أكمل؟")){e.target.value=state.branch;return;}
    state.branch=e.target.value; state.subjects=[...BRANCHES[state.branch]]; save(); render();
  };
  $("addSubject").onclick=()=>{const s=$("newSubject").value.trim();if(s&&!state.subjects.includes(s)){state.subjects.push(s);$("newSubject").value="";save();render();}};
  document.querySelectorAll("[data-theme-btn]").forEach(b=>b.onclick=()=>{state.theme=b.dataset.themeBtn;save();render();});
  $("remMorning").onchange=e=>{state.remMorning=e.target.checked;save();};
  $("remEvening").onchange=e=>{state.remEvening=e.target.checked;save();};
  $("remMorningTime").onchange=e=>{state.remMorningTime=e.target.value;save();};
  $("remEveningTime").onchange=e=>{state.remEveningTime=e.target.value;save();};
  $("exportBtn").onclick=exportBackup; $("backupNow").onclick=exportBackup;
  $("downloadIcs").onclick=downloadIcs;
  $("importFile").onchange=e=>{
    const f=e.target.files[0]; if(!f)return;
    f.text().then(txt=>{
      let data; try{data=JSON.parse(txt);}catch(_){return alert("الملف ده مش نسخة احتياطية صحيحة");}
      if(!data||!Array.isArray(data.subjects)||typeof data.tasks!=="object")return alert("الملف ده مش نسخة احتياطية للبلانر");
      if(!confirm("الاستعادة هتبدل بياناتك الحالية بالنسخة دي. أكمل؟"))return;
      state=Object.assign(defaults(),data); viewDay=currentDay(); save(); render(); alert("تمت الاستعادة ✓");
    });
    e.target.value="";
  };
  if("serviceWorker" in navigator && location.protocol.startsWith("http"))
    navigator.serviceWorker.register("sw.js").catch(()=>{});
  render();
});
