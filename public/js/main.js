// Horloge en temps réel (topbar)
(function () {
  const el = document.getElementById('horloge');
  if (!el) return;
  function maj() {
    el.textContent = new Date().toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit', second: '2-digit' });
  }
  maj();
  setInterval(maj, 1000);
})();

// Toggle sidebar mobile
(function () {
  const toggle = document.getElementById('sidebarToggle');
  const sidebar = document.getElementById('sidebar');
  if (!toggle || !sidebar) return;
  toggle.addEventListener('click', () => sidebar.classList.toggle('open'));
  document.addEventListener('click', (e) => {
    if (sidebar.classList.contains('open') && !sidebar.contains(e.target) && e.target !== toggle) {
      sidebar.classList.remove('open');
    }
  });
})();

// Auto-fermeture des messages flash après 5 secondes
(function () {
  const alertes = document.querySelectorAll('.alert');
  alertes.forEach(alerte => {
    setTimeout(() => {
      alerte.style.transition = 'opacity 0.5s';
      alerte.style.opacity = '0';
      setTimeout(() => alerte.remove(), 500);
    }, 5000);
  });
})();
