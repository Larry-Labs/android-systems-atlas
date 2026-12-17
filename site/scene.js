import { closeDiagramPopover, isDiagramPopoverAnchor, showDiagramPopover } from './diagram-popover.js?v=655201ea9200';
import { sourcesFor } from './reading-sources.js?v=8b22e7e856ac';

// The two columns share a row boundary. Links run in the gutters between adjacent nodes.
const wide={width:908,columns:[166,614],nodeWidth:254,nodeHeight:74,rowPitch:160,top:42};
const narrow={width:400,columns:[9,243],nodeWidth:148,nodeHeight:82,rowPitch:186,top:38};
const scenes = new Map();
const preferences = new Map();
const reduce = matchMedia('(prefers-reduced-motion: reduce)');
const escape = text => String(text).replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;').replaceAll('"', '&quot;');
const read = (value, t) => Array.isArray(value) ? t(...value) : value;

function connector(from, to, paired, layout) {
  const {columns,nodeHeight,nodeWidth,width}=layout;
  const compact=layout===narrow;
  const offset = paired ? (compact?9:16) : 0;
  if (from.y === to.y) {
    const right = from.x < to.x;
    const y = from.y + nodeHeight / 2 + (right ? -offset : offset);
    return {
      path: `M${right ? from.x + nodeWidth : from.x} ${y} H${right ? to.x : to.x + nodeWidth}`,
      x: (columns[0] + columns[1] + nodeWidth) / 2, y: y + (right ? -9 : 19)
    };
  }
  if (from.x !== to.x) {
    const mid = (from.y + nodeHeight + to.y) / 2;
    // Keep diagonal links between the inner corners, clear of both vertical lanes.
    const margin = compact ? 9 : 25;
    const inset = from.x < to.x ? nodeWidth-margin : margin;
    return {path:`M${from.x+inset} ${from.y+nodeHeight} V${mid} H${to.x+nodeWidth-inset} V${to.y}`,
      x:compact?width/2:517,y:mid-9};
  }
  const down = from.y < to.y;
  const x = from.x + nodeWidth / 2 + (down ? -offset : offset);
  // On the inside lane of a pair leave room for the cross-column link.
  const inner = paired && (down ? from.x===columns[1] : from.x===columns[0]);
  const gap = inner ? 29 : 39;
  if(compact) return {
    labelWidth:inner ? 50 : 68,
    path:`M${x} ${down?from.y+nodeHeight:from.y} V${down?to.y:to.y+nodeHeight}`,
    x:x+(down?-gap:gap), y:(from.y+nodeHeight+to.y)/2+2
  };
  return {
    path: `M${x} ${down ? from.y + nodeHeight : from.y} V${down ? to.y : to.y + nodeHeight}`,
    x: x + (paired && down ? -16 : 16), y: (from.y + nodeHeight + to.y) / 2 + 4,
    anchor: paired && down ? 'end' : 'start'
  };
}

const palette = {data:'#25756b', control:'#a16c2c', reply:'#527d99', relation:'#637b70'};
// Keep both participants visible. Wrap labels inside their own lane on narrow screens.
const measure=document.createElement('canvas').getContext('2d');
function compactText(value,x,y,width,style,stroke=false) {
  const size=style==='map-node-title'?15:13;
  measure.font=(size===15?'bold ':'')+size+'px sans-serif';
  const units=value.match(/[a-zA-Z0-9_.]+|./gu)||[];
  let lines=[''];
  for (const word of units) {
    const line=lines.at(-1)+word;
    if (lines.length===1 && lines[0] && measure.measureText(line).width>width) lines.push(word.trimStart());
    else lines[lines.length-1]=line;
  }
  const spans=lines.map((line,i)=>{
    const fit=measure.measureText(line).width>width-3?` textLength="${width-3}" lengthAdjust="spacingAndGlyphs"`:'';
    return `<tspan x="${x}" dy="${i?size+2:0}"${fit}>${escape(line.trim())}</tspan>`;
  });
  return `<text class="${style}" text-anchor="middle" y="${y-(lines.length-1)*8}"${stroke?' paint-order="stroke"':''}>${spans.join('')}</text>`;
}

