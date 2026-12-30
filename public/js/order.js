// On phones, open WhatsApp once by itself right after ordering. The button stays for every other case.
const link = document.getElementById('send-wa');
try {
  if (link && sessionStorage.getItem('zaven_send') === link.dataset.token) {
    sessionStorage.removeItem('zaven_send');
    setTimeout(() => { location.href = link.href; }, 700);
  }
} catch { /* storage blocked: the button still works */ }
