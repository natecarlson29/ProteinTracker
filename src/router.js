const routes = new Map();
let currentView = null;
let container = null;

export function registerRoute(path, view) {
  routes.set(path, view);
}

export function initRouter(appContainer) {
  container = appContainer;
  window.addEventListener('hashchange', () => navigate());
  navigate();
}

export function navigate(path) {
  if (path !== undefined) {
    window.location.hash = path;
    return;
  }

  const hash = window.location.hash.slice(1) || '/';
  const view = routes.get(hash);
  if (!view) return;

  if (currentView && currentView.unmount) {
    currentView.unmount();
  }

  container.innerHTML = '';
  container.classList.remove('view-enter');
  void container.offsetWidth;
  container.classList.add('view-enter');

  currentView = view;
  view.mount(container);

  updateNavHighlight(hash);
}

function updateNavHighlight(hash) {
  document.querySelectorAll('#nav-bar a').forEach((link) => {
    const linkHash = link.getAttribute('href').slice(1);
    link.classList.toggle('active', linkHash === hash);
  });
}