function canvas(id, scene, t, compact=false) {
  const layout=compact?narrow:wide;
  const {width,columns,nodeWidth,nodeHeight,top,rowPitch}=layout;
  const label = value => escape(read(value,t));
  const points = new Map();
  const bands = scene.rows.map(([title, left, right], row) => {
    const y = top + row * rowPitch;
    for (const [col, node] of [left, right].entries()) {
      points.set(node.id, {...node, x: columns[col], y});
    }
    if(compact)return `<rect class="map-band ${row%2?'native-band':''}" x="3" y="${y-32}" width="394" height="122" rx="12"/>
      <text x="200" y="${y-11}" text-anchor="middle" class="scene-tier">${label(title)}</text>`;
    return `<rect class="map-band ${row % 2 ? 'native-band' : ''}" x="16" y="${y-20}" width="876" height="114" rx="14"/>
      <text x="34" y="${y+42}" class="scene-tier">${label(title)}</text>`;
  }).join('');
  const kinds = [...new Set(scene.edges.map(edge => edge.kind))];
  const markers = kinds.map(kind => `<marker id="${id}-arrow-${kind}" viewBox="0 0 12 12" refX="10" refY="6" markerWidth="8" markerHeight="8" orient="auto">
    <path d="M1 1 L10 6 L1 11" fill="none" stroke="${palette[kind]}" stroke-width="1.8"/></marker>`).join('');
  const edges = scene.edges.map((edge, index) => {
    const {from, to, kind, title} = edge;
    const a = points.get(from), b = points.get(to);
    const paired = scene.edges.some(other => other.from === to && other.to === from);
    const line = connector(a,b,paired,layout);
    const horizontal=a.y===b.y;
    const diagonal=a.x!==b.x && !horizontal;
    const edgeText=compact?compactText(read(title,t),line.x,
      line.y+(horizontal?(a.x<b.x?-4:4):0),diagonal?155:horizontal?76:line.labelWidth,'edge-label',true):`<text class="edge-label" x="${line.x}" y="${line.y}" text-anchor="${line.anchor || 'middle'}">${label(title)}</text>`;
    const arrow = kind === 'relation' ? '' : `marker-end="url(#${id}-arrow-${kind})"`;
    const motion = kind === 'data' && !reduce.matches && scene.flow !== false
      ? `<circle class="scene-dot" r="4"><animateMotion path="${line.path}" dur="3.4s" repeatCount="indefinite"/></circle>` : '';
    return `<g role="button" tabindex="0" aria-haspopup="dialog" aria-expanded="false" class="map-edge ${kind}" data-scene-edge="${index}"
        aria-label="${label(a.title)} · ${label(title)} · ${label(b.title)}">
      <path d="${line.path}" class="edge-hit"/><path d="${line.path}" class="edge-line" ${arrow}/>
      ${motion}${edgeText}</g>`;
  }).join('');
  const nodes = [...points.values()].map(({x,y,id,title,sub}) =>
    `<g role="button" tabindex="0" aria-haspopup="dialog" aria-expanded="false" class="map-node" data-scene-node="${id}" aria-label="${label(title)} · ${label(sub)}">
      <rect x="${x}" y="${y}" width="${nodeWidth}" height="${nodeHeight}" rx="10"/>
      ${compact?compactText(read(title,t),x+nodeWidth/2,y+26,nodeWidth-8,'map-node-title')+
        compactText(read(sub,t),x+nodeWidth/2,y+61,nodeWidth-8,'map-node-sub'):`
      <text class="map-node-title" x="${x+nodeWidth/2}" y="${y+31}">${label(title)}</text>
      <text class="map-node-sub" x="${x+nodeWidth/2}" y="${y+54}">${label(sub)}</text>`}</g>`).join('');
  return `<svg class="scene-canvas${compact?' compact':''}" viewBox="0 0 ${width} ${rowPitch * scene.rows.length - (compact?48:2)}" role="group" aria-label="${label(scene.title)}">
    <title>${label(scene.title)}</title><desc>${label(scene.summary)}</desc><defs>${markers}</defs>${bands}${edges}${nodes}</svg>`;
}

export function sceneFigure(id, scene, t) {
  scenes.set(id, scene);
  const state = preferences.get(id) || {view:'both', paused:false};
  preferences.set(id,state);
  const names = {
    data: t('数据','Data'), control: t('控制','Control'),
    reply: t('返回 / 反馈','Reply / feedback'), relation: t('关联','Relation')
  };
  const marks = {data:'━▶',control:'┄▶',reply:'···▶',relation:'──'};
  const used = Object.keys(names).filter(kind => scene.edges.some(e => e.kind === kind));
  const views = {both:t('完整关系','All paths')};
  for (const kind of used) views[kind] = names[kind];
  const filters = used.length < 2 ? '' : Object.entries(views).map(([key,label]) =>
    `<button data-scene-view="${key}" aria-pressed="${state.view === key}">${label}</button>`).join('');
  const play = used.includes('data') && scene.flow !== false;
  return `<figure class="audio-flow scene-figure" id="${id}">
    <div class="architecture-lab scene" data-scene="${id}" data-view="${state.view}" data-paused="${state.paused}">
      <div class="architecture-intro"><h2>${escape(read(scene.title,t))}</h2><p>${escape(read(scene.summary,t))}</p></div>
      <div class="map-toolbar"><div class="lab-options" role="group" aria-label="${t('筛选连线','Filter connections')}">${filters}</div>
      <div class="map-actions"><button class="subtle-button" data-scene-size aria-pressed="false">${t('放大细节','Zoom in')}</button>${play ? `<button class="subtle-button" data-scene-play ${reduce.matches?'hidden':''}>${state.paused?t('继续动画','Resume'):t('暂停动画','Pause')}</button>` : ''}
        <button class="subtle-button" data-scene-expand aria-label="${t('放大图','Expand diagram')} · ${escape(read(scene.title,t))}" aria-expanded="false">${t('放大图 ↗','Expand diagram ↗')}</button></div></div>
      <div class="map-legend">${used.map(k=>`<span class="${k}">${marks[k]} ${names[k]}</span>`).join('')}</div>
      <div class="architecture-viewport" role="region" tabindex="0" aria-label="${escape(read(scene.title,t))}">${canvas(id,scene,t,innerWidth<840)}</div>
    </div></figure>`;
}

