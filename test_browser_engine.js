'use strict';
const assert=require('node:assert/strict');
const E=require('./static/engine.js');
const X=require('./static/external.js');
const text='2022 1학기 035.001 000 3 A+ 교양 N 학기성적 예시 강좌\n2024 2학기 Q00002012900 000 3 P 연합전공 전선 N 국제교류 해외 교류 과목 University of Somewhere\n2023 여름학기 251.205 000 3 B+ 주전공 전필 N 학기성적 회계원리\n이수학점 144 평점계 532.3\n총계 평점평균(4.5) 4.29';
const parsed=E.parseText(text,{'예시 강좌':['035.001'],'회계원리':['251.205']});
assert.equal(parsed.rows.length,3);assert.equal(parsed.year,null);assert.equal(parsed.inferredYear,2022);
assert.equal(parsed.rows[1].code,'Q00002012900');assert.equal(parsed.rows[1].name,'해외 교류 과목');assert.equal(parsed.rows[1].original,'연합전공');assert.equal(parsed.rows[1].group,'검토 필요');assert.equal(parsed.rows[2].term,'2023-S');assert.equal(E.reportedTotal(text),144);
assert.equal(E.parseText('전필 회계원리 3 A+\n교양 035.001 테스트 3 B+').rows.length,0,'old certificate format must not be processed');
const rows=[E.newCourse('251.205','회계원리',3,'A0','주전공','경영학'),E.newCourse('4251.002A','지식경영전략',3,'B+','연합전공','기술경영'),E.newCourse('000.001','교양',3,'S','교양','교양'),E.newCourse('251.301','재무관리',3,'F','주전공','경영학')];
const a=E.audit(rows,2022,false,true,'2025');assert.equal(a.total,9);assert.equal(a.primary,3);assert.equal(a.tech,3);assert.equal(a.liberal,3);assert.equal(a.gpaCredits,9);
const duplicate=E.audit([...rows,E.newCourse('251.205','회계원리',3,'A0','주전공','경영학')],2022,false,true,'2025');assert.ok(duplicate.duplicateCodes.includes('251.205'));assert.equal(duplicate.total,6);
assert.equal(E.audit([E.newCourse('M2649.001200','경제원론 2',3,'A0','연합전공','기술경영')],2022,false,true,'2025',{'경제원론 2':['200.106','M2649.001200']}).sameNameMatches.length,1);
assert.deepEqual(E.semesters('2026-08-31T12:00:00',2),['2026년 2학기','2027년 1학기']);const plan=E.plan(a,['1','2'],18,12);plan.terms.forEach(t=>{assert.ok(t.credits<=18);assert.ok(t.major<=12)});
assert.equal(X.examResult('general','toeic','900','2027-03-02','2027','1').state,'pass');
console.log('personal record parsing, old format rejection, credit audit, GPA, overlap and planning: passed');
const complete={total:130,totalRemaining:0,liberalRemaining:0,primaryRemaining:0,primaryRequiredRemaining:0,primaryElectiveRemaining:0,techRemaining:0,motRequiredRemaining:0,motElectiveRemaining:0,areas:[],motAreas:[],unresolved:[],duplicateCodes:[],valid:[],restrictions:[],overlapCount:0,sameNameMatches:[]};
const info={today:'2026-12-01T12:00:00',hasCourses:true,mot:true,reportedTotal:null,external:{fail:false,unknown:false}};
let summary=E.graduationSummary(complete,info);assert.equal(summary.status,'pass');assert.equal(summary.term,'2026년 2학기');
summary=E.graduationSummary({...complete,totalRemaining:42},{...info,external:{fail:false,unknown:true}});assert.equal(summary.status,'fail');assert.equal(summary.term,'2027년 2학기');assert.equal(summary.plannedCredits,42);
assert.deepEqual(summary.shortfalls,['졸업 총학점 42학점 부족']);
summary=E.graduationSummary(a,{...info,external:{fail:true,shortfalls:['전공 영어강좌 2과목 부족'],unknown:false}});
assert.ok(summary.shortfalls.some(item=>item.startsWith('경영학 전공 36학점 부족')));
assert.ok(summary.shortfalls.some(item=>item.startsWith('기술경영 전공 36학점 부족')));
assert.ok(summary.shortfalls.some(item=>item.startsWith('경영학 전공필수 미이수')&&item.includes('재무관리')));
assert.ok(summary.shortfalls.includes('교양 33학점 부족'));
assert.ok(summary.shortfalls.includes('전공 영어강좌 2과목 부족'));
summary=E.graduationSummary(complete,{...info,external:{fail:false,unknown:true}});assert.equal(summary.status,'unknown');
assert.deepEqual(summary.shortfalls,[]);
summary=E.graduationSummary({...complete,motUnknown:true},info);assert.equal(summary.status,'unknown');assert.equal(summary.term,null);
summary=E.graduationSummary({...complete,total:128},{...info,reportedTotal:130});assert.equal(summary.status,'unknown');assert.equal(summary.term,null);
summary=E.graduationSummary(complete,{...info,hasCourses:false});assert.equal(summary.status,'unknown');assert.equal(summary.term,null);
console.log('graduation summary uses 21-credit terms and distinguishes unconfirmed requirements: passed');

const enrolled=[
 {name:'재무관리',group:'경영학',credits:3},
 {name:'회계원리',group:'경영학',credits:3},
 {name:'',group:'기술경영',credits:2},
 {name:'',group:'교양',credits:2},
 {name:'',group:'일반선택',credits:1},
 {name:'창업 실습',group:'벤처경영학',credits:3},
 {name:'재무관리',group:'경영학',credits:3},
 {name:'소수 학점 예시',group:'교양',credits:2.5},
];
const projected=E.audit(rows,2022,false,true,'2025',{'재무관리':['251.301'],'회계원리':['251.205']},enrolled);
assert.equal(projected.earnedTotal,9);
assert.equal(projected.enrolledCredits,11);
assert.equal(projected.total,20);
assert.equal(projected.primary,6);
assert.equal(projected.tech,5);
assert.equal(projected.liberal,5);
assert.equal(projected.gpa,a.gpa);
assert.equal(projected.valid.length,a.valid.length);
assert.deepEqual(projected.excludedEnrolled,['회계원리','재무관리']);
assert.equal(projected.areas.find(area=>area.name==='재무관리').matches[0].current,true);
assert.ok(!E.plan(projected,['다음 학기'],18,12).generated.some(task=>task.name.startsWith('재무관리')));
summary=E.graduationSummary(projected,{...info,reportedTotal:9});
assert.ok(summary.unknown.includes('벤처경영학 졸업요건'));
assert.ok(!summary.unknown.includes('성적내역 합계'));
assert.ok(summary.shortfalls.includes('졸업 총학점 110학점 부족'));
console.log('current courses update projected credits and requirements without counting duplicates or changing earned grades: passed');
