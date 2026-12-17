// A compact label is another rendering of the same focusable node.
export function shortLabel(node,label) {
  const units=Array.from(label).reduce((sum,c)=>sum+(c.charCodeAt(0)>255?1:.58),0);
  const font=Math.min(36,(node.w-14)/units);
  return `<text class="compact-name" aria-hidden="true" text-anchor="middle" font-size="${font}" textLength="${Math.min(node.w-14,font*units)}" lengthAdjust="spacingAndGlyphs" x="${node.x+node.w/2}" y="${node.y+node.h/2+font*.34}">${label}</text>`;
}

export function sizeControl(t) {
  return `<button class="subtle-button" data-size-toggle aria-pressed="false">${t('放大细节','Zoom in')}</button>`;
}

export function changeSize(root,detail,t){
  const button=root.querySelector('[data-size-toggle]');
  button.setAttribute('aria-pressed',String(detail));
  button.textContent=detail?t('适应宽度','Fit width'):t('放大细节','Zoom in');
  root.classList.toggle('detail-size',detail);
}
