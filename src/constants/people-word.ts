// What the people who use this app are called. It hasn't been chosen yet, so a plain word stands in.
// Once there is a name, change it here and it changes on every screen.
export const PEOPLE_WORD = {
  one: 'spotter', // "a spotter"
  many: 'spotters', // "find other spotters"
};
const capital = (word: string) => word[0].toUpperCase() + word.slice(1);
export const ONE = capital(PEOPLE_WORD.one);
export const MANY = capital(PEOPLE_WORD.many);
