'use strict';
const assert=require('node:assert/strict');
const E=require('./static/engine.js');
function row(code,credits,grade,group){return E.newCourse(code,code,credits,grade,'',group);}
const rows=[row('251.205',3,'A0','경영학'),row('4251.002A',3,'B+','기술경영'),row('000.001',3,'S','교양'),row('251.301',3,'F','경영학'),row('251.321',3,'A0','양쪽 인정')];
const a=E.audit(rows,2024,false,true,'2025');
assert.equal(a.total,12);assert.equal(a.primary,6);assert.equal(a.tech,6);assert.equal(a.liberal,3);
assert.equal(a.primaryRequired,6);assert.equal(a.totalRemaining,118);assert.equal(a.primaryRemaining,33);assert.equal(a.techRemaining,33);
assert.equal(a.gpaCredits,12);assert.ok(Math.abs(a.gpa-2.825)<1e-8);
const double=E.audit([...rows,row('251.205',3,'A0','경영학')],2024,false,true,'2025');assert.ok(double.duplicateCodes.includes('251.205'));assert.equal(double.total,9);
const justOne=E.audit([row('000.100',3,'A0','일반선택')],2024,true,false,'unknown');assert.equal(justOne.total,3);assert.equal(justOne.primary,0);assert.equal(justOne.primaryRemaining,60);
const terms=E.semesters('2026-08-31T12:00:00',2);assert.deepEqual(terms,['2026년 2학기','2027년 1학기']);
const result=E.plan(a,['one','two'],18,12);assert.ok(result.pending.length>0);result.terms.forEach(t=>{assert.ok(t.credits<=18);assert.ok(t.major<=12)});
const parsed=E.parseText('학번: 2024-12345\n전필 M2171.002000 경영학과 나의 미래 1 A0\n일선 251.205 회계원리 3 B+\n교양 000.001 교양 예시 3 S');assert.equal(parsed.year,2024);assert.equal(parsed.rows.length,3);assert.equal(parsed.rows[1].group,'일반선택');assert.equal(parsed.rows[1].credits,3);
const multi=E.parseText('학번: 2022-00000 기술경영\n전필 회계원리 3 A+ 교양 공개교양 3 A 연전 지식경영전략 3 B+\n일선 번호없는과목 2 S',{});assert.equal(multi.rows.length,4);assert.equal(multi.rows[0].code,'251.205');assert.equal(multi.rows[0].group,'경영학');assert.equal(multi.rows[1].grade,'A0');assert.equal(multi.rows[2].group,'기술경영');assert.equal(E.audit(multi.rows,2022,false,true,'2021').total,11);
const numbered=E.parseText('기술경영\n연전 4251.002A 지식경영전략 3 B');assert.equal(numbered.rows[0].group,'기술경영');assert.equal(E.audit(numbered.rows,2022,false,true,'2024').total,3);
const teaching=E.parseText('교양 F37.204 컴퓨팅 3 A');assert.equal(teaching.rows[0].code,'F37.204');
const catalog={'임의 테스트 과목':['F37.204','L0444.000500'],'회계원리':['251.205']};assert.equal(E.parseText('전필 회계원리(영어강의) 3 A',catalog).rows[0].code,'251.205');assert.deepEqual(E.candidateCourses('임의 테스트',catalog).map(x=>x.code),['F37.204','L0444.000500']);assert.equal(E.parseText('교양 임의 테스트 과목 3 A',catalog).rows[0].code,'');
assert.deepEqual(E.candidateCourses('통계학',{'통계학':['A01.001','B01.001'],'통계학교육':['C01.001']}).map(x=>x.code),['A01.001','B01.001']);
const item=(str,x,y)=>({str,transform:[1,0,0,1,x,y]});
const multiColumn=[item('학번: 2022-12345 기술경영',0,180),item('2022학년도 제1학기',26,105),
 item('교양',0,90),item('첫 번째 과목',26,90),item('3',114,90),item('A+',128,90),
 item('교양',0,70),item('두 번째 과목',26,70),item('3',114,70),item('A',128,70),
 item('교양',0,50),item('세 번째로 긴',26,50),item('3',114,50),item('B+',128,50),item('과목 이름',26,40),
 item('2022학년도 제2학기',176,105),item('연전',150,90),item('네 번째 과목',176,90),item('3',264,90),item('A+',278,90),
 item('교양',150,70),item('다섯 번째 과목',176,70),item('3',264,70),item('A',278,70),
 item('교양',150,50),item('여섯 번째 과목',176,50),item('3',264,50),item('S',278,50)];
