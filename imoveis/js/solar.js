// Posição do sol (equações da NOAA) e exposição direta. Ângulos em graus; azimute a partir do norte, no sentido dos ponteiros.
const R = Math.PI / 180;
export function sol(data, lat, lng) {
  const jc = (data.getTime() / 864e5 + 2440587.5 - 2451545) / 36525;
  const L0 = (280.46646 + jc * (36000.76983 + jc * .0003032)) % 360, M = 357.52911 + jc * (35999.05029 - .0001537 * jc), e = .016708634 - jc * (.000042037 + 1.267e-7 * jc);
  const C = Math.sin(M * R) * (1.914602 - jc * (.004817 + .000014 * jc)) + Math.sin(2 * M * R) * (.019993 - .000101 * jc) + Math.sin(3 * M * R) * .000289;
  const om = 125.04 - 1934.136 * jc, lam = L0 + C - .00569 - .00478 * Math.sin(om * R);
  const ob = 23 + (26 + (21.448 - jc * (46.815 + jc * (.00059 - jc * .001813))) / 60) / 60 + .00256 * Math.cos(om * R);
  const dec = Math.asin(Math.sin(ob * R) * Math.sin(lam * R)), y = Math.tan(ob / 2 * R) ** 2;
  const eq = 4 / R * (y * Math.sin(2 * L0 * R) - 2 * e * Math.sin(M * R) + 4 * e * y * Math.sin(M * R) * Math.cos(2 * L0 * R) - .5 * y * y * Math.sin(4 * L0 * R) - 1.25 * e * e * Math.sin(2 * M * R));
  const min = (data.getTime() % 864e5) / 6e4, ha = ((min + eq + 4 * lng) / 4 - 180) * R, la = lat * R;
  const el = Math.asin(Math.sin(la) * Math.sin(dec) + Math.cos(la) * Math.cos(dec) * Math.cos(ha));
  const az = Math.atan2(-Math.cos(dec) * Math.sin(ha), Math.sin(dec) * Math.cos(la) - Math.cos(dec) * Math.sin(la) * Math.cos(ha));
  return { az: (az / R + 360) % 360, el: el / R };
}
export const fuso = lng => lng < -20 ? 'Atlantic/Azores' : 'Europe/Lisbon';
const fmt = {};
function desvio(ms, tz) {
  fmt[tz] ??= new Intl.DateTimeFormat('en-US', { timeZone: tz, hourCycle: 'h23', year: 'numeric', month: 'numeric', day: 'numeric', hour: 'numeric', minute: 'numeric' });
  const p = Object.fromEntries(fmt[tz].formatToParts(ms).map(x => [x.type, +x.value]));
  return Date.UTC(p.year, p.month - 1, p.day, p.hour, p.minute) - Math.floor(ms / 6e4) * 6e4;
}
// Hora de relógio em Portugal -> instante. mes de 0 a 11, hora decimal.
export function instante(ano, mes, dia, hora, tz) {
  const ms = Date.UTC(ano, mes, dia, 0, Math.round(hora * 60));
  return new Date(ms - desvio(ms - desvio(ms, tz), tz));
}
export const ANO = new Date().getFullYear();
export const PASSO = .25;
// Todas as posições acima do horizonte no dia 21 do mês, de quarto em quarto de hora, pela hora de relógio.
const guarda = new Map();
export function dia(mes, lat, lng) {
  const k = [mes, lat, lng].join();
  if (!guarda.has(k)) {
    const tz = fuso(lng), r = [];
    for (let h = 4; h < 23; h += PASSO) { const p = sol(instante(ANO, mes, 21, h + PASSO / 2, tz), lat, lng); if (p.el > 0) r.push({ h, ...p }); }
    if (guarda.size > 60) guarda.clear();
    guarda.set(k, r);
  }
  return guarda.get(k);
}
export const difAng = (a, b) => Math.abs((a - b + 540) % 360 - 180);
// Uma fachada só conta como iluminada com o sol a mais de 2 graus de altura e a menos de 85 graus da perpendicular.
export const naFachada = (p, rumo) => p.el > 2 && difAng(p.az, rumo) < 85;
export function intervalos(lista) {
  const r = [];
  for (const { h } of lista) { const u = r.at(-1); if (u && Math.abs(u[1] - h) < .01) u[1] = h + PASSO; else r.push([h, h + PASSO]); }
  return r;
}
export const horas = lista => lista.length * PASSO;
export const relogio = h => `${String(Math.floor(h + 1e-6)).padStart(2, '0')}:${String(Math.round(h % 1 * 60)).padStart(2, '0')}`;
// Frase simples: separa o dia pelas 13h, perto do meio-dia solar em Portugal.
export function resumo(lista) {
  const t = horas(lista), m = horas(lista.filter(p => p.h < 13)), a = t - m;
  if (t < .5) return 'nenhum';
  if (t >= 8) return 'todo';
  if (a / t > .75) return 'tarde';
  if (m / t > .75) return 'manha';
  return t < 4 ? 'meio' : 'manhaTarde';
}
