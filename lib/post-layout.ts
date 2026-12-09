/**
 * Splits a letter into 1080×1080 Facebook/Instagram post pages.
 * Used by the image route (server) and the admin dashboard (to know how many pages there are),
 * so both always agree. Short letters get one page with bigger handwriting; long letters
 * become a carousel at a fixed size.
 */

export const POST_SIZE = 1080;
/** Width and height of the area the letter text can use inside the card. */
export const TEXT_BOX = { w: 820, h: 560 };
const SIZES = [84, 74, 66, 58, 52, 46, 42]; // try the biggest first for single-page letters
const MULTI_SIZE = 42; // size used when the letter needs several pages
const LINE_HEIGHT = 1.42;
const CHAR_W = 0.38; // average Caveat character width (em), a little on the safe side
export const MAX_PAGES = 10;

export interface PostLayout {
  fontSize: number;
  lineHeight: number;
  pages: string[];
}

type Line = { text: string; hard: boolean };

function wrap(content: string, perLine: number): Line[] {
  const out: Line[] = [];
  const paragraphs = content.replace(/\r\n?/g, "\n").split("\n");
  paragraphs.forEach((para, pi) => {
    const lastPara = pi === paragraphs.length - 1;
    if (para.trim() === "") {
      out.push({ text: "", hard: true });
      return;
    }
    let line = "";
    for (const raw of para.split(/\s+/).filter(Boolean)) {
      // break very long words (links, hashtags) so they never overflow
      const chunks = raw.length > perLine ? raw.match(new RegExp(`.{1,${perLine}}`, "g")) ?? [raw] : [raw];
      for (const word of chunks) {
        if (!line) line = word;
        else if (line.length + 1 + word.length <= perLine) line += ` ${word}`;
        else {
          out.push({ text: line, hard: false });
          line = word;
        }
      }
    }
    out.push({ text: line, hard: !lastPara });
  });
  // keep at most one blank line in a row, and none at the start or end
  for (let i = out.length - 1; i > 0; i--) if (out[i].text === "" && out[i - 1].text === "") out.splice(i, 1);
  while (out.length && out[0].text === "") out.shift();
  while (out.length && out[out.length - 1].text === "") out.pop();
  return out;
}

function join(lines: Line[]): string {
  let s = "";
  lines.forEach((l, i) => {
    s += l.text;
    if (i < lines.length - 1) s += l.hard ? "\n" : " ";
  });
  return s.trim();
}

function capacity(size: number) {
  return {
    perLine: Math.floor(TEXT_BOX.w / (size * CHAR_W)),
    lines: Math.floor(TEXT_BOX.h / (size * LINE_HEIGHT)),
  };
}

export function layoutPost(content: string): PostLayout {
  const text = content.trim() || " ";
  for (const size of SIZES) {
    const cap = capacity(size);
    const lines = wrap(text, cap.perLine);
    if (lines.length <= cap.lines) return { fontSize: size, lineHeight: LINE_HEIGHT, pages: [join(lines)] };
  }
  const cap = capacity(MULTI_SIZE);
  let lines = wrap(text, cap.perLine);
  if (lines.length > MAX_PAGES * cap.lines) {
    // extremely long or spammy letters: keep what fits on MAX_PAGES pages
    lines = lines.slice(0, MAX_PAGES * cap.lines);
    lines[lines.length - 1] = { text: `${lines[lines.length - 1].text} …`, hard: true };
  }
  const count = Math.ceil(lines.length / cap.lines);
  const per = Math.ceil(lines.length / count); // spread lines evenly so the last page isn't nearly empty
  const pages: string[] = [];
  for (let i = 0; i < lines.length; i += per) {
    const chunk = lines.slice(i, i + per);
    while (chunk.length && chunk[0].text === "") chunk.shift(); // no blank line at the top of a page
    if (chunk.length) pages.push(join(chunk));
  }
  return { fontSize: MULTI_SIZE, lineHeight: LINE_HEIGHT, pages };
}

/** A safe file name like "unsent-letter-kenth-3fa2c1-1of2.png". */
export function postFileName(recipient: string, letterId: string, page: number, total: number): string {
  const first = (recipient.split(" ")[0] || "letter").toLowerCase().replace(/[^a-z0-9]+/g, "") || "letter";
  const part = total > 1 ? `-${page}of${total}` : "";
  return `unsent-letter-${first}-${letterId.slice(0, 6)}${part}.png`;
}
