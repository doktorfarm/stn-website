// Adres działającej aplikacji Eventor, np. 'https://eventor.example/'.
// Dopóki jest pusty, wszystkie odnośniki do Eventora pozostają ukryte.
export const EVENTOR_URL = '';

// data-eventor="workspace" prowadzi do ekranu #/workspace; po zalogowaniu Eventor od razu go otwiera.
export function linkEventor(url = EVENTOR_URL) {
  if (!url) return;
  for (const a of document.querySelectorAll('[data-eventor]')) {
    a.href = url + (a.dataset.eventor ? '#/' + a.dataset.eventor : '');
    a.hidden = false;
  }
  for (const box of document.querySelectorAll('[data-eventor-box]')) box.hidden = false;
}
