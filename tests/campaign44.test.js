// Land campaign regression: old command IDs and existing reward records remain stable.
const assert = require('node:assert/strict');
const story = require('../docs/js/story.js');
const rules = require('../docs/js/rules.js');
const gd = require('../docs/js/gd.js');
global.window = {};
require('../docs/js/book27.js');
require('../docs/js/stage5-data.js');
const book = window.Book27;
assert.equal(Object.keys(story.CH).length,18);
assert.equal(story.LAST,21);
assert.equal(Object.values(story.CH).reduce((n,c)=>n+c.steps.length,0),122);
assert.equal(book.rows.length,506);
for(const [kind,n] of Object.entries({story:200,day:30,week:50,secret:20,medal:200,daybox:3,weekbox:3}))assert.equal(book.rows.filter(row=>row[0]===kind).length,n);
assert.equal(Object.keys(gd.CONTRACT).length,100);
assert.equal(window.KVStage5Data.catalog.length,195);
function check(v,path=''){
 if(typeof v==='string')assert.ok(!/(корабл|дирижабл|летающ|воздушн|флот|пират|капитан|верф|небесн|причал|улет|вылет|пол[её]т)/i.test(v),path+': '+v);
 else if(v&&typeof v==='object')for(const [k,u] of Object.entries(v))check(u,path+'.'+k);
}
for(const [n,d] of Object.entries({story,gd,book,stage5:window.KVStage5Data}))check(d,n);
let state=rules.newState('test','Test','blue',1000000000000);
assert.equal(state.chapter,1);
assert.equal(rules.route('H','K',14).ms,20000);
console.log('Land campaign: 21 chapters, 122 later chapter steps, 506 journal rows, 100 contracts, 195 extra activities.');
