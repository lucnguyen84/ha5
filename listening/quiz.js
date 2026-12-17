const $=id=>document.getElementById(id),letters='ABC',key='ha5-listening-'+part;
let state={ids:all.map((_,i)=>i),answers:{},at:0,done:false,retry:false};
function restoreProgress(){
  try{
    const saved=JSON.parse(localStorage.getItem(key));
    if(!saved || !Array.isArray(saved.ids) || !saved.ids.length ||
       !saved.ids.every(id=>Number.isInteger(id)&&all[id]) ||
       new Set(saved.ids).size!==saved.ids.length ||
       (!saved.retry && saved.ids.length!==all.length) ||
       !saved.answers || typeof saved.answers!=='object')return;
    state=saved;
    if(!Number.isInteger(state.at)||state.at<0||state.at>=state.ids.length)state.at=0;
  }catch{}
}
restoreProgress();
function shuffleQuestions(){
  // Keep completed slots in place and shuffle pending questions within their test.
  const groups=new Map();
  state.ids.forEach((id,pos)=>{
    if(id in state.answers)return;
    const test=all[id].test;
    if(!groups.has(test))groups.set(test,[]);
    groups.get(test).push(pos);
  });
  for(const slots of groups.values()){
    if(slots.length<2)continue;
    const anchor=slots.includes(state.at)?state.at:slots[0];
    const before=state.ids[anchor];
    for(let i=slots.length-1;i>0;i--){
      const a=slots[i],b=slots[Math.floor(Math.random()*(i+1))];
      [state.ids[a],state.ids[b]]=[state.ids[b],state.ids[a]];
    }
    if(state.ids[anchor]===before){
      const other=slots.find(pos=>pos!==anchor);
      [state.ids[anchor],state.ids[other]]=[state.ids[other],before];
    }
  }
}

