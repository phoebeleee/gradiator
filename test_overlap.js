const assert=require('node:assert/strict');const E=require('./static/engine.js');
const rows=[E.newCourse('251.321','마케팅관리',3,'A0','전필','경영학'),E.newCourse('251.207A','경영과학',3,'A0','전필','경영학'),E.newCourse('M1338.003000','생산서비스운영',3,'A0','전필','경영학'),E.newCourse('000.000','다른과목',3,'A0','전필','경영학')];
let a=E.audit(rows,2022,false,true,'2025');let c=E.overlapCandidates(a,{});assert.deepEqual(c.map(x=>x.name),['마케팅관리','경영과학','생산서비스운영']);
assert.equal(c.find(x=>x.name==='마케팅관리').fillsMissing,true);
rows[0].group='양쪽 인정';a=E.audit(rows,2022,false,true,'2025');assert.equal(E.overlapCandidates(a,{}).some(x=>x.name==='마케팅관리'),false);assert.equal(a.total,12);assert.equal(a.tech,3);
const nameOnly=E.newCourse('UNKNOWN.1','마케팅관리',3,'A0','전필','경영학');a=E.audit([nameOnly],2022,false,true,'2025',{'마케팅관리':['251.321','UNKNOWN.1']});assert.equal(E.overlapCandidates(a,{'마케팅관리':['251.321','UNKNOWN.1']})[0].matchKind,'same_name');
const bad=E.newCourse('251.321','마케팅관리',3,'F','전필','경영학');assert.equal(E.overlapCandidates(E.audit([bad],2022,false,true,'2025'),{}).length,0);
assert.equal(E.overlapCandidates(E.audit(rows,2022,false,false,'2025'),{}).length,0);
console.log('overlap candidates, same-name matches, failed courses and credit totals: passed');
