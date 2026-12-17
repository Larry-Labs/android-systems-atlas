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

export function audioExtras(t) {
  const section = id => `<section id="${id}">${sceneFigure(id,scenes[id],t)}${references(scenes[id].refs)}</section>`;
  return `${section('trackBuffer')}
    <p>${t('假设缓冲可容纳 960 帧，已提交 720 帧、已取走 480 帧。此刻排队 240 帧，还有 720 帧可写。按 48 kHz 算，排队的样本相当于 5 ms 音频，下游还有混音和设备缓冲。','A 960-frame buffer with 720 frames committed and 480 consumed holds 240 queued frames and has room for 720 more. At 48 kHz those queued samples span 5 ms. Mixing and device buffering still follow.')}</p>
    ${section('routePath')}${section('capture')}
    <section id="paths"><h2>${t('哪些条件会改变播放路径？','What changes the playback path?')}</h2>
    ${compare([
      [['蓝牙耳机 · A2DP','Bluetooth · A2DP'],['音源 → 协商的编码器 → 蓝牙链路 → 耳机解码。两端协商共同支持的编码格式。这里讨论经典蓝牙媒体播放，通话和 LE Audio 另有协议。','Source → negotiated encoder → Bluetooth link → headset decoder. Both ends need a common codec. This example covers classic media playback. Calls and LE Audio use different profiles.']],
      [['低延迟 · AAudio','Low latency · AAudio'],['设备支持且获准使用 MMAP 时，独占模式允许客户端直接写映射缓冲，共享模式由服务端混音器写入。使用 AAudio 也可能回退到普通路径。','On a supported MMAP path an exclusive client can write the mapped buffer directly. In shared mode the service mixer writes it. AAudio can also fall back to a conventional path.']],
      [['压缩卸载 · Offload','Compressed offload'],['应用提交压缩帧 → 平台解码 → 设备输出。要看格式、音频属性和设备能力。显式请求卸载时，配置不支持可能导致音轨创建失败。','Encoded frames → platform decoder → device. Format, audio attributes and device capabilities matter. An explicit offload request can fail at track creation on an unsupported configuration.']]
    ],t)}
    ${references(['btcodec','aaudio','aaud2','offload'])}</section>`;
}
