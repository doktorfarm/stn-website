// Koła z bazy STN (https://stn.gumed.edu.pl/67192.html), odczyt: grudzień 2026.
// Podział na dziedziny jest nasz.
export const FIELDS = [
  ['Interna', ['Alergologia', 'Choroby rzadkie', 'Choroby zakaźne i tropikalne', 'Dermatologia praktyczna i eksperymentalna', 'Endokrynologia', 'Gastroenterologia', 'Hematologia (English Division)', 'Hemodynamika', 'I Klinika Kardiologii', 'Kardiologia (English Division)', 'Kardiologia interwencyjna', 'Nefrologia (English Division)', 'Reumatologia']],
  ['Zabiegowe', ['Chirurgia naczyniowa', 'Chirurgia plastyczna', 'Emergency Medicine', 'Kardiochirurgia', 'Neurochirurgia', 'Okulistyka', 'Ortopedia i traumatologia narządu ruchu', 'Otolaryngologia', 'Torakochirurgia']],
  ['Mózg i psychika', ['Neurologia dorosłych', 'Neurologia rozwojowa', 'Neurology and Neurosurgery', 'Psychiatria dorosłych', 'Psychiatria dzieci i młodzieży', 'Psychologia']],
  ['Kobieta i dziecko', ['Fizjologia płodności', 'Ginekologia onkologiczna i położnictwo', 'Gynecologic Oncology (English Division)', 'Pasjonaci Pediatrii', 'Pediatria, diabetologia i endokrynologia', 'Pediatric Oncology (English Division)', 'Przyszłe Położne']],
  ['Laboratorium i dane', ['Artificial Intelligence in Medicine', 'Chemia medyczna', 'Medycyna sądowa', 'Medycyna spersonalizowana', 'Patofizjologia farmaceutyczna', 'Pathomorphology', 'Wolne Rodniki']],
  ['Opieka i zdrowie publiczne', ['American Medical Student Association', 'Fizjoterapia na Okrągło', 'Interdyscyplinarne zarządzanie opieką zdrowotną', 'Komunikacja medyczna', 'Ortopedyczna terapia manualna', 'PatientX', 'Pielęgniarstwo ratunkowe', 'Zdrowie publiczne', 'Żywienie kliniczne i dietetyka']]
];
export const CLUBS = FIELDS.flatMap(([, names], field) => names.map(name => ({ name, field })));
