"use strict";

// Keep the v1 browser record and the original JSON backup format.
function parseProgress(s) {
  if (!s || !valid(s.last) || !s.notes || typeof s.notes!=='object' || Array.isArray(s.notes)
      || ![s.done,s.correct].every(a=>Array.isArray(a)&&a.every(valid))) throw Error('progress format');
  const notes={};
  for (const [n,value] of Object.entries(s.notes)) {
    if (!valid(+n)||String(+n)!==n||typeof value!=='string'||value.length>3000) throw Error('note format');
    notes[n]=value;
  }
  return {done:[...new Set(s.done)],correct:[...new Set(s.correct)],last:s.last,notes};
}

const emptyProgress=()=>({done:[],correct:[],last:1,notes:{}});
let progressRaw=null;
function readProgress() {
  const raw=localStorage.getItem(key);
  if(raw===progressRaw)return false;
  const saved=raw===null?emptyProgress():JSON.parse(raw);
  if(!Array.isArray(saved?.done))throw Error('unrecognized record');
  const current=parseProgress({...emptyProgress(),...saved});
  state=current;
  progressRaw=raw;
  return true;
}
function persistProgress(updated) {
  const raw=JSON.stringify(updated);
  localStorage.setItem(key,raw);
  progressRaw=raw;
  state=updated;
  storageOK=true;
}
function changeProgress(change) {
  // Read before editing to keep records just imported in a separate tab.
  try {readProgress()} catch {storageOK=false}
  change(state);
  try {
    if (!storageOK)throw Error('storage');
    persistProgress(state);
  } catch {
    storageOK=false;
    toast('브라우저에 저장하지 못했습니다. 이 탭을 닫기 전에 진도를 내보내세요.');
  }
}
function onProgressChange(){
  if(!storageOK)return;
  try {if(!readProgress())return} catch {return}
  if(Q('#complete')){
    const n=Number(location.hash.split('/')[1]);
    Q('#complete').textContent=done(n)?'✓ 완료 해제':'학습 완료';
    Q('aside p').textContent=state.done.length+' / '+lesson.length+'강 완료';
    Q('aside .progress i').style.width=100*state.done.length/lesson.length+'%';
    QA('aside details a').forEach((a,i)=>a.querySelector('span').textContent=done(i+1)?'✓':pad(i+1));
    if(Q('#memo')!==document.activeElement)Q('#memo').value=state.notes[n]||'';
    return;
  }
  const page=location.hash.slice(1).split('/')[0];
  if(['','home','study','advanced','platform','progress'].includes(page)){
    if(Q('#review-progress')||Q('#transfer-result')){
      Q('#sync-warning').textContent='다른 탭의 기록이 바뀌었습니다. 최신 기록으로 다시 확인하세요.';
      return;
    }
    const y=scrollY,search=Q('#filter')?.value,typed=Q('#receive-code')?.value;
    render();
    if(search&&Q('#filter')){Q('#filter').value=search;Q('#filter').dispatchEvent(new Event('input'))}
    if(typed&&Q('#receive-code'))Q('#receive-code').value=typed;
    window.scrollTo(0,y);
  }
}

