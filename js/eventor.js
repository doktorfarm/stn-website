// Adres działającej aplikacji Eventor. Gdy jest pusty, odnośniki do niej są ukryte.
export const EVENTOR_URL = 'https://eventor.ai.studio/';

// data-eventor="logowanie" otwiera logowanie, a zalogowanym od razu pulpit; "rejestracja" otwiera formularz.
// data-eventor="workspace" prowadzi do ekranu #/workspace; po zalogowaniu Eventor od razu go otwiera.
export function linkEventor(url = EVENTOR_URL) {
  if (!url) return;
  for (const a of document.querySelectorAll('[data-eventor]')) {
    a.href = url + (a.dataset.eventor ? '#/' + a.dataset.eventor : '');
    a.hidden = false;
  }
  for (const box of document.querySelectorAll('[data-eventor-box]')) box.hidden = false;
}
