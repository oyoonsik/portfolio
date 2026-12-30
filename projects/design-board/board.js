'use strict';
const STATES=['접수','작업 중','검수 대기','수정 중','코딩','완료','보관'];
const TYPES=['웹진형','기사형','블로그형','포스트형','상세페이지','코딩','패키지','배너','기타'];
const $=s=>document.querySelector(s),dlg=$('#dialog');
const paths={list:'M9 5h12M9 12h12M9 19h12M3 5h1M3 12h1M3 19h1',calendar:'M4 5h16v16H4zM4 10h16M8 3v4m8-4v4',chart:'M4 3v18h17M9 16v-5m5 5V6m5 10V9',archive:'M3 4h18v5H3zM5 9v11h14V9M10 13h4',users:'M15 21v-2a5 5 0 0 0-5-5H7a5 5 0 0 0-5 5v2M12 7a3.5 3.5 0 1 1-7 0 3.5 3.5 0 1 1 7 0M16 4q6 3 0 6m1 5q5 0 5 6',plus:'M12 5v14M5 12h14',search:'M18 10a7.5 7.5 0 1 1-15 0 7.5 7.5 0 1 1 15 0M16 16l5 5',sync:'M20 11a8 8 0 0 0-14-5L3 9m0-5v5h5m-4 4a8 8 0 0 0 14 5l3-3m0 5v-5h-5',close:'M6 6l12 12M6 18L18 6',prev:'M15 5l-7 7 7 7',next:'M9 5l7 7-7 7',link:'M9 15l6-6M10 7l2-2a5 5 0 0 1 7 7l-2 2M14 17l-2 2a5 5 0 0 1-7-7l2-2',box:'M3 7l9-5 9 5v10l-9 5-9-5zM3 7l9 5 9-5M12 12v10',doc:'M5 3h10l4 4v14H5zM14 3v5h5M9 12h6M9 16h5',code:'M7 7l-5 5 5 5M17 7l5 5-5 5M14 4l-4 16',pic:'M3 4h18v16H3zM3 16l5-5 5 5 3-3 5 5M16 8h.1',chat:'M4 4h16v13h-9l-6 4v-4H3V4zM8 9h8m-8 4h5',pc:'M2 4h20v13H2zM12 17v4m-5 0h10',down:'M12 3v12m-5-5 5 5 5-5M4 16v5h16v-5',gear:'M19 12a7 7 0 1 1-14 0 7 7 0 1 1 14 0M15 12a3 3 0 1 1-6 0 3 3 0 1 1 6 0M12 2v3m0 14v3M2 12h3m14 0h3M5 5l2 2m10 10 2 2M5 19l2-2M17 7l2-2',sheet:'M3 4h18v16H3zM3 10h18M3 15h18M10 4v16',switch:'M3 7h17l-4-4M21 17H4l4 4'};
const icon=k=>'<svg viewBox="0 0 24 24" aria-hidden="true"><path d="'+paths[k]+'"/></svg>';
const esc=x=>String(x??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const colors=['#1fab7c','#438de6','#ee6774','#e9ac24','#9171d3','#148d9f','#b06742'];
const palette=[['#626980','#eff1f7'],['#285fd1','#e7efff'],['#7442bc','#f1e8ff'],['#bd5718','#ffeddf'],['#067e90','#ddf5fb'],['#117953','#def6ec'],['#797582','#efeff4']];
const tone=i=>'--c:'+palette[i][0]+';--t:'+palette[i][1];
const color=n=>!n?'#a7adbf':colors[Math.max(0,people().indexOf(n))%colors.length];
const dot=n=>'<i class="dot" style="--c:'+color(n)+'"></i>';
const who=n=>'<span class="who">'+dot(n)+esc(n||'미배정')+'</span>';
const opt=(arr,v)=>arr.map(s=>'<option '+(s===v?'selected':'')+' value="'+esc(s)+'">'+esc(s)+'</option>').join('');
const revs=t=>t.log.filter(a=>a.rev).length;
// A self-contained example month. All edits live in memory.
const day_=()=>'2026-06-18';
const team=['하늘','노을','별하','이든'];
const dates=n=>'2026-06-'+String(n).padStart(2,'0');
const pages=['log','calendar','report','archive'];
const monthOfDemo=day_().slice(0,7);
const revisions=['제품 사진 교체','제목과 혜택 문구 조정','모바일 여백 조정'];
const people=()=>team;
function examples(){
 const rows=[
  ['여름 기획전 메인 배너','배너','캠페인팀','하늘','검수 대기',18,18,1,true],
  ['텀블러 컬러칩 추가','상세페이지','상품팀','','접수',18,23,0],
  ['신규 가입 혜택 페이지','코딩','마케팅팀','노을','코딩',17,19,0],
  ['시즌 룩북 썸네일','배너','브랜드팀','별하','작업 중',17,22,0],
  ['트래블 키트 상세페이지','상세페이지','상품팀','이든','수정 중',16,17,2,true],
  ['선물 포장 슬리브','패키지','브랜드팀','하늘','작업 중',16,25,0],
  ['주말 특가 이벤트','코딩','캠페인팀','노을','검수 대기',15,18,1],
  ['신제품 촬영 가이드','기타','상품팀','별하','접수',15,26,0],
  ['멤버십 첫 화면','배너','마케팅팀','하늘','완료',14,16,0],
  ['리빙 컬렉션 소개','웹진형','브랜드팀','별하','수정 중',12,19,1],
  ['에코백 패키지','패키지','상품팀','이든','완료',10,15,1],
  ['매거진 여름호','웹진형','브랜드팀','하늘','완료',9,12,0],
  ['포인트 적립 안내','상세페이지','마케팅팀','이든','완료',8,11,1],
  ['시즌 쿠폰 발급 폼','코딩','캠페인팀','노을','완료',5,9,0],
  ['피크닉 세트 프로모션','배너','상품팀','별하','완료',3,5,0],
  ['플라워 클래스 모집','배너','브랜드팀','하늘','보관',1,3,0]
 ];
 return rows.map(([title,type,requester,owner,status,start,end,count,urgent],i)=>{
  const received=dates(start),due=dates(end);
  const log=[{at:received, note:requester+' 요청 접수'}];
  for(let n=0;n<count;n++)log.push({at:dates(Math.min(start+n+1,18,end)),rev:true,note:revisions[n]});
  if(status==='완료')log.push({at:due,note:'최종 시안 전달'});
  return {id:'demo-'+i,title,type,requester,owner,status,received,due,done:status==='완료'?due:'',
   priority:urgent?'긴급':'일반',stamp:log.at(-1).at,log};
 });
}
const db={items:examples()};
let page=0,month=monthOfDemo,selectedDay='',person,state,query,order,type,toastTimer,sequence=0;
function resetExamples(){
 db.items=examples();sequence=0;month=monthOfDemo;selectedDay='';reset();render();
 toast('예시 업무를 처음 상태로 되돌렸습니다.');
}
function toast(s){const el=$('#toast');el.textContent=s;el.hidden=false;clearTimeout(toastTimer);toastTimer=setTimeout(()=>el.hidden=true,3500)}
function reset(){person='전체 담당자';state='전체';query='';order='최신순';type='모든 유형'}
function openItems(){return db.items.filter(t=>t.status!=='보관')}
function matches(t){return person==='전체 담당자'||person===(t.owner||'미배정')}
const delayed=t=>t.due&&t.due<day_()&&!['완료','보관'].includes(t.status);
function render(){
 const active=openItems().filter(t=>t.status!=='완료');
 const nav=['업무일지','마감 캘린더','월간 리포트','보관함'];
 const team=['전체 담당자',...people(),'미배정'];
 $('#app').innerHTML=`<div class="app"><aside><div class="brand"><svg viewBox="0 0 36 36"><path fill="#6244df" d="M2 7Q2 2 7 2H17A16 16 0 1 1 17 34H7Q2 34 2 29Z"/><path fill="#bdb0ff" d="M9 9H17A9 9 0 0 1 17 27H9Z"/><path fill="white" d="M9 9L20 18 9 27Z"/></svg>디자인보드</div>
 <nav>${nav.map((n,i)=>'<button aria-pressed="'+(page===i)+'" data-nav="'+i+'" class="'+(page===i?'active':'')+'">'+icon(['list','calendar','chart','archive'][i])+n+'</button>').join('')}</nav>
 <div class="sidegroup team"><span class="caption">담당자별 미완료</span>${team.map((n,i)=>'<button aria-pressed="'+(n===person)+'" data-person="'+esc(n)+'" class="'+(n===person?'active':'')+'">'+(i===0?icon('users'):dot(n==='미배정'?'':n))+esc(n)+'<small>'+active.filter(t=>!i||(t.owner||'미배정')===n).length+'</small></button>').join('')}</div>
 <p class="tip"><b>포트폴리오 체험판</b>가상의 업무로 구성했습니다. 새로고침하면 변경 사항이 초기화됩니다.</p></aside>
 <main><div class="top"><a class="back" href="../../index.html#design-board">${icon('prev')}포트폴리오</a>
 <div class="row"><span class="mode">예시 · 2026.06.18 기준</span></div></div>
 <div class="section"><div><h1>${nav[page]}</h1><p>${['업무명을 눌러 담당자와 마감일을 바꿔 보세요.', '마감일을 기준으로 업무를 표시합니다.','접수일과 완료일을 기준으로 각각 집계합니다.','업무 상세에서 상태를 변경하면 복원됩니다.'][page]}</p></div>
 <button class="btn primary" data-act="reset">${icon('sync')}예시 초기화</button></div>
 <div id="view"></div></main></div>`;
 if(page===0||page===3)list();else period();
}
function list(){
 const base=db.items.filter(t=>(page===3)===(t.status==='보관')&&matches(t));
 const tabs=['전체',...STATES.slice(0,6),'지연'];
 $('#view').innerHTML=(page===3?'':'<div class="tabs">'+tabs.map(s=>'<button class="'+(state===s?'active ':'')+(s==='지연'?'alert':'')+'" aria-pressed="'+(state===s)+'" data-state="'+s+'">'+s+'<b>'+base.filter(t=>isState(t,s)).length+'</b></button>').join('')+'</div>')+
 '<div class="tools"><div class="search">'+icon('search')+'<input id="search" aria-label="업무 검색" placeholder="업무명, 요청자, 이력 검색" value="'+esc(query)+'"></div><select id="type" aria-label="유형">'+opt(['모든 유형',...TYPES],type)+'</select><select id="person" aria-label="담당자">'+opt(['전체 담당자',...people(),'미배정'],person)+'</select><select id="order" class="spacer" aria-label="정렬">'+opt(['최신순','마감일순','긴급 우선','최근 변경순'],order)+'</select></div><div id="results"></div>';
 $('#search').oninput=e=>{query=e.target.value;results()};
 $('#type').onchange=e=>{type=e.target.value;results()};
 $('#person').onchange=e=>{person=e.target.value;render()};
 $('#order').onchange=e=>{order=e.target.value;results()};
 results()
}
function isState(t,s){return s==='전체'||(s==='지연'?delayed(t):s===t.status)}
function deadline(t){
 if(t.status==='완료')return '<span class="muted">'+(t.done.slice(5).replace('-','.')||'—')+' 완료</span>';
 if(!t.due)return '—';
 const d=Math.round((Date.parse(t.due)-Date.parse(day_()))/86400000);
 return '<span class="'+(delayed(t)?'late':d<=1?'soon':'')+'">'+esc(t.due.slice(5).replace('-','.'))+(d===0?' 오늘':d===1?' 내일':delayed(t)?' 지연':'')+'</span>'
}
function results(){
 const q=query.trim().toLowerCase();
 const shown=db.items.filter(t=>(page===3)===(t.status==='보관')&&matches(t)&&isState(t,state)&&(type==='모든 유형'||t.type===type)&&[t.title,t.owner,t.requester,t.type,...t.log.map(a=>a.note)].some(x=>String(x).toLowerCase().includes(q)));
 const compare=(a,b)=>order==='마감일순'?(a.due||'z').localeCompare(b.due||'z'):order==='긴급 우선'?Number(b.priority==='긴급')-Number(a.priority==='긴급'):order==='최근 변경순'?b.stamp.localeCompare(a.stamp):b.received.localeCompare(a.received);
 shown.sort(compare);
 $('#results').innerHTML=(shown.length?'<div class="scroll mobile"><table><thead><tr><th>업무명</th><th class="secondary">유형</th><th>요청자</th><th>담당자</th><th>상태</th><th class="secondary">접수일</th><th>마감 / 완료</th><th>수정</th></tr></thead><tbody>'+shown.map(t=>{
 const i=TYPES.indexOf(t.type),id=esc(t.id);
 return `<tr data-open="${id}"><td><button class="title" title="${esc(t.title)}"><span class="tile" style="${tone([1,2,5,3,2,4,3,1,0][i])}">${icon(['pic','doc','doc','pic','pic','code','box','pic','doc'][i])}</span><span class="name">${esc(t.title)}</span>${t.priority==='긴급'&&t.status!=='완료'?'<span class="urgent">긴급</span>':''}</button></td><td class="secondary muted">${esc(t.type)}</td><td class="requester">${esc(t.requester)}</td><td>${who(t.owner)}</td><td><select class="badge" style="${tone(STATES.indexOf(t.status))}" data-quick="${id}" aria-label="${esc(t.title)} 진행 상태">${opt(page===3?STATES:STATES.slice(0,-1),t.status)}</select></td><td class="secondary muted">${esc(t.received.slice(5).replace('-','.'))}</td><td class="deadline">${deadline(t)}</td><td><button class="rev" title="수정 횟수">${icon('chat')}${revs(t)}</button></td></tr>`
 }).join('')+'</tbody></table></div>':'<div class="empty"><h3>표시할 업무가 없습니다.</h3><button class="link" data-act="clear">필터 초기화</button></div>')+
 '<div class="row foot"><span>총 <b>'+shown.length+'</b>건</span><span class="muted">가상 데이터 · 변경 내용은 저장되지 않습니다.</span></div>';
}
function period(){
 const [y,m]=month.split('-').map(Number),base=openItems().filter(matches);
 const first=new Date(Date.UTC(y,m-1,1)),offset=first.getUTCDay(),count=new Date(Date.UTC(y,m,0)).getUTCDate();
 const chosen=base.filter(t=>t.due.startsWith(month));
 let out='<div class="row month"><button class="icon" aria-label="이전 달" data-month="-1">'+icon('prev')+'</button>'+y+'년 '+m+'월<button class="icon" aria-label="다음 달" data-month="1">'+icon('next')+'</button><button class="btn" data-month="0">기준 월</button><select class="spacer" id="pm" aria-label="담당자">'+opt(['전체 담당자',...people(),'미배정'],person)+'</select></div>';
 if(page===1){
out+='<div class="cal">'+[...'일월화수목금토'].map(d=>'<div class="weekday">'+d+'</div>').join('');
  for(let i=0;i<Math.ceil((offset+count)/7)*7;i++){
   const date=new Date(+first+(i-offset)*86400000).toISOString().slice(0,10);
   if(!date.startsWith(month)){out+='<div class="cell out"></div>';continue}
   const tasks=chosen.filter(t=>t.due===date);
   const day=Number(date.slice(-2));
   out+='<div class="cell '+(date===day_()?'today':'')+'"><b>'+day+'</b>'+
    '<button class="day" data-day="'+date+'" aria-pressed="'+(selectedDay===date)+'" aria-label="'+day+'일 마감 '+tasks.length+'건">'+day+
    '<span class="dots">'+tasks.slice(0,4).map(t=>dot(t.owner)).join('')+'</span></button>'+
    tasks.map(t=>'<button class="event" data-open="'+esc(t.id)+'" title="'+esc((t.owner||'미배정')+' · '+t.title+' · '+t.status)+'" style="--c:'+color(t.owner)+';--t:'+color(t.owner)+'15;'+(t.status==='완료'?'text-decoration:line-through;opacity:.68':'')+'">'+esc(t.title)+'</button>').join('')+'</div>';
  }
  const schedule=chosen.filter(t=>!selectedDay||t.due===selectedDay).sort((a,b)=>a.due.localeCompare(b.due));
  out+='</div><div class="agenda"><h3>'+(selectedDay?Number(selectedDay.slice(-2))+'일':'이번 달')+' 마감 · '+schedule.length+'건</h3>';
  out+=schedule.map(t=>'<button data-open="'+esc(t.id)+'"><b>'+t.due.slice(5).replace('-','.')+'</b>'+dot(t.owner)+esc(t.title)+'<small>'+esc(t.owner||'미배정')+' · '+esc(t.status)+'</small></button>').join('');
  out+='</div><p class="note">색상은 담당자를 나타냅니다. 업무를 선택하면 담당자와 마감일을 바꿀 수 있습니다.</p>';
 }else{
  const metric=arr=>[arr.filter(t=>t.received.startsWith(month)).length,arr.filter(t=>t.status==='완료'&&t.done.startsWith(month)).length,arr.reduce((n,t)=>n+t.log.filter(a=>a.rev&&a.at.startsWith(month)).length,0),arr.filter(t=>t.received.startsWith(month)&&t.status!=='완료').length];
  const total=metric(base),labels=['접수','완료','수정 요청','미완료'];
  out+='<div class="summary">'+labels.map((a,i)=>'<div><span class="muted">'+a+'</span><b>'+total[i]+'건</b></div>').join('')+'</div><h3>담당자별 작업량</h3><div style="overflow:auto;margin:15px 0"><table class="report"><thead><tr><th>담당자</th>'+labels.map(x=>'<th>'+x+'</th>').join('')+'<th>완료 비중</th></tr></thead><tbody>';
  for(const n of [...people(),'']){if(!matches({owner:n}))continue;const row=metric(base.filter(t=>t.owner===n));out+='<tr><td>'+who(n)+'</td>'+row.map(x=>'<td>'+x+'건</td>').join('')+'<td><span class="bar"><i style="--c:'+color(n)+';width:'+100*row[1]/(total[1]||1)+'%"></i></span></td></tr>'}
  out+='</tbody></table></div><div class="note">현재 담당자 기준이며 보관한 업무는 제외합니다. 수정 요청은 이달에 남긴 수정 기록만 셉니다. 완료 후 다시 진행한 업무는 최종 완료일에 집계됩니다.</div><br><button class="btn" data-act="report">'+icon('down')+'예시 월간 보고서 CSV</button>';
 }
 $('#view').innerHTML=out;$('#pm').onchange=e=>{person=e.target.value;selectedDay="";render()}
}
function download(blob,name){const a=document.createElement('a');a.href=URL.createObjectURL(blob);a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(a.href),30000)}
function csv(rows,name){
 const quote=v=>'"'+String(v??'').replace(/^[\s]*[=+@-]/,x=>"'"+x).replace(/"/g,'""')+'"';
 download(new Blob(['\uFEFF'+rows.map(r=>r.map(quote).join(',')).join('\r\n')],{type:'text/csv;charset=utf-8'}),name+'.csv')
}
function apply(t,patch){
 const delta=[];
 for(const [key,label] of [['owner','담당자'],['due','마감일'],['status','상태']]){
  if(t[key]!==patch[key])delta.push(label+' → '+(patch[key]||'미배정'));
 }
 const revision=patch.reason||(t.status!=='수정 중'&&patch.status==='수정 중'?'수정 요청 접수':'');
 if(!delta.length&&!revision)return;
 if(t.status!==patch.status)t.done=patch.status==='완료'?day_():'';
 t.owner=patch.owner;t.due=patch.due;t.status=patch.status;
 t.stamp=day_()+'T'+String(++sequence).padStart(6,'0');
 t.log.push({at:day_(),note:[...delta,revision].filter(Boolean).join(' · '),rev:!!revision});
 const top=$('.scroll')?.scrollTop,scroll=$('.tabs')?.scrollLeft;
 render();
 if(top&&$('.scroll'))$('.scroll').scrollTop=top;
 if(scroll&&$('.tabs'))$('.tabs').scrollLeft=scroll;
 toast('예시 업무를 변경했습니다. 새로고침하면 초기화됩니다.');
}
function edit(t){
 const details=t.log.slice().reverse().map(row=>'<div><small>'+esc(row.at)+(row.rev?' · 수정 요청':'')+'</small><p>'+esc(row.note)+'</p></div>').join('');
 dlg.innerHTML=`<form id="editor">
  <div class="dhead"><h2 id="task-title">${esc(t.title)}</h2><button class="icon" type="button" data-act="close" aria-label="닫기">${icon('close')}</button></div>
  <div class="pad">
   <p class="muted">${esc(t.requester)} · ${esc(t.type)} · ${esc(t.received)} 접수</p>
   <div class="grid">
    <label>담당자<select name="owner">${opt([...team,'미배정'],t.owner||'미배정')}</select></label>
    <label>진행 상태<select name="status">${opt(STATES,t.status)}</select></label>
    <label class="full">마감일<input type="date" required name="due" min="${t.received}" max="2026-12-31" value="${t.due}"></label>
    <label class="full">수정 요청 추가<select name="reason">${opt(['추가 안 함',...revisions],'추가 안 함')}</select></label>
   </div>
   <h3>업무 이력 · 수정 ${revs(t)}건</h3><div class="history">${details}</div>
   <p class="note">가상 업무입니다. 변경 사항은 새로고침하면 사라집니다.</p>
  </div>
  <div class="dfoot"><button type="button" class="btn" data-act="close">취소</button><button type="submit" class="btn primary">변경 적용</button></div>
 </form>`;
 dlg.showModal();
 $('#editor').onsubmit=e=>{
  e.preventDefault();
  const patch=Object.fromEntries(new FormData(e.target));
  if(patch.reason==='추가 안 함')patch.reason='';
  if(patch.owner==='미배정')patch.owner='';
  dlg.close();apply(t,patch);
 };
}
function go(){
 const next=pages.indexOf(location.hash.slice(1));
 page=next<0?0:next;selectedDay='';reset();render();
}
addEventListener('hashchange',go);
document.addEventListener('click',e=>{
 if(e.target.closest('select,option,a,input,textarea'))return;
 const x=e.target.closest('[data-act],[data-nav],[data-person],[data-open],[data-state],[data-month],[data-day]')?.dataset;
 if(!x)return;
 if(x.act==='close')dlg.close();
 if(x.act==='reset')resetExamples();
 if(x.act==='clear'){reset();render()}
 if(x.act==='report'){
  const rows=[...$('#view table').rows].map(row=>[...row.cells].slice(0,5).map(c=>c.textContent));
  csv([['예시 기준 월',month],...rows],'디자인보드_예시_'+month);
 }
 if(x.nav!==undefined){
  const hash='#'+pages[Number(x.nav)];
  if(location.hash===hash)go();else location.hash=hash;
 }
 if(x.person){person=x.person;selectedDay='';render()}
 if(x.open)edit(db.items.find(t=>t.id===x.open));
 if(x.state){
  state=x.state;list();
  const target=$('.tabs .active');target.focus({preventScroll:true});target.scrollIntoView({block:'nearest',inline:'nearest'});
 }
 if(x.day){selectedDay=selectedDay===x.day?'':x.day;period()}
 if(x.month){
  const [y,m]=month.split('-').map(Number);
  month=x.month==='0'?monthOfDemo:new Date(Date.UTC(y,m-1+Number(x.month),1)).toISOString().slice(0,7);
  selectedDay='';period();
 }
});
document.addEventListener('change',e=>{
 const el=e.target;if(!el.dataset.quick)return;
 const t=db.items.find(t=>t.id===el.dataset.quick);
 apply(t,{status:el.value,owner:t.owner,due:t.due});
 const control=$('[data-quick="'+t.id+'"]')||$('.tabs .active');
 control?.focus({preventScroll:true});
});
go();
