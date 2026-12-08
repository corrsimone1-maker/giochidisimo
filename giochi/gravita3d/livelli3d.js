/* GRAVITÀ 3D (demo): i livelli. Dati puri; le regole e il formato stanno in motore3d.js.
   Ogni livello va scelto col solver: node strumenti/gravita3d.js stampa le rotazioni minime e in quanti modi
   (1 = soluzione unica). `budget` = rotazioni a disposizione (nel primo c'è un margine di una, nel secondo no).
   strati[y] = strato all'altezza y (strato 0 = fondo all'inizio); dentro, una riga per z (la prima è la più
   lontana da chi guarda) e una colonna per x (da sinistra a destra).
   # solido   . aria   ^ punta (letale)   @ personaggio   E uscita   o moneta */
self.GRAVITA3D_LIVELLI = [
  { id: 'd3-01', nome: 'Il cubo', nota: 'Trascina sul cubo per girarlo; le frecce in basso a destra cambiano la gravità. Fuori dal cubo c’è il vuoto.', budget: 5,
    strati: [['.#..', '##..', '....', '....'],
             ['..##', '.#.#', '.#..', '..##'],
             ['..#.', '##o.', '##.#', '#.#.'],
             ['..#.', '....', '..E#', '..@#']] },
  { id: 'd3-02', nome: 'Il vuoto', nota: 'Le punte uccidono. Una rotazione sbagliata costa comunque.', budget: 7,
    strati: [['...##', '..###', '#....', '....#', '.....'],
             ['.###.', '#....', '.#..#', '.o#..', '.....'],
             ['.....', '.#...', '#..#.', '...#.', '#.##.'],
             ['..^..', '#..##', '.#.#.', 'E#.#.', '....o'],
             ['.^#..', '...##', '^@...', '.....', '.#..#']] },
];
