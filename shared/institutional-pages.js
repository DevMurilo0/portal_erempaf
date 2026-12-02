/* Navegação responsiva: anima abertura e fechamento sem esconder links no desktop. */
const menuToggle = document.getElementById('institutional-menu-toggle');
const mainNav = document.getElementById('institutional-main-nav');
if (menuToggle && mainNav) {
  const mobile = window.matchMedia('(max-width: 900px)');
  const items = document.createElement('div');
  items.className = 'mobile-nav-items';
  [...mainNav.children].forEach((link, index) => {
    link.style.setProperty('--nav-order', String(index));
    items.append(link);
  });
  mainNav.append(items);
  mainNav.classList.add('nav-animated');
  const label = menuToggle.querySelector('strong');
  function setMenu(open, restoreFocus = false) {
    const expanded = mobile.matches && open;
    mainNav.classList.toggle('is-open', expanded);
    menuToggle.setAttribute('aria-expanded', String(expanded));
    items.inert = mobile.matches && !expanded;
    if (label) label.textContent = expanded ? 'Fechar menu' : 'Menu';
    if (restoreFocus) menuToggle.focus({preventScroll:true});
  }
  menuToggle.addEventListener('click', () => setMenu(!mainNav.classList.contains('is-open')));
  items.addEventListener('click', event => { if (event.target.closest('a')) setMenu(false); });
  document.addEventListener('keydown', event => {
    if (event.key === 'Escape' && mainNav.classList.contains('is-open')) setMenu(false, true);
  });
  mobile.addEventListener('change', () => setMenu(false));
  setMenu(false);
}
