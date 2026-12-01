# ISYouth Fundraising

Site static publicat pe GitHub Pages. Proiectele și datele de contact sunt citite din Cloud Firestore după conectarea configurației Firebase.

## Configurarea Firebase

1. Creează un proiect Firebase, activează **Authentication > Google** și creează o bază de date **Cloud Firestore**.
2. Înregistrează o aplicație Web în proiect și verifică `firebase-config.js` pentru valorile `apiKey`, `authDomain`, `projectId` și `appId`. Aceste valori sunt publice; nu adăuga chei de cont de serviciu sau alte secrete în site.
3. În **Authentication > Settings > Authorized domains**, autorizează domeniul pe care este publicat site-ul.
4. În **Firestore Database > Rules**, înlocuiește regulile cu conținutul din `firestore.rules` și apasă **Publish**. Alternativ, Firebase CLI poate publica regulile cu `firebase deploy --only firestore:rules --project ID_PROIECT`.
5. Fiecare administrator se conectează o dată prin trei clicuri rapide pe logo. În **Authentication > Users**, copiază UID-ul contului aprobat și creează în Firestore documentul `admins/UID` cu câmpul boolean `enabled` setat la `true`.

Numai conturile cu document de administrator activ pot modifica documentul comun `appData/state`. Vizitatorii pot doar să citească proiectele și contactele publice. Un cont neaprobat care pornește autentificarea va fi deconectat automat și nu va putea accesa panoul sau modifica date. Nu crea documente de administrator pentru conturi neaprobate. Regulile Firestore sunt măsura de securitate efectivă; ascunderea panoului în interfață nu înlocuiește aceste reguli.

## Propuneri Coming Soon

Administratorii pot folosi **Adaugă Coming Soon** pentru a publica o propunere misterioasă fără țintă financiară sau opțiune de donație. Titlul este suficient pentru publicare; textul scurt, descrierea completă și imaginea pot fi adăugate ori schimbate ulterior din **Editează**. Cardurile apar într-o secțiune separată „Coming Soon”, iar propunerile pot fi șterse din lista de administrare. Aceste înregistrări nu intră în totalurile sau în sincronizarea Google Sheets; pentru lansarea unei inițiative, schimbă statusul în **În Curs (Activ)** și completează descrierile și ținta.

## Galerie foto pentru proiecte finalizate

Galeria este opțională și se activează separat din editarea unui proiect cu status **Livrat / Finalizat**. Este destinată proiectelor cu etape vizibile (de exemplu reparații sau renovări), nu achizițiilor obișnuite; proiectele active nu afișează cronologii, chiar dacă date vechi au rămas în document. Pentru a adăuga o fotografie, folosește **Adaugă fotografia**, selectează un fișier JPEG, PNG, WebP sau GIF de maximum 10 MB din calculator și introdu temporar un Fine-grained GitHub PAT cu permisiunea Contents: Read and write pentru acest repository. La salvare, fișierul este încărcat prin API în folderul public `assets/` și devine vizibil tuturor vizitatorilor prin GitHub Pages. Sunt acceptate maximum 12 fotografii per proiect; eticheta etapei/perioadei și data sunt opționale, iar butoanele săgeată stabilesc ordinea de afișare. Poți elimina fotografiile existente, apoi salvezi proiectul.

Galeria publică apare numai dacă proiectul este finalizat, opțiunea de afișare este bifată și există cel puțin o fotografie validă. Imaginile noi sunt stocate în repository-ul public; imaginile vechi Imgix rămân compatibile. Fotografiile și etichetele afișate sunt publice, iar administratorii trebuie să aibă permisiunea persoanelor fotografiate înainte de publicare. Regulile Firestore permit modificarea datelor comune doar conturilor cu document `admins/UID` activ. Fine-grained PAT-ul este păstrat doar în `sessionStorage` al browserului administratorului, nu în Firestore, în repository sau în cod.

