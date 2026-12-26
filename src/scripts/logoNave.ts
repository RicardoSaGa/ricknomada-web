// Prepara el logo de un negocio para la nave. Todo pasa en el navegador: el archivo no se sube a ningún lado.
export type Logo = HTMLCanvasElement;
const lado = (w: number, h: number) => { const c = document.createElement("canvas"); c.width = Math.max(1, Math.round(w)); c.height = Math.max(1, Math.round(h)); return c; };
const claro = (r: number, g: number, b: number) => .299 * r + .587 * g + .114 * b > 205;

export async function preparaLogo(src: string): Promise<Logo> {
  const im = new Image(); im.src = src; await im.decode();
  const iw = im.naturalWidth || 600, ih = im.naturalHeight || 600, e = Math.min(640 / Math.max(iw, ih), /svg/.test(src) ? 9 : 2), c = lado(iw * e, ih * e), w = c.width, h = c.height;
  const g = c.getContext("2d", { willReadFrequently: true })!; g.imageSmoothingQuality = "high"; g.drawImage(im, 0, 0, w, h);
  const datos = g.getImageData(0, 0, w, h), p = datos.data, borde: number[] = [];
  for (let x = 0; x < w; x++) borde.push(x, (h - 1) * w + x); for (let y = 0; y < h; y++) borde.push(y * w, y * w + w - 1);
  const vacios = borde.filter(i => p[i * 4 + 3] < 30).length / borde.length;
  let placa = "", foto = false;
  if (vacios < .3) {
    // fondo parejo: el blanco se quita; el de color se respeta como placa. Sin fondo parejo es foto.
    const med = [0, 1, 2].map(k => borde.map(i => p[i * 4 + k]).sort((a, b) => a - b)[borde.length >> 1]), dist = (i: number) => Math.max(...[0, 1, 2].map(k => Math.abs(p[i * 4 + k] - med[k])));
    if (borde.filter(i => dist(i) < 30).length / borde.length < .8) foto = true;
    else {
      const blanco = Math.min(...med) > 225; if (!blanco) placa = `rgb(${med.join()})`;
      const visto = new Uint8Array(w * h), pila = borde.filter(i => dist(i) < 30);
      while (pila.length) {
        const i = pila.pop()!; if (visto[i]) continue; visto[i] = 1; const d = dist(i);
        if (d >= 30) { p[i * 4 + 3] = Math.min(255, d * 2.4); continue; }
        p[i * 4 + 3] = 0; const x = i % w; if (x) pila.push(i - 1); if (x < w - 1) pila.push(i + 1); if (i >= w) pila.push(i - w); if (i < w * (h - 1)) pila.push(i + w);
      }
    }
  }
  // recorte al contenido, y cuánto de la orilla es claro (no se vería sobre el fuselaje blanco)
  let x0 = w, x1 = -1, y0 = h, y1 = -1, orilla = 0, clara = 0; const op = (i: number) => p[i * 4 + 3] > 60;
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const i = y * w + x; if (!op(i)) continue; if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y;
    if (x < 2 || y < 2 || x > w - 3 || y > h - 3 || !op(i - 2) || !op(i + 2) || !op(i - 2 * w) || !op(i + 2 * w)) { orilla++; if (claro(p[i * 4], p[i * 4 + 1], p[i * 4 + 2])) clara++; } }
  if (x1 < x0) throw new Error("vacío");
  if (!foto && !placa && clara / orilla > .35) placa = "#14204a";
  g.putImageData(datos, 0, 0);
  const cw = x1 - x0 + 1, ch = y1 - y0 + 1, m = placa ? Math.max(cw, ch) * .09 : 0, f = lado(cw + 2 * m, ch + 2 * m), q = f.getContext("2d")!;
  if (placa || foto) { q.beginPath(); q.roundRect(0, 0, f.width, f.height, Math.min(f.width, f.height) * .14); q.clip(); }
  if (placa) { q.fillStyle = placa; q.fillRect(0, 0, f.width, f.height); }
  q.drawImage(c, x0, y0, cw, ch, m, m, cw, ch); return f;
}
/** Lugar apartado para el ejemplo */
export function logoVacio(fuente: string): Logo {
  const c = lado(420, 420), q = c.getContext("2d")!; q.strokeStyle = "#8b93ab"; q.lineWidth = 12; q.setLineDash([34, 22]); q.beginPath(); q.roundRect(10, 10, 400, 400, 50); q.stroke();
  q.fillStyle = "#14204a"; q.textAlign = "center"; q.font = `800 150px ${fuente}`; q.fillText("Tu", 210, 190); q.fillText("logo", 210, 325); return c;
}
/** Dibuja el logo completo, centrado y sin deformarlo, dentro de una caja */
export function encaja(g: CanvasRenderingContext2D, l: Logo, cx: number, cy: number, w: number, h: number) {
  const e = Math.min(w / l.width, h / l.height), a = l.width * e, b = l.height * e; g.imageSmoothingQuality = "high"; g.drawImage(l, cx - a / 2, cy - b / 2, a, b);
}
