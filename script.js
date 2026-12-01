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

const carousel = document.querySelector('.highlight-carousel');
if (carousel) {
 const slides = [...carousel.querySelectorAll('.highlight-slide')];
 const dots = [...carousel.querySelectorAll('[data-slide]')];
 const pause = carousel.querySelector('[data-pause]');
 const motion = window.matchMedia('(prefers-reduced-motion: reduce)');
 let current = 0, timer, paused = motion.matches, hovered = false, focused = false;
 function show(n) {
   current = (n + slides.length) % slides.length;
   slides.forEach((s,i) => s.hidden = i !== current);
   dots.forEach((d,i) => d.setAttribute('aria-current', String(i === current)));
 }
 function schedule() {
   clearInterval(timer);
   pause.textContent = paused ? 'Reproduzir' : 'Pausar';
   if (!paused && !hovered && !focused && !document.hidden) timer = setInterval(() => show(current+1), 8500);
 }
 function manual(n) { show(n); schedule(); }
 carousel.querySelector('.highlight-controls').hidden = false;
 carousel.querySelector('[data-prev]').addEventListener('click', () => manual(current-1));
 carousel.querySelector('[data-next]').addEventListener('click', () => manual(current+1));
 dots.forEach((d,i) => d.addEventListener('click', () => manual(i)));
 pause.addEventListener('click', () => { paused = !paused; schedule(); });
 carousel.addEventListener('mouseenter', () => { hovered=true; schedule(); });
 carousel.addEventListener('mouseleave', () => { hovered=false; schedule(); });
 carousel.addEventListener('focusin', () => { focused=true; schedule(); });
 carousel.addEventListener('focusout', e => { if (!carousel.contains(e.relatedTarget)) { focused=false; schedule(); } });
 carousel.addEventListener('keydown', e => { if(e.key === 'ArrowLeft' || e.key === 'ArrowRight') { e.preventDefault(); manual(current + (e.key === 'ArrowRight' ? 1 : -1)); if(e.target.matches('[data-slide]')) dots[current].focus(); } });
 motion.addEventListener('change', e => { paused=e.matches; schedule(); });
 document.addEventListener('visibilitychange', schedule);
 show(0); schedule();
}
