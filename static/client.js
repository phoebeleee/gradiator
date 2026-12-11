(function(){
'use strict';
const E=window.GradEngine, $=id=>document.getElementById(id);
const esc=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const fmt=n=>Number.isInteger(n)?String(n):Number(n).toFixed(1);
const state={courses:[],enrolledCourses:[],year:2024,single:false,mot:true,motRule:'unknown',overrides:{},audit:null,regHints:null,englishAuto:false,registeredAuto:false,reportedTotal:null,activeTab:'home',analyzing:false};
const options=['검토 필요','경영학','기술경영','양쪽 인정','교양','일반선택'];
const enrolledGroupLabels={'경영학':'경영학','기술경영':'기술경영','벤처경영학':'벤처경영학','교양':'기타 · 교양','일반선택':'기타 · 일선'};
let restoreRequest=0;
let enrolledRowId=0;
for(let y=2018;y<=2026;y++)$('year').add(new Option(`${y}학번`,String(y)));$('year').value='2024';
function sample(which){
 const rows=[
  ['2024-1','M2171.002000','경영학과 나의 미래',1,'A0','전필','경영학'],
  ['2024-1','251.205','회계원리',3,'B+','전필','경영학'],
  ['2024-2','251.301','재무관리',3,'A0','일선','일반선택'],
  ['2025-1','4251.002A','지식경영전략',3,'A-','일선','기술경영'],
  ['2025-2','000.001','교양 예시',3,'S','교양','교양'],
 ];
 if(which==='B')rows.push(['2026-1','251.321','마케팅관리',3,'B0','일선','양쪽 인정']);
 return rows.map(([term,...course])=>({...E.newCourse(...course),term}));
}
function loadSample(which){
 const rows=sample(which);
 state.courses=rows;
 setEnrolledCourses();
 $('year').value='2024';
 $('track').value='multi';
 $('mot').value='yes';
 $('motRule').value=which==='A'?'2025':'2026후';
 state.regHints=null;
 state.englishAuto=false;
 state.registeredAuto=false;
 state.reportedTotal=null;
 $('registered').value='';
 $('englishClasses').value='';
 clearRawTranscript();
 setImportStatus(`가상 학생 ${which}를 불러왔습니다. 실제 학생의 기록이 아닙니다.`);
 invalidate();

 $('sampleTranscriptTitle').textContent=`가상 학생 ${which} 성적표`;
 $('sampleTranscriptYear').textContent=`${state.year}학번`;
 $('sampleTranscriptRule').textContent=$('motRule').selectedOptions[0].textContent;
 $('sampleTranscriptRows').innerHTML=rows.map(row=>{
  const [year,term]=row.term.split('-');
  return `<tr><td>${esc(year)}년 ${esc(term)}학기</td><td>${esc(row.code)}</td><td class="course-name">${esc(row.name)}</td><td>${esc(row.original)}</td><td>${esc(fmt(row.credits))}</td><td>${esc(row.grade)}</td><td>${esc(row.group)}</td></tr>`;
 }).join('');
 $('sampleTranscriptCredits').textContent=`${fmt(state.audit.total)}학점`;
 $('sampleTranscriptGpa').textContent=`${state.audit.gpa.toFixed(2)} / 4.3`;
 toggleSampleTranscript(false);
 const button=$('showSampleTranscript');
 button.textContent=`가상 학생 ${which} 성적표 보기`;
 button.classList.remove('hidden');
}
function toggleSampleTranscript(open){
 $('sampleTranscript').classList.toggle('hidden',!open);
 $('showSampleTranscript').setAttribute('aria-expanded',String(open));
 if(open)$('sampleTranscriptTitle').focus();
 else $('sampleTranscriptPopupStatus').textContent='';
}
function openSampleTranscript(){
 let popup;
 try{
  popup=window.open('','_blank','popup,width=880,height=660');
  if(popup){
   popup.opener=null;
   const doc=popup.document;
   doc.documentElement.lang='ko';
   doc.title=$('sampleTranscriptTitle').textContent;
   const viewport=doc.createElement('meta');
   viewport.name='viewport';
   viewport.content='width=device-width, initial-scale=1';
   const policy=doc.createElement('meta');
   policy.httpEquiv='Content-Security-Policy';
   policy.content="default-src 'none'; style-src 'unsafe-inline'";
   const styles=doc.createElement('style');
   styles.textContent=$('screenStyles').textContent;
   doc.head.append(policy,viewport,styles);
   const transcript=doc.importNode($('sampleTranscript'),true);
   transcript.classList.remove('hidden');
   doc.body.className='sample-transcript-window';
   doc.body.append(transcript);
   doc.getElementById('closeSampleTranscript').addEventListener('click',()=>popup.close());
   popup.addEventListener('keydown',ev=>{if(ev.key==='Escape')popup.close();});
   doc.getElementById('sampleTranscriptTitle').focus();
   toggleSampleTranscript(false);
   return;
  }
 }catch{
  popup?.close();
 }
 $('sampleTranscriptPopupStatus').textContent='팝업을 열 수 없어 아래에 성적표를 표시했습니다.';
 toggleSampleTranscript(true);
}
function clearSampleTranscript(){
 toggleSampleTranscript(false);
 $('showSampleTranscript').classList.add('hidden');
}
function clearRawTranscript(){
 $('rawText').textContent='';
 $('rawWarnings').textContent='';
 $('rawDetails').classList.add('hidden');
}
function stateFromControls(){state.year=Number($('year').value);state.single=$('track').value==='single';state.mot=$('mot').value==='yes';state.motRule=$('motRule').value;}
function getAudit(enrolledCourses=[]){stateFromControls();let a=E.audit(state.courses,state.year,state.single,state.mot&&state.motRule!=='unknown',state.motRule,window.CourseCatalog||{},enrolledCourses);if(state.mot&&state.motRule==='unknown')a.motUnknown=true;return a;}
function availableEnrolledGroups(){
 return ['경영학',...(state.mot?['기술경영']:[]),...(!state.single?['벤처경영학']:[]),'교양','일반선택'];
}
function fillEnrolledGroups(select,groups,value){
 const choices=[new Option('선택',''),...groups.map(group=>new Option(enrolledGroupLabels[group],group))];
 if(value&&!groups.includes(value)){
  const unavailable=new Option(`${enrolledGroupLabels[value]} · 전공 설정 확인`,value);
  unavailable.disabled=true;
  choices.push(unavailable);
 }
 select.replaceChildren(...choices);
 select.value=value;
}
function addEnrolledRow(course={}){
 const id=`enrolled-${++enrolledRowId}`;
 const row=document.createElement('div');
 row.className='enrolled-course';
 row.innerHTML=`<div class="field"><label for="${id}-group">전공 선택</label><select id="${id}-group" data-enrolled="group" required></select></div>
 <div class="field"><label for="${id}-name">과목명 (선택)</label><input id="${id}-name" data-enrolled="name" type="text"></div>
 <div class="field"><label for="${id}-credits">학점</label><input id="${id}-credits" data-enrolled="credits" type="number" min="1" max="12" step="1" inputmode="numeric" required></div>
 <button class="del" type="button" data-remove-enrolled aria-label="수강 중 과목 삭제">삭제</button>`;
 const select=row.querySelector('select');
 fillEnrolledGroups(select,availableEnrolledGroups(),course.group??'');
 row.querySelector('[data-enrolled="name"]').value=course.name??'';
 row.querySelector('[data-enrolled="credits"]').value=course.credits??'';
 $('enrolledCourseRows').append(row);
 return select;
}
function updateEnrolledSubmit(){
 $('applyEnrolledCourses').disabled=!$('enrolledCourseRows').children.length&&!state.enrolledCourses.length;
}
function setEnrolledCourses(courses=[],drafts=courses){
 state.enrolledCourses=courses;
 $('enrolledCourseRows').replaceChildren();
 for(const course of drafts)addEnrolledRow(course);
 $('enrolledStatus').textContent='';
 updateEnrolledSubmit();
}
function validSavedEnrolledCourse(course){
 return course&&Object.hasOwn(enrolledGroupLabels,course.group)&&typeof course.name==='string'&&typeof course.credits==='number'&&Number.isInteger(course.credits*2)&&course.credits>=0.5&&course.credits<=12;
}
function renderEnrolledProjection(a,unavailable){
 const messages=[];
 if(a.enrolled.length)messages.push(`${a.enrolled.length}과목 · ${fmt(a.enrolledCredits)}학점을 이번 학기 이수 예상에 반영했습니다.`);
 if(a.excludedEnrolled.length)messages.push(`이미 이수했거나 중복 입력한 과목은 제외했습니다. ${a.excludedEnrolled.join(', ')}`);
 if(unavailable)messages.push(`전공 설정과 맞지 않는 ${unavailable}과목은 제외했습니다. 전공을 다시 선택해 입력해 주세요.`);
 if(a.enrolled.some(row=>row.group==='벤처경영학'))messages.push('벤처경영학 과목은 총학점에 반영됩니다. 벤처경영학 졸업요건은 별도로 확인하세요.');
 $('enrolledProjection').textContent=messages.join(' ');
}
function updateBackground(){
 document.body.classList.toggle('analysis-background',state.activeTab!=='home'||state.analyzing||state.courses.length>0||state.audit?.enrolledCredits>0);
}
function renderMotRule(){
 const needsSelection=state.mot&&state.motRule==='unknown';
 $('motRule').disabled=!state.mot;
 $('motRuleField').classList.toggle('needs-selection',needsSelection);
 $('motRuleHint').classList.toggle('hidden',!needsSelection);
}
function metric(title,value,sub){return `<div class="metric"><span>${esc(title)}</span><strong>${esc(fmt(value))} <small style="display:inline;font-size:14px">학점</small></strong><small>${esc(sub)}</small></div>`;}
function renderMetrics(a){
 const projected=a.enrolledCredits>0;
 $('creditProjection').textContent=projected?`현재 취득 ${fmt(a.earnedTotal)}학점과 수강 중 ${fmt(a.enrolledCredits)}학점을 합산한 이수 예상입니다.`:'';
 $('metrics').innerHTML=metric(projected?'총 이수 예상 학점':'총 취득 학점',a.total,`130학점 중 · ${fmt(a.totalRemaining)}학점 남음`)+metric('경영학 전공',a.primary,`${a.primaryGoal}학점 중 · ${fmt(a.primaryRemaining)}학점 남음`)+metric('교양',a.liberal,`36학점 중 · ${fmt(a.liberalRemaining)}학점 남음`)+(state.mot?(a.motUnknown?'<div class="metric"><span>기술경영</span><strong style="font-size:18px">기준 선택 필요</strong><small>선발연도와 경과조치 확인</small></div>':metric('기술경영',a.tech,`39학점 중 · ${fmt(a.techRemaining)}학점 남음`)):'<div class="metric"><span>다전공</span><strong style="font-size:18px">선택 안 함</strong><small>경영학 단일전공 기준 확인</small></div>');
}
function renderGraduationSummary(a){
 const parts=new Intl.DateTimeFormat('en-CA',{timeZone:'Asia/Seoul',year:'numeric',month:'2-digit',day:'2-digit'}).formatToParts(new Date());const k=Object.fromEntries(parts.map(p=>[p.type,p.value]));
 const projected=a.enrolledCredits>0;
 const result=E.graduationSummary(a,{today:`${k.year}-${k.month}-${k.day}T12:00:00`,hasCourses:projected||state.courses.some(r=>r.include),mot:state.mot,reportedTotal:state.reportedTotal,external:window.GradExternal.assess({registeredAuto:state.registeredAuto,englishAuto:state.englishAuto})});
 const mark={pass:'O',fail:'X',unknown:'확인 필요'}[result.status];
 const major=`경영학 ${fmt(a.primary)} / ${fmt(a.primaryGoal)}학점`+(state.mot?`<br>기술경영 ${fmt(a.tech)} / 39학점${a.motUnknown?' (기준 확인 필요)':''}`:'');
 $('graduationSummary').innerHTML=`<div class="summary-item"><span>${projected?'수강 중 과목 이수 시 졸업 가능 여부':'현재 졸업 가능 여부'}</span><strong class="summary-${result.status}">${esc(mark)}</strong><small>${esc(result.reason)}</small></div><div class="summary-item"><span>예상 졸업 학기</span><strong>${esc(result.term||'확인 필요')}</strong><small>학점·필수영역 기준의 참고 예상</small></div><div class="summary-item"><span>${projected?'전공 이수 예상 학점':'전공 이수 학점'}</span><strong style="font-size:18px">${major}</strong><small>중복인정 설정에 따라 달라집니다.</small></div>`;
 const unmet=$('unmetRequirements');
 unmet.classList.toggle('hidden',!result.shortfalls.length);
 unmet.innerHTML=result.shortfalls.length?`<h3>아직 충족하지 못한 졸업요건</h3><ul>${result.shortfalls.map(text=>`<li>${esc(text)}</li>`).join('')}</ul>${result.unknown.length?`<p class="muted">추가 확인 항목 · ${esc(result.unknown.join(' · '))}</p>`:''}`:'';
 $('summaryNote').textContent='정규학기마다 최대 21학점씩 이수하고, 과목 개설 여부·시간표·선수과목은 고려하지 않습니다. 영어·등록·논문 등 추가 요건에 따라 실제 졸업 시기는 달라질 수 있습니다.';
}
function renderCourses(a){
 $('courseRows').innerHTML=state.courses.length?state.courses.map((r,i)=>{const code=String(r.code||'').toUpperCase();const found=[];if(r.original==='일선'&&code){if(a.areas.some(x=>x.codes.includes(code)))found.push('경영학 필수');if(a.motAreas.some(x=>x.codes.includes(code)))found.push('기술경영 필수');}const hint=found.length?`<div class="muted">후보: ${esc(found.join(' / '))} · 인정 확인 필요</div>`:'';const candidates=!code?E.candidateCourses(r.name,window.CourseCatalog):[];const candidateSelect=candidates.length?`<select aria-label="과목번호 후보 선택" data-field="code" data-i="${i}"><option value="">후보 확인 후 선택</option>${candidates.map(c=>`<option value="${esc(c.code)}">${esc(c.name)} · ${esc(c.code)}${c.exact?'':' · 유사 후보'}</option>`).join('')}</select>`:'';return `<tr><td><input type="checkbox" aria-label="${i+1}번 과목 반영" data-field="include" data-i="${i}" ${r.include?'checked':''}></td><td><input aria-label="과목번호" data-field="code" data-i="${i}" value="${esc(r.code)}" placeholder="과목번호">${candidateSelect}</td><td><input aria-label="과목명" data-field="name" data-i="${i}" value="${esc(r.name)}" placeholder="과목명">${r.term?`<div class="muted">수강학기: ${esc(r.term)}</div>`:''}${r.nameFromCatalog?`<div class="muted">학교 강좌 목록 대조${r.nameCandidates&&r.nameCandidates.length>1?' · 동일 번호 이름 여러 개: 확인 필요':''}</div>`:''}</td><td><input aria-label="학점" data-field="credits" data-i="${i}" type="number" min="0" max="12" step="0.5" value="${esc(r.credits)}" style="width:65px">${r.rawCredits?`<div class="muted">인식: ${esc(r.rawCredits)} · 확인 필요</div>`:''}</td><td><input aria-label="성적" data-field="grade" data-i="${i}" value="${esc(r.grade)}" placeholder="A0" style="width:64px">${r.rawGrade?`<div class="muted">인식: ${esc(r.rawGrade)} · 확인 필요</div>`:''}</td><td><input aria-label="개인별 성적내역 구분" data-field="original" data-i="${i}" value="${esc(r.original)}" placeholder="일선"></td><td><select aria-label="인정 구분" data-field="group" data-i="${i}">${options.map(v=>`<option ${v===r.group?'selected':''}>${esc(v)}</option>`).join('')}</select>${hint}</td><td><button class="del" data-remove="${i}" aria-label="과목 삭제">삭제</button></td></tr>`;}).join(''):'<tr><td colspan="8" class="muted">개인별 성적내역을 불러오거나 과목을 직접 추가해 주세요.</td></tr>';
 let notices=[];if(state.reportedTotal!==null&&Math.abs(a.total-state.reportedTotal)>.01)notices.push(`개인별 성적내역의 학점 합계 ${fmt(state.reportedTotal)}학점과 현재 계산 ${fmt(a.total)}학점이 다릅니다. 과목 누락과 학점·성적 인식을 확인해 주세요.`);if(a.duplicateCodes.length)notices.push(`중복 과목번호 또는 과목명 ${a.duplicateCodes.join(', ')}: 중복된 행을 모두 계산에서 제외했습니다. 재수강을 확인하고 한 행만 반영하세요.`);if(a.unresolved.length)notices.push(`성적 또는 학점이 불확실하거나 중복된 과목 ${a.unresolved.length}개를 취득학점에서 제외했습니다.`);let unassigned=a.valid.filter(r=>r.group==='검토 필요');if(unassigned.length)notices.push(`인정 구분이 미확인인 ${unassigned.length}개 과목은 총학점에만 포함했습니다.`);let missingCodes=a.valid.filter(r=>!r.code);if(missingCodes.length)notices.push(`과목번호가 미확인인 ${missingCodes.length}개 과목도 취득학점에 포함했습니다. 정확히 같은 이름이 공식 필수과목 목록에 있는 경우에는 별도 인정 필요로 표시하고 계산합니다.`);if(a.sameNameMatches.length)notices.push(`같은 이름의 과목 ${a.sameNameMatches.length}건을 이수한 것으로 계산했습니다. 과목번호가 다르거나 미확인인 경우 전공주임 별도 인정을 신청하세요.`);if(a.overlapCount>3)notices.push(`양쪽 인정 ${a.overlapCount}과목: 2026년 변경 기준은 최대 3과목입니다. 기존 기준 선택 가능 여부와 학과 승인을 확인하고 3과목 이하로 수정하기 전까지 계획을 표시하지 않습니다.`);if(a.valid.some(r=>r.original==='전필'||r.original==='전선'))notices.push('개인별 성적내역상 전필·전선은 경영학 주전공으로 잠정 배정했습니다. 실제 이수구분이 다르면 수정하세요.');if(a.valid.some(r=>['연전','연합전공'].includes(r.original)&&r.group==='기술경영'))notices.push('연합전공 이수 과목을 선택된 기술경영으로 잠정 배정했습니다. 실제 전공이 다르면 수정하세요.');if(a.valid.some(r=>r.group==='양쪽 인정'))notices.push('양쪽 인정 과목은 두 전공에 반영했습니다. 학교 시스템에서 중복인정 신청을 완료해 주세요.');if(a.restrictions.length)notices.push('기술경영 유사과목 인정 제한 확인: '+a.restrictions.map(r=>r.join(' / ')).join(', '));if(a.motUnknown)notices.push('기술경영 기준을 선택하지 않아 해당 전공의 부족 학점과 계획은 계산하지 않았습니다.');
 $('courseWarnings').innerHTML=notices.map(s=>`<div class="notice">${esc(s)}</div>`).join('');
}
function renderOverlap(a){
 if(!state.mot){$('overlapPanel').classList.add('hidden');return;}$('overlapPanel').classList.remove('hidden');
 if(a.motUnknown){$('overlapContents').innerHTML='<div class="notice">먼저 학적과 전공에서 기술경영 적용 기준을 선택해 주세요.</div>';return;}
 const chosen=state.courses.map((r,i)=>({r,i})).filter(x=>x.r.include&&x.r.group==='양쪽 인정'&&a.valid.some(v=>v.id===x.r.id));
 const suggestions=E.overlapCandidates(a,window.CourseCatalog||{}).map(c=>({...c,index:state.courses.findIndex(r=>r.id===c.id)}));
 const selected=chosen.length?chosen.map(({r,i})=>`<div class="area"><div><strong>${esc(r.name||r.code)}</strong><div class="muted">${esc(r.code||'과목번호 미확인')} · ${fmt(Number(r.credits))}학점 · 양쪽 전공에 계산됨</div></div><label><input type="checkbox" data-overlap-applied="${i}" ${r.overlapApplied?'checked':''}> 신청 완료로 표시</label></div>`).join(''):'<p class="muted">아직 계산에 반영한 중복인정 과목이 없습니다.</p>';
 const candidates=suggestions.length?suggestions.map(c=>`<div class="area"><div><strong>${esc(c.name||c.code)}</strong><div class="muted">${esc(c.code||'번호 미확인')} · ${esc(c.group)} → ${esc(c.areas.join(' / '))}${c.matchKind==='same_name'?' · 같은 이름, 별도 인정 신청 필요':''}</div></div><button class="btn secondary small" data-overlap-add="${c.index}" ${chosen.length>=3?'disabled':''}>양쪽에 반영</button></div>`).join(''):'<p class="muted">필수영역에서 추가로 찾은 후보가 없습니다. 선택과목은 과목표에서 직접 양쪽 인정을 선택할 수 있습니다.</p>';
 $('overlapContents').innerHTML=`<div class="notice">중복인정 ${chosen.length}/3과목 · 신청 전에도 양쪽 전공 학점에 반영합니다. 이 화면의 완료 표시는 본인이 기록하는 것으로 학교에 제출되지 않습니다.</div><h3>신청할 과목</h3>${selected}<h3>추가 추천 과목</h3><p class="muted">두 전공의 필수 목록과 과목번호 또는 같은 이름을 대조한 후보입니다.</p><button id="autoOverlap" class="btn secondary small" ${!suggestions.length||chosen.length>=3?'disabled':''}>추천 과목 자동 반영</button>${candidates}`;
}
$('overlapContents').addEventListener('click',ev=>{const index=ev.target.dataset.overlapAdd;if(index!==undefined){const r=state.courses[Number(index)];if(r&&state.audit.overlapCount<3){r.group='양쪽 인정';r.overlapApplied=false;invalidate();}return;}if(ev.target.id==='autoOverlap'){for(let step=0;step<3;step++){let a=getAudit();if(a.overlapCount>=3)break;let cs=E.overlapCandidates(a,window.CourseCatalog||{}).filter(c=>c.fillsMissing||(c.group==='경영학'&&(a.techRemaining>0||a.motElectiveRemaining>0))||(c.group==='기술경영'&&(a.primaryRemaining>0||a.primaryElectiveRemaining>0)));cs.sort((x,y)=>Number(y.fillsMissing)-Number(x.fillsMissing));if(!cs.length)break;let r=state.courses.find(x=>x.id===cs[0].id);if(!r)break;r.group='양쪽 인정';r.overlapApplied=false;}invalidate();}});
$('overlapContents').addEventListener('change',ev=>{let i=ev.target.dataset.overlapApplied;if(i!==undefined&&state.courses[Number(i)]){state.courses[Number(i)].overlapApplied=ev.target.checked;refresh();}});
function renderAreas(a){
 const label=r=>{
  const course=r.matchKind==='same_name'?`${r.name} (${r.code||'번호 미확인'} → ${r.requiredCodes.join('/')}) · 전공주임 별도 인정 신청하기`:(r.codeInferred?`${r.code} · 과목번호 추정, 확인 필요`:(r.code||r.name));
  return r.current?`${course} · 수강 중`:course;
 };
 const area=x=>`<div class="area"><div><strong>${esc(x.name)}</strong><div class="muted">${esc(x.codes.join(' · '))}</div></div><div class="${x.missing?'missing':'ok'}">${x.matches.length?esc(x.matches.map(label).join(' / ')):'미이수 후보'}${x.missing&&x.matches.length?` · ${x.missing}과목 추가 필요`:''}</div></div>`;
 $('cbaAreas').innerHTML=a.areas.map(area).join('');
 $('motAreas').innerHTML=!state.mot?'<p class="muted">기술경영을 선택하지 않았습니다.</p>':a.motUnknown?'<p class="muted">학적과 전공에서 적용할 기술경영 기준을 선택해 주세요.</p>':a.motAreas.map(area).join('');
}
function renderGpa(a){$('gpaInfo').innerHTML=`<div class="notice">과목표에서 계산한 참고 평점: ${a.gpa===null?'계산할 과목 없음':a.gpa.toFixed(2)+' / 4.3'} · 평점 반영 ${fmt(a.gpaCredits)}학점. F는 평점에 포함하고 S/P/U는 제외합니다. 재수강과 교류 학점은 직접 확인하세요.</div>`;}
function calculateGpa(){let c=$('currentGpa').value,gc=$('gpaCredit').value,t=$('targetGpa').value,f=$('futureCredits').value;if([c,gc,t,f].some(x=>x==='')||Number(f)<=0){$('gpaResult').textContent='현재 평점, 반영 학점과 앞으로 수강할 학점을 입력해 주세요.';return;}if([c,t].some(x=>!Number.isFinite(Number(x))||Number(x)<0||Number(x)>4.3)||!Number.isFinite(Number(gc))||Number(gc)<0||!Number.isFinite(Number(f))||Number(f)>300||Number(gc)>300){$('gpaResult').textContent='평점은 0~4.3, 학점은 0~300 범위로 입력해 주세요.';return;}let need=(Number(t)*(Number(gc)+Number(f))-Number(c)*Number(gc))/Number(f);$('gpaResult').textContent=need>4.3?`필요한 평균은 ${need.toFixed(2)}점으로 4.3 만점을 넘습니다. 목표 또는 수강학점을 조정하세요.`:`앞으로 ${f}학점에서 평균 ${Math.max(0,need).toFixed(2)}점 이상이 필요합니다.`;}
function taskCard(t,idx,term,terms){let id='task-'+idx;return `<div class="task"><div class="task-title">${esc(t.name)} <span class="tag">${esc(t.group)} · ${fmt(t.credits)}학점</span></div>${t.options?`<div class="muted">후보: ${esc(t.options)}</div>`:''}<label class="muted" for="${id}">배정 학기</label><select id="${id}" data-task="${idx}"><option value="pending" ${term==='pending'?'selected':''}>미배정</option>${terms.map((x,j)=>`<option value="${j}" ${term===String(j)?'selected':''}>${esc(x)}</option>`).join('')}</select></div>`;}
function renderPlan(a){if(a.overlapCount>3){$('planGrid').innerHTML='';$('pending').classList.add('hidden');$('planSummary').textContent='양쪽 인정이 3과목을 초과합니다. 적용 기준과 승인을 확인해 과목 구분을 조정해 주세요.';return;}let n=Number($('termCount').value),cap=Number($('cap').value),major=Number($('majorCap').value);if(!Number.isFinite(cap)||cap<1||cap>30||!Number.isFinite(major)||major<0||major>30){$('planGrid').innerHTML='';$('planSummary').textContent='학기별 총학점은 1~30, 전공학점은 0~30으로 입력하세요.';return;}let koreaParts=new Intl.DateTimeFormat('en-CA',{timeZone:'Asia/Seoul',year:'numeric',month:'2-digit',day:'2-digit'}).formatToParts(new Date());let k=Object.fromEntries(koreaParts.map(p=>[p.type,p.value]));let terms=E.semesters(`${k.year}-${k.month}-${k.day}T12:00:00`,n),p=E.plan(a,terms,cap,major);let layout=terms.map((term)=>({term,tasks:[],credits:0,major:0}));let tasks=p.generated;let defaultTerm=new Map();p.terms.forEach((t,i)=>t.tasks.forEach(item=>defaultTerm.set(item,String(i))));p.pending.forEach(item=>defaultTerm.set(item,'pending'));let pending=[];
 tasks.forEach((task,idx)=>{let selected=Object.hasOwn(state.overrides,idx)?state.overrides[idx]:defaultTerm.get(task);if(selected==='pending'||Number(selected)>=terms.length){pending.push({task,idx});return;}let slot=layout[Number(selected)];slot.tasks.push({task,idx});slot.credits+=task.credits;if(['경영학','기술경영'].includes(task.group))slot.major+=task.credits;});
 $('planSummary').textContent=`${a.enrolledCredits>0?`수강 중인 ${fmt(a.enrolledCredits)}학점을 반영했습니다. `:''}계획한 항목 ${tasks.length}개 · 미배정 ${pending.length}개. 다음 학기부터 계산합니다.`;
 $('planGrid').innerHTML=layout.map((x,i)=>`<div class="term"><h3>${esc(x.term)}</h3><span class="muted">총 ${fmt(x.credits)}/${cap}학점 · 전공 ${fmt(x.major)}/${major}학점</span><div class="bar"><i style="width:${Math.min(100,x.credits/cap*100)}%"></i></div>${x.credits>cap||x.major>major?'<div class="notice error">설정한 한도를 초과했습니다.</div>':''}${x.tasks.length?x.tasks.map(e=>taskCard(e.task,e.idx,String(i),terms)).join(''):'<span class="muted">배정된 항목 없음</span>'}</div>`).join('');
 $('pending').classList.toggle('hidden',!pending.length);$('pending').innerHTML=pending.length?`<h2>미배정 항목 · ${pending.length}개</h2><p class="muted">학기 수를 늘리거나 학점 한도를 조정해 주세요.</p>${pending.map(e=>taskCard(e.task,e.idx,'pending',terms)).join('')}`:'';
}
function setImportStatus(message){$('importStatus').textContent=message;$('checksImportStatus').textContent=message;}
function syncTranscriptHints(a){
 const hints=E.transcriptHints('',a.valid,state.mot);
 if(state.englishAuto)$('englishClasses').value=hints.english?String(hints.english):'';
 const parts=[];if(state.regHints){const n=state.regHints.registered;if(n!==null)parts.push(state.regHints.registrationSource==='explicit'?`개인별 성적내역 등록횟수: ${n}학기`:`개인별 성적내역에 나타난 정규학기: ${n}학기 (공식 등록횟수와 다를 수 있어 확인 필요)`);else parts.push('정규학기 기록을 인식하지 못했습니다.');}
 if(state.englishAuto)parts.push(hints.english?`전공 영어강의 표시를 인식한 과목: ${hints.english}개 (교양·일선 제외, 인정 여부 확인 필요)`:'영어강의 표시를 찾지 못해 강좌 수는 자동 확정하지 않았습니다.');
 $('autofillHints').textContent=parts.join(' · ');
}
function populateHints(text,a){const h=E.transcriptHints(text,a.valid,state.mot);state.regHints={registered:h.registered,registrationSource:h.registrationSource,terms:h.terms};state.registeredAuto=h.registered!==null;$('registered').value=h.registered===null?'':String(h.registered);state.englishAuto=true;syncTranscriptHints(a);}
function refresh(){
 const completed=getAudit(),groups=availableEnrolledGroups();
 for(const select of $('enrolledCourseRows').querySelectorAll('select'))fillEnrolledGroups(select,groups,select.value);
 const eligible=state.enrolledCourses.filter(course=>groups.includes(course.group));
 const a=eligible.length?getAudit(eligible):completed;
 state.audit=a;
 updateBackground();
 renderMotRule();
 if(a.error)return;
 syncTranscriptHints(completed);
 renderEnrolledProjection(a,state.enrolledCourses.length-eligible.length);
 renderMetrics(a);
 renderGraduationSummary(a);
 $('summaryMismatch').innerHTML=state.reportedTotal!==null&&Math.abs(completed.total-state.reportedTotal)>.01?`<div class="notice error">개인별 성적내역 합계 ${fmt(state.reportedTotal)}학점과 인식된 ${fmt(completed.total)}학점이 다릅니다. 누락된 과목과 학점·성적을 확인해 주세요.</div>`:'';
 $('creditBreakdown').innerHTML=`<div class="area"><div><strong>경영학</strong><div class="muted">필수 ${fmt(a.primaryRequired)} / ${a.required}학점 · 선택 ${fmt(a.primaryElective)} / ${a.primaryGoal-a.required}학점</div></div><div>필수 ${fmt(a.primaryRequiredRemaining)} · 선택 ${fmt(a.primaryElectiveRemaining)}학점 남음</div></div>`+(state.mot&&!a.motUnknown?`<div class="area"><div><strong>기술경영</strong><div class="muted">필수 ${fmt(a.motRequired)} / 21학점 · 선택 ${fmt(a.techElective)} / 18학점</div></div><div>필수 ${fmt(a.motRequiredRemaining)} · 선택 ${fmt(a.motElectiveRemaining)}학점 남음</div></div>`:'');
 renderCourses(completed);
 renderOverlap(completed);
 renderAreas(a);
 renderGpa(completed);
 calculateGpa();
 renderPlan(a);
 window.GradExternal.render();
}
function invalidate(){state.overrides={};refresh();}
function markEnrolledDraft(){
 $('enrolledStatus').textContent=state.enrolledCourses.length?'수정한 내용은 입력하기를 누르면 반영됩니다.':'';
 updateEnrolledSubmit();
}
$('addEnrolledCourse').addEventListener('click',()=>{
 addEnrolledRow().focus();
 markEnrolledDraft();
});
$('enrolledCourseRows').addEventListener('input',markEnrolledDraft);
$('enrolledCourseRows').addEventListener('click',ev=>{
 const remove=ev.target.closest('button[data-remove-enrolled]');
 if(!remove)return;
 remove.closest('.enrolled-course').remove();
 markEnrolledDraft();
 $('addEnrolledCourse').focus();
});
$('enrolledCourseForm').addEventListener('invalid',ev=>{
 if(ev.target.dataset.enrolled==='credits')$('enrolledStatus').textContent='학점은 1~12 사이의 정수로 입력해 주세요.';
},true);
$('enrolledCourseForm').addEventListener('submit',ev=>{
 ev.preventDefault();
 const courses=Array.from($('enrolledCourseRows').children,row=>({
  group:row.querySelector('[data-enrolled="group"]').value,
  name:row.querySelector('[data-enrolled="name"]').value.trim(),
  credits:row.querySelector('[data-enrolled="credits"]').valueAsNumber,
 }));
 const groups=availableEnrolledGroups();
 if(!courses.every(course=>groups.includes(course.group)&&E.validEnrolledCredits(course.credits))){
  $('enrolledStatus').textContent='전공을 다시 선택하고 과목당 정수 학점을 확인해 주세요.';
  return;
 }
 const changed=JSON.stringify(courses)!==JSON.stringify(state.enrolledCourses);
 state.enrolledCourses=courses;
 $('enrolledStatus').textContent=courses.length?'':'수강 중 과목 반영을 지웠습니다.';
 updateEnrolledSubmit();
 if(changed)invalidate();
});
$('courseRows').addEventListener('change',ev=>{let el=ev.target,i=Number(el.dataset.i);if(!Number.isInteger(i)||!state.courses[i])return;let field=el.dataset.field;state.courses[i][field]=field==='include'?el.checked:el.value;if(field==='code'){const row=state.courses[i];row.codeInferred=false;row.overlapApplied=false;const names=E.catalogNames(String(row.code||'').trim().toUpperCase(),window.CourseCatalog||{});if(names.length){const english=/\(영어(?:강의)?\)/i.test(row.name||'');row.name=names[0]+(english&&!/\(영어(?:강의)?\)/i.test(names[0])?'(영어강의)':'');row.nameFromCatalog=true;row.nameCandidates=names;}else{row.nameFromCatalog=false;row.nameCandidates=[];}}if(field==='name')state.courses[i].overlapApplied=false;if(field==='group')state.courses[i].codeGroupInferred=false;if(field==='grade')state.courses[i].rawGrade='';if(field==='credits')state.courses[i].rawCredits='';invalidate();});
$('courseRows').addEventListener('click',ev=>{let i=ev.target.dataset.remove;if(i!==undefined){state.courses.splice(Number(i),1);invalidate();}});
$('addCourse').addEventListener('click',()=>{state.courses.push(E.newCourse());invalidate();});
for(const id of ['year','motRule'])$(id).addEventListener('change',invalidate);
$('track').addEventListener('change',()=>{if($('track').value==='single')$('mot').value='no';invalidate();});
$('mot').addEventListener('change',()=>{if($('mot').value==='yes')$('track').value='multi';invalidate();});
for(const id of ['cap','majorCap','termCount'])$(id).addEventListener('change',()=>renderPlan(state.audit));
for(const id of ['currentGpa','gpaCredit','targetGpa','futureCredits'])$(id).addEventListener('input',calculateGpa);
$('englishClasses').addEventListener('input',()=>{state.englishAuto=false;syncTranscriptHints(state.audit);});$('registered').addEventListener('input',()=>{state.registeredAuto=false;});
$('checks').addEventListener('input',()=>{if(state.audit)renderGraduationSummary(state.audit);});$('checks').addEventListener('change',()=>{if(state.audit)renderGraduationSummary(state.audit);});
$('useGpa').addEventListener('click',()=>{if(state.audit.gpa===null){$('gpaResult').textContent='과목표에서 평점을 계산할 수 없습니다.';return;}$('currentGpa').value=state.audit.gpa.toFixed(2);$('gpaCredit').value=String(state.audit.gpaCredits);calculateGpa();});
$('replan').addEventListener('click',()=>{state.overrides={};renderPlan(state.audit);});
for(const id of ['planGrid','pending'])$(id).addEventListener('change',ev=>{if(ev.target.dataset.task===undefined)return;state.overrides[Number(ev.target.dataset.task)]=ev.target.value;renderPlan(state.audit);});
document.querySelectorAll('[data-tab]').forEach(b=>b.addEventListener('click',()=>{
 state.activeTab=b.dataset.tab;
 document.querySelectorAll('[data-tab]').forEach(x=>x.classList.toggle('active',x===b));
 for(const id of ['home','checks','planning','gpa'])$(id).classList.toggle('hidden',id!==state.activeTab);
 updateBackground();
}));
$('sampleA').addEventListener('click',()=>loadSample('A'));
$('sampleB').addEventListener('click',()=>loadSample('B'));
$('showSampleTranscript').addEventListener('click',openSampleTranscript);
$('closeSampleTranscript').addEventListener('click',()=>{
 toggleSampleTranscript(false);
 $('showSampleTranscript').focus();
});
$('reset').addEventListener('click',()=>{state.courses=[];setEnrolledCourses();state.overrides={};state.regHints=null;state.englishAuto=false;state.registeredAuto=false;state.reportedTotal=null;$('pdf').value='';$('pdfChecks').value='';restoreRequest++;clearDownloadLink();$('restoreData').value='';$('restoreFilename').textContent='선택한 파일 없음';clearRawTranscript();clearSampleTranscript();setImportStatus('현재 화면의 입력을 지웠습니다. 직접 다운로드한 파일은 기기에 남아 있습니다.');$('saveStatus').textContent='';window.GradExternal.setValues();for(const id of ['currentGpa','gpaCredit'])$(id).value='';for(const [id,value] of Object.entries({year:'2024',track:'multi',mot:'yes',motRule:'unknown',cap:'18',majorCap:'12',termCount:'4',targetGpa:'3.8',futureCredits:'30'}))$(id).value=value;invalidate();});
function clearDownloadLink(){
 const link=$('downloadPlan');
 const url=link.getAttribute('href');
 if(url)URL.revokeObjectURL(url);
 link.removeAttribute('href');
 link.classList.add('hidden');
}
$('saveData').addEventListener('click',()=>{
 stateFromControls();
 const payload={version:1,courses:state.courses,enrolledCourses:state.enrolledCourses,year:state.year,single:state.single,mot:state.mot,motRule:state.motRule,overrides:state.overrides,external:window.GradExternal.getValues(),transcriptHints:{registration:state.regHints,englishAuto:state.englishAuto,registeredAuto:state.registeredAuto,reportedTotal:state.reportedTotal},limits:{cap:$('cap').value,majorCap:$('majorCap').value,termCount:$('termCount').value}};
 clearDownloadLink();
 const link=$('downloadPlan');
 link.href=URL.createObjectURL(new Blob([JSON.stringify(payload,null,2)],{type:'application/json'}));
 link.classList.remove('hidden');
 link.click();
 $('saveStatus').textContent='분석 계획 다운로드를 시작했습니다. 성적과 영어점수가 포함되므로 안전하게 보관하세요.';
});
$('restoreData').addEventListener('change',async ev=>{
 const input=ev.currentTarget;
 const file=input.files[0];
 if(!file)return;
 const request=++restoreRequest;
 input.value='';
 $('restoreFilename').textContent=file.name;
 $('saveStatus').textContent='분석 계획을 불러오는 중입니다.';
 try{
  if(file.size>2000000)throw new Error('파일은 2MB 이하여야 합니다.');
  const d=JSON.parse(await file.text());
  if(request!==restoreRequest)return;
  if(d?.version!==1||!Array.isArray(d.courses)||d.courses.length>1000||!Number.isInteger(d.year)||d.year<2018||d.year>2026||!Array.from($('motRule').options).some(option=>option.value===d.motRule)){
   throw new Error('이 앱에서 저장한 분석 계획 파일을 선택해 주세요.');
  }
  const enrolled=d.enrolledCourses===undefined?[]:d.enrolledCourses;
  if(!Array.isArray(enrolled)||!enrolled.every(validSavedEnrolledCourse))throw new Error('수강 중 과목의 저장 형식을 확인해 주세요.');
  const enrolledDrafts=enrolled.map(({group,name,credits})=>({group,name:name.trim(),credits}));
  const enrolledForAudit=enrolledDrafts.filter(course=>E.validEnrolledCredits(course.credits));
  const hasFractionalCredits=enrolledForAudit.length!==enrolledDrafts.length;
  const rows=d.courses.map(r=>{
   if(!r||typeof r!=='object'||!options.includes(r.group))throw new Error('과목 자료 형식이 올바르지 않습니다.');
   const row=E.newCourse(String(r.code||''),String(r.name||''),r.credits??'',String(r.grade||''),String(r.original||''),r.group);
   row.include=r.include!==false;
   row.term=String(r.term||'');
   row.codeInferred=r.codeInferred===true;
   row.overlapApplied=r.overlapApplied===true;
   row.nameFromCatalog=r.nameFromCatalog===true;
   row.nameCandidates=Array.isArray(r.nameCandidates)?r.nameCandidates.map(String).slice(0,20):[];
   row.rawGrade=String(r.rawGrade||'');
   row.rawCredits=String(r.rawCredits||'');
   return row;
  });
  state.courses=rows;
  clearSampleTranscript();
  state.overrides={};
  $('year').value=String(d.year);
  $('track').value=d.single?'single':'multi';
  $('mot').value=d.mot?'yes':'no';
  $('motRule').value=d.motRule;
  stateFromControls();
  setEnrolledCourses(enrolledForAudit,enrolledDrafts);
  if(hasFractionalCredits)$('enrolledStatus').textContent='소수 학점으로 저장된 행을 정수로 수정한 뒤 입력해 주세요.';
  window.GradExternal.setValues(d.external||{});
  state.regHints=d.transcriptHints?.registration||null;
  state.englishAuto=!!d.transcriptHints?.englishAuto;
  state.registeredAuto=!!d.transcriptHints?.registeredAuto;
  state.reportedTotal=typeof d.transcriptHints?.reportedTotal==='number'?d.transcriptHints.reportedTotal:null;
  for(const id of ['cap','majorCap','termCount']){
   if(d.limits?.[id]!==undefined)$(id).value=String(d.limits[id]);
  }
  if(!hasFractionalCredits&&d.overrides&&typeof d.overrides==='object'){
   for(const [index,term] of Object.entries(d.overrides)){
    if(/^\d+$/.test(index)&&(term==='pending'||/^\d+$/.test(String(term))))state.overrides[index]=String(term);
   }
  }
  refresh();
  $('saveStatus').textContent=hasFractionalCredits?'저장한 과목을 불러왔습니다. 소수 학점을 제외하고 학기 배정을 다시 계산했습니다.':'저장한 과목과 학기별 계획을 불러왔습니다.';
 }catch(err){
  if(request===restoreRequest)$('saveStatus').textContent='분석 계획을 불러오지 못했습니다. '+err.message;
 }
});
async function linesFromPage(page){const tc=await page.getTextContent();return E.reconstructPage(tc.items);}
async function extractPDF(file){
 if(!window.pdfjsLib)throw new Error('PDF 분석 도구를 불러오지 못했습니다. 페이지를 다시 열어주세요.');
 const assets=window.PrivatePdfAssets;if(!assets)throw new Error('보호된 PDF 분석 도구를 불러오지 못했습니다.');
 pdfjsLib.GlobalWorkerOptions.workerSrc=assets.workerUrl;
 class CMaps {async fetch({name}){const b=assets.cmaps[name+'.bcmap'];if(!b)throw new Error('PDF 글자표를 찾을 수 없습니다.');return {cMapData:assets.decode(b),compressionType:1};}}
 class Fonts {async fetch({filename}){const b=assets.fonts[filename];if(!b)throw new Error('PDF 글꼴을 찾을 수 없습니다.');return assets.decode(b);}}
 const bytes=await file.arrayBuffer(),task=pdfjsLib.getDocument({data:bytes,isEvalSupported:false,disableFontFace:true,useSystemFonts:true,CMapReaderFactory:CMaps,StandardFontDataFactory:Fonts,useWorkerFetch:false}),doc=await task.promise;
 try{if(doc.numPages>20)throw new Error('20페이지 이하의 파일만 분석할 수 있습니다.');let pages=[];for(let i=1;i<=doc.numPages;i++){setImportStatus(`${i} / ${doc.numPages}페이지 분석 중…`);const page=await doc.getPage(i);pages.push(await linesFromPage(page));page.cleanup();}return pages.join('\n');}finally{await doc.destroy();}
}
async function analyzeFile(fileId){const f=$(fileId).files[0];if(!f){setImportStatus('먼저 PDF 파일을 선택해 주세요.');return;}if(f.size>15000000){setImportStatus('15MB 이하의 PDF를 선택해 주세요.');return;}state.analyzing=true;updateBackground();for(const id of ['analyze','analyzeChecks','reset','sampleA','sampleB','useExisting','restoreData'])$(id).disabled=true;try{const text=await extractPDF(f);if(!text.trim())throw new Error('읽을 수 있는 내용이 없습니다. 마이스누의 ‘나의성적 → 성적출력’에서 PDF로 저장해 다시 시도해 주세요. 이미지로 스캔한 파일은 지원하지 않습니다.');let parsed=E.parseText(text,window.CourseCatalog);$('rawText').textContent=text;$('rawWarnings').textContent=parsed.unresolved.length?'성적·학점 등 확인이 필요한 원문 줄: '+parsed.unresolved.join(', '):'과목과 성적이 분리된 줄은 인식되지 않을 수 있습니다.';$('rawDetails').classList.remove('hidden');const guessedYear=!parsed.year&&parsed.inferredYear>=2018&&parsed.inferredYear<=2026;if(parsed.year>=2018&&parsed.year<=2026)$('year').value=String(parsed.year);else if(guessedYear)$('year').value=String(parsed.inferredYear);if(parsed.rows.length){for(const r of parsed.rows){if($('mot').value==='yes'&&['연전','연합전공'].includes(r.original)&&r.group==='검토 필요')r.group='기술경영';}state.courses=parsed.rows;clearSampleTranscript();state.overrides={};state.reportedTotal=E.reportedTotal(text);populateHints(text,getAudit());setImportStatus(`${parsed.rows.length}개 과목을 읽었습니다. ${guessedYear?`학번이 없어 최초 수강연도 ${parsed.inferredYear}년을 임시로 선택했습니다. 입학연도를 확인해 주세요. `:''}학점·성적·인정 구분을 원본과 비교해 주세요.`);invalidate();}else setImportStatus('개인별 성적내역 과목을 찾지 못했습니다. 마이스누 나의성적에서 성적출력으로 PDF를 저장해 주세요. 기존 과목은 유지됩니다.');}catch(err){setImportStatus('분석 실패: '+(err.message||'PDF를 읽지 못했습니다.'));}finally{state.analyzing=false;updateBackground();for(const id of ['analyze','analyzeChecks','reset','sampleA','sampleB','useExisting','restoreData'])$(id).disabled=false;}}
$('analyze').addEventListener('click',()=>analyzeFile('pdf'));
$('analyzeChecks').addEventListener('click',()=>analyzeFile('pdfChecks'));
$('useExisting').addEventListener('click',()=>{if(!state.courses.length){setImportStatus('먼저 개인별 성적내역을 불러와 분석해 주세요.');return;}const a=getAudit();const h=state.regHints;if(h&&h.registered!==null){$('registered').value=String(h.registered);state.registeredAuto=true;}state.englishAuto=true;syncTranscriptHints(a);window.GradExternal.render();renderGraduationSummary(state.audit);setImportStatus('현재 분석한 과목을 추가 졸업요건에 반영했습니다. 입력값을 확인하고 필요하면 수정해 주세요.');});

refresh();
})();
