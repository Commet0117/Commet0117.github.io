/* AI 개발 페이지: 플레이 기록 재생, 수정 전후 비교, 작업 순서 화살표, 빌드와 커밋 기록 */
(() => {
const $ = id => document.getElementById(id);

// 플레이 기록 [초, X, Z]. 사진마다 함께 기록된 좌표와 이동 명령의 시작, 도착 시각
const track = [[3,8.3,45],[3.5,8.3,45],[4.3,7.7,43.7],[6,7.7,43.7],[7.2,7.5,41.5],[9.3,7.5,41.5],[9.9,8.4,40.8],[12,8.4,40.8],[13,10,40.6],[15,17.1,40.4],[17,24.4,40.2],[18,29.7,40],[20,29.7,40],[21,30.5,39.8],[22.7,34.3,39],[25.7,34.4,39],[26.4,35.5,38.7],[37.5,35.5,38.7],[39,36.8,37.8],[40.7,38.8,34.3],[44.8,38.8,34.3],[47,38.9,31.4],[48.1,39,28.3],[50.8,39,28.3],[51.9,38.9,30.2],[65,38.9,30.2]];
const log = [[3,'손전등을 켜고 101호 문으로 갑니다'],[4.5,'문을 엽니다'],[7.2,'문 앞에 나온 광대를 봅니다'],[9.3,'광대가 있던 자리로 다가갑니다'],[12,'서관 복도를 동쪽으로 달립니다'],[18,'갈림길에 선 광대를 확인합니다'],[25.7,'광대 바로 옆에 서서 기다립니다'],[30.4,'돌아섰다가 다시 봅니다'],[37.5,'광대 자리를 지나 남쪽 복도로 갑니다'],[48.7,'인벤토리와 메뉴 키를 연달아 누릅니다'],[55.9,'쫓아올 광대를 기다립니다'],[59.9,'갈림길의 광대가 남아 있는지 봅니다']];
const start = 3, end = 65, SPEED = 4;
const y = z => 49 - z;
const shots = Array.from({length:31}, (_, i) => 'media/ai/replay/' + String(i + 1).padStart(2, '0') + '.webp');
const shot = $('ai-shot'), seek = $('ai-seek'), play = $('ai-play');
$('ai-plan').setAttribute('d', 'M' + track.map(p => p[1] + ' ' + y(p[2])).join('L'));
$('ai-log').innerHTML = log.map(([t, text]) => `<li><button type="button" data-t="${t}"><time>${Math.round(t)}초</time><span>${text}</span></button></li>`).join('');
const rows = [...$('ai-log').querySelectorAll('button')];
let now = 19, timer = 0, last = 0, loaded = false;

function show(t) {
  now = Math.min(end, Math.max(start, t));
  const i = Math.max(0, track.findLastIndex(p => p[0] <= now));
  const a = track[i], b = track[i + 1] || a;
  const k = b === a ? 0 : (now - a[0]) / (b[0] - a[0]);
  const px = a[1] + (b[1] - a[1]) * k, py = y(a[2] + (b[2] - a[2]) * k);
  $('ai-player').setAttribute('cx', px); $('ai-player').setAttribute('cy', py);
  $('ai-walked').setAttribute('d', 'M' + [...track.slice(0, i + 1).map(p => p[1] + ' ' + y(p[2])), px + ' ' + py].join('L'));
  const src = shots[Math.min(30, Math.max(0, Math.round((now - 5) / 2)))];
  if (shot.getAttribute('src') !== src) shot.src = src;
  seek.value = now;
  $('ai-clock').textContent = Math.floor(now) + '초 / ' + end + '초';
  const row = log.findLastIndex(([s]) => s <= now + .01);
  rows.forEach((r, n) => r.setAttribute('aria-current', n === row));
}
function preload() {
  if (loaded) return;
  loaded = true;
  shots.forEach(src => { new Image().src = src; });
}
function stop() {
  cancelAnimationFrame(timer); timer = 0;
  play.textContent = now >= end ? '다시 재생' : '재생';
}
function frame(time) {
  show(now + Math.min(.1, (time - last) / 1000) * SPEED);
  last = time;
  if (now >= end || $('ai-dev').hidden) stop();
  else timer = requestAnimationFrame(frame);
}
play.addEventListener('click', () => {
  if (timer) return stop();
  preload();
  if (now >= end) show(start);
  last = performance.now(); play.textContent = '멈춤';
  timer = requestAnimationFrame(frame);
});
seek.addEventListener('input', () => { preload(); stop(); show(+seek.value); stop(); });
rows.forEach(r => r.addEventListener('click', () => { preload(); show(+r.dataset.t); if (!timer) stop(); }));
show(19);

const compare = $('ai-compare');
compare.querySelector('input').addEventListener('input', e => compare.style.setProperty('--cut', e.target.value + '%'));

// 작업 순서: 카드 위치를 재서 화살표를 그린다
const lanes = $('ai-lanes'), steps = [...lanes.querySelectorAll('.ai-step')];
const links = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
links.setAttribute('class', 'links'); links.setAttribute('aria-hidden', 'true');
const holder = document.createElement('li');
holder.setAttribute('aria-hidden', 'true'); holder.style.display = 'contents';
holder.append(links); lanes.append(holder);
function link() {
  if (!lanes.offsetWidth || getComputedStyle(links).display === 'none') return;
  const box = lanes.getBoundingClientRect();
  const r = steps.map(s => { const b = s.getBoundingClientRect(); return {l:b.left-box.left, r:b.right-box.left, t:b.top-box.top, b:b.bottom-box.top, x:(b.left+b.right)/2-box.left, y:(b.top+b.bottom)/2-box.top}; });
  let d = '';
  for (let i = 0; i < r.length - 1; ++i) {
    const a = r[i], b = r[i + 1];
    const down = b.y > a.y + 40, up = b.y < a.y - 40;
    const path = down ? `M${a.r} ${a.y}H${b.x}V${b.t - 3}` : up ? `M${a.r} ${a.y}H${b.x}V${b.b + 3}` : `M${a.r} ${a.y}H${b.l - 3}`;
    d += `<path d="${path}" marker-end="url(#ai-arrow)"/>`;
  }
  links.innerHTML = '<defs><marker id="ai-arrow" viewBox="0 0 8 8" refX="7" refY="4" markerWidth="5" markerHeight="5" orient="auto"><path d="M0 0L8 4L0 8Z"/></marker></defs>' + d;
}
const watchLanes = new ResizeObserver(link);
watchLanes.observe(lanes);

// 빌드 기록 [번호, 날짜, 판정, 테스트 수]. 판정: 0 통과, 1 실패, 2 보류
const builds = [[26,15,1,14],[29,16,1,14],[30,16,1,14],[31,16,1,14],[32,16,1,14],[33,16,1,14],[34,16,0,14],[35,16,0,14],[36,16,0,14],[100,16,0,14],[101,16,0,14],[103,17,2,26],[108,17,0,26],[109,17,0,26],[110,17,0,26],[114,17,0,26],[115,17,2,26],[119,17,0,26],[121,17,0,26],[122,18,1,0],[124,18,0,26],[125,18,1,26],[126,18,1,26],[127,18,0,26],[129,18,0,26],[131,18,0,26],[136,18,1,26],[138,18,0,26],[139,18,0,26],[140,19,0,26],[141,19,1,26],[147,19,0,27],[148,19,0,27],[150,19,1,27],[151,19,1,27],[152,20,0,27],[153,20,0,27],[154,20,0,27],[155,20,0,27],[157,20,0,27],[158,20,0,27],[159,20,0,26],[160,20,0,27],[162,20,0,27],[163,20,0,27],[166,20,0,27],[172,21,1,33],[173,21,0,33],[175,21,0,34],[178,21,0,35],[179,21,0,35],[180,21,0,35],[181,21,0,35],[192,21,0,35],[195,21,0,35],[207,22,1,35],[208,22,0,35],[210,22,0,35],[213,23,1,35],[214,23,0,35],[220,24,0,35],[222,24,1,35],[224,24,0,35],[225,24,0,35]];
const names = ['통과', '실패', '보류'], cls = ['', 'fail', 'hold'], sign = ['', '×', '–'];
const cells = $('ai-cells'), tip = $('ai-tip'), hint = tip.textContent;
cells.innerHTML = builds.map((b, i) => `<i class="${cls[b[2]]}" data-i="${i}">${sign[b[2]]}</i>`).join('');
cells.addEventListener('pointerover', e => {
  const b = builds[e.target.dataset.i];
  if (b) tip.textContent = `빌드 #${b[0]}, 12월 ${b[1]}일, ${names[b[2]]}, ` + (b[3] ? `테스트 ${b[3]}개 통과` : '테스트가 실행되지 않음');
});
cells.addEventListener('pointerleave', () => { tip.textContent = hint; });

const days = [[15,21],[16,120],[17,118],[18,84],[19,31],[20,59],[21,70],[22,38],[23,5],[24,17]];
$('ai-days').innerHTML = days.map(([d, n]) => `<div title="12월 ${d}일 커밋 ${n}개">${n}<i style="height:${n / 120 * 82}%"></i></div>`).join('');
$('ai-dates').innerHTML = days.map(([d]) => `<span>${d}일</span>`).join('');
})();
