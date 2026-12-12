// GitHub Pages builds a file list from releases/. Keep the existing playable game
// in HTML so it is available even on a slow network or with JavaScript disabled.
(() => {
  'use strict';
  if (!/^https?:$/.test(location.protocol)) return;
  const query = '?t=' + Math.floor(Date.now()/60000);
  const pinned = document.getElementById('voidrunner-adventures');
  const template = pinned.cloneNode(true);
  const list = document.getElementById('work');
  const text = (s,max=600) => typeof s==='string' ? s.trim().slice(0,max) : '';
  function webLink(s) {
    try {
      const url = new URL(s);
      if (url.protocol==='https:' && !url.username && !url.password) return url.href;
    } catch {}
    return '';
  }
  const imageOK = s => typeof s==='string' && (
    /^media\/[a-z\d_./-]+\.(?:webp|png|jpe?g)$/i.test(s) && !s.includes('..') ||
    /^data:image\/(?:webp|png|jpeg);base64,[a-z0-9+/]+=*$/i.test(s)
  );
  function makeArticle(data,id) {
    const title=text(data.title,90), store=webLink(data.store), trailer=webLink(data.trailer);
    const screens=Array.isArray(data.screens)?data.screens.filter(screen=>imageOK(screen?.src)).slice(0,6):[];
    if (!title || !store || !screens.length || !text(data.description)) return;
    const row=template.cloneNode(true);
    row.removeAttribute('data-connected');
    row.id=id===pinned.id?id:'game-'+id;
    row.dataset.game=id;
    const find = q=>row.querySelector(q);
    find('.kicker').textContent=['Released',text(data.platform,32),text(data.genre,32)].filter(Boolean).join(' · ');
    find('h3').textContent=title;
    find('p').textContent=text(data.description);
    if(text(data.notes)) find('p+p').textContent=text(data.notes);
    else find('p+p').remove();
    const button=find('.primary');
    button.href=store;
    if(new URL(store).hostname!=='play.google.com') button.textContent='Get the game';
    if(trailer) find('.trailer').href=trailer;
    else find('.trailer').remove();
    const tray=find('.thumbs');
    tray.replaceChildren();
    if (screens.length===1) tray.classList.add('single');
    tray.style.setProperty('--columns', Math.min(screens.length,4));
    screens.forEach(({src,alt},i)=>{
      const img=new Image();
      img.src=src;
      img.alt=text(alt,180) || title+' screenshot '+(i+1);
      const btn=document.createElement('button');
      btn.setAttribute('aria-pressed',i===0);
      btn.setAttribute('aria-label','Show '+img.alt);
      btn.append(img);
      tray.append(btn);
      if (!i) {
        const cover = find('.cover img');
        cover.src=img.src;
        cover.alt=img.alt;
      }
    });
    find('.cover').setAttribute('aria-label','Enlarge '+title+' screenshot');
    connectGallery(row);
    return {row,trailer,date:text(data.released,10)};
  }
  async function load() {
    const resp=await fetch('catalog.json'+query,{cache:'no-store'});
    if(!resp.ok) return;
    const names=await resp.json();
    if(!Array.isArray(names)) return;
    const releases=await Promise.all(names.filter(name=>/^[a-z0-9][a-z0-9-]*\.json$/i.test(name)).map(async name=>{
      try {
        const res=await fetch('releases/'+name+query,{cache:'no-store'});
        if(!res.ok)return;
        return makeArticle(await res.json(), name.slice(0,-5));
      } catch {return;}
    }));
    const games=releases.filter(Boolean).sort((a,b)=>b.date.localeCompare(a.date));
    if(!games.length)return;
    // Preserve a gallery if a visitor has already interacted with it.
    const existing=games.find(g=>g.row.id===pinned.id);
    const focused=pinned.contains(document.activeElement) || document.querySelector('dialog[open]');
    if(existing && !focused) pinned.replaceWith(existing.row);
    const start=list.querySelector('.game');
    const added=games.filter(g=>g!==existing).map(g=>g.row);
    start.before(...added);
    const featured=games.find(g=>g.trailer);
    if(featured)document.querySelector('.hero .button:last-child').href=featured.trailer;
    const anchor=document.getElementById(location.hash.slice(1));
    if(anchor && added.includes(anchor)) anchor.scrollIntoView({behavior:'instant'});
    document.dispatchEvent(new CustomEvent('games-ready',{detail:games.map(g=>g.row).filter(r=>r.isConnected)}));
  }
  load().catch(()=>{}); // Standalone previews and offline visits retain the HTML gallery.
})();
