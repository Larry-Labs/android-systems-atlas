import { closeDiagramPopover, isDiagramPopoverAnchor, showDiagramPopover } from './diagram-popover.js?v=86472de1c5f2';
import { sourcesFor } from './reading-sources.js?v=c434a289c80b';

// The two columns share a row boundary. Links run in the gutters between adjacent nodes.
const columns = [166, 614];
const nodeWidth = 254;
const nodeHeight = 74;
const rowPitch = 160;
const top = 42;
const scenes = new Map();
const preferences = new Map();
const reduce = matchMedia('(prefers-reduced-motion: reduce)');
const escape = text => String(text).replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;').replaceAll('"', '&quot;');
const read = (value, t) => Array.isArray(value) ? t(...value) : value;

function connector(from, to, paired) {
  const offset = paired ? 16 : 0;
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
    return {path:`M${from.x+25} ${from.y+nodeHeight} V${mid} H${to.x+nodeWidth-25} V${to.y}`,
      x:517,y:mid-9};
  }
  const down = from.y < to.y;
  const x = from.x + nodeWidth / 2 + (down ? -offset : offset);
  return {
    path: `M${x} ${down ? from.y + nodeHeight : from.y} V${down ? to.y : to.y + nodeHeight}`,
    x: x + (paired && down ? -16 : 16), y: (from.y + nodeHeight + to.y) / 2 + 4,
    anchor: paired && down ? 'end' : 'start'
  };
}

const palette = {data:'#25756b', control:'#a16c2c', reply:'#527d99', relation:'#637b70'};
function canvas(id, scene, t) {
  const label = value => escape(read(value,t));
  const points = new Map();
  const bands = scene.rows.map(([title, left, right], row) => {
    const y = top + row * rowPitch;
    for (const [col, node] of [left, right].entries()) {
      points.set(node.id, {...node, x: columns[col], y});
    }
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
    const line = connector(a,b,paired);
    const arrow = kind === 'relation' ? '' : `marker-end="url(#${id}-arrow-${kind})"`;
    const motion = kind === 'data' && !reduce.matches && scene.flow !== false
      ? `<circle class="scene-dot" r="4"><animateMotion path="${line.path}" dur="3.4s" repeatCount="indefinite"/></circle>` : '';
    return `<g role="button" tabindex="0" aria-haspopup="dialog" aria-expanded="false" class="map-edge ${kind}" data-scene-edge="${index}"
        aria-label="${label(a.title)} · ${label(title)} · ${label(b.title)}">
      <path d="${line.path}" class="edge-hit"/><path d="${line.path}" class="edge-line" ${arrow}/>
      ${motion}<text class="edge-label" x="${line.x}" y="${line.y}" text-anchor="${line.anchor || 'middle'}">${label(title)}</text></g>`;
  }).join('');
  const nodes = [...points.values()].map(({x,y,id,title,sub}) =>
    `<g role="button" tabindex="0" aria-haspopup="dialog" aria-expanded="false" class="map-node" data-scene-node="${id}" aria-label="${label(title)} · ${label(sub)}">
      <rect x="${x}" y="${y}" width="${nodeWidth}" height="${nodeHeight}" rx="10"/>
      <text class="map-node-title" x="${x+nodeWidth/2}" y="${y+31}">${label(title)}</text>
      <text class="map-node-sub" x="${x+nodeWidth/2}" y="${y+54}">${label(sub)}</text></g>`).join('');
  return `<svg class="scene-canvas" viewBox="0 0 908 ${rowPitch * scene.rows.length - 2}" role="group" aria-label="${label(scene.title)}">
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
      <div class="map-actions">${play ? `<button class="subtle-button" data-scene-play ${reduce.matches?'hidden':''}>${state.paused?t('继续动画','Resume'):t('暂停动画','Pause')}</button>` : ''}
        <button class="subtle-button" data-scene-expand aria-expanded="false">${t('放大图 ↗','Expand diagram ↗')}</button></div></div>
      <div class="map-legend">${used.map(k=>`<span class="${k}">${marks[k]} ${names[k]}</span>`).join('')}</div>
      <div class="architecture-viewport" role="region" tabindex="0" aria-label="${escape(read(scene.title,t))}">${canvas(id,scene,t)}</div>
    </div></figure>`;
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
  button.setAttribute('aria-expanded',String(!dialog));
  button.textContent = dialog ? t('放大图 ↗','Expand diagram ↗') : t('退出全屏 ↙','Exit full screen ↙');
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
  if (target.hasAttribute('data-scene-expand')) {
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
    root.querySelector('.architecture-viewport').innerHTML = canvas(id,scenes.get(id),t);
  }
});
