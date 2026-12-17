import { scenes } from './reading-scenes.js';
import { sourcesFor } from './reading-sources.js';
import { sceneFigure } from './scene.js';

const read = (value,t) => Array.isArray(value) ? t(...value) : value;

function references(keys) {
  const links = sourcesFor(keys).map(({title,url}) =>
    `<a href="${url}" target="_blank" rel="noopener noreferrer">${title} ↗</a>`);
  return `<div class="scene-sources">${links.join('')}</div>`;
}

function compare(notes,t) {
  return `<dl class="atlas-compare">${notes.map(([name,body]) =>
    `<div><dt>${read(name,t)}</dt><dd>${read(body,t)}</dd></div>`).join('')}</dl>`;
}

export function processMap(t) {
  return `${sceneFigure('process',scenes.process,t)}
    <p>${t('Android 17 阅读基线。启动与注册示例对照下列 AOSP 开发分支。系统中的服务名、进程名与类名各有用途，按名称找到服务后，客户端用 Binder 引用调用它。','Android 17 reading baseline. The startup and registration examples use the AOSP development sources below. Service names, process names and class names serve different purposes. Clients use a Binder reference after lookup.')}</p>
    <a class="text-link" href="#/domain/ipc">${t('跟踪一次 Binder 调用','Trace a Binder call')} →</a>
    ${references(scenes.process.refs)}`;
}

export function hasScene(id) {
  return Object.hasOwn(scenes,id);
}

export function readingPage(domain, header, t) {
  const id = domain.id;
  const scene = scenes[id];
  const sections = [
    ['path',t('场景全景','Scenario')],
    ['mechanism',t('关键机制','Mechanism')],
    ['variants',t('版本与设备','Versions & devices')],
    ['references',t('参考资料','References')]
  ];
  return `<div class="audio-page">${header}<div class="reading-layout"><article>
    <section id="path">${sceneFigure(id,scene,t)}</section>
    <section id="mechanism"><h2>${read(scene.notes[0][0],t)}</h2><p>${read(scene.notes[0][1],t)}</p>
    ${compare(scene.notes.slice(1,-2),t)}</section>
    <section id="variants"><h2>${t('版本与设备形态','Versions and device forms')}</h2>${compare(scene.notes.slice(-2),t)}</section>
    <section id="references"><h2>${t('回到原始资料','Go to the source')}</h2>${references(scene.refs)}</section>
    </article><aside class="on-this-page"><span>${t('本页导航','ON THIS PAGE')}</span>
    <nav class="article-nav-links" aria-label="${t('本页章节','Article sections')}">${sections.map(([key,name]) =>
      `<button data-scroll="${key}">${name}</button>`).join('')}</nav></aside></div></div>`;
}
