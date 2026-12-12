'use strict';
const form=document.querySelector('form');
const get=name=>form.elements.namedItem(name);
const value=name=>get(name).value.trim();
const statusBox=document.querySelector('#status');
const images=get('images');
const submit=form.querySelector('[type=submit]');
const today=new Date();
get('released').value=get('released').max=new Date(today.getTime()-today.getTimezoneOffset()*60000).toISOString().slice(0,10);
let screens=[], round=0, coverIndex=0;
const coverChoice=document.querySelector('#coverChoice');
function message(text,error=false){
  statusBox.textContent=text;
  statusBox.classList.toggle('error',error);
}
function safeURL(raw){
  try{
    const link=new URL(raw);
    if(link.protocol==='https:' && !link.username && !link.password)return link.href;
  }catch{}
  return '';
}
function updatePreview(){
  document.querySelector('#titlePreview').textContent=value('title')||'Game title';
  document.querySelector('#copy').textContent=value('description')||'Your description will appear here.';
  document.querySelector('#category').textContent=['Released',value('platform'),value('genre')].filter(Boolean).join(' · ');
  for(const name of ['store','trailer']){
    const link=document.querySelector(name==='store'?'#openStore':'#openTrailer');
    const url=safeURL(value(name));
    link.hidden=!url;
    if(url) link.href=url; else link.removeAttribute('href');
    get(name).setCustomValidity(value(name)&&!url?'Enter an HTTPS link.':'');
  }
  for(const name of ['title','platform','genre','description'])get(name).setCustomValidity(value(name)?'':'Please enter some text.');
}
form.addEventListener('input',()=>{updatePreview();message('');});
updatePreview();

async function compress(file){
  if(!['image/webp','image/jpeg','image/png'].includes(file.type) || file.size>24*1024*1024)throw Error('Image format or size');
  const img=new Image();
  const src=URL.createObjectURL(file);
  try{
    img.src=src;
    await img.decode();
    let side=1500, data;
    const canvas=document.createElement('canvas');
    do{
      const scale=Math.min(1,side/Math.max(img.naturalWidth,img.naturalHeight));
      canvas.width=Math.max(1,Math.round(img.naturalWidth*scale));
      canvas.height=Math.max(1,Math.round(img.naturalHeight*scale));
      canvas.getContext('2d').drawImage(img,0,0,canvas.width,canvas.height);
      data=canvas.toDataURL('image/webp',.86);
      if (!data.startsWith('data:image/webp;')) data=canvas.toDataURL('image/jpeg',.88);
      side*=.83;
    }while(data.length>480000 && side>500);
    return data;
  }finally{URL.revokeObjectURL(src);}
}
function showShots(){
  const holder=document.querySelector('.preview'),tray=document.querySelector('.previews'),captions=document.querySelector('#captions');
  coverIndex=0;
  coverChoice.hidden=screens.length<2;
  const updateChoice=i=>{
    coverChoice.disabled=coverIndex===i;
    coverChoice.textContent=coverIndex===i?'Selected cover':'Use as cover';
    coverChoice.onclick=()=>{coverIndex=i;updateChoice(i);};
  };
  updateChoice(0);
  tray.replaceChildren();captions.replaceChildren();holder.replaceChildren();
  if(!screens.length){holder.textContent='Your cover will appear here';return;}
  const large=new Image();
  large.src=screens[0];
  large.alt='Cover preview';
  holder.append(large);
  screens.forEach((src,i)=>{
    const button=document.createElement('button');
    button.type='button';
    button.setAttribute('aria-pressed', i===0);
    const img=new Image();
    img.src=src; img.alt='Preview screenshot '+(i+1);
    button.append(img);
    button.onclick=()=>{
      updateChoice(i);
      large.src=src;
      large.alt=img.alt;
      for(const b of tray.children)b.setAttribute('aria-pressed',b===button);
    };
    tray.append(button);
    const label=document.createElement('label');
    const input=document.createElement('input');
    label.textContent='Screenshot '+(i+1)+' description (optional)';
    input.name='alt'+i;
    input.maxLength=180;
    input.placeholder='Describe what is on screen';
    label.append(input);captions.append(label);
  });
}
images.onchange=async()=>{
  const current=++round;
  const files=[...images.files];
  screens=[];showShots();
  images.setCustomValidity('');
  submit.disabled=false;
  if(!files.length)return;
  if(files.length>6){
    images.setCustomValidity('Choose up to six files.');
    message(images.validationMessage,true);return;
  }
  submit.disabled=true;
  try{
    const result=[];
    for (const file of files){
      message('Preparing screenshot '+(result.length+1)+' of '+files.length+'…');
      result.push(await compress(file));
      if(current!==round)return;
    }
    screens=result;
    showShots();message('Screenshots ready. Review your game before downloading.');
  }catch(e){
    if(current!==round)return;
    images.setCustomValidity('Choose valid PNG, JPG or WebP files under 24 MB each.');
    message(images.validationMessage,true);
  }finally{if(current===round)submit.disabled=false;}
};
form.onsubmit=e=>{
  e.preventDefault();
  updatePreview();
  if(!form.reportValidity() || !screens.length || submit.disabled)return;
  const game=Object.fromEntries(['title','released','genre','platform','description','store','trailer'].map(key=>[key,value(key)]));
  const slug=game.title.normalize('NFKD').toLowerCase().replace(/[^a-z0-9]+/g,'-').replace(/^-+|-+$/g,'');
  const fallback=Array.from(game.title).map(c=>c.codePointAt(0).toString(16)).join('-');
  const filename=(slug||('game-'+fallback.slice(0,80)))+'.json';
  game.screens=screens.map((src,i)=>({src,alt:value('alt'+i)||game.title+' screenshot '+(i+1)}));
  if(coverIndex)game.screens.unshift(game.screens.splice(coverIndex,1)[0]);
  const blob=new Blob([JSON.stringify(game,null,2)+'\n'],{type:'application/json'});
  const link=document.createElement('a');
  link.href=URL.createObjectURL(blob);
  link.download=filename;
  document.body.append(link);
  link.click();
  link.remove();
  setTimeout(()=>URL.revokeObjectURL(link.href),60000);
  message('Prepared '+filename+'. Upload this file to the releases folder on GitHub.');
};
submit.disabled=false;
