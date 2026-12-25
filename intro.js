// 소개 영상: 지금 나오는 게임을 아래 목록에 표시하고, 소개가 안 보일 때는 영상을 멈춘다.
(() => {
  const SECONDS = 3; // 영상에서 게임 하나가 나오는 시간
  const top = document.getElementById('top');
  const video = top.querySelector('video');
  const toggle = document.getElementById('reel-toggle');
  const games = [...top.querySelectorAll('.reel-games a')];
  let wanted = !matchMedia('(prefers-reduced-motion: reduce)').matches;
  let visible = !top.hidden;
  let frame = 0;

  function mark() {
    const now = Math.min(games.length - 1, Math.floor(video.currentTime / SECONDS));
    games.forEach((game, i) => {
      game.style.setProperty('--fill', i === now ? Math.min(1, video.currentTime / SECONDS - i) : 0);
      if (i === now) game.setAttribute('aria-current', 'true');
      else game.removeAttribute('aria-current');
    });
  }
  function loop() {
    mark();
    frame = video.paused ? 0 : requestAnimationFrame(loop);
  }
  function apply() {
    if (wanted && visible) video.play().catch(error => {
      // 다른 페이지로 넘어가며 취소된 재생(AbortError)은 거부가 아니다
      if (error.name === 'NotAllowedError') { wanted = false; label(); }
    });
    else video.pause();
    label();
  }
  function label() { toggle.textContent = wanted ? '영상 멈추기' : '영상 재생'; }

  video.addEventListener('play', () => { if (!frame) frame = requestAnimationFrame(loop); });
  toggle.addEventListener('click', () => { wanted = !wanted; apply(); });
  // 다른 페이지로 갔다가 돌아온 것은 바로, 스크롤로 지나친 것은 IntersectionObserver 로 안다
  new MutationObserver(() => { visible = !top.hidden; apply(); }).observe(top, {attributes: true, attributeFilter: ['hidden']});
  new IntersectionObserver(entries => {
    if (top.hidden) return;
    visible = entries.at(-1).isIntersecting;
    apply();
  }).observe(video);
  mark();
  apply();
})();
