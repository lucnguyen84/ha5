const $ = id => document.getElementById(id);
const key = 'ha5-listening-3';
const groups = [...new Set(all.map(q => q.test))];
const inputs = new Map();
let order = groups.slice(), at = 0, answers = {}, retry = false;
const correct = id => answers[id]?.trim().toLowerCase() === all[id].key.toLowerCase();
const filled = id => Boolean(answers[id]?.trim());
const idsFor = test => all.map((q,id)=>id).filter(id=>all[id].test===test);

function shuffle(){
  const first = order[0];
  for(let i=order.length-1;i>0;i--){
    const j=Math.floor(Math.random()*(i+1));
    [order[i],order[j]]=[order[j],order[i]];
  }
  if(order[0]===first) order.push(order.shift());
  at=0;
}
function load(){
  try{
    const saved=JSON.parse(localStorage.getItem(key));
    if(saved?.answers) answers=Object.fromEntries(Object.entries(saved.answers).filter(([id,v])=>all[id] && typeof v==='string'));
    if(Array.isArray(saved?.passages) && saved.passages.length===groups.length && groups.every(n=>saved.passages.includes(n)))order=saved.passages;
  }catch{}
  shuffle();
  const pending=order.findIndex(test=>idsFor(test).some(id=>!filled(id)));
  if(pending>=0) at=pending;
}
function save(){
  try{
    localStorage.setItem(key,JSON.stringify({answers,passages:order,ids:all.map((_,i)=>i),at:idsFor(order[at])[0]}));
    $('saving').textContent='Đã lưu tiến độ trên trình duyệt này';
  }catch{$('saving').textContent='Trình duyệt đang chặn lưu tiến độ'}
}
function update(){
  for(const [id,input] of inputs){
    const status=!filled(id)?'':correct(id)?'yes':'no';
    input.className=status;
    input.setAttribute('aria-invalid',String(status==='no'));
    input.nextSibling.textContent=status==='yes'?'✓':status==='no'?'✕':'';
  }
  const done=all.filter((_,i)=>filled(i)).length;
  const right=all.filter((_,i)=>correct(i)).length;
  $('stats').textContent='Đã điền '+done+' / '+all.length;
  $('score').textContent=right+' đúng · '+(done-right)+' sai · '+(all.length-done)+' chưa điền';
  $('bar').max=all.length;$('bar').value=done;
  $('grade').textContent=right+' / '+all.length;
  $('report').textContent=$('score').textContent;
  $('wrong').hidden=done===right;
  $('feedback').textContent='Đúng '+idsFor(order[at]).filter(correct).length+' / 5 từ trong đoạn này';
  $('next').textContent=at<order.length-1?'Bài tiếp →':done===all.length?'Xem kết quả':'Bài chưa xong →';
  [...$('grid').children].forEach((b,i)=>{
    const ids=idsFor(order[i]);
    b.textContent='Đề '+order[i]+' · '+ids.filter(correct).length+'/5';
    b.className=(ids.every(correct)?'yes':ids.some(id=>filled(id)&&!correct(id))?'no':'')+(at===i?' current':'');
  });
  save();
}
function show(index){
  at=index;
  $('result').hidden=true;$('quiz').hidden=$('nav').hidden=false;
  $('mode').textContent=retry?'LUYỆN TỪ SAI':'LISTENING · PART 3';
  $('label').textContent='ĐỀ '+order[at];
  $('position').textContent='Bài '+(at+1)+' / '+order.length;
  $('prev').disabled=at===0;
  const title=$('question'), ids=idsFor(order[at]);
  title.replaceChildren();inputs.clear();
  all[ids[0]].q.forEach((text,i)=>{
    title.append(text);
    if(i>=ids.length)return;
    const id=ids[i], span=document.createElement('span'), input=document.createElement('input');
    span.className='blank';
    input.setAttribute('aria-label','Từ số '+(i+1));
    input.value=answers[id]||'';input.placeholder='Điền từ';
    input.spellcheck=false;input.autocomplete='off';input.maxLength=50;
    input.setAttribute('autocapitalize','none');
    input.oninput=()=>{answers[id]=input.value;update()};
    input.onkeydown=e=>{
      if(e.key==='Enter'&&!e.isComposing){
        e.preventDefault();
        if(i<ids.length-1) inputs.get(ids[i+1]).focus();
        else $('next').focus();
      }
    };
    span.append('('+(i+1)+') ',input,document.createElement('b'));
    title.append(span);inputs.set(id,input);
  });
  $('grid').replaceChildren();
  order.forEach((_,i)=>{
    const b=document.createElement('button');
    b.onclick=()=>{$('grid').parentElement.open=false;go(i)};
    $('grid').append(b);
  });
  update();
}
function go(index){show(index);$('layout').scrollIntoView({block:'start'})}
$('prev').onclick=()=>go(at-1);
$('next').onclick=()=>{
  if(at<order.length-1)return go(at+1);
  const pending=order.findIndex(test=>idsFor(test).some(id=>!filled(id)));
  if(pending>=0){
    go(pending);
    inputs.get(idsFor(order[at]).find(id=>!filled(id))).focus();
    return;
  }
  $('quiz').hidden=$('nav').hidden=true;$('result').hidden=false;
};
$('wrong').onclick=()=>{
  all.forEach((_,id)=>{if(!correct(id))delete answers[id]});
  retry=true;shuffle();order.sort((a,b)=>Number(idsFor(a).every(correct))-Number(idsFor(b).every(correct)));
  go(0);
};
$('review').onclick=()=>go(0);
$('reset').onclick=()=>{
  if(confirm('Xóa các từ đã điền và đảo lại 4 bài?')){
    answers={};retry=false;shuffle();go(0);
  }
};
window.addEventListener('pageshow',event=>{if(event.persisted){load();show(at)}});
load();show(at);
