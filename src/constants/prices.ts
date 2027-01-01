// Every price in the app, in rand, in one place. Change a number here and it changes everywhere.
//
// THESE ARE TEST PRICES. They were chosen by looking at what similar things cost in South African
// shops in January 2027 (see the note at each one). No printing company has been chosen, so nobody
// knows yet what it costs to make them. Set `test` to false once the real prices are in.
export const PRICES = {
  test: true,

  jigsaw: [
    { id: '54', name: '54 pieces', text: 'A4, for small hands', price: 199 }, // Canvas & More: a 12-piece A4 photo puzzle R109.99
    { id: '150', name: '150 pieces', text: 'A3', price: 299 },
    { id: '500', name: '500 pieces', text: '50 × 38 cm', price: 499 }, // a ready-made 1000-piece Ravensburger: R670 at Desertcart
  ],
  painting: [
    { id: 'kit', name: 'Canvas, paints and brushes', text: '40 × 30 cm', price: 499 }, // Davincified kit R495, Jix Hobbies 40 × 50 kit R429.95
  ],
  colouring: [
    { id: 'book', name: 'Soft cover', text: '21 cm square', price: 299 }, // ready-made ones are R170 to R200 at Exclusive Books
  ],
  numbers: [
    { id: 'book', name: 'Soft cover', text: '21 cm square', price: 329 }, // Joy of Colouring by Numbers R319 at Exclusive Books
  ],
  crossword: [
    { id: 'book', name: 'Soft cover', text: '21 cm square', price: 249 }, // crossword books are R150 to R373 at Exclusive Books
  ],
  trip: [
    { id: 'hard', name: 'Hard cover', text: '21 cm square', price: 599 }, // Canvas & More: a hard cover photo book R499
  ],
  // A trip book with more pages than this costs a bit more for each extra page.
  tripPages: 30,
  extraPage: 9,

  // One parcel, wherever in South Africa. Clicks asks R80, Takealot R75.
  delivery: 99,
  freeDeliveryFrom: 750, // Takealot: R750, Clicks: R600. Use 0 to never make it free
};

export type Product = 'jigsaw' | 'painting' | 'colouring' | 'numbers' | 'crossword' | 'trip';
export type Option = { id: string; name: string; text: string; price: number };
