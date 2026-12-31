// Everything about rewards and Stays that you may want to change, in one place. Nothing here is a
// decision about money: amounts that still have to be decided are left empty, and the app then
// simply doesn't mention them.
export const RULES = {
  // The bingo winner of the day is whoever found the most animals on their card that day.
  bingoPrize: '10% off your next lodge booking', // a sample until a lodge has agreed to it
  bingoTie: 'draw' as 'draw' | 'share', // more than one winner: pick one by chance, or all of them win

  // Points. None are for being fast or first.
  points: {
    sighting: 2, // a sighting with a photo
    sightingsADay: 10, // no more than this many a day count, so nobody races around
    newKind: 5, // an animal or bird you had never seen
    bingoSquare: 1,
    crossword: 10,
    puzzle: 10, // a jigsaw or painting finished
    quiz: 5, // each right answer
    trip: 10, // a trip with photos
    stamp: 5, // in the park passport
    post: 3, // a photo shared, three a day at most
    weekly: 25, // the weekly goal
    care: 10, // something good for the park
    tiers: [10, 25, 50, 100, 250], // reaching bronze, silver, gold, platinum, diamond
    special: 25, // a special badge, the kind you either have or don't
  },
  // What each badge asks for bronze, silver, gold, platinum and diamond.
  milestones: {
    kinds: [10, 25, 50, 100, 150], // different animals and birds, of the 207 in the app
    birds: [5, 15, 40, 80, 130],
    cats: [1, 5, 15, 30, 60], // days with a lion, leopard or cheetah
    prey: [3, 8, 15, 25, 40],
    photos: [10, 50, 150, 400, 1000],
    dawn: [1, 5, 15, 40, 100],
    stamps: [3, 8, 16, 26, 39], // diamond is every single stop
    trips: [1, 3, 6, 12, 25],
    bingo: [10, 50, 150, 400, 1000],
    quiz: [10, 50, 150, 400, 1000],
    puzzles: [3, 10, 30, 75, 150],
    care: [3, 10, 30, 75, 150],
    sharing: [1, 10, 30, 75, 150],
  },
  trustedAfter: 25, // sightings with a photo, and nothing of yours taken down

  invite: 'a free month', // for you and your friend, once there is a paid version

  stays: {
    selling: true,
    renting: false, // built, but switched off
    swapping: false, // built, but switched off
    leastAge: undefined as number | undefined, // the youngest someone may be to list a week
    listingPrice: undefined as string | undefined, // what it costs to list. Never charge for it inside the iPhone app
  },
};
