/* Оборачивает русские строки игры в TX("ключ {0}", аргументы), чтобы их можно было переводить.
   Запуск:  NODE_PATH=<папка с node_modules, где стоят acorn и acorn-walk> node tools/i18n_wrap.cjs docs/index.html [--write] [--report файл]
   Без --write только печатает, что было бы сделано. Повторный запуск безопасен: строки, уже стоящие внутри TX(...), не трогаются.
   Как работает:
   - строка без тегов целиком становится ключом: 'Не хватает ресурсов' -> TX("Не хватает ресурсов");
   - в шаблонах `...` ключом становится кусок текста между HTML-тегами вместе с подстановками:
     `<p>Обучено: ${n} × ${имя}</p>` -> `<p>${TX("Обучено: {0} × {1}",n,имя)}</p>` (переводчик может менять порядок {0} и {1});
   - пробелы и точки-разделители «·» по краям остаются снаружи ключа;
   - атрибуты aria-label, placeholder, title, alt с русским текстом тоже оборачиваются;
   - строки в сравнениях, ключах объектов и console.* не трогаются, а попадают в отчёт для ручной проверки. */
const fs=require('fs'),acorn=require('acorn'),walk=require('acorn-walk');
const args=process.argv.slice(2),file=args[0],WRITE=args.includes('--write'),RI=args.indexOf('--report'),REPORT=RI>=0?args[RI+1]:null;
const CYR=/[А-Яа-яЁёІіЇїЄєҐґ]/;
const src=fs.readFileSync(file,'utf8');
const A=src.lastIndexOf('<script>')+8,B=src.lastIndexOf('</script>'); /* игра — последний <script> страницы */
const js=src.slice(A,B);
const ast=acorn.parse(js,{ecmaVersion:'latest',sourceType:'script'});
const edits=[],review=[],keys=new Map();
const lineOf=p=>js.slice(0,p).split('\n').length+src.slice(0,A).split('\n').length-1;
const J=s=>JSON.stringify(s);
const addKey=(k,p)=>{if(!keys.has(k))keys.set(k,lineOf(p))};
const cook=raw=>{try{return new Function('return `'+raw+'`')()}catch(e){throw new Error('не разобрать: '+raw.slice(0,60))}};
const tq=s=>s.replace(/\\/g,'\\\\').replace(/`/g,'\\`').replace(/\$\{/g,'\\${'); /* текст -> внутрь шаблона */
const EDGE_L=/^(?:\s|·|\\n)+/,EDGE_R=/(?:\s|·|\\n)+$/;
const ATTR=/([\w:-]+)=("([^"]*)"|'([^']*)')/g,TATTR=new Set(['aria-label','placeholder','title','alt']);

/* разбор текста на теги и текст; inTag передаётся между кусками шаблона */
function scan(raw,base,st,out){let p=0;
  while(p<raw.length){
    if(!st.inTag){let j=p,idx=-1;for(;;){const x=raw.indexOf('<',j);if(x<0)break;if(/[a-zA-Z\/!]/.test(raw[x+1]||'')){idx=x;break}j=x+1}
      if(idx<0){out.push({k:'text',s:base+p,e:base+raw.length});p=raw.length}
      else{if(idx>p)out.push({k:'text',s:base+p,e:base+idx});st.inTag=true;p=idx}}
    else{const x=raw.indexOf('>',p);
      if(x<0){out.push({k:'tag',s:base+p,e:base+raw.length});p=raw.length}
      else{out.push({k:'tag',s:base+p,e:base+x+1});st.inTag=false;p=x+1}}}}

function doTemplate(node){
  const st={inTag:false},toks=[];
  node.quasis.forEach((q,qi)=>{scan(js.slice(q.start,q.end),q.start,st,toks);
    if(qi<node.expressions.length){const ex=node.expressions[qi];toks.push({k:st.inTag?'tagexpr':'expr',i:qi,s:ex.start,e:ex.end,open:q.end,close:node.quasis[qi+1].start})}});
  let run=[];
  const flush=()=>{const r=run;run=[];if(!r.some(t=>t.k==='text'&&CYR.test(js.slice(t.s,t.e))))return;
    /* обрезаем края */
    let a=0,b=r.length-1;
    let fs_=r[a].s,le=r[b].e;
    if(r[a].k==='text'){const m=EDGE_L.exec(js.slice(r[a].s,r[a].e));if(m)fs_+=m[0].length}
    if(r[b].k==='text'){const m=EDGE_R.exec(js.slice(Math.max(fs_,r[b].s),r[b].e));if(m)le-=m[0].length}
    /* если крайний текстовый кусок целиком состоял из пробелов, он просто исчезает из ключа */
    let key='',n=0;const exs=[];
    r.forEach((t,ix)=>{if(t.k==='expr'){key+='{'+(n++)+'}';exs.push(t)}else{const s=Math.max(t.s,ix===a?fs_:t.s),e=Math.min(t.e,ix===b?le:t.e);if(e>s)key+=cook(js.slice(s,e))}});
    const start=r[a].k==='expr'?r[a].open:fs_,end=r[b].k==='expr'?r[b].close:le;
    addKey(key,start);
    if(!exs.length){edits.push({s:start,e:end,t:'${TX('+J(key)+')}'});return}
    edits.push({s:start,e:exs[0].s,t:'${TX('+J(key)+','});
    for(let i=0;i+1<exs.length;i++)edits.push({s:exs[i].e,e:exs[i+1].s,t:','});
    edits.push({s:exs[exs.length-1].e,e:end,t:')}'})};
  for(const t of toks){
    if(t.k==='text'||t.k==='expr'){run.push(t);continue}
    flush();
    if(t.k==='tag'){const raw=js.slice(t.s,t.e);if(!CYR.test(raw))continue;let m,done=0;ATTR.lastIndex=0;
      while((m=ATTR.exec(raw))){const v=m[3]!=null?m[3]:m[4];if(!CYR.test(v))continue;
        if(!TATTR.has(m[1])){review.push(['ATTR?',lineOf(t.s),m[0]]);continue}
        const vs=t.s+m.index+m[1].length+2;const key=cook(v).trim();addKey(key,vs);edits.push({s:vs,e:vs+v.length,t:'${TX('+J(key)+')}'});done++}
      if(!done)review.push(['TAGCYR',lineOf(t.s),raw.slice(0,120)])}}
  flush()}

/* обычная строка: с тегами -> шаблон, без тегов -> TX("...") */
function strToCode(v,pos){
  if(/<[a-zA-Z\/!]/.test(v)){const toks=[];scan(v,0,{inTag:false},toks);let out='`';
    for(const t of toks){const raw=v.slice(t.s,t.e);
      if(t.k==='tag'){if(!CYR.test(raw)){out+=tq(raw);continue}
        let last=0,m,res='';ATTR.lastIndex=0;while((m=ATTR.exec(raw))){const val=m[3]!=null?m[3]:m[4];if(!CYR.test(val)||!TATTR.has(m[1]))continue;const vs=m.index+m[1].length+2;res+=tq(raw.slice(last,vs))+'${TX('+J(val.trim())+')}';addKey(val.trim(),pos);last=vs+val.length}
        if(!last)review.push(['TAGCYR',lineOf(pos),raw.slice(0,120)]);out+=res+tq(raw.slice(last));continue}
      if(!CYR.test(raw)){out+=tq(raw);continue}
      const l=(/^[\s·]+/.exec(raw)||[''])[0],r=(/[\s·]+$/.exec(raw.slice(l.length))||[''])[0],core=raw.slice(l.length,raw.length-r.length);addKey(core,pos);
      out+=tq(l)+'${TX('+J(core)+')}'+tq(r)}
    return out+'`'}
  const l=(/^[\s·]+/.exec(v)||[''])[0],r=(/[\s·]+$/.exec(v.slice(l.length))||[''])[0],core=v.slice(l.length,v.length-r.length);addKey(core,pos);
  const c='TX('+J(core)+')';return l||r?'('+(l?J(l)+'+':'')+c+(r?'+'+J(r):'')+')':c}

walk.fullAncestor(ast,(node,anc)=>{
  const par=anc[anc.length-2];
  if(node.type==='TemplateLiteral'){if(par&&par.type==='TaggedTemplateExpression')return;if(node.quasis.some(q=>CYR.test(js.slice(q.start,q.end))))doTemplate(node);return}
  /* смотрим на исходный текст, а не на значение: строки, записанные через \\uXXXX (названия языков), не трогаем */
  if(node.type!=='Literal'||typeof node.value!=='string'||!CYR.test(js.slice(node.start,node.end)))return;
  const ctx=js.slice(Math.max(0,node.start-50),Math.min(js.length,node.end+30)).replace(/\n/g,' ');
  if(par.type==='CallExpression'&&par.callee.type==='Identifier'&&par.callee.name==='TX'&&par.arguments[0]===node)return;
  if(par.type==='Property'&&par.key===node&&!par.computed)return review.push(['KEY',lineOf(node.start),ctx]);
  if(par.type==='MemberExpression'&&par.property===node)return review.push(['MEMBER',lineOf(node.start),ctx]);
  if(par.type==='BinaryExpression'&&['==','===','!=','!=='].includes(par.operator))return review.push(['CMP',lineOf(node.start),ctx]);
  if(par.type==='SwitchCase'&&par.test===node)return review.push(['CASE',lineOf(node.start),ctx]);
  if(par.type==='CallExpression'&&par.callee.type==='MemberExpression'){const o=par.callee.object,pn=par.callee.property.name;
    if(o.type==='Identifier'&&o.name==='console')return review.push(['CONSOLE',lineOf(node.start),ctx]);
    if(['includes','indexOf','startsWith','endsWith','split','replace','match','test','localeCompare'].includes(pn))return review.push(['STRFN',lineOf(node.start),ctx])}
  if(par.type==='NewExpression'&&par.callee.name==='RegExp')return review.push(['REGEXP',lineOf(node.start),ctx]);
  /* return'строка' и case'строка' пишутся слитно: без пробела получилось бы returnTX(...) */
  edits.push({s:node.start,e:node.end,t:(/[A-Za-z0-9_$]/.test(js[node.start-1]||'')?' ':'')+strToCode(node.value,node.start)})});

edits.sort((a,b)=>b.s-a.s);
for(let i=0;i+1<edits.length;i++)if(edits[i+1].e>edits[i].s)throw new Error('правки пересекаются у строки '+lineOf(edits[i].s)+': '+js.slice(edits[i+1].s,edits[i].e).slice(0,80));
let out=js;for(const e of edits)out=out.slice(0,e.s)+e.t+out.slice(e.e);
console.log('правок:',edits.length,'| новых ключей:',keys.size,'| на ручную проверку:',review.length);
if(REPORT)fs.writeFileSync(REPORT,JSON.stringify({keys:[...keys.entries()],review},null,1));
if(WRITE){try{acorn.parse(out,{ecmaVersion:'latest',sourceType:'script'})}catch(e){fs.writeFileSync(file+'.bad.js',out);throw new Error('после правок код не разбирается: '+e.message+' (см. '+file+'.bad.js)')}
  fs.writeFileSync(file,src.slice(0,A)+out+src.slice(B));console.log('записано:',file)}
