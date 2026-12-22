// Turns the real lettering on the page into a distance field: for every point near the
// letters, how far it is to their edge. The shader walks through it to find the shadows.

const PAD = 90;
const MAX_WIDTH = 1100;

// Every glyph, where the browser actually put it.
function glyphs(element) {
  const found = [];
  const walker = document.createTreeWalker(element, NodeFilter.SHOW_TEXT);
  const range = document.createRange();
  while (walker.nextNode()) {
    const node = walker.currentNode;
    const style = getComputedStyle(node.parentElement);
    const font = `${style.fontWeight} ${style.fontSize} ${style.fontFamily}`;
    Array.from(node.textContent).forEach((character, index) => {
      if (!character.trim()) return;
      range.setStart(node, index);
      range.setEnd(node, index + 1);
      const box = range.getClientRects()[0];
      if (box && box.width) found.push({ character, font, box });
    });
  }
  return found;
}

// Exact Euclidean distance transform (Felzenszwalb and Huttenlocher), linear in the number of pixels.
function transform(grid, width, height) {
  const longest = Math.max(width, height);
  const f = new Float64Array(longest), v = new Int32Array(longest), z = new Float64Array(longest + 1);
  const pass = (offset, stride, count) => {
    for (let i = 0; i < count; i++) f[i] = grid[offset + i * stride];
    let k = 0;
    v[0] = 0; z[0] = -1e20; z[1] = 1e20;
    for (let i = 1; i < count; i++) {
      let s;
      do {
        const r = v[k];
        s = (f[i] - f[r] + i * i - r * r) / (i - r) / 2;
      } while (s <= z[k] && --k > -1);
      k++;
      v[k] = i; z[k] = s; z[k + 1] = 1e20;
    }
    for (let i = 0, j = 0; i < count; i++) {
      while (z[j + 1] < i) j++;
      const r = v[j];
      grid[offset + i * stride] = f[r] + (i - r) * (i - r);
    }
  };
  for (let x = 0; x < width; x++) pass(x, width, height);
  for (let y = 0; y < height; y++) pass(y * width, 1, width);
}

// Returns { data, width, height, box }, all in CSS pixels, with box = [x, y, width, height] inside `frame`.
export function buildField(element, frame) {
  const letters = glyphs(element);
  if (!letters.length) return null;

  const left = Math.min(...letters.map((g) => g.box.left)) - frame.left - PAD;
  const top = Math.min(...letters.map((g) => g.box.top)) - frame.top - PAD;
  const spanX = Math.max(...letters.map((g) => g.box.right)) - frame.left + PAD - left;
  const spanY = Math.max(...letters.map((g) => g.box.bottom)) - frame.top + PAD - top;
  const k = Math.min(1, MAX_WIDTH / spanX);
  const width = Math.ceil(spanX * k), height = Math.ceil(spanY * k);

  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext("2d", { willReadFrequently: true });
  if (!ctx) return null;
  ctx.scale(k, k);
  ctx.textBaseline = "alphabetic";
  letters.forEach(({ character, font, box }) => {
    ctx.font = font;
    const m = ctx.measureText(character), ascent = m.fontBoundingBoxAscent, descent = m.fontBoundingBoxDescent;
    ctx.fillText(character, box.left - frame.left - left, box.top - frame.top - top + (box.height - ascent - descent) / 2 + ascent);
  });

  const alpha = ctx.getImageData(0, 0, width, height).data;
  const count = width * height, INF = 1e12;
  const outside = new Float32Array(count), inside = new Float32Array(count);
  for (let i = 0; i < count; i++) {
    const a = alpha[i * 4 + 3] / 255;
    outside[i] = a >= 0.999 ? 0 : a <= 0.001 ? INF : Math.max(0, 0.5 - a) ** 2;
    inside[i] = a <= 0.001 ? 0 : a >= 0.999 ? INF : Math.max(0, a - 0.5) ** 2;
  }
  transform(outside, width, height);
  transform(inside, width, height);
  const data = new Float32Array(count);
  for (let i = 0; i < count; i++) data[i] = (Math.sqrt(outside[i]) - Math.sqrt(inside[i])) / k;
  return { data, width, height, box: [left, top, spanX, spanY] };
}
