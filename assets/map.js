'use strict';
for (const root of document.querySelectorAll('[data-atlas-map]')) {
  const svg=root.querySelector('svg');
  const original={width:1000,height:397};
  const maxZoom=16;
  let zoom=1, left=0, top=0, drag=null, suppressClick=false;
  const clamp=(v,lo,hi)=>Math.max(lo, Math.min(v,hi));
  function update(){
    const w=original.width/zoom, h=original.height/zoom;
    left=clamp(left,0,original.width-w);
    top=clamp(top,0,original.height-h);
    svg.setAttribute('viewBox',`${left} ${top} ${w} ${h}`);
    // Keep the country dot and its click target the same apparent size while zooming.
    for(const g of svg.querySelectorAll('.dot-scale')) g.setAttribute('transform',`scale(${1/zoom})`);
    root.querySelector('output').textContent=`${Math.round(zoom*100)}%`;
    root.querySelector('[data-zoom="out"]').disabled=zoom<=1;
    root.querySelector('[data-zoom="in"]').disabled=zoom>=maxZoom;
  }
  function localPoint(event){
    const m=svg.getScreenCTM();
    if(!m) return null;
    const pt=svg.createSVGPoint();
    pt.x=event.clientX;
    pt.y=event.clientY;
    return pt.matrixTransform(m.inverse());
  }
  function center(){
    return {x:left+original.width/(2*zoom), y:top+original.height/(2*zoom)};
  }
  function zoomAt(factor, point=center()){
    const next=clamp(zoom*factor,1,maxZoom);
    if(zoom===next) return;
    left=point.x-(point.x-left)*zoom/next;
    top=point.y-(point.y-top)*zoom/next;
    zoom=next;
    update();
  }
  function reset(){ zoom=1;left=0;top=0;update(); }
  svg.addEventListener('wheel',event=>{
    const point=localPoint(event);
    if(!point||!event.deltaY) return;
    event.preventDefault();
    const delta=event.deltaY*(event.deltaMode===1?16:event.deltaMode===2?svg.clientHeight:1);
    zoomAt(Math.exp(-clamp(delta,-600,600)*0.003),point);
  },{passive:false});
  for(const b of root.querySelectorAll('[data-zoom]')) b.addEventListener('click',()=>{
    if(b.dataset.zoom==='reset') reset();
    else zoomAt(b.dataset.zoom==='in'?1.5:1/1.5);
  });
  svg.addEventListener('keydown',event=>{
    const step=original.width/zoom*0.08;
    switch(event.key){
      case '+': case '=': zoomAt(1.5);break;
      case '-': case '−': zoomAt(1/1.5);break;
      case 'Home': reset();break;
      case 'ArrowLeft':left-=step;update();break;
      case 'ArrowRight':left+=step;update();break;
      case 'ArrowUp':top-=step;update();break;
      case 'ArrowDown':top+=step;update();break;
      default:return;
    }
    event.preventDefault();
  });
  svg.addEventListener('pointerdown',event=>{
    suppressClick=false;
    if(event.button!==0 || drag || zoom===1) return;
    const p=localPoint(event);
    if(p) drag={id:event.pointerId,anchor:p,x:event.clientX,y:event.clientY,moved:false};
  });
  svg.addEventListener('pointermove',event=>{
    if(!drag||drag.id!==event.pointerId) return;
    if(!drag.moved){
      if(Math.hypot(event.clientX-drag.x,event.clientY-drag.y)<4) return;
      drag.moved=true;
      svg.setPointerCapture(event.pointerId);
      svg.classList.add('panning');
    }
    const p=localPoint(event);
    if(!p) return;
    left+=drag.anchor.x-p.x;
    top+=drag.anchor.y-p.y;
    update();
  });
  function finish(event){
    if(!drag || drag.id!==event.pointerId) return;
    suppressClick=drag.moved;
    drag=null;
    svg.classList.remove('panning');
    if(svg.hasPointerCapture(event.pointerId)) svg.releasePointerCapture(event.pointerId);
  }
  svg.addEventListener('pointerup',finish);
  svg.addEventListener('pointercancel',finish);
  svg.addEventListener('lostpointercapture',finish);
  svg.addEventListener('pointerleave',event=>{
    if(drag && !drag.moved) finish(event);
  });
  svg.addEventListener('click',event=>{
    if(suppressClick && event.detail!==0){event.preventDefault();event.stopPropagation();}
    suppressClick=false;
  },true);
  root.querySelector('.map-toolbar').hidden=false;
  root.querySelector('#map-help').hidden=false;
  update();
}
for(const browser of document.querySelectorAll('[data-country-browser]')){
  const filter=browser.querySelector('.country-filter');
  const input=filter.querySelector('input');
  const stage=filter.querySelector('select');
  const status=filter.querySelector('[role=status]');
  const groups=[...browser.querySelectorAll('.country-select details')];
  const rows=[...browser.querySelectorAll('.country-select li')];
  const markers=[...browser.querySelectorAll('.country-dot')];
  const folded=s=>s.normalize('NFD').replace(/\p{M}/gu,'').toLowerCase().replace(/[’'‐–-]/g,' ').trim();
  const nl=document.documentElement.lang==='nl';
  function search(){
    const query=folded(input.value);
    const ids=new Set();
    for(const row of rows){
      row.hidden=Boolean((query&&!folded(row.dataset.countryName).includes(query)) ||
        (stage?.value && row.dataset.stage!==stage.value));
      if(!row.hidden) ids.add(row.dataset.country);
    }
    for(const marker of markers){
      const found=ids.has(marker.dataset.country);
      marker.classList.toggle('map-unmatched',!found);
      marker.classList.toggle('map-single-match',Boolean(query&&found&&ids.size===1));
      if(!found) marker.setAttribute('tabindex','-1');
      else marker.removeAttribute('tabindex');
    }
    for(const group of groups){
      group.hidden=!group.querySelector('li:not([hidden])');
      if((query||stage?.value) && !group.hidden) group.open=true;
    }
    status.textContent=(query||stage?.value)?`${ids.size} ${nl?(ids.size===1?'land gevonden':'landen gevonden'):(ids.size===1?'country found':'countries found')}`:'';
  }
  filter.hidden=false;
  input.addEventListener('input',search);
  input.addEventListener('search',search);
  stage?.addEventListener('change',search);
  for(const marker of markers){
    if(!marker.getAttribute('href').startsWith('#country-')) continue;
    marker.addEventListener('click',()=>{
      const row=document.getElementById('country-'+marker.dataset.country);
      if(row) row.closest('details').open=true;
    });
  }
  search();
}