Pentru imaginile existente care folosesc încă URL-uri Imgix, reîncărcarea din panoul de administrare este necesară după epuizarea creditelor Imgix. Fișierul vechi poate să fie încă prezent în cache-ul unui browser, dar Edge/Chrome pot primi HTTP 402 pentru vizitele fără acel cache. Reîncărcarea salvează o nouă URL GitHub Pages și elimină dependența de Imgix. Browser-ele care afișează în continuare pagina veche pot necesita reîncărcare forțată (Ctrl+F5).

## Integrarea totalurilor Google Sheets

Site-ul citește tabelul agregat „OUTPUT - Fundraising Page”, cu coloanele `Project`, `Total, MDL` și `ultima donație`. Data ultimei donații este folosită direct din OUTPUT; endpoint-ul nu o recalculează din registrul sursă. Pentru fiecare proiect endpoint-ul returnează numai numele proiectului, totalul agregat și data (ca `AAAA-LL-ZZ`). Data din OUTPUT poate fi o dată Google Sheets sau text ISO `AAAA-LL-ZZ`; site-ul o afișează în format românesc în cardul proiectului cu titlul corespunzător. Scriptul nu citește și nu returnează nume de donatori, sume individuale sau rânduri de donații. Foaia Google trebuie să rămână restricționată; endpoint-ul public expune numai aceste date agregate per proiect.

### Configurare manuală (nu se execută automat)

1. Deschide foaia privată și alege **Extensions > Apps Script**. Copiază conținutul fișierului `google-apps-script/Code.gs` în proiectul Apps Script asociat foii.
2. În editorul foii copiază Spreadsheet ID din URL-ul foii (segmentul dintre `/d/` și `/edit`). În **Project Settings > Script Properties**, adaugă proprietatea `SPREADSHEET_ID` cu această valoare. ID-ul nu este o parolă; scriptul îl folosește pentru a deschide explicit foaia la fiecare cerere.
3. Verifică în foaie că există un singur tabel agregat cu antetele `Project` și `Total, MDL` în coloane alăturate, plus coloana `ultima donație` pe același rând de antet. Antetul datei nu depinde de majuscule/minuscule. Datele trebuie să înceapă pe rândul următor; fiecare proiect trebuie să aibă un nume unic, un total numeric MDL și data ultimei donații ca dată Google Sheets sau text `AAAA-LL-ZZ`. Numele proiectului trebuie să corespundă exact titlului proiectului din site.
4. În Apps Script alege **Deploy > New deployment > Web app**. Setează **Execute as** la contul proprietarului foii și **Who has access** la **Anyone**, apoi autorizează și deployează. Fișierul sursă rămâne privat; numai endpoint-ul read-only este public, iar codul proiectează rezultatul strict în numele proiectului, totalul agregat și data ultimei donații.
5. Copiază URL-ul Web App care se termină în `/exec`. În site, autentifică-te ca administrator, deschide **Google Sheets**, lipește URL-ul și apasă **Salvează și sincronizează**. URL-ul se salvează în datele comune Firestore; totalurile și datele ultimei donații se reîncarcă la fiecare accesare a site-ului și apoi la fiecare 5 minute. Dacă titlurile nu corespund exact sau lipsește vreun rând din tabelul agregat, site-ul afișează o eroare vizibilă și păstrează datele anterioare.
6. Asigură-te că tabelul OUTPUT are câte un rând cu total pentru fiecare proiect din site, inclusiv proiectele livrate/finalizate. Editează titlurile proiectelor în panoul site-ului astfel încât să corespundă exact cu valorile din coloana `Project`. Țintele, textele scurte pentru card, descrierile complete, imaginile, categoriile și statusurile rămân gestionate în site. Proiectele existente cu un singur câmp de descriere folosesc temporar acel text atât pentru card, cât și pentru detaliile complete; la următoarea editare, cele două câmpuri se salvează separat. Suma strânsă nu se mai editează manual.
7. Pentru modificări ulterioare ale scriptului, folosește **Deploy > Manage deployments**, editează deployment-ul și publică o versiune nouă. Nu schimba foaia la „Anyone”; numai endpoint-ul Web App necesită acces public pentru site-ul static.

Testele offline se rulează cu `node --test tests/*.test.js`.