const columnText=E.reconstructPage(multiColumn), columnParsed=E.parseText(columnText,{'첫 번째 과목':['111.111','222.222']},{'2022-1':{'첫 번째 과목':['111.111']}});
assert.equal(columnParsed.rows.length,6);assert.equal(columnParsed.rows[0].code,'111.111');assert.equal(columnParsed.rows[0].term,'2022-1');assert.equal(columnParsed.rows[2].name,'세 번째로 긴과목 이름');assert.equal(columnParsed.rows[3].term,'2022-2');assert.equal(columnParsed.rows[3].group,'기술경영');assert.equal(E.audit(columnParsed.rows,2022,false,true,'2024').total,18);
assert.ok(E.cbaRules(2022).find(x=>x.name==='조직 영역').codes.includes('M1338.004000'));
assert.equal(E.cbaRules(2026).length,10);assert.equal(E.cbaRules(2018).length,11);assert.equal(E.cbaRules(2027),null);
assert.ok(E.motRules('2026후').find(x=>x.name==='제품서비스개발').codes.includes('M1338.003000'));
console.log('credit audit, cohort rules, privacy-sensitive parsing, repeated courses, GPA and scheduling: passed');

const catalogMatch={'경제원론 2':['200.106','M2649.001200'],'마케팅관리':['251.321','M0000.001000']};
const nameUnknown=E.newCourse('','경제원론 2',3,'B+','연전','기술경영');
let same=E.audit([nameUnknown],2022,false,true,'2025',catalogMatch);assert.equal(same.motRequired,3);assert.equal(same.motAreas[0].matches[0].matchKind,'same_name');assert.equal(same.sameNameMatches[0].requiredCodes[0],'200.106');
const nameOther=E.newCourse('M0000.001000','마케팅관리',3,'A0','전필','경영학');same=E.audit([nameOther],2022,false,false,'2025',catalogMatch);assert.equal(same.areas.find(x=>x.name==='마케팅관리').matches[0].matchKind,'same_name');
const different=E.newCourse('M0000.001000','마케팅관리 심화',3,'A0','전필','경영학');assert.equal(E.audit([different],2022,false,false,'2025',catalogMatch).areas.find(x=>x.name==='마케팅관리').missing,true);
const shared=E.newCourse('400.015','공유 필수',3,'A0','연전','기술경영');same=E.audit([shared],2022,false,true,'2025');assert.equal(same.motRequired,3);assert.equal(same.motAreas.reduce((x,y)=>x+y.matches.length,0),1);
const X=require('./static/external.js');assert.equal(X.examResult('general','toeic','900','2027-03-02','2027','1').state,'pass');assert.equal(X.examResult('general','toeic','900','2027-03-01','2027','1').state,'fail');assert.equal(X.examResult('general','toeic','899','2027-03-02','2027','1').state,'fail');assert.equal(X.examResult('speaking','opic','3','2027-09-02','2027','2').state,'pass');assert.equal(X.examResult('writing','toefl_new','4','','2027','1').state,'unknown');assert.equal(X.examResult('general','toeic','10000','2027-03-02','2027','1').state,'unknown');
console.log('same-name exception, exclusive required areas and external English tests: passed');

const htext='2022학년도 제1학기\n2022학년도 제1학기\n2022학년도 제S학기\n2022학년도 제2학기\n2023학년도 제W학기';
const englishRows=[E.newCourse('1','회계원리(영어강의)',3,'A0','전필','경영학'),E.newCourse('2','조직이론(영어강의)',3,'B0','연전','기술경영'),E.newCourse('3','교양(영어강의)',3,'A0','교양','교양'),E.newCourse('4','실패(영어강의)',3,'F','전필','경영학')];
let eh=E.transcriptHints(htext,E.audit(englishRows,2022,false,true,'2025').valid,true);assert.equal(eh.registered,2);assert.equal(eh.registrationSource,'terms');assert.equal(eh.english,2);
eh=E.transcriptHints('등록횟수: 7회\n'+htext,E.audit(englishRows,2022,false,true,'2025').valid,false);assert.equal(eh.registered,7);assert.equal(eh.registrationSource,'explicit');assert.equal(eh.english,1);assert.equal(E.transcriptHints('',[],true).registered,null);
console.log('transcript registration estimates and English courses: passed');

