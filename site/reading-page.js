import { foundationChapters } from './navigation.js?v=8c6d0d64261c';
import { scenes } from './reading-scenes.js?v=84f3b75ddf62';
import { sourcesFor } from './reading-sources.js?v=8b22e7e856ac';
import { sceneFigure } from './scene.js?v=8373cd05480d';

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
    ${references(scenes.process.refs)}
    <nav class="foundation-route" aria-labelledby="foundation-heading">
      <h3 id="foundation-heading">${t('系统基础 · 从开机到读出加速度','System foundations · From boot to acceleration readings')}</h3>
      <ol>${Object.entries(foundationChapters).map(([key,chapter],i)=>
        `<li><a href="#/domain/${key}"><span>0${i+1}</span>${read(chapter.name,t)}</a></li>`).join('')}</ol>
    </nav>`;
}

export function hasScene(id) {
  return Object.hasOwn(scenes,id);
}

function supplement(key,t) {
  if (!key) return '';
  const scene = scenes[key];
  return `<section>${sceneFigure(key,scene,t)}${compare(scene.notes,t)}</section>`;
}

export function readingPage(domain, header, t) {
  const id = domain.id;
  const scene = scenes[id];
  const {before, path, after} = foundationChapters[id] || {};
  const sections = [
    ...(before ? [[before,read(scenes[before].label,t)]] : []),
    ['path',path ? read(path,t) : t('场景全景','Scenario')],
    ...(after ? [[after,read(scenes[after].label,t)]] : []),
    ['mechanism',t('关键机制','Mechanism')],
    ['variants',t('版本与设备','Versions & devices')],
    ['references',t('参考资料','References')]
  ];
  return `<div class="audio-page">${header}<div class="reading-layout"><article>
    ${supplement(before,t)}
    <section id="path">${sceneFigure(id,scene,t)}</section>
    ${supplement(after,t)}
    <section id="mechanism"><h2>${read(scene.notes[0][0],t)}</h2><p>${read(scene.notes[0][1],t)}</p>
    ${compare(scene.notes.slice(1,-2),t)}
    ${id==='input' ? `<a class="text-link" href="#/domain/hal">${t('追踪加速度传感器的订阅与回调','Follow an accelerometer subscription and its events')} →</a>` : ''}</section>
    <section id="variants"><h2>${t('版本与设备形态','Versions and device forms')}</h2>${compare(scene.notes.slice(-2),t)}</section>
    <section id="references"><h2>${t('回到原始资料','Go to the source')}</h2>${references([before,id,after].filter(Boolean).flatMap(key=>scenes[key].refs))}</section>
    </article><aside class="on-this-page"><span>${t('本页导航','ON THIS PAGE')}</span>
    <nav class="article-nav-links" aria-label="${t('本页章节','Article sections')}">${sections.map(([key,name]) =>
      `<button data-scroll="${key}">${name}</button>`).join('')}</nav></aside></div></div>`;
}

export function audioExtras(t) {
  const section = id => `<section>${sceneFigure(id,scenes[id],t)}${references(scenes[id].refs)}</section>`;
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

export function evolution(t) {
  const changes = [
    ['Android 8','Treble',t('系统与厂商实现之间建立可检查的接口边界。','Checkable interfaces separate system and vendor implementations.')],
    ['Android 10','Mainline',t('部分系统组件可独立更新，具体模块随版本变化。','Selected components can update separately. The set varies by release.')],
    ['Android 11','AIDL HAL',t('支持用稳定 AIDL 定义 HAL。HIDL 从 Android 10 起弃用，存量接口仍需看设备。','Stable AIDL can define HALs. HIDL was deprecated in Android 10. Check existing device interfaces.')],
    ['Android 12','GKI 2.0',t('通用内核与厂商模块通过受约束的模块接口协作，适用性需结合内核版本。','A constrained module interface connects the generic kernel and vendor modules. Check the kernel version.')]
  ];
  return `<div class="audio-page"><section><h2>${t('四次改变系统边界的演进','Four changes to system boundaries')}</h2>
    <div class="version-track version-track-four">${changes.map(([v,n,d])=>`<div><span>${v}</span><strong>${n}</strong><p>${d}</p></div>`).join('')}</div>
    <p>${t('读 Android 17 的设备时，先确认出厂版本，再查模块版本、厂商接口清单和内核分支。升级后的系统版本只回答其中一个问题。','For Android 17 devices, check launch release, module versions, vendor manifests and the kernel branch separately from the installed OS version.')}</p>
    ${references(['treble','vintf','modular','hal','hidl','gki','release'])}</section>
    <section><h2>${t('同一系统，设备的约束在哪里？','How do device constraints differ?')}</h2>
    ${compare([
      [['手机与折叠屏','Phones and foldables'],['窗口尺寸和姿态会变化，界面需要保持任务状态并重新布局。','Resizing or folding can trigger layout changes while the task retains state.']],
      [['电视','TV'],['遥控器主要按焦点导航。输入源还可能由电视输入框架接入。','Remote navigation follows focus. The TV Input Framework can supply additional sources.']],
      [['手表','Watch'],['表盘旁的卡片适合快速查看短信息，布局受圆形小屏约束。','Tiles provide glanceable information on a small, often circular display.']],
      [['车机','Automotive'],['车辆属性经 Vehicle HAL 接入，乘员可分属不同音区。','Vehicle HAL exposes vehicle properties. Occupants can have separate audio zones.']]
    ],t)}
    ${references(['fold','tv','tvhal','wear','carhal','aaos'])}</section>
    <a class="text-link" href="#/qualcomm">${t('查看高通平台实例','Explore Qualcomm examples')} →</a></div>`;
}

export function qualcommReading(t) {
  return `<div class="audio-page"><section>${sceneFigure('fastRpc',scenes.fastRpc,t)}
    ${compare(scenes.fastRpc.notes,t)}${references(scenes.fastRpc.refs)}</section>
    <section><h2>${t('按平台职责继续看','Explore related platform roles')}</h2>
    <div class="scene-sources"><a href="#/domain/audio">${t('音频处理 · ASM 与 AudioReach','Audio processing · ASM and AudioReach')} →</a>
    <a href="#/domain/virtualization">${t('虚拟化 · Gunyah 与 QHEE','Virtualization · Gunyah and QHEE')} →</a>
    <a href="#/domain/kernel">${t('内核与厂商模块','Kernel and vendor modules')} →</a></div></section></div>`;
}