// A snapshot contains lesson numbers only. No text, device IDs or account identifiers.
function progressRanges(ids) {
  const sorted=[...new Set(ids)].sort((a,b)=>a-b),parts=[];
  for(let i=0;i<sorted.length;i++){
    const start=sorted[i];
    while(sorted[i+1]===sorted[i]+1)i++;
    parts.push(start===sorted[i]?String(start):start+'-'+sorted[i]);
  }
  return parts.join('_')||'0';
}
function parseRanges(text) {
  if(text==='0')return [];
  if(!/^\d{1,3}(-\d{1,3})?(_\d{1,3}(-\d{1,3})?)*$/.test(text))throw Error('range');
  const ids=[];
  for(const item of text.split('_')){
    const [start,end=start]=item.split('-').map(Number);
    if(!valid(start)||!valid(end)||start>end||start<=(ids.at(-1)||0))throw Error('lesson');
    for(let i=start;i<=end;i++)ids.push(i);
  }
  return ids;
}
// Short typo check for a code entered by hand.
function codeCheck(payload) {
  let check=0;
  for(const c of payload)check=(check*31+c.charCodeAt(0))%997;
  return String(check).padStart(3,'0');
}
function progressCode(s) {
  const payload=['VL1',s.last,progressRanges(s.done),progressRanges(s.correct)].join('.');
  return payload+'.'+codeCheck(payload);
}
const progressSite='https://bjpark-lab.github.io/vision-ai/';
const progressLink=s=>progressSite+'#progress/'+progressCode(s);
function parseCode(input) {
  let code=input.trim();
  if(code.length>900)throw Error('length');
  if(code.startsWith(progressSite+'#progress/'))code=code.slice((progressSite+'#progress/').length);
  const [version,last,doneText,rightText,check,...extra]=code.toUpperCase().split('.');
  if(version!=='VL1'||extra.length||!/^\d{1,3}$/.test(last)||!valid(+last)
    ||check!==codeCheck([version,last,doneText,rightText].join('.')))throw Error('code');
  return {last:+last,done:parseRanges(doneText),correct:parseRanges(rightText),notes:{}};
}
function rangeLabel(ids){
  return ids.length?progressRanges(ids).replaceAll('_',', ').replaceAll('-','~')+'강':'없음';
}
function progressFiles() {
  return `<button id="backup" class="btn white">진도 내보내기</button><button id="restore" class="btn white">파일 가져오기</button><input type="file" accept=".json,application/json" id="file" hidden>`;
}
function bindProgressFiles() {
  Q('#backup').onclick=()=>{
    savePlatform('vision-lab-progress.json',JSON.stringify(state),'application/json');
  };
  Q('#restore').onclick=()=>Q('#file').click();
  Q('#file').onchange=async e=>{
    const file=e.target.files?.[0];
    if(!file)return;
    e.target.value='';
    const target=Q('#main').firstElementChild;
    try{
      if(file.size>1600000)throw Error('size');
      const incoming=parseProgress(JSON.parse(await file.text()));
      if(target!==Q('#main').firstElementChild)return;
      history.pushState(null,'','#progress');
      render();
      showProgressReview(incoming,true);
    }catch{
      toast('파일을 열지 못했습니다. Vision Lab에서 내보낸 JSON을 선택하세요.');
    }
  };
}
function renderProgress(){
  const code=progressCode(state),sendable=state.done.length||state.correct.length||state.last!==1;
  return `<div id="transfer" class="transfer">
    ${sub('MY PROGRESS　 /　 80 LESSONS','기기 간 진도 옮기기','진도는 브라우저마다 따로 저장됩니다. 기기를 바꿀 때 최신 링크를 한 번씩 보내 주세요.')}
    <div id="sync-warning" role="status"></div>
    <section id="transfer-content">
      <div class="move-grid">
        <section class="panel move-source">
          <small>01　 /　 보내는 기기</small><h2>내 진도 보내기</h2>
          <div class="progress-summary"><b>${state.done.length}<span> / ${lesson.length}강 완료</span></b><span>퀴즈 정답 ${state.correct.length}개</span></div>
          ${progress()}
          <p class="move-ids">완료한 수업　${rangeLabel(state.done)}</p>
          ${sendable?`<p>링크를 나에게 보내고, 이어서 공부할 기기의 브라우저에서 열어 주세요.</p>
          <div class="buttons"><button class="btn bright" id="copy-link">진도 링크 복사</button>
          ${typeof navigator.share==='function'?'<button id="share-link" class="btn ghost">공유하기</button>':''}</div>
          <div id="copy-status" role="status"></div>
          <input id="link-text" aria-label="복사용 진도 링크" readonly hidden value="${progressLink(state)}">
          <details class="manual-code"><summary>직접 입력할 코드 보기</summary><code>${code}</code></details>
          <p class="move-fine">완료, 퀴즈 정답, 마지막으로 본 수업 번호만 담습니다. 링크를 가진 사람이 이 진도를 볼 수 있으니 본인에게만 보내세요.</p>`:
          `<p class="empty-progress">여기에는 아직 보낼 진도가 없어요. 완료를 체크한 휴대폰의 <strong>같은 브라우저</strong>에서 이 페이지를 열어 주세요.</p>
          ${href('study','커리큘럼 보기 →','btn bright')}`}
        </section>
        <section class="panel move-dest">
          <small>02　 /　 받는 기기</small><h2>다른 기기의 진도 받기</h2>
          <p>받은 링크를 바로 열면 합치기 화면이 나옵니다. 링크가 열리지 않으면 여기에 붙여 넣어도 됩니다.</p>
          <form id="receive-progress">
          <label for="receive-code">진도 링크 또는 코드</label>
          <input type="text" id="receive-code" autocomplete="off" spellcheck="false" autocapitalize="off" placeholder="https://bjpark-lab.github.io/vision-ai/…" maxlength="900" required>
          <p id="receive-error" role="alert"></p>
          <button class="btn" type="submit">합칠 진도 확인</button></form>
          <div class="hint"><b>기존 기록은 유지됩니다.</b><p>완료와 정답을 합치고 중복은 한 번만 셉니다. 링크로는 메모나 완료 해제를 옮기지 않습니다.</p></div>
        </section>
      </div>
      <div class="manage move-backup"><div><h3>메모까지 옮기려면</h3>
      <p>JSON 파일을 내보낸 뒤 다른 기기에서 가져오세요. 메모에 개인적인 내용이 있다면 파일을 안전하게 보관하세요.</p></div>
      <div class="buttons">${progressFiles()}</div></div>
      <p class="move-help">휴대폰에 진도가 보이지 않나요? 카카오톡 안에서 연 페이지와 Chrome, Safari 등은 기록이 다를 수 있습니다. 공부한 브라우저에서 다시 열고, 이전이 끝날 때까지 사이트 데이터를 지우지 마세요.</p>
    </section></div>`;
}
function setProgressView(html) {
  Q('#transfer-content').innerHTML=html;
  window.scrollTo(0,0);
}
function clearProgressView(){
  history.replaceState(null,'','#progress');
  render();
}
function bindProgress(){
  bindProgressFiles();
  if(!storageOK)Q('#sync-warning').textContent='이 브라우저의 기록을 읽거나 저장할 수 없습니다. 내보내기로 현재 기록을 보관하고 브라우저의 사이트 데이터 설정을 확인하세요.';
  const fragment=location.hash.slice(1);
  if(fragment.startsWith('progress/')){
    try{
      const incoming=parseCode(fragment.slice(9));
      showProgressReview(incoming,false);
      return;
    }catch{
      history.replaceState(null,'','#progress');
      Q('#sync-warning').textContent='진도 링크가 잘렸거나 형식이 맞지 않습니다. 원래 기기에서 다시 복사해 주세요. 저장된 진도는 그대로입니다.';
    }
  }
  if(Q('#copy-link'))Q('#copy-link').onclick=async()=>{
    const field=Q('#link-text'),status=Q('#copy-status');
    try{
      await navigator.clipboard.writeText(field.value);
      status.textContent='복사했어요. 본인에게 보낸 뒤 다른 기기에서 열어 주세요.';
    }catch{
      field.hidden=false;field.focus();field.select();
      status.textContent='선택된 링크를 길게 누르거나 복사 단축키를 사용하세요.';
    }
  };
  if(Q('#share-link'))Q('#share-link').onclick=async()=>{
    try{await navigator.share({title:'Vision Lab 학습 진도',url:progressLink(state)})}
    catch(err){if(err.name!=='AbortError')toast('진도 링크 복사를 이용해 주세요.')}
  };
  Q('#receive-progress').onsubmit=e=>{
    e.preventDefault();
    try{showProgressReview(parseCode(Q('#receive-code').value),false)}
    catch{Q('#receive-error').textContent='링크나 코드를 다시 확인해 주세요. 저장된 진도는 바뀌지 않았습니다.'}
  };
}
function prepareMerge(local,incoming) {
  const merged={done:[...new Set([...local.done,...incoming.done])],correct:[...new Set([...local.correct,...incoming.correct])],
    last:local.last,notes:{...local.notes}};
  const conflicts=[];
  for(const [id,text] of Object.entries(incoming.notes)){
    if(!text)continue;
    if(!merged.notes[id])merged.notes[id]=text;
    else if(merged.notes[id]!==text)conflicts.push(id);
  }
  return {merged,conflicts};
}
function showProgressReview(incoming,fromFile) {
  const before=state,prior=JSON.stringify(before);
  const {merged,conflicts}=prepareMerge(before,incoming);
  const add=merged.done.filter(n=>!before.done.includes(n));
  const newRight=merged.correct.length-before.correct.length;
  const included=Object.keys(incoming.notes).filter(n=>incoming.notes[n]);
  const changePlace=incoming.last!==before.last;
  const preferIncoming=add.length||newRight||(!before.done.length&&!before.correct.length&&before.last===1);
  const localCount=before.done.length;
  const noteChoices=conflicts.map(n=>`<details class="note-pair"><summary>${n}강 메모 비교</summary>
    <b>이 기기</b><p>${esc(before.notes[n])}</p>
    <b>가져온 파일</b><p>${esc(incoming.notes[n])}</p>
    <label>저장할 메모 <select data-note="${n}"><option value="local">이 기기 메모 유지</option>
    <option value="file">파일 메모로 변경</option>
    ${before.notes[n].length+incoming.notes[n].length+2<=3000?'<option value="both">두 메모 함께 보관</option>':''}
    </select></label></details>`).join('');
  setProgressView(`<section class="panel review-card" id="review-progress"><small>${fromFile?'JSON BACKUP':'PROGRESS LINK'}</small><h2>이 브라우저에 진도 합치기</h2>
   <div class="review-figures">
    <div>현재 완료<b>${localCount}강</b></div><div>새로 추가<b>+${add.length}강</b></div><div>합친 뒤<b>${merged.done.length}강</b></div>
   </div>
   <p>새로 완료할 수업　<b>${rangeLabel(add)}</b></p>
   <p>퀴즈 정답　${before.correct.length}개 → ${merged.correct.length}개</p>
   <p>${fromFile?`파일의 메모 ${included.length}개 중 ${conflicts.length}개가 기존 메모와 다릅니다. 선택하지 않으면 이 기기의 메모를 유지합니다.`:'이 기기의 메모는 그대로 두고 이미 완료한 수업은 한 번만 셉니다.'}</p>
   ${noteChoices}
   ${changePlace?`<label class="p-check"><input type="checkbox" id="take-place" ${preferIncoming?'checked':''}>마지막으로 본 수업을 ${before.last}강에서 ${incoming.last}강으로 변경</label>`:''}
   <p class="move-help">앞으로 공부할 브라우저에서 열었는지 확인하세요. 링크를 만든 뒤의 변경 사항은 새 링크로 옮길 수 있습니다.</p>
   <div class="buttons"><button id="merge-progress" class="btn">진도 합치기</button><button id="skip-progress" class="btn white">취소</button></div>
   <p id="merge-message" role="status"></p></section>`);
  Q('#skip-progress').onclick=clearProgressView;
  Q('#merge-progress').onclick=()=>{
    try{
      if(!storageOK)throw Error('storage');
      readProgress();
      if(JSON.stringify(state)!==prior){
        showProgressReview(incoming,fromFile);
        Q('#sync-warning').textContent='다른 탭의 진도를 반영했습니다. 변경된 내용을 다시 확인해 주세요.';
        return;
      }
      merged.last=Q('#take-place')?.checked?incoming.last:before.last;
      for(const id of conflicts)merged.notes[id]=before.notes[id];
      QA('select[data-note]').forEach(el=>{
        const id=el.dataset.note;
        if(el.value==='file')merged.notes[id]=incoming.notes[id];
        if(el.value==='both')merged.notes[id]=before.notes[id]+'\n\n'+incoming.notes[id];
      });
      persistProgress(merged);
    }catch{
      Q('#merge-message').textContent='기록을 저장하지 못했습니다. 이 브라우저의 저장 권한과 여유 공간을 확인하고 다시 시도하세요.';
      return;
    }
    history.replaceState(null,'','#progress');
    Q('#sync-warning').textContent='';
    const after=JSON.stringify(merged);
    setProgressView(`<section class="panel review-card" id="transfer-result" role="status">
      <small>저장 완료</small><h2>이 브라우저에서 ${merged.done.length}강을 완료했어요.</h2>
      <p>완료 ${add.length}개와 퀴즈 정답 ${newRight}개를 추가했습니다. 앞으로 다른 기기로 옮길 때는 새 링크를 보내세요.</p>
      <div class="buttons">${href('study','내 진도 보기','btn')}${merged.done.length===lesson.length?'':href('lesson/'+next(),next()+'강 이어가기','btn white')}
      <button id="send-again" class="textlink">합친 진도 보내기</button></div>
      <button id="undo-progress" class="textlink">방금 합치기 취소</button><p id="undo-message"></p></section>`);
    Q('#send-again').onclick=clearProgressView;
    Q('#undo-progress').onclick=()=>{
      try{
        readProgress();
        if(JSON.stringify(state)!==after){
          Q('#undo-message').textContent='저장 후 진도가 바뀌어 되돌릴 수 없습니다. 최신 기록을 유지했습니다.';
          return;
        }
        persistProgress(before);
        clearProgressView();toast('합치기 전 기록으로 되돌렸습니다.');
      }catch{Q('#undo-message').textContent='저장 공간을 확인하고 다시 시도하세요.'}
    };
  };
}
