'use strict';
(() => {
  const hall=$('#hall'), action=$('#invoke'), surface=$('#surface'), detail=$('#detail');
  const book=paintingEngine($('#painting')), air=airEngine($('#air')), song=musicController();
  const reduced=matchMedia('(prefers-reduced-motion: reduce)');
  const V={from:0,to:0,amount:0,ox:0,oy:0,t:0,time:0,px:0,py:0,mx:0,my:0,zoom:0,travel:0,shine:0,look:[.3,.25,2.04]};
  let loaded=false,down=null,move=null,soon=null,display=0,study=false,which=0,touring=false,cycle=0,zoomMove=null;
  let last=0,tx=0,ty=0,beam=0,lastStir=0,lastWheel=-5,notice,dirty=true;
  const loop=i=>(i%3+3)%3;
  function size(){
    V.w=hall.clientWidth;V.h=hall.clientHeight;V.small=V.w<=V.h;
    V.still=reduced.matches;V.dpr=Math.min(2.25,devicePixelRatio,Math.sqrt(4600000/(V.w*V.h)));
    dirty=true;
  }
  function message(s){
    const el=$('#feedback');el.textContent=s;el.classList.add('on');clearTimeout(notice);
    notice=setTimeout(()=>el.classList.remove('on'),1650);
  }
  function swap(i){
    const f=forms[i];display=i;hall.dataset.form=String(i);
    $('#domain').textContent=f.title;$('#name').textContent=f.name;
    $('#cname').textContent=f.cn;$('#office').textContent=f.office;
    $$('.cameo').forEach((item,j)=>item.setAttribute('aria-pressed',j===i));
  }
  function tour(v){
    touring=v;cycle=0;
    $('#tour').setAttribute('aria-pressed',v);
    $('#tour').setAttribute('aria-label',v?'暂停巡展':'自动巡展');
    $('#tour').title=(v?'暂停巡展':'自动巡展')+' (P)';
    $('#tour use').setAttribute('href',v?'#pause':'#play');
    $('#tour span').textContent=v?'暂停巡展':'自动巡展';
    $('#tourline').style.opacity=+v;$('#tourline').style.transform='scaleX(0)';
  }
  function startTo(n,x,y){
    V.to=loop(n);V.ox=x;V.oy=y;dirty=true;
  }
  function commit(go,duration){
    move={start:V.time,begin:V.amount,end:+go,duration:V.still?.22:duration};
    if(go)song.hit(V.to);
  }
  function navigate(index,point=null,auto=false){
    if(study||!loaded||down)return;
    if(!auto)tour(false);
    const n=loop(index);
    if(move){soon=n;return}
    if(n===V.from){air.stir(V.mx,V.my,16,V.time);return}
    const [x,y]=point||[V.w*(V.small?.51:.672),V.h*(V.small?.34:.51)];
    startTo(n,x,y);
    commit(true,auto?1.83:1.27);
  }
  function step(dir){
    if(study){focus((which+dir+4)%4);return}
    navigate((soon??(move?V.to:V.from))+dir);
  }
  function shift(dt){
    if(move){
      const q=clamp((V.time-move.start)/move.duration);
      V.amount=mix(move.begin,move.end,ease(q));
      if(q>=1){
        if(move.end){
          V.from=V.to;cycle=0;
        }else V.to=V.from;
        move=null;V.amount=0;dirty=true;
        if(soon!==null){const n=soon;soon=null;navigate(n)}
      }
    }else if(down&&!study){
      const span=V.time-down.start;
      if(down.drag){
        V.amount=mix(V.amount,down.level,1-Math.exp(-dt*22));
      }else{
        const fraction=clamp((span-.095)/1.52);
        if(fraction>0)hall.classList.add('holding');
        V.amount=fraction*(.68+.32*fraction);
        if(fraction>=1){
          V.from=V.to;V.amount=0;down=null;
          hall.classList.remove('holding');song.hit(V.from);dirty=true;
        }
      }
    }else if(touring&&!study){
      cycle+=dt;$('#tourline').style.transform='scaleX('+clamp(cycle/7.65)+')';
      if(cycle>7.65){cycle=0;navigate(V.from+1,null,true)}
    }
    const u=V.amount;
    const k=u<.5?V.from:V.to;
    if(display!==k)swap(k);
    V.travel=V.still?0:Math.sin(u*pi);
    const faded=ease(Math.abs(u-.5)*2.9);
    const el=$('#titles');
    el.style.opacity=faded;
    el.style.transform='translate3d('+((u<.5?-1:1)*(1-faded)*(V.small?17:42)*(V.still?0:1))+'px,0,0)';
    $('#holdline').style.strokeDashoffset=1-u;
    if(zoomMove){
      const a=clamp((V.time-zoomMove.start)/zoomMove.dur),q=a*a*a*(10+a*(-15+6*a));
      V.zoom=mix(zoomMove.z,study?1:0,q);
      V.look=V.look.map((_,j)=>mix(zoomMove.pos[j],zoomMove.dest[j],q));
      if(a>=1){zoomMove=null;dirty=true}
    }
  }
  function point(x,y){
    V.mx=x;V.my=y;tx=clamp(x/V.w)*2-1;ty=clamp(y/V.h)*2-1;
    beam=1;dirty=true;
    if(!V.still&&V.time-lastStir>.034&&loaded){
      air.stir(x,y,down?3:1,V.time);lastStir=V.time;
    }
  }
  // Each ornament is an unobtrusive second way into the relevant close-up.
  const anchors=[
    [[.3,.25,.13],[.319,.075,.125],[.365,.563,.095],[.547,.851,.13]],
    [[.335,.282,.125],[.405,.11,.16],[.432,.572,.142],[.639,.656,.089]],
    [[.274,.245,.13],[.305,.095,.127],[.413,.575,.099],[.486,.857,.14]]
  ];
  function detailAt(x,y){
    if(study||move||V.zoom>.4)return -1;
    const [left,top,s]=region(V.from,V).fig;
    let nearest=-1,lim=1;
    anchors[V.from].forEach(([cx,cy,r],i)=>{
      const d=Math.hypot((x-left)/s-cx,(y-top)/s-cy)/r;
      if(d<lim){nearest=i;lim=d}
    });
    return nearest;
  }
  function press(id,x,y,key,button){
    if(move||down||!loaded)return;
    tour(false);
    down={id,x,y,key,button,start:V.time,level:0,drag:false,dx:0,dy:0,hot:button||key?-1:detailAt(x,y)};
    if(!study)startTo(V.from+1,x,y);
    if(!V.still)air.stir(x,y,27,V.time);
    point(x,y);
  }
  function release(id,cancel=false) {
    if(down?.id!==id)return;
    const a=down;down=null;
    hall.classList.remove('holding');
    if(study){
      if(cancel)return;
      if(Math.abs(a.dx)>34)step(a.dx<0?1:-1);
      else if(Math.abs(a.dx)<8&&V.time-a.start<.42)toggleDetail();
      return;
    }
    const quick=V.time-a.start<.32&&!a.drag;
    const go=!cancel&&(a.drag?(Math.abs(a.dx)>Math.min(86,V.w*.13)||V.amount>.3)
      :((a.button||a.key)&&quick)||V.amount>.944);
    if(quick&&!go&&!cancel&&Math.hypot(a.dx,a.dy)<11) {
      if(a.hot>=0){
        V.amount=0;V.to=V.from;toggleDetail(a.hot);return;
      }
      message('按住画面，幻化神相');
    }
    commit(go,go?Math.max(.36,1.18*(1-V.amount)):Math.max(.16,V.amount*.86));
  }
  for(const target of [action,surface]){
    target.addEventListener('pointerdown',e=>{
      if(!e.isPrimary||e.button!==0||move||!loaded)return;
      e.preventDefault();target.setPointerCapture(e.pointerId);
      press(e.pointerId,e.clientX,e.clientY,false,target===action);
    });
    target.addEventListener('contextmenu',e=>e.preventDefault());
    target.addEventListener('pointerup',e=>release(e.pointerId));
    target.addEventListener('pointercancel',e=>release(e.pointerId,true));
    target.addEventListener('lostpointercapture',e=>release(e.pointerId,true));
  }
  action.addEventListener('click',e=>{if(e.detail===0&&!down&&!move)step(1)});
  window.addEventListener('pointermove',e=>{
    if(!e.isPrimary)return;
    point(e.clientX,e.clientY);
    if(!down)surface.style.cursor=detailAt(e.clientX,e.clientY)>=0?'zoom-in':'';
    if(down&&down.id===e.pointerId){
      const dx=down.dx=e.clientX-down.x,dy=down.dy=e.clientY-down.y;
      if(!study&&!down.button&&(down.drag||Math.abs(dx)>19&&Math.abs(dx)>Math.abs(dy)*.84&&V.amount<.19)){
        down.drag=true;
        if(!down.dir)down.dir=dx<0?1:-1;
        if(V.amount<.03&&Math.abs(dx)>10)down.dir=dx<0?1:-1;
        V.to=loop(V.from+down.dir);
        down.level=clamp(-dx*down.dir/(V.w*.53),0,.953);
      }
    }
  },{passive:true});
  document.documentElement.addEventListener('pointerleave',()=>{tx=0;ty=0;beam=0});
  window.addEventListener('blur',()=>{if(down)release(down.id,true)});
  document.addEventListener('visibilitychange',()=>{last=0;if(document.hidden&&down)release(down.id,true)});
  window.addEventListener('wheel',e=>{
    if(e.ctrlKey||e.metaKey||Math.hypot(e.deltaX,e.deltaY)<7||move||down||V.time-lastWheel<.82)return;
    const dy=Math.abs(e.deltaX)>Math.abs(e.deltaY)?e.deltaX:e.deltaY;
    lastWheel=V.time;step(dy>0?1:-1);
  },{passive:true});
  function focus(idx,enter=false){
    const f=forms[V.from],entry=f.details[idx],dest=entry.slice(3);
    which=idx;
    if(enter)V.look=[...dest];
    zoomMove={z:V.zoom,pos:V.look.slice(),start:V.time,dest,dur:V.still?.13:enter?1.24:1.03};
    $('.copy h2').textContent=entry[1];$('.copy p').textContent=entry[2];
    $('.copy').getAnimations().forEach(a=>a.cancel());
    if(!V.still)$('.copy').animate([{opacity:0,transform:'translateY(11px)'},{opacity:1,transform:'translateY(0)'}],{duration:620,easing:'ease-out'});
    for(let q of ['.tabs button','.focusrail button'])$$(q).forEach((item,j)=>item.setAttribute('aria-pressed',j===idx));
    song.hit(V.from,true);dirty=true;
  }
  function toggleDetail(initial=0){
    if(move||down||!loaded)return;
    tour(false);study=!study;
    surface.style.cursor='';
    hall.classList.toggle('magnified',study);
    for(const node of [$('.hero'),$('footer'),$('#tour')])node.inert=study;
    detail.inert=!study;detail.setAttribute('aria-hidden',String(!study));
    if(study){
      const f=forms[V.from];
      $('#detailName').textContent=f.name+'   ·   '+f.cn;
      for(let rail of [false,true]){
        const row=$(rail?'.focusrail':'.tabs');row.replaceChildren();
        f.details.forEach(([tab,title,_,x,y],idx)=>{
          const el=document.createElement('button');el.type='button';el.setAttribute('aria-label',tab+' · '+title);
          if(rail){
            const img=$$('.cameo img')[V.from].cloneNode();img.style.left=(50+(.5-x)*355)+'%';
            img.style.top=(50+(.5-y)*355*1.26)+'%';el.title=title;el.append(img);
          }else el.textContent=tab;
          el.addEventListener('click',()=>focus(idx));row.append(el);
        });
      }
      focus(typeof initial==='number'?initial:0,true);
      if(document.activeElement.closest('footer'))hall.focus({preventScroll:true});
    }else{
      zoomMove={z:V.zoom,pos:V.look.slice(),start:V.time,dest:V.look.slice(),dur:V.still?.1:.94};
      hall.focus({preventScroll:true});
    }
    dirty=true;
  }
  $('#inspect').addEventListener('click',toggleDetail);
  $('#leave').addEventListener('click',toggleDetail);
  $('.prev').addEventListener('click',()=>step(-1));$('.next').addEventListener('click',()=>step(1));
  $$('.cameo').forEach((b,i)=>b.addEventListener('click',()=>navigate(i)));
  $('#tour').addEventListener('click',()=>tour(!touring));
  $('#sound').addEventListener('click',async()=>{
    try{
      const on=await song.toggle();const b=$('#sound');b.setAttribute('aria-pressed',on);
      b.setAttribute('aria-label',on?'关闭音乐':'打开音乐');b.title=(on?'关闭音乐':'打开音乐')+' (M)';
      message(on?'琴声已开启':'已静音');
    }catch{message('当前浏览器无法播放音乐')}
  });
  function onScreen(){
    const b=$('#screen'),max=!!document.fullscreenElement;
    $('use[href="#'+(max?'expand':'contract')+'"]')?.setAttribute('href',max?'#contract':'#expand');
    b.title=(max?'退出全屏':'全屏')+' (F)';b.setAttribute('aria-label',max?'退出全屏':'全屏');size();
  }
  if(!document.fullscreenEnabled)$('#screen').hidden=true;
  $('#screen').addEventListener('click',async()=>{
    try{
      if(document.fullscreenElement)await document.exitFullscreen();
      else await document.documentElement.requestFullscreen();
    }catch{message('此窗口不支持全屏显示')}
  });
  document.addEventListener('fullscreenchange',onScreen);
  window.addEventListener('keydown',e=>{
    if(e.altKey||e.ctrlKey||e.metaKey||e.repeat||!loaded)return;
    if(e.code==='Space'){
      if(e.target.closest('button')&&e.target!==action&&e.target.matches(':focus-visible'))return;
      e.preventDefault();
      if(study){step(1);return}
      const r=$('.disc').getBoundingClientRect();
      press('space',r.left+r.width/2,r.top+r.height/2,true,true);return;
    }
    if(['ArrowLeft','ArrowRight','ArrowDown','ArrowUp'].includes(e.code)){
      e.preventDefault();step(e.code==='ArrowLeft'||e.code==='ArrowUp'?-1:1);return;
    }
    const key=e.key.toLowerCase();
    if(key==='escape'){
      if(study)toggleDetail();else if(down)release(down.id,true);else if(touring)tour(false);
    }else if(key==='d')toggleDetail();
    else if(key==='m')$('#sound').click();
    else if(key==='f'&&document.fullscreenEnabled)$('#screen').click();
    else if(key==='p'&&!study)tour(!touring);
    else if(/^[1-4]$/.test(key)){if(study)focus(+key-1);else if(key!=='4')navigate(+key-1)}
  });
  window.addEventListener('keyup',e=>{if(e.code==='Space')release('space')});
  function tick(now){
    requestAnimationFrame(tick);
    if(!loaded||document.hidden)return;
    let dt=last?clamp((now-last)*.001,0,.12):0;
    if(last&&dt<.011)return;
    last=now;V.time+=dt;V.t=V.still?.5:V.time;
    V.px=mix(V.px,tx,1-Math.exp(-dt*3.45));V.py=mix(V.py,ty,1-Math.exp(-dt*3.45));
    V.shine=mix(V.shine,beam,1-Math.exp(-dt*9));beam*=Math.exp(-dt*.72);
    shift(dt);
    if(!V.still||dirty||move||down||zoomMove){book.draw(V);air.draw(V);dirty=false}
  }
  size();window.addEventListener('resize',size);reduced.addEventListener('change',size);
  const init=async()=>{
    try{
      await Promise.all([book.load(),document.fonts.ready]);size();
      loaded=true;book.draw(V);air.draw(V);hall.classList.add('ready');requestAnimationFrame(tick);
    }catch(err){
      console.error(err);$('#feedback').textContent='画作未能载入，请检查文件是否完整后重新打开';$('#feedback').classList.add('on');
    }
  };
  init();
})();
