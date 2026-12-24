import { esc } from './api.js';
import { MARQUE } from './marque.js';
document.querySelector('#garde').textContent = MARQUE.garde; if (MARQUE.mail) document.querySelector('#contact').innerHTML = `Contact : <a class="lien" href="mailto:${esc(MARQUE.mail)}">${esc(MARQUE.mail)}</a>.`;
