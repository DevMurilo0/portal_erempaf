import { TURMAS } from './config/turmas.js';

const turmasPorSerie = TURMAS.reduce((map, turma) => {
  (map[turma.serie] ||= []).push(turma);
  return map;
}, {});

const serieSelect = document.getElementById('serie');
const turmaSelect = document.getElementById('turma');
const btnAcessar = document.getElementById('btn-acessar');
const avisoErro = document.getElementById('aviso-erro');
const accessForm = document.getElementById('portal-access-form');
const selectionHint = document.getElementById('portal-selection-hint');

function atualizarTurmas() {
  const serie = serieSelect?.value || '';

  if (!turmaSelect) return;

  const available = turmasPorSerie[serie] || [];
  turmaSelect.disabled = !available.length;
  turmaSelect.innerHTML = '<option value="">' + (available.length ? 'Selecione a turma' : 'Selecione a série primeiro') + '</option>';
  if (selectionHint) selectionHint.textContent = available.length ? 'Escolha a sua sala para continuar.' : 'As turmas aparecem após escolher a série.';
  if (avisoErro) avisoErro.textContent = '';
  serieSelect?.removeAttribute('aria-invalid');
  turmaSelect.removeAttribute('aria-invalid');
  if (!available.length) return;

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
    mostrarErro(!serie ? 'Selecione sua série para continuar.' : 'Selecione sua turma para continuar.');
    const invalid = !serie ? serieSelect : turmaSelect;
    invalid?.setAttribute('aria-invalid', 'true');
    invalid?.focus();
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
if (accessForm) {
  accessForm.addEventListener('submit', event => { event.preventDefault(); acessar(); });
} else {
  btnAcessar?.addEventListener('click', acessar);
}
turmaSelect?.addEventListener('change', () => {
  turmaSelect.removeAttribute('aria-invalid');
  if (avisoErro) avisoErro.textContent = '';
  if (selectionHint) selectionHint.textContent = turmaSelect.value ? 'Turma selecionada. Tudo pronto para acessar.' : 'Escolha a sua sala para continuar.';
});
atualizarTurmas();
window.addEventListener('pageshow', () => {
  const selected = turmaSelect?.value;
  atualizarTurmas();
  if (selected && [...turmaSelect.options].some(o => o.value === selected)) turmaSelect.value = selected;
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
  let pending = null;
  let initialized = false;
  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');

  slides.forEach(slide => slide.querySelectorAll('img').forEach(img => {
    img.loading = 'eager';
  }));

  function show(n, direction = n < current ? -1 : 1) {
    const next = ((n % slides.length) + slides.length) % slides.length;
    // Finish the current movement before processing another navigation request.
    if (transition) {
      pending = { next, direction };
      return;
    }
    const previous = slides[current];
    const incoming = slides[next];
    const shouldAnimate = initialized && next !== current &&
      !reducedMotion.matches && typeof incoming.animate === 'function';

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

    // The two full slides move together, edge to edge, without a fade.
    if (shouldAnimate) {
      const options = { duration: 720, easing: 'cubic-bezier(.4, 0, .2, 1)', fill: 'both' };
      const outgoingMotion = previous.animate(
        [{ transform: 'translateX(0%)' }, { transform: 'translateX(' + (-direction * 100) + '%)' }],
        options
      );
      const incomingMotion = incoming.animate(
        [{ transform: 'translateX(' + (direction * 100) + '%)' }, { transform: 'translateX(0%)' }],
        options
      );
      transition = incomingMotion;
      incomingMotion.onfinish = () => {
        if (transition !== incomingMotion) return;
        previous.hidden = true;
        previous.classList.remove('is-outgoing');
        outgoingMotion.cancel();
        incomingMotion.cancel();
        transition = null;
        if (pending) {
          const request = pending;
          pending = null;
          show(request.next, request.direction);
        }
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
