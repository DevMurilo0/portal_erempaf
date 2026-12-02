import { TURMAS } from './config/turmas.js';

const turmasPorSerie = TURMAS.reduce((map, turma) => {
  (map[turma.serie] ||= []).push(turma);
  return map;
}, {});

const serieSelect = document.getElementById('serie');
const turmaSelect = document.getElementById('turma');
const btnAcessar = document.getElementById('btn-acessar');
const avisoErro = document.getElementById('aviso-erro');

function atualizarTurmas() {
  const serie = serieSelect?.value || '';

  if (!turmaSelect) return;

  turmaSelect.innerHTML = '<option value="">Selecione a turma</option>';

  if (!serie || !turmasPorSerie[serie]) return;

  turmasPorSerie[serie].forEach((turma) => {
    const option = document.createElement('option');
    option.value = turma.turma;
    option.textContent = `Turma ${turma.turma.toUpperCase()}`;
    turmaSelect.appendChild(option);
  });
}

function mostrarErro(mensagem) {
  if (!avisoErro) return;

  avisoErro.textContent = mensagem;
  window.clearTimeout(mostrarErro.timeout);

  mostrarErro.timeout = window.setTimeout(() => {
    avisoErro.textContent = '';
  }, 3200);
}

function acessar() {
  const serie = serieSelect?.value || '';
  const turma = turmaSelect?.value || '';

  if (!serie || !turma) {
    mostrarErro('Selecione a série e a turma para continuar.');
    return;
  }

  const destino = TURMAS.find(
    (item) => item.serie === serie && item.turma === turma
  );

  if (!destino) {
    mostrarErro('Não foi possível localizar essa turma.');
    return;
  }

  window.location.href = destino.path;
}

serieSelect?.addEventListener('change', atualizarTurmas);
btnAcessar?.addEventListener('click', acessar);

turmaSelect?.addEventListener('keydown', (event) => {
  if (event.key === 'Enter') acessar();
});

/* Menu mobile — sem animações de entrada. */
const menuToggle = document.getElementById('menu-toggle');
const mainNav = document.getElementById('main-nav');

function fecharMenu() {
  if (!menuToggle || !mainNav) return;

  mainNav.classList.remove('is-open');
  menuToggle.setAttribute('aria-expanded', 'false');
  document.body.classList.remove('menu-open');
}

menuToggle?.addEventListener('click', () => {
  if (!mainNav) return;

  const aberto = mainNav.classList.toggle('is-open');
  menuToggle.setAttribute('aria-expanded', String(aberto));
  document.body.classList.toggle('menu-open', aberto);
});

mainNav?.querySelectorAll('a').forEach((link) => {
  link.addEventListener('click', fecharMenu);
});

document.addEventListener('keydown', (event) => {
  if (event.key === 'Escape') fecharMenu();
});

window.addEventListener('resize', () => {
  if (window.innerWidth > 900) fecharMenu();
}, { passive: true });

/* Carrossel: rotação independente da posição do mouse. */
const carousel = document.querySelector('.highlight-carousel');
if (carousel) {
  const slides = [...carousel.querySelectorAll('.highlight-slide')];
  const dots = [...carousel.querySelectorAll('[data-slide]')];
  const pause = carousel.querySelector('[data-pause]');
  const credit = carousel.querySelector('.media-credit');
  let current = 0, timer = null, paused = false;
  let transition = null;
  let initialized = false;
  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');

  // Load the small set of hero photos ahead of time to avoid flashes on slide changes.
  slides.forEach(slide => slide.querySelectorAll('img').forEach(img => {
    img.loading = 'eager';
  }));

  function show(n) {
    const next = (n + slides.length) % slides.length;
    const previous = slides[current];
    const incoming = slides[next];
    const shouldAnimate = initialized && next !== current &&
      !reducedMotion.matches && typeof incoming.animate === 'function';

    if (transition) {
      transition.onfinish = null;
      transition.cancel();
      transition = null;
    }
    if (previous !== incoming && previous.contains(document.activeElement)) {
      dots[next].focus({preventScroll:true});
    }
    current = next;
    slides.forEach(slide => {
      const active = slide === incoming;
      const outgoing = shouldAnimate && slide === previous;
      slide.hidden = !active && !outgoing;
      slide.classList.toggle('is-active', active);
      slide.classList.toggle('is-outgoing', outgoing);
      slide.inert = !active;
      slide.setAttribute('aria-hidden', String(!active));
    });
    dots.forEach((dot,i) => dot.setAttribute('aria-current', String(i === current)));
    credit.textContent = incoming.querySelector('.slide-credit').textContent;

    // Keep the old photo behind the new one until the entire slide fades in.
    if (shouldAnimate) {
      const animation = incoming.animate(
        [{ opacity: 0 }, { opacity: 1 }],
        { duration: 720, easing: 'cubic-bezier(.4, 0, .2, 1)' }
      );
      transition = animation;
      animation.onfinish = () => {
        if (transition !== animation) return;
        previous.hidden = true;
        previous.classList.remove('is-outgoing');
        transition = null;
      };
    }
    initialized = true;
  }
  function schedule() {
    window.clearInterval(timer);
    timer = null;
    pause.setAttribute('aria-label', paused ? 'Reproduzir carrossel' : 'Pausar carrossel');
    pause.querySelector('span').textContent = paused ? '▶' : 'Ⅱ';
    if (!paused && !document.hidden) timer = window.setInterval(() => show(current+1), 5000);
  }
  function manual(n) { show(n); schedule(); }
  carousel.querySelector('.highlight-controls').hidden = false;
  carousel.querySelector('[data-prev]').addEventListener('click', () => manual(current-1));
  carousel.querySelector('[data-next]').addEventListener('click', () => manual(current+1));
  dots.forEach((dot,i) => dot.addEventListener('click', () => manual(i)));
  pause.addEventListener('click', () => { paused = !paused; schedule(); });
  carousel.addEventListener('keydown', e => {
    if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') {
      e.preventDefault(); manual(current + (e.key === 'ArrowRight' ? 1 : -1));
      if (e.target.matches('[data-slide]')) dots[current].focus();
    }
  });
  let touchStart = null;
  carousel.addEventListener('touchstart', e => {touchStart = e.touches[0].clientX;}, {passive:true});
  carousel.addEventListener('touchend', e => {if(touchStart === null) return; const dx=e.changedTouches[0].clientX-touchStart; if(Math.abs(dx)>60) manual(current+(dx<0?1:-1));touchStart=null;}, {passive:true});
  document.addEventListener('visibilitychange', schedule);
  show(0); schedule();
}
