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
