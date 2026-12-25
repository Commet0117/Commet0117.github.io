/* 상단 메뉴 펼치기: 마우스는 올리면 바로 펼치고 목록 밖으로 나가면 닫는다. 손가락은 처음 누르면, 키보드는 초점이 오면 펼친다 */
(() => {
const items = [...document.querySelectorAll('.nav-item')].filter(item => item.querySelector('.nav-menu'));
let pointer = '';
function show(item) {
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
// 목록에 들어간 뒤에는 목록 박스 밖으로 나가면 바로 닫는다. 메뉴 글자와 목록 사이의 좁은 틈은 되돌아가는 길이라 닫지 않는다
// 아직 들어가기 전에는 메뉴 글자에서 목록으로 비스듬히 내려가는 길까지 열어 둔다
let entered = false;
function inside(item, x, y) {
  const a = item.querySelector('.nav-top').getBoundingClientRect(), b = item.querySelector('.nav-menu').getBoundingClientRect();
  if (x >= b.left && x <= b.right && y >= b.top && y <= b.bottom) return entered = true;
  const [left, right] = entered ? [a.left, a.right] : [Math.min(a.left, b.left), Math.max(a.right, b.right)];
  return x >= left && x <= right && y >= a.top && y <= b.top;
}
addEventListener('pointermove', e => {
  if (e.pointerType !== 'mouse') return;
  const open = items.find(i => i.classList.contains('open')), over = items.find(i => i.querySelector('.nav-top').contains(e.target));
  if (over && over === open) { entered = false; return; }
  // 목록으로 내려가는 길에 옆 메뉴를 스치는 것은 메뉴를 바꾸려는 움직임이 아니다
  if (open && inside(open, e.clientX, e.clientY) && (!over || e.movementY > 0)) return;
  if (!open && !over) return;
  pointer = 'mouse';
  entered = false;
  show(over || null);
});
document.documentElement.addEventListener('mouseleave', () => { if (pointer !== 'touch') show(null); });
for (const item of items) {
  const top = item.querySelector('.nav-top'), links = [...item.querySelectorAll('.nav-menu a')];
  item.addEventListener('focusin', e => { if (!pointer && e.target.matches(':focus-visible')) show(item); });
  item.addEventListener('focusout', e => { if (!pointer && !item.contains(e.relatedTarget)) show(null); });
  top.addEventListener('click', e => {
    if (pointer && pointer !== 'mouse' && !item.classList.contains('open')) { e.preventDefault(); show(item); }
    else if (pointer !== 'mouse') show(null);
  });
  for (const link of links) link.addEventListener('click', () => { if (pointer !== 'mouse') show(null); });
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