// Keep saved answers in source order. Only the displayed positions change.
let orders=[];
function shuffleAnswers(){
  if(part===3)return;
  const orderKey=key+'-order';
  let previous=orders;
  try{previous=JSON.parse(sessionStorage.getItem(orderKey)) || orders}catch{}
  orders=all.map((q,id)=>{
    const order=q.a.map((_,i)=>i);
    for(let i=order.length-1;i>0;i--){
      const j=Math.floor(Math.random()*(i+1));
      [order[i],order[j]]=[order[j],order[i]];
    }
    if(order.join() === (Array.isArray(previous?.[id]) ? previous[id] : q.a.map((_,i)=>i)).join()){
      order.push(order.shift());
    }
    return order;
  });
  try{sessionStorage.setItem(orderKey,JSON.stringify(orders))}catch{}
}
shuffleQuestions();shuffleAnswers();
window.addEventListener('pageshow',event=>{
  if(event.persisted){restoreProgress();shuffleQuestions();shuffleAnswers();render()}
});
function save(){try{localStorage.setItem(key,JSON.stringify(state));$('saving').textContent='Đã lưu tiến độ trên trình duyệt này'}catch{$('saving').textContent='Trình duyệt đang chặn lưu tiến độ'}}
function button(text,fn,cls=''){let b=document.createElement('button');b.textContent=text;b.onclick=fn;b.className=cls;return b}
function go(i){state.at=i;state.done=false;render();if(innerWidth<761)window.scrollTo(0,0)}
function choose(i){let id=state.ids[state.at];if(state.done||id in state.answers)return;state.answers[id]=i;render();if($('nav').getBoundingClientRect().bottom>innerHeight)$('nav').scrollIntoView({block:'end'})}
// Reuse decoded images when grading or switching questions.
const pictures=new Map();
function picture(src,priority){
  let img=pictures.get(src);
  if(!img){
    img=new Image();
    img.fetchPriority=priority;
    img.onerror=()=>{
      img.onerror=null;
      img.src=src;
    };
    img.src=src.replace('images/','webp/').replace('.png','.webp');
    pictures.set(src,img);
  }
  img.fetchPriority=priority;
  return img;
}
function warmPictures(ids,at){
  const upcoming=ids.slice(at+1,at+(navigator.connection?.saveData?2:4));
  for(const id of upcoming){
    for(const src of all[id].a){
      if(!pictures.has(src))picture(src,'low').decode().catch(()=>{});
    }
  }
}
function render(){
let {ids,answers,at,done,retry}=state,id=ids[at],q=all[id],pick=answers[id],total=ids.length,answered=ids.filter(x=>x in answers),bad=answered.filter(x=>answers[x]!==all[x].key),right=answered.length-bad.length,complete=answered.length===total;
$('mode').textContent=retry?'LUYỆN LẠI CÂU SAI':'LISTENING · PART '+part;
$('stats').textContent='Đã làm '+answered.length+' / '+total;
$('score').textContent=right+' đúng  ·  '+bad.length+' sai  ·  '+(total-answered.length)+' chưa làm';
$('bar').max=total;$('bar').value=answered.length;
$('result').hidden=!done;$('quiz').hidden=$('nav').hidden=done;
$('layout').className=q.read&&!done?'reading':'';
let p=$('passage');p.hidden=!q.read||done;
if(q.read&&p.dataset.tag!==q.test+q.read[0]){
p.dataset.tag=q.test+q.read[0];p.replaceChildren();q.read.forEach((s,i)=>{let el=document.createElement(i?'p':'small');el.textContent=s;p.append(el)});p.scrollTop=0}
$('label').textContent='ĐỀ '+q.test+'  /  CÂU '+q.num;
$('position').textContent=(at+1)+' / '+total;

const title=$('question'),choices=$('choices');
title.replaceChildren();choices.replaceChildren();
if(part===3){
 title.className='cloze';
 q.q.forEach((text,pos)=>{
  title.append(text);if(pos===5)return;
  let index=id-q.num+1+pos;
  if(pos+1!==q.num){
   const word=state.answers[index]===all[index].key?all[index].key:'_____';
   title.append('('+ (pos+1) +') '+word);return;
  }
  title.append('('+q.num+') ');
  if(pick!=null){
   let mark=document.createElement('mark');mark.className=pick===q.key?'yes':'no';mark.textContent=pick;title.append(mark);
  }else{
   const input=document.createElement('input');input.id='word';input.setAttribute('aria-label','Từ số '+q.num);
   input.autocomplete='off';input.spellcheck=false;input.maxLength=50;input.placeholder='Điền từ';
   title.append(input);
   const check=()=>{const word=input.value.trim();if(!word){input.focus();return}
    choose(word.toLowerCase()===q.key.toLowerCase()?q.key:word)};
   input.onkeydown=e=>{if(e.key==='Enter'&&!e.isComposing){e.preventDefault();check()}};
   choices.append(button('Kiểm tra',check,'primary'));
  }
 });
}else{
 title.textContent=q.q;
 choices.className=part===1?'pics':'';
 orders[id].forEach((i,slot)=>{
  const b=button('',()=>choose(i),pick==null?'':i===q.key?'yes':i===pick?'no':'');
  const badge=document.createElement('i');badge.textContent=letters[slot];b.append(badge);
  if(part===1){const img=picture(q.a[i],'high');img.alt='Tranh '+letters[slot];b.append(img)}
  else b.append(q.a[i]);
  b.disabled=pick!=null;choices.append(b)
 });
}
if(part===1&&!done)warmPictures(ids,at);
$('feedback').className=pick==null?'':pick===q.key?'yes':'no';
$('feedback').textContent=pick==null?'':pick===q.key?'✓ Chính xác!':'✕ Chưa đúng. Đáp án đúng là '+(part===3?q.key:letters[orders[id].indexOf(q.key)])+'.';
$('prev').disabled=at===0;$('prev').onclick=()=>go(at-1);
$('next').textContent=complete&&at===total-1?'Xem kết quả':at===total-1?'Câu chưa làm →':'Tiếp theo →';
$('next').onclick=()=>{if(complete&&at===total-1){state.done=true;render()}else go(at===total-1?ids.findIndex(x=>!(x in answers)):at+1)};
$('grid').replaceChildren();ids.forEach((x,i)=>{let b=button(i+1,()=>{$('grid').parentElement.open=false;go(i);window.scrollTo(0,0)},(x in answers?answers[x]===all[x].key?'yes':'no':'')+(at===i&&!done?' current':''));b.title='Đề '+all[x].test+' · Câu '+all[x].num;$('grid').append(b)});
$('grade').textContent=right+' / '+total;
$('report').textContent='Bạn trả lời đúng '+Math.round(right/total*100)+'% số câu.';$('wrong').hidden=!bad.length;
$('wrong').onclick=()=>{state={ids:bad,answers:{},at:0,done:false,retry:true};shuffleQuestions();shuffleAnswers();go(0)};
$('review').onclick=()=>go(0);save()}
$('reset').onclick=()=>{if(confirm('Xóa tiến độ của bài này và làm lại toàn bộ?')){state={ids:state.retry?all.map((_,i)=>i):state.ids,answers:{},at:0,done:false,retry:false};shuffleQuestions();shuffleAnswers();go(0)}};
document.onkeydown=e=>{if(e.target.closest("input"))return;if(e.target.closest("a")&&e.key==="Enter")return;if(e.repeat||e.ctrlKey||e.altKey||e.metaKey||state.done)return;let n=letters.indexOf(e.key.toUpperCase());if(part!==3&&n>=0)choose(orders[state.ids[state.at]][n]);if(e.key==='ArrowLeft')$('prev').click();if(e.key==='ArrowRight')$('next').click()};
render()
