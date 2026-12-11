(function(root){
'use strict';
const PASS = new Set(['A+','A0','A-','B+','B0','B-','C+','C0','C-','D+','D0','D-','S','P']);
const FAILED = new Set(['F','U','W']);
const GRADES = {'A+':4.3,'A0':4.0,'A-':3.7,'B+':3.3,'B0':3.0,'B-':2.7,'C+':2.3,'C0':2.0,'C-':1.7,'D+':1.3,'D0':1,'D-':0.7,'F':0};
const CBA = [
  ['경영학과 나의 미래',1,['M2171.002000']],
  ['경영을 위한 경제학',3,['M2171.001900']],
  ['회계 영역',3,['251.205','251.306']],
  ['운영 영역',3,['M1338.003000','251.207A']],
  ['조직 영역',3,['251.209','251.303','M1338.004000']],
  ['경영정보론',3,['251.326']],['재무관리',3,['251.301']],
  ['마케팅관리',3,['251.321']],['경영전략',3,['251.424']],
  ['졸업 세미나',2,['M1338.002600']]
];
const MOT25 = [
 ['경제경영원론',1,'200.105 200.106 212.201 212.202 251.332 M2171.001900 400.015'],
 ['재무/회계',1,'251.204A 251.205 251.301 251.323 406.314 406.433'],
 ['제품·서비스전략',1,'251.321 251.327 251.411A 406.304 406.326 M1505.001500'],
 ['조직과 리더십',1,'212.317 212.472 M1338.004000 M1338.004100 251.303 251.424 406.211'],
 ['의사결정방법론',1,'212.301 251.207A 326.311 406.311 406.315 406.317 406.426B 406.429 406.432'],
 ['기술경영',2,'4251.002A M1338.003000 251.744 400.310 406.310 406.319 406.322 406.324A M1522.002700 463.509 M1338.000400 M1540.000100']
];
const MOT26 = [
 ['경제경영원론',1,'200.105 200.106 212.201 212.202 251.332 M2171.001900'],
 ['재무/회계',1,'251.204A 251.205 251.301 251.323 406.314 406.433 251.306 251.422'],
 ['제품서비스개발',1,'251.321 251.327 251.411A 406.304 406.326 M1505.001500 406.322 400.015 406.310 M1338.003000'],
 MOT25[3],
 ['의사결정방법론',1,'212.301 251.207A 326.311 406.311 406.315 406.317 406.426B 406.429 406.432 M2177.005800'],
 ['기술경영',2,'4251.002A 400.310 406.319 406.324A M1522.002700 463.509 M1338.000400 M1540.000100 M1540.000200 M1540.000300 M1540.000400 M1540.000500']
];
const MOT18 = [
 ['경제경영원론',1,'200.105 200.106 212.201 212.202 251.101 251.103 400.015'],
 MOT25[1],
 ['제품·서비스전략',1,'251.321 251.327 406.304 406.320 406.326 406.430'],
 ['조직과 리더십',1,'212.317 212.472 251.209 251.215 251.303 251.424 406.211 M2177.000700'],
 ['의사결정방법론',1,'212.301 251.207A 326.311 406.311 406.315 406.317 406.429 406.432'],
 ['기술경영',2,'4251.002A 251.320 251.744 400.310 406.310 406.319 406.322 406.324A 4190.315 463.509 M1338.000400 M1338.000200']
];
const MOT21 = [MOT18[0],MOT18[1],['제품·서비스전략',1,'251.321 251.327 406.304 406.320 406.326 M1505.001500'],['조직과 리더십',1,'212.317 212.472 251.209 251.215 251.303 251.424 406.211 M2177.000500'],MOT18[4],['기술경영',2,'4251.002A 251.320 251.744 400.310 406.310 406.319 406.322 406.324A M1522.002700 463.509 M1338.000400 M1540.000100']];
const MOT22 = [MOT18[0],MOT18[1],['제품·서비스전략',1,'251.321 251.327 251.411A 406.304 406.320 406.326 M1505.001500'],MOT21[3],MOT25[4],MOT25[5]];
const MOT23 = [['경제경영원론',1,'200.105 200.106 212.201 212.202 251.101 M2171.001900 400.015'],MOT18[1],MOT25[2],['조직과 리더십',1,'212.317 212.472 251.209 251.215 251.303 251.424 406.211'],MOT25[4],MOT25[5]];
const MOT24 = [MOT23[0],MOT18[1],MOT25[2],['조직과 리더십',1,'212.317 212.472 251.209 M1338.004100 251.303 251.424 406.211'],MOT25[4],MOT25[5]];
function normalizedName(s){return String(s||'').replace(/[\s「」『』]/g,'').replace(/\(영어(?:강의)?\)?$/i,'').replace(/[·\-()\[\]「」『』ㆍ]/g,'').toLowerCase();}
function exactCodes(name,catalog){const n=normalizedName(name),codes=new Set();for(const [label,arr] of Object.entries(catalog||{}))if(normalizedName(label)===n)for(const c of arr)codes.add(c);return [...codes];}
function candidateCourses(name,catalog){
 const n=normalizedName(name);if(n.length<2)return [];let matches=[];
 function distance(a,b,limit){if(Math.abs(a.length-b.length)>limit)return limit+1;let prev=Array.from({length:b.length+1},(_,i)=>i);for(let i=1;i<=a.length;i++){let row=[i],min=i;for(let j=1;j<=b.length;j++){row[j]=Math.min(row[j-1]+1,prev[j]+1,prev[j-1]+(a[i-1]===b[j-1]?0:1));min=Math.min(min,row[j]);}if(min>limit)return limit+1;prev=row;}return prev[b.length];}
 for(const [label,codes] of Object.entries(catalog||{})){const full=normalizedName(label);let score=full===n?0:(n.length>=5&&full.startsWith(n)?1:null);if(score===null&&n.length>=4&&full.length>=4){const limit=n.length>=8?2:1;let d=distance(n,full,limit);if(d<=limit)score=d+1;}if(score!==null)for(const code of codes)matches.push({name:label,code,exact:full===n,score});}
 matches.sort((a,b)=>a.score-b.score||a.name.localeCompare(b.name,'ko')||a.code.localeCompare(b.code));return matches.slice(0,20);
}
function cbaRules(y){
 if(y<2018||y>2026)return null;
 const rules=CBA.map(x=>({name:x[0],credits:x[1],codes:[...x[2]]}));
 if(y<2024)rules.splice(1,0,{name:'경영철학과 윤리',credits:3,codes:['M2171.002100']});
 if(y<=2020)rules.find(x=>x.name==='운영 영역').codes.push('251.320');
 if(y<=2022)rules.find(x=>x.name==='조직 영역').codes=['251.209','M1338.004000','251.303'];
 return rules;
}
function motRules(v){const selected={'2018':MOT18,'2021':MOT21,'2022':MOT22,'2023':MOT23,'2024':MOT24,'2025':MOT25,'2026후':MOT26}[v];if(!selected)return [];return selected.map(([name,count,codes])=>({name,count,codes:codes.split(' ')}));}
function newCourse(code='',name='',credits='',grade='',original='',group='검토 필요'){return {id:Math.random().toString(36).slice(2),code,name,credits,grade,original,group,include:true};}
function reconstructPage(items){
 const groups=[];
 for(const item of items){if(!item.str||!item.str.trim())continue;const x=item.transform[4],y=item.transform[5];let row=groups.find(g=>Math.abs(g.y-y)<3);if(!row){row={y,items:[]};groups.push(row);}row.items.push({x,text:item.str});}
 return groups.sort((a,b)=>b.y-a.y).map(row=>row.items.sort((a,b)=>a.x-b.x).map(item=>item.text).join(' ').replace(/\s+/g,' ').trim()).join('\n');
}
function catalogNames(code,catalog){let names=[];for(const [name,codes] of Object.entries(catalog||{}))if(codes.includes(code))names.push(name);return names;}
function parseText(text,catalog={}){
 const rows=[],unresolved=[];
 const codeRe=/(?<![A-Za-z0-9])(?:[A-Z]\d{2,5}\.\d{3,6}[A-Z]?|\d{3,4}\.\d{3,4}[A-Z]?|Q\d{9,12})(?![A-Za-z0-9])/gi;
 const gradeRe=/(?:^|\s)([ABCD](?:[+0-])?|F|S|P|U|W)(?=\s|$)/gi;
 const lines=String(text||'').split(/\r?\n/);
 for(let n=0;n<lines.length;n++){
  const line=lines[n].replace(/\s+/g,' ').trim();
  const semester=line.match(/^(20\d{2})\s*(?:학년도\s*제?\s*)?([12SW]|여름|동계|겨울|하계)\s*학기/i);
  if(!semester)continue;
  const codes=[...line.matchAll(codeRe)];if(codes.length!==1){if(codes.length)unresolved.push(n+1);continue;}
  const code=codes[0],codeValue=code[0].toUpperCase(),rest=line.slice(code.index+code[0].length).trim(),grades=[...rest.matchAll(gradeRe)];
  if(grades.length!==1){unresolved.push(n+1);continue;}
  let grade=grades[0][1].toUpperCase();if(['A','B','C','D'].includes(grade))grade+='0';
  const before=rest.slice(0,grades[0].index).trim(),after=rest.slice(grades[0].index+grades[0][0].length).trim();
  const cr=before.match(/(?:^|\s)(\d{1,2}(?:\.0)?)\s*$/),cat=after.match(/주전공|본전공|복수전공|부전공|연합전공|연계전공|전공필수|전공선택|전필|전선|연전|복필|복선|복전|부전|일반선택|일선|교양/);
  const listedName=after.match(/(?:학기성적|국제교류|국내교류|학점인정)\s+(.+?)(?:\s+(?:University|College|Institute)\s+.*)?$/i);
  if(!cr||!cat||!listedName){unresolved.push(n+1);continue;}
  const original=cat[0],rawName=listedName[1].trim(),names=catalogNames(codeValue,catalog),same=names.find(x=>normalizedName(x)===normalizedName(rawName)),name=names.length?(same||names[0]):rawName;
  const group=original==='교양'?'교양':['주전공','본전공','전필','전선','전공필수','전공선택'].includes(original)?'경영학':['일선','일반선택'].includes(original)?'일반선택':'검토 필요';
  const row=newCourse(codeValue,name,Number(cr[1]),grade,original,group);row.term=semester[1]+'-'+({'여름':'S','하계':'S','겨울':'W','동계':'W'}[semester[2]]||semester[2].toUpperCase());if(names.length){row.nameFromCatalog=true;row.nameCandidates=names;}
  rows.push(row);
 }
 const year=String(text||'').match(/(?:학번|입학년도|입학연도|입학\s*연도)\s*[:：]?\s*((?:19|20)\d{2})/);
 const termYears=rows.map(r=>Number(r.term.slice(0,4)));return {rows,year:year?Number(year[1]):null,inferredYear:termYears.length?Math.min(...termYears):null,unresolved};
}
function norm(r){let grade=String(r.grade||'').trim().toUpperCase();if(['A','B','C','D'].includes(grade))grade+='0';return {...r,code:String(r.code||'').trim().toUpperCase(),grade,credits:Number(r.credits)};}
function validEnrolledCredits(credits){return Number.isInteger(credits)&&credits>=1&&credits<=12;}
function audit(rows,year,single,mot,motVersion,catalog={},enrolledCourses=[]){
 const cba=cbaRules(year); if(!cba)return {error:'2018~2026학번 경영대학 기준만 지원합니다.'};
 let eligible=[], valid=[], unresolved=[], dup={};
 for(const raw of rows){const r=norm(raw);if(!r.include)continue;const identity=r.code||normalizedName(r.name);if(!identity||!Number.isFinite(r.credits)||r.credits<=0||r.credits>12||(!PASS.has(r.grade)&&!FAILED.has(r.grade))){unresolved.push(r);continue;}r.identity=identity;dup[identity]=(dup[identity]||0)+1;eligible.push(r);}
 const duplicateCodes=Object.keys(dup).filter(k=>dup[k]>1); eligible=eligible.filter(r=>{if(dup[r.identity]>1){unresolved.push(r);return false;}return true;});valid=eligible.filter(r=>PASS.has(r.grade));
 const names=new Map();
 function knownCodes(name){
  if(!name)return [];
  if(!names.has(name))names.set(name,exactCodes(name,catalog));
  return names.get(name);
 }
 const countedNames=new Set(valid.map(r=>normalizedName(r.name)).filter(Boolean));
 const countedCodes=new Set(valid.map(r=>r.code).filter(Boolean));
 const enrolled=[],excludedEnrolled=[];
 for(const row of enrolledCourses){
  const name=String(row.name||'').trim(), credits=Number(row.credits), key=normalizedName(name);
  if(!validEnrolledCredits(credits))continue;
  const codes=knownCodes(name),code=codes.length===1?codes[0]:'';
  if((key&&countedNames.has(key))||(code&&countedCodes.has(code))){excludedEnrolled.push(name);continue;}
  if(key)countedNames.add(key);
  if(code)countedCodes.add(code);
  enrolled.push({name,credits,code,group:row.group,current:true,codeInferred:!!code});
 }
 const allCredits=[...valid,...enrolled];
 const earnedTotal=valid.reduce((sum,row)=>sum+row.credits,0);
 const enrolledCredits=enrolled.reduce((sum,row)=>sum+row.credits,0);
 const total=earnedTotal+enrolledCredits, liberal=allCredits.filter(r=>r.group==='교양').reduce((a,r)=>a+r.credits,0), primary=allCredits.filter(r=>r.group==='경영학'||r.group==='양쪽 인정').reduce((a,r)=>a+r.credits,0), tech=allCredits.filter(r=>r.group==='기술경영'||r.group==='양쪽 인정').reduce((a,r)=>a+r.credits,0);
 const pCourses=allCredits.filter(r=>r.group==='경영학'||r.group==='양쪽 인정'); const mCourses=allCredits.filter(r=>r.group==='기술경영'||r.group==='양쪽 인정');
 function match(r,codes){if(codes.includes(r.code))return {...r,matchKind:r.codeInferred?'inferred_code':'code'};const alternatives=knownCodes(r.name).filter(c=>codes.includes(c));return alternatives.length?{...r,matchKind:'same_name',requiredCodes:alternatives}:null;}
 let areas=cba.map(g=>{let matches=pCourses.map(r=>match(r,g.codes)).filter(Boolean);if(g.name==='경영을 위한 경제학'&&allCredits.some(r=>r.code==='200.105')&&allCredits.some(r=>r.code==='200.106')){matches=[{code:'200.105 + 200.106',credits:0,current:!valid.some(r=>r.code==='200.105')||!valid.some(r=>r.code==='200.106')}];}return {...g,matches,missing:matches.length===0};});
 const required=year>=2024?27:30; const primaryGoal=single?60:39; const rules=motRules(motVersion);
 // A course fills at most one required area; use an augmenting-path matching
 // so shared course lists cannot make one course satisfy several requirements.
 const slots=[];if(mot)rules.forEach((g,area)=>{for(let i=0;i<g.count;i++)slots.push({area,edges:mCourses.map((r,index)=>({index,match:match(r,g.codes)})).filter(x=>x.match).sort((a,b)=>(a.match.matchKind==='code'?0:1)-(b.match.matchKind==='code'?0:1))});});
 const occupied=new Map(),slotMatch=new Map();function assign(si,seen){for(const edge of slots[si].edges){if(seen.has(edge.index))continue;seen.add(edge.index);const previous=occupied.get(edge.index);if(previous===undefined||assign(previous,seen)){occupied.set(edge.index,si);slotMatch.set(si,edge.match);return true;}}return false;}
 slots.forEach((_,i)=>assign(i,new Set()));
 const motAreas=mot?rules.map((g,area)=>{const matches=slots.flatMap((s,i)=>s.area===area&&slotMatch.has(i)?[slotMatch.get(i)]:[]);return {...g,matches,missing:Math.max(0,g.count-matches.length)};}):[];
 const primaryRequired=areas.reduce((sum,area)=>sum+(area.matches.length?Math.min(area.credits,Math.max(...area.matches.map(m=>m.credits))):0),0);
 const motRequired=motAreas.reduce((sum,area)=>sum+area.matches.slice().sort((a,b)=>b.credits-a.credits).slice(0,area.count).reduce((x,r)=>x+Math.min(3,r.credits),0),0);
 const primaryElective=Math.max(0,primary-primaryRequired), techElective=Math.max(0,tech-motRequired);
 const restrictions=[['200.105','200.106','M2171.001900'],['M1338.003000','406.310'],['251.207A','406.315']].filter(g=>g.every(c=>mCourses.some(r=>r.code===c)));
 const graded=eligible.filter(r=>Object.prototype.hasOwnProperty.call(GRADES,r.grade));const gpaCredits=graded.reduce((s,r)=>s+r.credits,0); const gpa=gpaCredits?graded.reduce((s,r)=>s+r.credits*GRADES[r.grade],0)/gpaCredits:null;
 const sameNameMatches=[...areas,...motAreas].flatMap(area=>area.matches.filter(r=>r.matchKind==='same_name').map(r=>({...r,area:area.name})));
 const overlapCount=valid.filter(r=>r.group==='양쪽 인정').length;
 return {total,earnedTotal,enrolledCredits,enrolled,excludedEnrolled,liberal,primary,tech,primaryRequired,primaryElective,motRequired,techElective,primaryRequiredRemaining:Math.max(0,required-primaryRequired),primaryElectiveRemaining:Math.max(0,primaryGoal-required-primaryElective),motRequiredRemaining:mot?Math.max(0,21-motRequired):0,motElectiveRemaining:mot?Math.max(0,18-techElective):0,totalRemaining:Math.max(0,130-total),liberalRemaining:Math.max(0,36-liberal),primaryRemaining:Math.max(0,primaryGoal-primary),techRemaining:mot?Math.max(0,39-tech):0,primaryGoal,required,areas,motAreas,unresolved,duplicateCodes,restrictions,gpa,gpaCredits,valid,sameNameMatches,overlapCount};
}
// Find already-passed courses that can also fill a required area in the other major.
function reportedTotal(text){const s=String(text||''),matches=[...s.matchAll(/학\s*점\s*(?:합\s*계|총\s*계|[0-9A-Za-z가-힣\s]{0,8})\s*[:：]\s*(\d{2,3}(?:\.\d{1,2})?)/g)].map(m=>Number(m[1])).filter(n=>n>30&&n<=300);const cumulative=[...s.matchAll(/이수학점\s+(\d{2,3}(?:\.\d+)?)\b[^\n]*\n\s*총계/g)].map(m=>Number(m[1])).filter(n=>n>30&&n<=300);return matches.length===1?matches[0]:cumulative.length===1?cumulative[0]:null;}
function transcriptHints(text,valid,motEnabled=true){
 const registered=String(text||'').match(/등록\s*(?:한\s*)?(?:정규\s*)?(?:학기\s*수|횟수|회수)\s*[:：]?\s*(\d{1,2})\s*(?:회|학기)?/);
 const terms=new Set();for(const m of String(text||'').matchAll(/(20\d{2})\s*학년도\s*제?\s*([12])\s*학기/g))terms.add(m[1]+'-'+m[2]);
 for(const r of valid||[])if(/^20\d{2}-[12]$/.test(r.term||''))terms.add(r.term);
 const explicit=registered&&Number(registered[1])<=30?Number(registered[1]):null;
 const english=(valid||[]).filter(r=>/\(영어(?:강의)?\)/i.test(String(r.name||'').replace(/\s/g,''))&&(['경영학','양쪽 인정'].includes(r.group)||(motEnabled&&r.group==='기술경영')));
 return {registered:explicit!==null?explicit:terms.size||null,registrationSource:explicit!==null?'explicit':terms.size?'terms':'unknown',terms:[...terms].sort(),english:english.length,englishNames:english.map(r=>r.name)};
}
function overlapCandidates(a,catalog={}){
 if(!a||a.error||!a.motAreas||!a.motAreas.length)return [];
 return a.valid.flatMap(r=>{
  const areas=r.group==='경영학'?a.motAreas:r.group==='기술경영'?a.areas:[];
  if(!areas.length)return [];
  const exact=exactCodes(r.name,catalog);
  const targets=areas.filter(g=>g.codes.includes(r.code)||exact.some(c=>g.codes.includes(c)));
  return targets.length?[{id:r.id,name:r.name,code:r.code,group:r.group,credits:r.credits,areas:targets.map(g=>g.name),fillsMissing:targets.some(g=>g.missing),matchKind:targets.some(g=>g.codes.includes(r.code))?'code':'same_name'}]:[];
 });
}
function semesters(today,n){let d=new Date(today),y=d.getFullYear(),m=d.getMonth()+1,s=(m>=3&&m<=8)?1:2;if(m<3)y--;let a=[];for(let i=0;i<n;i++){if(s===1)s=2;else{y++;s=1;}a.push(`${y}년 ${s}학기`);}return a;}
function plan(audit,terms,cap,majorCap){
 if(audit.error)return {terms:[],pending:[]};
 let tasks=[],prim=0,tech=0,lib=0;
 for(const area of audit.areas.filter(x=>x.missing)){tasks.push({name:area.name+' (택1)',credits:area.credits,group:'경영학',options:area.codes.join(' / '),type:'필수영역'});prim+=area.credits;}
 for(const area of audit.motAreas)for(let i=0;i<area.missing;i++){tasks.push({name:'기술경영 · '+area.name+' (택1)',credits:3,group:'기술경영',options:area.codes.join(' / '),type:'필수영역'});tech+=3;}
 function fill(name,group,need){while(need>0){const cr=Math.min(3,need);tasks.push({name,credits:cr,group,options:'',type:'학점 채우기'});need-=cr;}}
 const addPrimaryRequired=Math.max(0,audit.primaryRequiredRemaining-prim);fill('경영학 전공필수 추가 확인','경영학',addPrimaryRequired);prim+=addPrimaryRequired;
 const addMotRequired=Math.max(0,audit.motRequiredRemaining-tech);fill('기술경영 전공필수 추가 확인','기술경영',addMotRequired);tech+=addMotRequired;
 fill('경영학 전공 선택 또는 추가', '경영학',Math.max(0,audit.primaryRemaining-prim,audit.primaryElectiveRemaining));
 fill('기술경영 전공 선택 또는 추가', '기술경영',Math.max(0,audit.techRemaining-tech,audit.motElectiveRemaining));
 fill('교양 영역 확인', '교양',audit.liberalRemaining);lib=audit.liberalRemaining;
 const anticipated=tasks.reduce((s,t)=>s+t.credits,0);fill('졸업 총학점 보충', '일반선택',Math.max(0,audit.totalRemaining-anticipated));
 let result=terms.map(term=>({term,credits:0,major:0,tasks:[]})),pending=[];
 for(const task of tasks){const isMajor=['경영학','기술경영'].includes(task.group);let slot=result.find(t=>t.credits+task.credits<=cap&&t.major+(isMajor?task.credits:0)<=majorCap);if(!slot)pending.push(task);else{slot.tasks.push(task);slot.credits+=task.credits;if(isMajor)slot.major+=task.credits;}}
 return {terms:result,pending,generated:tasks};
}
function graduationSummary(a,options={}){
 if(!a||a.error||!options.hasCourses)return {status:'unknown',term:null,reason:'개인별 성적내역을 분석해 주세요.',shortfalls:[],unknown:[]};
 const unknown=[],shortfalls=[];
 const credits=new Intl.NumberFormat('ko-KR',{maximumFractionDigits:2});
 const shortage=amount=>`${credits.format(amount)}학점 부족`;
 function addMajor(name,total,required,elective,areas){
  const parts=[];
  if(required>0)parts.push(`필수 ${shortage(required)}`);
  if(elective>0)parts.push(`선택 ${shortage(elective)}`);
  if(total>0)shortfalls.push(`${name} 전공 ${shortage(total)}${parts.length?` (${parts.join(', ')})`:''}`);
  else if(parts.length)shortfalls.push(`${name} 전공 ${parts.join(', ')}`);
  const missing=areas.filter(area=>area.missing).map(area=>area.count?`${area.name} ${area.missing}과목` : area.name);
  if(missing.length)shortfalls.push(`${name} 전공필수 미이수 · ${missing.join(', ')}`);
 }
 if(a.totalRemaining>0)shortfalls.push(`졸업 총학점 ${shortage(a.totalRemaining)}`);
 addMajor('경영학',a.primaryRemaining,a.primaryRequiredRemaining,a.primaryElectiveRemaining,a.areas);
 if(options.mot){
  if(a.motUnknown)unknown.push('기술경영 적용 기준');
  else addMajor('기술경영',a.techRemaining,a.motRequiredRemaining,a.motElectiveRemaining,a.motAreas);
 }
 if(a.liberalRemaining>0)shortfalls.push(`교양 ${shortage(a.liberalRemaining)}`);
 if(a.unresolved.length||a.duplicateCodes.length||a.valid.some(r=>r.group==='검토 필요'))unknown.push('과목 및 이수구분');
 const hasTranscriptMismatch=options.reportedTotal!=null&&Math.abs((a.earnedTotal??a.total)-options.reportedTotal)>.01;
 if(hasTranscriptMismatch)unknown.push('성적내역 합계');
 if(a.enrolled?.some(r=>r.group==='벤처경영학'))unknown.push('벤처경영학 졸업요건');
 if(a.restrictions.length||a.overlapCount>3)unknown.push('전공 인정 제한');
 if(a.sameNameMatches.length)unknown.push('같은 이름 과목 별도 인정');
 if(a.overlapCount&&a.valid.some(r=>r.group==='양쪽 인정'&&!r.overlapApplied))unknown.push('중복인정 신청');
 const ext=options.external||{};
 if(ext.fail)shortfalls.push(...(ext.shortfalls?.length?ext.shortfalls:['추가 졸업요건 충족 필요']));
 if(ext.unknown)unknown.push('추가 졸업요건');
 let term=null,plannedCredits=null;
 if(!a.motUnknown&&!a.unresolved.length&&!a.duplicateCodes.length&&!hasTranscriptMismatch){
  const terms=semesters(options.today,40),p=plan(a,terms,21,21);plannedCredits=p.generated.reduce((n,t)=>n+t.credits,0);
  if(!p.pending.length){const last=p.terms.reduce((n,t,i)=>t.tasks.length?i:n,-1);if(last>=0)term=terms[last];else{let d=new Date(options.today),y=d.getFullYear(),m=d.getMonth()+1,s=m>=3&&m<=8?1:2;if(m<3)y--;term=`${y}년 ${s}학기`;}}
 }
 const failed=shortfalls.length>0;
 return {status:failed?'fail':unknown.length?'unknown':'pass',term,plannedCredits,reason:failed?'아직 충족하지 않은 요건이 있습니다.':unknown.length?'확인 필요: '+unknown.join(' · '):'입력된 요건을 충족했습니다.',shortfalls,unknown};
}
root.GradEngine={PASS,GRADES,cbaRules,motRules,newCourse,parseText,reconstructPage,audit,validEnrolledCredits,semesters,plan,candidateCourses,overlapCandidates,transcriptHints,catalogNames,reportedTotal,graduationSummary};
if(typeof module!=='undefined'&&module.exports)module.exports=root.GradEngine;
})(typeof window!=='undefined'?window:globalThis);
