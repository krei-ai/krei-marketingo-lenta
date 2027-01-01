# krei marketingo lenta

Gyva nuoroda: https://marketingas.krei.lt

Lenta rodo, iš kur ateina užklausos: iš reklamos, socialinių tinklų, svetainės, paieškos ir naujienlaiškio. Kol kas visi skaičiai pavyzdiniai. Lentą sukūrė Agnius (2026-12), nuo 2027-01 ji gyvena krei GitHub paskyroje.

## Kaip atsidaryti

Lenta atsidaro su komandos slaptažodžiu. Įrenginyje jį reikia įvesti vieną kartą. Svetimame ar bendrame kompiuteryje baigęs paspausk „Užrakinti šį įrenginį“ puslapio apačioje.

## Kodėl slaptažodis, jei repozitorija vieša

GitHub Pages nemokamame plane veikia tik iš viešos repozitorijos, todėl viską, kas čia įkelta, gali perskaityti bet kas. Dėl to lentos skaičiai čia laikomi tik užšifruoti (`docs/data.enc.js`): be slaptažodžio tai beprasmė simbolių eilutė. Naršyklė juos iššifruoja tik įvedus slaptažodį, o pats slaptažodis niekur nesiunčiamas ir naršyklėje nesaugomas.

## Kas aplanke

- `docs/` yra svetainė, kurią rodo marketingas.krei.lt: `index.html`, `styles.css`, `app.js` (lentos logika), `gate.js` ir `gate.css` (slaptažodžio vartai), `data.enc.js` (užšifruoti duomenys).
- `irankiai/pavyzdiniai-duomenys.py` sukuria pavyzdinius skaičius.
- `irankiai/uzsifruoti.mjs` užšifruoja duomenis ir patikrina, kad į repozitoriją nepatektų nešifruoti skaičiai.
- `irankiai/hooks/pre-commit` paleidžia tą patikrą prieš kiekvieną commit.

## Pirmą kartą atsisiuntus

Įjunk patikrą prieš commit: `git config core.hooksPath irankiai/hooks`. Reikia Node 18 ar naujesnės versijos.

## Kaip pakeisti tekstą ar išvaizdą

Keisk failus aplanke `docs/` ir įkelk pakeitimą į `main` šaką. Puslapis atsinaujina per kelias minutes. Failo `data.enc.js` ranka neredaguok. Naujas failas į repozitoriją pateks tik tada, kai jį įrašysi į leidžiamų failų sąrašus faile `.gitignore` ir `irankiai/uzsifruoti.mjs` (`ALLOWED`).

## Kaip atnaujinti duomenis

1. Paruošk duomenų failą `data.json` ir laikyk jį už šios repozitorijos ribų. Jo sandarą rodo `irankiai/pavyzdiniai-duomenys.py` (paleidus `python3 irankiai/pavyzdiniai-duomenys.py`, pavyzdys atsiranda aplanke `duomenys/`, kurio git neįkelia).
2. Užšifruok: `node irankiai/uzsifruoti.mjs kelias/iki/data.json`. Įrankis priima tik suvestinius skaičius, pats patikrina, kad failas atsirakina, ir nepalieka sugadinto failo.
3. Įkelk pasikeitusį `docs/data.enc.js` į `main` šaką.

Šifravimui reikia slaptažodžio failo, kurio šioje repozitorijoje nėra ir nebus.

## Saugumo taisyklės

1. Nešifruoti skaičiai į šią repozitoriją nekeliauja jokiu vardu ir jokiu formatu. Prieš įkėlimą: `node irankiai/uzsifruoti.mjs --tikrinti`.
2. Lentoje tik suvestiniai skaičiai pagal dieną ir kanalą. Žmonių vardų, el. pašto adresų, telefonų ir įmonių pavadinimų čia nededame net užšifruotų.
3. Slaptažodžių ir prieigos raktų į failus nerašome.
4. Į puslapį nededame išorinių skriptų, šriftų ar sekimo kodų. Puslapio saugumo taisyklė (`Content-Security-Policy` faile `index.html`) juos vis tiek užblokuotų.
5. Rašymo teisę į šią repozitoriją turi tik tie, kam galima matyti lentos skaičius: kas gali pakeisti `gate.js`, gali ir perimti slaptažodį. Kiti siūlo pakeitimus per pull request.

## Kai žmogus palieka komandą arba slaptažodis galėjo nutekėti

1. Pirma atimk jo prieigą prie šios repozitorijos.
2. Pakeisk slaptažodį ir druską (`LENTA_PASSPHRASE`, `LENTA_SALT`), iš naujo užšifruok duomenis ir įkelk.
3. Išdalink naują slaptažodį. Visi įrenginiai jo paprašys iš naujo.

Senesnės `data.enc.js` versijos repozitorijos istorijoje lieka atrakinamos senuoju slaptažodžiu.