function fitScene(root,t) {
  const view=root.querySelector('.architecture-viewport');
  const compact=view.clientWidth<730 && !root.classList.contains('detail-size');
  if (compact===view.firstElementChild.classList.contains('compact')) return;
  const id=root.dataset.scene;
  view.innerHTML=canvas(id,scenes.get(id),t,compact);
}

export function observeScenes(t) {
  const observer=new ResizeObserver(entries=>{
    for (const {target} of entries) if(target.isConnected)fitScene(target,t);
  });
  for(const root of document.querySelectorAll('[data-scene]')) {
    fitScene(root,t);
    observer.observe(root);
  }
  return ()=>observer.disconnect();
}

function expand(root, button, t) {
  const dialog = root.closest('dialog');
  if (dialog) {
    dialog.close();
    dialog.before(root);
    dialog.remove();
  } else {
    const modal = document.createElement('dialog');
    modal.className = 'diagram-fullscreen';
    modal.setAttribute('aria-label',root.querySelector('h2').textContent);
    root.before(modal);
    modal.append(root);
    modal.addEventListener('cancel', event => {
      event.preventDefault();
      expand(root,button,t);
    });
    modal.showModal();
  }
  root.classList.toggle('expanded', !dialog);
  root.classList.remove('detail-size');
  const zoom=root.querySelector('[data-scene-size]');
  zoom.textContent=t('放大细节','Zoom in');
  zoom.setAttribute('aria-pressed','false');
  fitScene(root,t);
  root.querySelector('.architecture-viewport').scrollTo(0,0);
  button.setAttribute('aria-expanded',String(!dialog));
  button.textContent = dialog ? t('放大图 ↗','Expand diagram ↗') : t('退出全屏 ↙','Exit full screen ↙');
  button.setAttribute('aria-label',button.textContent+' · '+root.querySelector('h2').textContent);
  button.focus({preventScroll:true});
}

export function handleScene(target, annotate, t) {
  const root = target.closest('[data-scene]');
  if (!root || target.closest('#diagram-popover,#term-popover')) return false;
  const scene = scenes.get(root.dataset.scene);
  const state = preferences.get(root.dataset.scene);
  if (isDiagramPopoverAnchor(target)) {
    closeDiagramPopover({restoreFocus:true});
    return true;
  }
  closeDiagramPopover();
  if (target.hasAttribute('data-scene-size')) {
    const detail=root.classList.toggle('detail-size');
    target.setAttribute('aria-pressed',String(detail));
    target.textContent=detail?t('适应宽度','Fit width'):t('放大细节','Zoom in');
    fitScene(root,t);
  } else if (target.hasAttribute('data-scene-expand')) {
    expand(root,target,t);
  } else if (target.hasAttribute('data-scene-play')) {
    state.paused = !state.paused;
    root.dataset.paused = String(state.paused);
    target.textContent = state.paused ? t('继续动画','Resume') : t('暂停动画','Pause');
  } else if (target.dataset.sceneView) {
    state.view = root.dataset.view = target.dataset.sceneView;
    for (const button of root.querySelectorAll('[data-scene-view]')) {
      button.setAttribute('aria-pressed',String(button === target));
    }
  } else {
    const node = target.dataset.sceneNode;
    const item = node ? scene.rows.flat().find(entry=>entry.id===node) : scene.edges[target.dataset.sceneEdge];
    if (!item) return false;
    showDiagramPopover(target,{
      label:node ? t('组件解释','Component') : t('连线解释','Connection'),
      title:read(item.title,t), text:read(item.detail,t), sources:sourcesFor(item.refs || scene.refs)
    },annotate,t);
  }
  return true;
}

reduce.addEventListener('change',()=>{
  for (const root of document.querySelectorAll('[data-scene]')) {
    const button = root.querySelector('[data-scene-play]');
    if (!button) continue;
    button.hidden = reduce.matches;
    const id = root.dataset.scene;
    const t = (zh,en) => document.documentElement.lang === 'en' ? en : zh;
    root.querySelector('.architecture-viewport').innerHTML = canvas(id,scenes.get(id),t,root.querySelector('.scene-canvas').classList.contains('compact'));
  }
});
