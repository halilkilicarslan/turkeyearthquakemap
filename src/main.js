// Entry point. The data requests in assets.js start right away, the rest of the app loads next to them.
import './assets.js';
import { t } from './language.js';

import('./app.js').catch((error) => {
  console.error(error);
  const message = document.getElementById('loading');
  if (message)
    message.textContent = t(
      'Harita açılamadı. Tarayıcında WebGL 2 açık mı? Sayfayı yenilemeyi dene.',
      'The map could not be opened. Is WebGL 2 turned on in your browser? Try to reload the page.',
    );
});
