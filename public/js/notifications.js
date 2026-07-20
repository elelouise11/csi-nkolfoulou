(function () {
  const bell = document.getElementById('notifBell');
  const panel = document.getElementById('notifPanel');
  const badge = document.getElementById('notifBadge');
  const list = document.getElementById('notifList');
  const marquerTout = document.getElementById('notifMarquerTout');
  if (!bell) return;

  let premierChargement = true;
  let dernierNonLues = 0;

  function jouerSon() {
    try {
      const AudioContextClasse = window.AudioContext || window.webkitAudioContext;
      const ctx = new AudioContextClasse();
      const oscillateur = ctx.createOscillator();
      const gain = ctx.createGain();
      oscillateur.type = 'sine';
      oscillateur.frequency.setValueAtTime(880, ctx.currentTime);
      gain.gain.setValueAtTime(0.15, ctx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.35);
      oscillateur.connect(gain);
      gain.connect(ctx.destination);
      oscillateur.start();
      oscillateur.stop(ctx.currentTime + 0.35);
    } catch (e) { }
  }

  function formaterDate(iso) {
    const d = new Date(iso);
    return d.toLocaleString('fr-FR', { day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' });
  }

  function rafraichir() {
    fetch('/api/notifications')
      .then(r => r.json())
      .then(data => {
        const nonLues = data.nonLues || 0;

        if (nonLues > 0) {
          badge.textContent = nonLues > 9 ? '9+' : nonLues;
          badge.style.display = 'flex';
        } else {
          badge.style.display = 'none';
        }

        if (!premierChargement && nonLues > dernierNonLues) {
          jouerSon();
          bell.classList.remove('notif-bell-secoue');
          void bell.offsetWidth;
          bell.classList.add('notif-bell-secoue');
        }
        dernierNonLues = nonLues;
        premierChargement = false;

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
      .catch(() => { });
  }

  bell.addEventListener('click', function (e) {
    e.stopPropagation();
    const estOuvert = panel.style.display === 'block';
    panel.style.display = estOuvert ? 'none' : 'block';
    if (!estOuvert) rafraichir();
  });

  document.addEventListener('click', function (e) {
    if (panel && !panel.contains(e.target) && e.target !== bell) {
      panel.style.display = 'none';
    }
  });

  if (marquerTout) {
    marquerTout.addEventListener('click', function () {
      fetch('/api/notifications/tout-lire', { method: 'POST' }).then(rafraichir);
    });
  }

  rafraichir();
  setInterval(rafraichir, 15000);
})();