/* Object constancy at the boundaries of the existing story sections. */
(function storyContinuity() {
  const reduced=matchMedia('(prefers-reduced-motion:reduce)'), desktop=matchMedia('(min-width:981px)');
  const clamp=v=>Math.max(0,Math.min(1,v)), mix=(a,b,t)=>a+(b-a)*t;
  const css=value=>value?.startsWith('var(') ? getComputedStyle(document.documentElement).getPropertyValue(value.slice(4,-1)).trim() : value;
  const general=C.models.filter(d=>d.general!=null && d.price>0);
  const top=d3.least(general,(a,b)=>d3.descending(a.general,b.general)||d3.ascending(a.price,b.price)),  // same tie rule as the pipeline: highest score, then the cheaper model
    cheap=d3.least(general.filter(d=>d.general>=C.thr('general',80)),d=>d.price);
  // Reuse the conclusion's existing comparison as the landing place for the bill dots.
  const summary=d3.select('#message-models').append('svg').attr('viewBox','0 0 640 172').attr('role','img');
  C.describe(summary,'General monthly bills at 100M tokens, 80% of best score: '+top.name+' '+C.fmtUSD(C.bill(top,1e8).total)+'; '+cheap.name+' '+C.fmtUSD(C.bill(cheap,1e8).total)+'.');
  const x=d3.scaleLinear().domain([0,C.bill(top,1e8).total]).range([20,590]);
  [top,cheap].forEach((d,i)=>{
    const g=summary.append('g'), y=50+i*72, fill=i ? 'var(--role-cheap)' : 'var(--role-top)';
    g.append('text').attr('x',20).attr('y',y-22).text(`${i ? 'Cheapest good enough' : 'Top score'} · ${d.name}`);
    g.append('line').attr('x1',20).attr('x2',x(C.bill(d,1e8).total)).attr('y1',y).attr('y2',y).attr('stroke',fill).attr('stroke-width',3);
    const dot=g.append('circle').datum(d).attr('cx',x(C.bill(d,1e8).total)).attr('cy',y).attr('r',6).attr('fill',fill);
    dot.append('title').text(`${d.name}: ${C.fmtUSD(C.bill(d,1e8).total)} / month`);
    g.append('text').attr('x',x(C.bill(d,1e8).total)).attr('y',y+24).attr('text-anchor',i ? 'start' : 'end').text(C.fmtUSD(C.bill(d,1e8).total)+' / month');
  });
  const svg=d3.select(document.body).append('svg').attr('class','story-carry').attr('aria-hidden','true');
  const caption=document.createElement('div');caption.className='story-carry-caption';caption.setAttribute('aria-hidden','true');document.body.appendChild(caption);
  function screenPoint(svg,x,y) {
    const matrix=svg.getScreenCTM();
    return matrix ? {x:matrix.a*x+matrix.c*y+matrix.e,y:matrix.b*x+matrix.d*y+matrix.f,scale:Math.hypot(matrix.a,matrix.b)} : null;
  }
  function marks(selector,line=false) {
    return [...document.querySelectorAll(selector)].flatMap(node=>{
      const d=node.__data__?.m || node.__data__;
      if(!d?.id)return [];
      const p=screenPoint(node,+node.getAttribute(line ? 'x2' : 'cx'),+node.getAttribute(line ? 'y2' : 'cy'));
      if(!p)return [];
      const style=getComputedStyle(node);
      const tail=line ? screenPoint(node,+node.getAttribute('x1'),+node.getAttribute('y1')) : p;
      return [{id:d.id,node,...p,r:line ? 2 : +node.getAttribute('r')*p.scale,color:line ? style.stroke : style.fill==='none' ? style.stroke : style.fill,
        tail:line ? tail.y : p.y,hollow:!line && style.fill==='none',alpha:node.hasAttribute('opacity') ? +node.getAttribute('opacity') : .85}];
    });
  }
  function heroPoints() {
    // Lines provide fallback endpoint coordinates only; they are never carried or hidden.
    const points=new Map(marks('#hero-bg .h-strokes line',true).map(mark=>[mark.id,{...mark,node:null,tail:mark.y}]));
    marks('#hero-bg .h-note circle').forEach(mark=>points.set(mark.id,mark));
    return [...points.values()];
  }
  function evidence(key) {
    const layout=C.evidenceLayouts[key];
    return layout ? layout.points.flatMap(mark=>{
      const p=screenPoint(layout.svg,mark.x,mark.y);
      return p ? [{id:mark.d.id,...p,r:mark.r*p.scale,color:css(mark.color),tail:p.y,alpha:mark.opacity}] : [];
    }) : [];
  }
  const bridges=[
    {from:'#hero-bg',to:'#h-flags svg',selective:true,source:heroPoints,dest:()=>marks('#h-flags circle'),label:'From the market’s price drop to the models behind it.'},
    {from:'#h-sc svg',to:'#i3-chart svg',source:()=>marks('#h-sc circle.dot'),dest:()=>evidence('A'),mute:document.querySelector('#insights .evidence-overlay'),label:'The same models, regrouped by release year. Is the cheaper match a market-wide pattern?'},
    {from:'#i2-chart svg',to:'#message-models svg',source:()=>evidence('C'),dest:()=>marks('#message-models circle'),label:'Bring the comparison together: near-top capability at a smaller monthly bill.'},
    {from:'#message-models svg',to:'#a-sc-general svg',source:()=>marks('#message-models circle'),dest:()=>marks('#a-sc-general circle.dot'),label:'Keep these models in view. Now change the task, threshold, and usage for yourself.'}
  ];
  let frame=0, suppressed=[], muted=[];
  function clear(){
    suppressed.forEach(node=>node.removeAttribute('data-story-carry'));suppressed=[];
    muted.forEach(node=>node.classList.remove('story-carry-muted'));muted=[];
  }
  function update(){
    frame=0;clear();
    if(!desktop.matches || reduced.matches){svg.selectAll('*').remove();caption.classList.remove('on');return;}
    let selected=null;
    bridges.forEach(bridge=>{
      const source=document.querySelector(bridge.from), dest=document.querySelector(bridge.to);
      if(!source || !dest || !dest.getClientRects().length)return;
      const sr=source.getBoundingClientRect(), dr=dest.getBoundingClientRect();
      const center=sr.top+sr.height*.5;
      // Retain the last readable on-screen positions as the paragraph scrolls away.
      if(sr.width && center>innerHeight*.28 && center<innerHeight*.8)bridge.cache=bridge.source();
      const progress=clamp((innerHeight*.97-dr.top)/(innerHeight*.59));
      if(progress>0 && progress<1 && bridge.cache?.length) selected={bridge,progress};
    });
    if(!selected){svg.selectAll('*').remove();caption.classList.remove('on');return;}
    const {bridge,progress}=selected;
    const t=d3.easeCubicInOut(progress), dest=bridge.dest();
    const source=new Map(bridge.cache.map(mark=>[mark.id,mark]));
    const targets=new Map(dest.map(mark=>[mark.id,mark]));
    const landing=bridge.selective ? dest.filter(b=>source.has(b.id)) : dest;
    const entries=landing.map((b,i)=>({key:b.id+'-'+i,id:b.id,a:source.get(b.id)||{...b,alpha:0},b}));
    if(!bridge.selective)source.forEach((a,id)=>{if(!targets.has(id))entries.push({key:'exit-'+id,id,a,b:{...a,alpha:0}});});
    const carriedIds=new Set(entries.map(entry=>entry.id));
    const nativeMarks=bridge.selective
      ? marks('#hero-bg .h-note circle').concat(landing).filter(mark=>carriedIds.has(mark.id))
      : bridge.source().concat(dest);
    nativeMarks.forEach(mark=>{if(mark.node){mark.node.setAttribute('data-story-carry','');suppressed.push(mark.node);}});
    if(bridge.mute){bridge.mute.classList.add('story-carry-muted');muted.push(bridge.mute);}
    // A source endpoint may stand for more than one yearly comparison. It splits into its target roles.
    const moving=svg.selectAll('g').data(entries,d=>d.key).join(enter=>{
      const g=enter.append('g');g.append('line');g.append('circle');return g;
    });
    const travel=bridge.selective ? d3.easeCubicInOut(clamp((progress-.18)/.82)) : t;
    // First call attention to just the next view's models, then settle into its mark size.
    const pulse=bridge.selective ? Math.sin(Math.PI*progress)*8 : 0;
    moving.attr('opacity',d=>mix(d.a.alpha,d.b.alpha,travel));
    moving.select('circle').attr('cx',d=>mix(d.a.x,d.b.x,travel)).attr('cy',d=>mix(d.a.y,d.b.y,travel))
      .attr('r',d=>mix(d.a.r,d.b.r,travel)+pulse).attr('fill',d=>d3.interpolateRgb(d.a.color,d.b.color)(travel))
      .attr('fill-opacity',d=>bridge.selective && d.b.hollow ? 1-travel : 1)
      .attr('stroke',d=>bridge.selective && d.b.hollow ? d.b.color : 'none')
      .attr('stroke-width',bridge.selective ? travel*2 : 0);
    moving.select('line').style('display',bridge.selective ? 'none' : null)
      .attr('x1',d=>mix(d.a.x,d.b.x,t)).attr('x2',d=>mix(d.a.x,d.b.x,t))
      .attr('y1',d=>mix(d.a.tail,d.b.y,t)).attr('y2',d=>mix(d.a.y,d.b.y,t))
      .attr('stroke',d=>d3.interpolateRgb(d.a.color,d.b.color)(t)).attr('stroke-width',mix(1.4,0,t));
    caption.textContent=bridge.label;caption.classList.add('on');
  }
  function schedule(){if(!frame)frame=requestAnimationFrame(update);}
  addEventListener('scroll',schedule,{passive:true});addEventListener('resize',schedule);
  addEventListener('load',schedule);desktop.addEventListener('change',schedule);reduced.addEventListener('change',schedule);
  document.querySelector('main').addEventListener('input',()=>{bridges.forEach(b=>delete b.cache);schedule();});
  document.querySelector('main').addEventListener('click',()=>{bridges.forEach(b=>delete b.cache);schedule();});
  schedule();
})();
