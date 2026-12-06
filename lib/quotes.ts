// Original short messages written for Project: Unsent Letters.
export const DAILY_MESSAGES = [
  "The smallest thank-you can be the brightest light on someone's tree.",
  "Kindness is the one gift that grows every time it is given.",
  "Somebody's ordinary Tuesday was better because of you.",
  "Say it now: the people who helped you this year deserve to hear it.",
  "A tree is just a tree until someone decides to decorate it. So is a day.",
  "You don't need the perfect words. Honest ones are enough.",
  "The best part of Christmas isn't under the tree. It's around it.",
  "Gratitude is a letter that never gets too late to send.",
  "Every late-night study session was easier because someone stayed up with you.",
  "Be the reason someone smiles at their screen this December.",
  "Encouragement is free, and it is never wasted.",
  "Friendship is a light that doesn't need batteries.",
  "Someone remembers the kind thing you did, even if you forgot it.",
  "The warmest things this season can't be wrapped.",
  "Not every good deed gets noticed. This is your chance to notice one.",
  "A little light, given freely, is how a whole village starts to glow.",
];

export function messageForDate(d = new Date()): { text: string; index: number } {
  const start = Date.UTC(d.getUTCFullYear(), 0, 0);
  const day = Math.floor((d.getTime() - start) / 86_400_000);
  const index = day % DAILY_MESSAGES.length;
  return { text: DAILY_MESSAGES[index], index };
}
