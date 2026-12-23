// Entry point. The data requests in assets.js start right away, the rest of the app loads next to them.
import './assets.js';

import('./app.js').catch((error) => {
  console.error(error);
  const message = document.getElementById('yuk');
  if (message) message.textContent = 'Harita açılamadı. Tarayıcında WebGL 2 açık mı? Sayfayı yenilemeyi dene.';
});
