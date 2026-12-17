import { scenes } from './reading-scenes.js?v=18abba01ee41';

const related = {
  framework:['ipc','runtime'], ipc:['hal','framework'], runtime:['framework','debug'],
  hal:['kernel','audio'], audio:['ipc','hal'], camera:['graphics','hal'],
  graphics:['media','input'], media:['graphics','audio'], input:['kernel','framework'],
  connectivity:['telephony','power'], telephony:['connectivity','hal'], kernel:['input','power'],
  power:['kernel','debug'], storage:['security','build'], security:['build','storage'],
  build:['security','kernel'], debug:['ipc','runtime'], virtualization:['kernel','security']
};

export function question(id,t) {
  if (id==='audio') return t('应用写入声音后，样本怎样到达扬声器？','How do audio samples reach the speaker?');
  if (id==='virtualization') return t('虚拟机里的应用如何访问真实设备？','How does a guest app access a physical device?');
  const title=scenes[id]?.title;
  return title?t(...title):'';
}

export function continueReading(id,domains,t,arrow) {
  const links = related[id].map(key=>{
    const d=domains.find(d=>d.id===key);
    return `<a href="#/domain/${key}"><strong>${t(d.title.zh,d.title.en)}</strong><span>${question(key,t)}</span>${arrow()}</a>`;
  });
  return `<nav class="chapter-next" aria-label="${t('关联专题','Related topics')}"><h2>${t('接着看','Continue reading')}</h2>${links.join('')}</nav>`;
}

// The fixed header takes over only after the in-page contents have scrolled away.
export function bindChapters(t) {
  const nav=document.querySelector('.article-nav-links');
  if(!nav)return;
  const header=document.querySelector('#topbar');
  const picker=document.createElement('select');
  picker.className='chapter-picker';
  picker.setAttribute('aria-label',t('本页导航','On this page'));
  const sections=[];
  for(const button of nav.querySelectorAll('[data-scroll]')){
    const section=document.getElementById(button.dataset.scroll);
    if(!section)continue;
    sections.push(section);
    picker.add(new Option(button.textContent,section.id));
  }
  if(!sections.length)return;
  header.querySelector('.top-left').append(picker);
  const update=()=>{
    const top=header.getBoundingClientRect().bottom;
    picker.hidden=nav.getBoundingClientRect().bottom>top;
    if(document.activeElement!==picker) {
      const index=sections.findLastIndex(section=>section.getBoundingClientRect().top<=top+48);
      picker.selectedIndex=Math.max(0,index);
    }
  };
  picker.onchange=()=>{
    const section=document.getElementById(picker.value);
    section.scrollIntoView();
    section.tabIndex=-1;
    section.focus({preventScroll:true});
  };
  update();
  window.addEventListener('scroll',update);
  window.addEventListener('resize',update);
  return ()=>{window.removeEventListener('scroll',update);window.removeEventListener('resize',update)};
}
