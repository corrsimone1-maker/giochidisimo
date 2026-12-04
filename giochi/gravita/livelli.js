/* GRAVITÀ: i livelli (dati puri; le regole stanno in motore.js, che spiega anche il formato).
   Si aggiungono qui, ognuno con un `id` nuovo e mai cambiato: è la chiave dei progressi salvati.
   Ogni livello va controllato dal solver: node strumenti/gravita.js (stampa il minimo di azioni e in
   quanti modi lo si raggiunge: i livelli buoni hanno una soluzione sola o quasi).
   Un capitolo introduce UNA idea nuova per livello, oppure combina idee già viste. */
self.GRAVITA_CAPITOLI = [
  { id: 'mondo', sigla: 'I', nome: 'Il mondo', idea: 'Il pavimento è relativo.' },
];
self.GRAVITA_LIVELLI = [
  { id: 'mondo-01', capitolo: 'mondo', nome: 'Il pavimento', nota: 'Muoviti con le frecce. Poi prova una freccia della gravità.',
    mappa: ['########',
            '#@....E#',
            '########'] },
  { id: 'mondo-02', capitolo: 'mondo', nome: 'Un gradino', nota: 'Contro un gradino alto una cella ci si arrampica da soli.',
    mappa: ['########',
            '#......#',
            '#....E.#',
            '#@..####',
            '########'] },
  { id: 'mondo-03', capitolo: 'mondo', nome: 'Il soffitto', nota: 'Il pavimento non è sempre in basso.',
    mappa: ['#####',
            '#..E#',
            '#..##',
            '#@..#',
            '#####'] },
  { id: 'mondo-04', capitolo: 'mondo', nome: 'Due pavimenti', nota: 'Per vincere bisogna fermarsi sull’uscita, non solo passarci.',
    mappa: ['#######',
            '#E....#',
            '###.###',
            '#@....#',
            '#######'] },
  { id: 'mondo-05', capitolo: 'mondo', nome: 'Il pozzo',
    mappa: ['#######',
            '#.....#',
            '#.###E#',
            '#.#####',
            '#@....#',
            '#######'] },
  { id: 'mondo-06', capitolo: 'mondo', nome: 'I quattro lati',
    mappa: ['########',
            '#......#',
            '#..#E#.#',
            '#..#.#.#',
            '#@.#...#',
            '###..###',
            '########'] },
];
