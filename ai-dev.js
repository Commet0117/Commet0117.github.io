/* AI 개발 페이지: 단계 전환, 플레이 기록 재생, 수정 전후 비교, 빌드 기록 */
(() => {
const $ = id => document.getElementById(id);
const page = $('ai-dev');

// 단계 전환
const tabs = [...page.querySelectorAll('[role=tab]')], panels = tabs.map(t => $(t.getAttribute('aria-controls')));
const prev = $('ai-prev'), next = $('ai-next');
let step = 0;
function go(n, focus) {
  step = (n + tabs.length) % tabs.length;
  tabs.forEach((t, i) => { t.setAttribute('aria-selected', i === step); t.tabIndex = i === step ? 0 : -1; panels[i].hidden = i !== step; });
  const name = i => tabs[i].textContent;
  prev.disabled = step === 0;
  prev.textContent = step ? '← ' + name(step - 1) : '이전';
  next.textContent = step < tabs.length - 1 ? name(step + 1) + ' →' : '처음부터 보기';
  // 휴대폰에서는 단계가 가로로 이어지므로 고른 단계가 가운데 보이게 한다
  const rail = tabs[step].closest('ol'), item = tabs[step].parentElement;
  rail.scrollLeft = item.offsetLeft - (rail.clientWidth - item.offsetWidth) / 2;
  if (focus) tabs[step].focus({preventScroll: true});
}
tabs.forEach((t, i) => t.addEventListener('click', () => go(i)));
page.querySelector('[role=tablist]').addEventListener('keydown', e => {
  const to = {ArrowDown: step + 1, ArrowRight: step + 1, ArrowUp: step - 1, ArrowLeft: step - 1, Home: 0, End: tabs.length - 1}[e.key];
  if (to === undefined) return;
  e.preventDefault(); go(to, true);
});
function move(n) {
  go(n);
  const top = page.querySelector('.ai-book').getBoundingClientRect().top;
  if (top < 0) scrollBy(0, top - 90);
}
prev.addEventListener('click', () => move(step - 1));
next.addEventListener('click', () => move(step + 1));

go(Math.max(0, panels.findIndex(p => '#' + p.id === location.hash)));

// Go: 12월 24일 시트에서 도구가 고른 결과를 줄마다 보여 준다
const sheet = $('ai-sheet'), goButton = $('ai-go'), goNote = $('ai-go-note');
goButton.addEventListener('click', () => {
  const on = !sheet.classList.contains('on');
  sheet.classList.toggle('on', on);
  sheet.querySelectorAll('tbody tr').forEach(row => {
    row.classList.toggle(row.dataset.pick ? 'pick' : 'pass', on);
    const why = row.querySelector('small');
    if (!on) { if (why) why.remove(); return; }
    const text = document.createElement('small');
    text.textContent = row.dataset.pick || row.dataset.skip;
    row.cells[1].append(text);
  });
  goButton.textContent = on ? '되돌리기' : 'Go';
  goNote.textContent = on ? 'AI가 플레이하며 찾은 버그부터 고칩니다.' : '';
});

// 플레이 기록 [초, X, Z]. 사진마다 함께 기록된 좌표와 이동 명령의 시작, 도착 시각
const track = [[3,8.3,45],[3.5,8.3,45],[4.3,7.7,43.7],[6,7.7,43.7],[7.2,7.5,41.5],[9.3,7.5,41.5],[9.9,8.4,40.8],[12,8.4,40.8],[13,10,40.6],[15,17.1,40.4],[17,24.4,40.2],[18,29.7,40],[20,29.7,40],[21,30.5,39.8],[22.7,34.3,39],[25.7,34.4,39],[26.4,35.5,38.7],[37.5,35.5,38.7],[39,36.8,37.8],[40.7,38.8,34.3],[44.8,38.8,34.3],[47,38.9,31.4],[48.1,39,28.3],[50.8,39,28.3],[51.9,38.9,30.2],[65,38.9,30.2]];
const log = [[3,'손전등을 켜고 101호 문으로 갑니다'],[4.5,'문을 엽니다'],[7.2,'문 앞에 나온 광대를 봅니다'],[9.3,'광대가 있던 자리로 다가갑니다'],[12,'서관 복도를 동쪽으로 달립니다'],[18,'갈림길에 선 광대를 확인합니다'],[25.7,'광대 바로 옆에 서서 기다립니다'],[30.4,'돌아섰다가 다시 봅니다'],[37.5,'광대 자리를 지나 남쪽 복도로 갑니다'],[48.7,'인벤토리와 메뉴 키를 연달아 누릅니다'],[55.9,'쫓아올 광대를 기다립니다'],[59.9,'갈림길의 광대가 남아 있는지 봅니다']];
const start = 3, end = 65, SPEED = 4;
const y = z => 49 - z;
const shots = Array.from({length:31}, (_, i) => 'media/ai/replay/' + String(i + 1).padStart(2, '0') + '.webp');
const shot = $('ai-shot'), seek = $('ai-seek'), play = $('ai-play');
$('ai-plan').setAttribute('d', 'M' + track.map(p => p[1] + ' ' + y(p[2])).join('L'));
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
  $('ai-now').textContent = log[Math.max(0, row)][1];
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
  if (now >= end || page.hidden || panels[8].hidden) stop();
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
show(19);

const compare = $('ai-compare');
compare.querySelector('input').addEventListener('input', e => compare.style.setProperty('--cut', e.target.value + '%'));

// 빌드 기록 [번호, 날짜, 판정, 테스트 수]. 판정: 0 통과, 1 실패, 2 보류
const builds = [[26,15,1,14],[29,16,1,14],[30,16,1,14],[31,16,1,14],[32,16,1,14],[33,16,1,14],[34,16,0,14],[35,16,0,14],[36,16,0,14],[100,16,0,14],[101,16,0,14],[103,17,2,26],[108,17,0,26],[109,17,0,26],[110,17,0,26],[114,17,0,26],[115,17,2,26],[119,17,0,26],[121,17,0,26],[122,18,1,0],[124,18,0,26],[125,18,1,26],[126,18,1,26],[127,18,0,26],[129,18,0,26],[131,18,0,26],[136,18,1,26],[138,18,0,26],[139,18,0,26],[140,19,0,26],[141,19,1,26],[147,19,0,27],[148,19,0,27],[150,19,1,27],[151,19,1,27],[152,20,0,27],[153,20,0,27],[154,20,0,27],[155,20,0,27],[157,20,0,27],[158,20,0,27],[159,20,0,26],[160,20,0,27],[162,20,0,27],[163,20,0,27],[166,20,0,27],[172,21,1,33],[173,21,0,33],[175,21,0,34],[178,21,0,35],[179,21,0,35],[180,21,0,35],[181,21,0,35],[192,21,0,35],[195,21,0,35],[207,22,1,35],[208,22,0,35],[210,22,0,35],[213,23,1,35],[214,23,0,35],[220,24,0,35],[222,24,1,35],[224,24,0,35],[225,24,0,35],[226,24,0,35],[227,24,0,35],[231,25,0,35],[232,25,0,35]];
const names = ['통과', '실패', '보류'], cls = ['', 'fail', 'hold'], sign = ['', '×', '–'];
const cells = $('ai-cells'), tip = $('ai-tip'), hint = tip.textContent;
cells.innerHTML = builds.map((b, i) => `<i class="${cls[b[2]]}" data-i="${i}">${sign[b[2]]}</i>`).join('');
cells.addEventListener('pointerover', e => {
  const b = builds[e.target.dataset.i];
  if (b) tip.textContent = `빌드 #${b[0]}, 12월 ${b[1]}일, ${names[b[2]]}, ` + (b[3] ? `테스트 ${b[3]}개 통과` : '테스트가 실행되지 않음');
});
cells.addEventListener('pointerleave', () => { tip.textContent = hint; });
})();
