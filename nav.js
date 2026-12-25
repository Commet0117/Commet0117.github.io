/* 상단 메뉴 펼치기: 마우스는 올리면, 손가락은 처음 누르면, 키보드는 초점이 오면 펼친다 */
(() => {
const items = [...document.querySelectorAll('.nav-item')].filter(item => item.querySelector('.nav-menu'));
let timer, pointer = '';
function show(item) {
  clearTimeout(timer);
  for (const other of items) {
    other.classList.toggle('open', other === item);
    other.querySelector('.nav-top').setAttribute('aria-expanded', other === item);
  }
  if (!item) return;
  // 화면 옆으로 넘치면 그만큼 안쪽으로 옮긴다
  const menu = item.querySelector('.nav-menu');
  menu.style.marginLeft = '';
  const box = menu.getBoundingClientRect(), width = document.documentElement.clientWidth;
  const shift = Math.max(0, 8 - box.left) - Math.max(0, box.right - width + 8);
  if (shift) menu.style.marginLeft = shift + 'px';
}
addEventListener('pointerdown', e => {
  pointer = e.pointerType;
  if (!e.target.closest('.nav-item')) show(null);
}, true);
addEventListener('keydown', () => { pointer = ''; }, true);
for (const item of items) {
  const top = item.querySelector('.nav-top'), links = [...item.querySelectorAll('.nav-menu a')];
  item.addEventListener('pointerenter', e => { if (e.pointerType === 'mouse') show(item); });
  item.addEventListener('pointerleave', e => { if (e.pointerType === 'mouse') timer = setTimeout(show, 140, null); });
  item.addEventListener('focusin', e => { if (!pointer && e.target.matches(':focus-visible')) show(item); });
  item.addEventListener('focusout', e => { if (!pointer && !item.contains(e.relatedTarget)) show(null); });
  top.addEventListener('click', e => {
    if (pointer && pointer !== 'mouse' && !item.classList.contains('open')) { e.preventDefault(); show(item); }
    else if (pointer !== 'mouse') show(null);
  });
  for (const link of links) link.addEventListener('click', () => show(null));
  item.addEventListener('keydown', e => {
    const at = links.indexOf(document.activeElement);
    if (e.key === 'Escape') { top.focus(); show(null); }
    else if (e.key === 'ArrowDown') { show(item); links[(at + 1) % links.length].focus(); }
    else if (e.key === 'ArrowUp' && at >= 0) (links[at - 1] || top).focus();
    else return;
    e.preventDefault();
  });
}
})();
