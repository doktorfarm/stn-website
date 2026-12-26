# Strona STN GUMed

Statyczna strona bez kroku budowania. Podgląd lokalny: `python3 -m http.server` w tym folderze.

- `index.html`, `css/site.css`: treść i wygląd (kolory oraz krój Mona Sans z aplikacji Eventor)
- `js/clubs.js`: lista kół i podział na dziedziny
- `js/microscope.js`, `js/textures.js`, `js/logoShapes.js`: mikroskop z paczki stn-calibre-3d w kolorach Eventora (`FINISH`)
- `js/scene.js`: kamera, rozsunięcie i wysuwana część w kolejnych sekcjach (`SECTIONS`); w danej chwili rusza się jedna rzecz
- `js/props.js`: obiekty 3D w Poradniku i ISSC (książka, szkło laboratoryjne, artykuł, mównica)
- `js/genomeData.js`: prążki chromosomów (NCBI, GRCh38), gęstość genów (Ensembl 110) i sekwencja HBB; źródła opisane w pliku
- `js/genome.js`: mapa genomu przy mikroskopie, układ ustawia `GENOME` w `js/scene.js` (sekcje bez wpisu są bez mapy)
- `js/logo.js`: płaskie godło STN w nawigacji
- `js/eventor.js`: adres aplikacji Eventor; gdy jest pusty, odnośniki do niej są ukryte
- `vendor/`: three.js 0.188.0 (licencja MIT)
- `stn-gumed-podglad.html`: cała strona w jednym pliku, złożona z powyższych
