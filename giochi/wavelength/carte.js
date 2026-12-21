/* Carte di Wavelength: le due estremità di una scala, [sinistra, destra].
   Sono scritte da noi (non sono quelle del gioco in scatola) e si cambiano solo qui.
   Regole: due estremi opposti e discutibili, testo corto, apostrofi tipografici (’), niente doppioni.
   Dopo una modifica: node prove/wavelength.test.js */
self.WAVELENGTH_CARTE = [
  // sensazioni e cose
  ['Freddo', 'Caldo'], ['Morbido', 'Duro'], ['Silenzioso', 'Rumoroso'], ['Leggero', 'Pesante'], ['Liscio', 'Ruvido'],
  ['Puzza', 'Profumo'], ['Buio', 'Luminoso'], ['Asciutto', 'Bagnato'], ['Fragile', 'Indistruttibile'], ['Lento', 'Veloce'],
  ['Piccolo', 'Enorme'], ['Economico', 'Costoso'], ['Vecchio', 'Nuovo'], ['Comodo', 'Scomodo'], ['Brutto', 'Bello'],
  // giudizi
  ['Sopravvalutato', 'Sottovalutato'], ['Inutile', 'Indispensabile'], ['Noioso', 'Entusiasmante'], ['Facile', 'Difficile'],
  ['Passato di moda', 'Di tendenza'], ['Di cattivo gusto', 'Elegante'], ['Infantile', 'Da adulti'], ['Normale', 'Strano'],
  ['Onesto', 'Losco'], ['Innocuo', 'Pericoloso'], ['Rilassante', 'Stressante'], ['Educato', 'Maleducato'],
  ['Raro', 'Comune'], ['Temporaneo', 'Eterno'], ['Prevedibile', 'Sorprendente'], ['Legale ma dovrebbe essere vietato', 'Vietato ma dovrebbe essere legale'],
  ['Un diritto', 'Un privilegio'], ['Arte', 'Non è arte'], ['Sport', 'Non è uno sport'], ['Fortuna', 'Bravura'],
  ['Si fa per dovere', 'Si fa per piacere'], ['Meglio da soli', 'Meglio in compagnia'], ['Meglio di giorno', 'Meglio di notte'],
  ['Estivo', 'Invernale'], ['Da ricchi', 'Da poveri'], ['Da secchione', 'Da ripetente'], ['Romantico', 'Per niente romantico'],
  // cibo e bevande
  ['Cattivo', 'Buonissimo'], ['Sano', 'Fa malissimo'], ['Dolce', 'Salato'], ['Colazione', 'Cena'], ['Piatto povero', 'Alta cucina'],
  ['Si mangia con le mani', 'Si mangia con le posate'], ['Meglio caldo', 'Meglio freddo'], ['Contorno', 'Piatto forte'],
  ['Da primo appuntamento', 'Mai al primo appuntamento'], ['Ci sta sulla pizza', 'Un crimine sulla pizza'],
  ['Pranzo della domenica', 'Cena da fuorisede'], ['Si digerisce subito', 'Si rivede a mezzanotte'],
  // persone e vita
  ['Lavoro dei sogni', 'Lavoro da incubo'], ['Mestiere sottopagato', 'Mestiere strapagato'], ['Persona affidabile', 'Persona che sparisce'],
  ['Da dire al primo appuntamento', 'Da non dire mai'], ['Piccola bugia', 'Tradimento'], ['Regalo pessimo', 'Regalo perfetto'],
  ['Si può dire ai nonni', 'Non si può dire ai nonni'], ['Abitudine adorabile', 'Abitudine insopportabile'],
  ['Superpotere inutile', 'Superpotere fortissimo'], ['Paura ragionevole', 'Paura irrazionale'], ['Si fa da bambini', 'Si fa da vecchi'],
  ['Buon motivo per arrivare tardi', 'Scusa inventata'], ['Figuraccia da niente', 'Figuraccia da cambiare città'],
  ['Segno di maturità', 'Segno di immaturità'], ['Coraggioso', 'Incosciente'], ['Generoso', 'Tirchio'],
  ['Pigrizia', 'Saggezza'], ['Timido', 'Sfacciato'], ['Buon coinquilino', 'Coinquilino da sfratto'],
  // svago
  ['Film brutto', 'Capolavoro'], ['Film che fa ridere', 'Film che fa piangere'], ['Canzone da doccia', 'Canzone da concerto'],
  ['Vacanza da sogno', 'Vacanza da incubo'], ['Gioco di fortuna', 'Gioco di strategia'], ['Serata tranquilla', 'Serata da ricordare'],
  ['Si guarda da soli', 'Si guarda in compagnia'], ['Hobby da intellettuale', 'Hobby da ragazzino'],
  ['Libro da spiaggia', 'Libro impegnativo'], ['Gioco che unisce', 'Gioco che rompe amicizie'],
  ['Cattivo dei film simpatico', 'Cattivo dei film odioso'], ['Animale da compagnia perfetto', 'Animale da lasciare dov’è'],
  ['Strumento da falò', 'Strumento da orchestra'], ['Sport da guardare', 'Sport da praticare'],
  // Roma e Italia
  ['Turistico', 'Autentico'], ['Roma Nord', 'Roma Sud'], ['Si arriva in metro', 'Ci vuole un’ora di autobus'],
  ['Città in cui vivere', 'Città solo da visitare'], ['Italianissimo', 'Per niente italiano'], ['Tradizione da salvare', 'Tradizione da abolire'],
  ['Traffico accettabile', 'Incubo del raccordo'], ['Dialetto simpatico', 'Dialetto incomprensibile'],
  // studio e matematica
  ['Materia facile', 'Materia impossibile'], ['Esame tranquillo', 'Esame che ti segna'], ['Teorema inutile', 'Teorema fondamentale'],
  ['Banale', 'Dimostrazione da mille pagine'], ['Matematica bella', 'Matematica che fa soffrire'], ['Si capisce subito', 'Si capisce dopo anni'],
  ['Lezione che ti sveglia', 'Lezione che ti addormenta'], ['Studio matto', 'Vita sociale'], ['Informatica', 'Magia nera'],
  // mondo
  ['Invenzione dannosa', 'Invenzione geniale'], ['Personaggio dimenticato', 'Personaggio che conoscono tutti'],
  ['Il passato', 'Il futuro'], ['Realistico', 'Fantascienza'], ['Si può comprare', 'Non ha prezzo'],
  ['Meglio in campagna', 'Meglio in città'], ['Mare', 'Montagna'], ['Cane', 'Gatto'], ['Introverso', 'Estroverso'],
  ['Utile in un’apocalisse zombie', 'Ti fa mangiare per primo'], ['Ci sopravvivi', 'Non ne esci vivo'],
  ['Parola brutta', 'Parola bellissima'], ['Nome da bambino', 'Nome da cane'], ['Odore di casa', 'Odore di ospedale'],
  ['Messaggio da mandare subito', 'Messaggio da cancellare'], ['Acquisto intelligente', 'Soldi buttati'],
  ['Meglio non saperlo', 'Devo saperlo'], ['Problema da niente', 'Fine del mondo'], ['Mainstream', 'Di nicchia']
];
