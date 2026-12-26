export type Message = { id: string; index: number; mine: boolean; text: string; code?: string };

const WORDS =
  "the list opens at the end and shows the newest messages first because a chat is read from the bottom so every row above the screen can wait until it is needed".split(" ");

// A fixed seed gives every run and every version the same rows.
let seed = 7;
const random = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
const words = (count: number) =>
  Array.from({ length: count }, () => WORDS[Math.floor(random() * WORDS.length)]).join(" ");

export const MESSAGES: Message[] = Array.from({ length: 200 }, (_, index) => ({
  id: `m${index}`,
  index,
  mine: random() < 0.3,
  text: words(5 + Math.floor(random() * 70)),
  code: random() < 0.25 ? Array.from({ length: 4 }, () => words(4)).join("\n") : undefined,
}));
