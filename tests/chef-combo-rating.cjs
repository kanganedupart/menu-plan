const {test}=require('node:test'),assert=require('node:assert/strict');
const {signature,buildIndex}=require('../bareun-chef-combo-rating.js');
const slot=n=>({밥:'기본',김치:'기본',깍두기:'기본',사과:'후식',배:'후식'})[n]||'반찬';
const base=['불고기','국','나물','밥','김치','사과'];
test('dessert and basics do not change matching; any core change does',()=>{
 assert.equal(signature(base,slot),signature(['배','깍두기','나물','국','불고기'],slot));
 for(const names of [['불고기','다른국','나물'],['불고기','국','다른반찬'],['다른메인','국','나물'],['불고기','국'],['불고기','국','나물','추가반찬']])assert.notEqual(signature(base,slot),signature(names,slot));
 assert.equal(signature(['밥','김치','사과'],slot),'');
 assert.notEqual(signature([...base,'미분류메뉴'],slot),signature(base,slot));
});
test('weighted rates, zero participation, missing headcounts, old versions, duplicates',()=>{
 const rows=[{id:'a',current:1,date:'2026-12-21',meal:'lunch',menus:base,likes:30},{id:'b',current:1,date:'2026-12-22',meal:'dinner',menus:[...base.slice(0,-1),'배'],likes:0}];
 const settings={'people__2026-12-21__lunch':100,'people__2026-12-22__dinner':100};
 const rating=buildIndex(rows,settings,slot,'2026-12-28').get(signature(base,slot));assert.equal(rating.label,'보통');assert.equal(rating.rate,15);
 assert.deepEqual(buildIndex([...rows,{...rows[0],current:0,likes:99},rows[0]],settings,slot,'2026-12-28'),buildIndex(rows,settings,slot,'2026-12-28'));
 assert.equal(buildIndex(rows,{},slot,'2026-12-28').size,0);assert.equal(buildIndex(rows.map(r=>({...r,likes:0})),settings,slot,'2026-12-28').size,0);
 assert.equal(buildIndex([{...rows[0],likes:20}],settings,slot,'2026-12-28').get(signature(base,slot)).label,'인기');
 assert.equal(buildIndex([{...rows[0],likes:4}],settings,slot,'2026-12-28').get(signature(base,slot)).label,'점검');
});
