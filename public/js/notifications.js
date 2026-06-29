/**
 * Gestion de la cloche de notifications (polling toutes les 30 secondes).
 */
(function () {
  const bell = document.getElementById('notifBell');
  const panel = document.getElementById('notifPanel');
  const badge = document.getElementById('notifBadge');
  const list = document.getElementById('notifList');
  const marquerTout = document.getElementById('notifMarquerTout');
  if (!bell) return;

  function formaterDate(iso) {
    const d = new Date(iso);
    return d.toLocaleString('fr-FR', { day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' });
  }

  function rafraichir() {
    fetch('/api/notifications')
      .then(r => r.json())
      .then(data => {
        if (data.nonLues > 0) {
          badge.textContent = data.nonLues > 9 ? '9+' : data.nonLues;
          badge.style.display = 'flex';
        } else {
          badge.style.display = 'none';
        }
        list.innerHTML = '';
        if (!data.notifications || data.notifications.length === 0) {
          list.innerHTML = '<p class="empty-state" style="padding:1rem">Aucune notification.</p>';
          return;
        }
        data.notifications.forEach(n => {
          const div = document.createElement('div');
          div.className = 'notif-item' + (n.lue ? '' : ' notif-non-lue');
          div.innerHTML = `<div class="notif-item-titre">${n.titre || 'Notification'}</div><div>${n.message}</div><div class="notif-item-date">${formaterDate(n.created_at)}</div>`;
          div.addEventListener('click', () => {
            if (!n.lue) {
              fetch('/api/notifications/' + n.id + '/lue', { method: 'POST' }).then(rafraichir);
            }
            if (n.lien) window.location.href = n.lien;
          });
          list.appendChild(div);
        });
      })
      .catch(() => {});
  }

  bell.addEventListener('click', () => {
    const visible = panel.style.display !== 'none';
    panel.style.display = visible ? 'none' : 'block';
    if (!visible) rafraichir();
  });

  document.addEventListener('click', (e) => {
    if (!panel.contains(e.target) && e.target !== bell) panel.style.display = 'none';
  });

  if (marquerTout) {
    marquerTout.addEventListener('click', () => {
      fetch('/api/notifications/toutes-lues', { method: 'POST' }).then(rafraichir);
    });
  }

  rafraichir();
  setInterval(rafraichir, 30000);
})();