const official={'마케팅관리':['251.321'],'경제원론 2':['200.106'],'관리회계':['251.306']};
let byCode=E.parseText('전필 251.321 읽을수없는글자 3 A+',official);assert.equal(byCode.rows.length,1);assert.equal(byCode.rows[0].name,'마케팅관리');assert.equal(byCode.rows[0].credits,3);assert.equal(byCode.rows[0].nameFromCatalog,true);
let byUnknown=E.parseText('전필 M0000.123456 알수없는과목 3 A+',official);assert.equal(byUnknown.rows[0].name,'알수없는과목');
let garbled=E.parseText('전필 관리회계(영어강의) 」 3 A',official,{}, {ocr:true});assert.equal(garbled.rows[0].code,'251.306');assert.equal(garbled.rows[0].name,'관리회계(영어강의)');
let unclear=E.parseText('전필 경영과학 3 Ar',{'경영과학':['251.207A']},{},{ocr:true});assert.equal(unclear.rows.length,1);assert.equal(unclear.rows[0].grade,'');assert.equal(E.audit(unclear.rows,2022,false,false,'2025').total,0);
console.log('course numbers, OCR names and uncertain grades: passed');

let fuzzy=E.candidateCourses('경영과확',{'경영과학':['251.207A'],'경영전략':['251.424']});assert.equal(fuzzy[0].code,'251.207A');assert.equal(fuzzy[0].exact,false);assert.equal(E.parseText('전필 경영과확 3 A',{'경영과학':['251.207A']}).rows[0].code,'');
console.log('OCR spelling candidates require explicit selection: passed');

const corrected=E.parseText('전필 M1338.OO3OOO 읽기어려운이름 3 A+',{'생산서비스운영':['M1338.003000']},{},{ocr:true});assert.equal(corrected.rows[0].code,'M1338.003000');assert.equal(corrected.rows[0].codeOcrCorrected,true);assert.equal(corrected.rows[0].name,'생산서비스운영');
console.log('OCR course-number corrections are marked: passed');

let gr=E.parseText('전필 251.205 회계원리 3 8+\n교양 000.001 예시 3 5\n전필 M2171.002000 경영학과나의미래 1 AO',{'회계원리':['251.205'],'경영학과 나의 미래':['M2171.002000']},{},{ocr:true});assert.deepEqual(gr.rows.map(x=>x.grade),['B+','S','A0']);console.log('common OCR grade substitutions: passed');

let dubious=E.parseText('전필 251.321 마케팅관리 8 A+',{'마케팅관리':['251.321']},{},{ocr:true});assert.equal(dubious.rows[0].credits,'');assert.equal(dubious.rows[0].rawCredits,'8');assert.equal(E.audit(dubious.rows,2022,false,false,'2025').total,0);assert.equal(E.reportedTotal('학 점 합 계 : 144.0'),144);assert.equal(E.reportedTotal('학점 3 A: 144.0'),144);assert.equal(E.reportedTotal('학 점 계 : 15'),null);console.log('questionable scanned credits and transcript totals: passed');
const cumulativeText = '2022 1학기 035.001 000 3 A+ 교양 N 학기성적 예시 강좌\n2024 2학기 Q00002012900 000 3 P 연합전공 전선 N 국제교류 해외 교류 과목 University of Somewhere\n이수학점 144 평점계 532.3\n총계 평점평균(4.5) 4.29';
const cumulative = E.parseText(cumulativeText, {'예시 강좌':['035.001']});
assert.equal(cumulative.rows.length, 2);
assert.equal(cumulative.year, null);
assert.equal(cumulative.inferredYear, 2022);
assert.equal(cumulative.rows[1].code, 'Q00002012900');
assert.equal(cumulative.rows[1].name, '해외 교류 과목');
assert.equal(cumulative.rows[1].original, '연합전공');
assert.equal(cumulative.rows[1].term, '2024-2');
assert.equal(cumulative.rows[1].group, '검토 필요');
assert.equal(E.reportedTotal(cumulativeText), 144);
console.log('cumulative transcript and exchange course parsing: passed');
