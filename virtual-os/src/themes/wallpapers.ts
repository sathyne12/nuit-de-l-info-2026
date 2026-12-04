export interface Wallpaper {
  id: string;
  name: string;
  /** Valeur CSS `background`. */
  background: string;
  /** Thème conseillé pour la lisibilité des icônes. */
  tone: "dark" | "light";
}

const svg = (markup: string) => `url("data:image/svg+xml,${encodeURIComponent(markup)}") center / cover no-repeat`;

const dunes = svg(`<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 1600 1000' preserveAspectRatio='xMidYMid slice'>
<defs>
<linearGradient id='s' x1='0' y1='0' x2='0' y2='1'><stop offset='0' stop-color='#1b1a33'/><stop offset='.5' stop-color='#6d3a5c'/><stop offset='.78' stop-color='#d07a62'/><stop offset='1' stop-color='#f2b27a'/></linearGradient>
<linearGradient id='a' x1='0' y1='0' x2='0' y2='1'><stop offset='0' stop-color='#c9805a'/><stop offset='1' stop-color='#9a5139'/></linearGradient>
<linearGradient id='b' x1='0' y1='0' x2='0' y2='1'><stop offset='0' stop-color='#a95a3a'/><stop offset='1' stop-color='#6e3222'/></linearGradient>
<linearGradient id='c' x1='0' y1='0' x2='0' y2='1'><stop offset='0' stop-color='#6f3423'/><stop offset='1' stop-color='#2f1510'/></linearGradient>
<radialGradient id='g' cx='.5' cy='.5' r='.5'><stop offset='0' stop-color='#ffe2b8' stop-opacity='.9'/><stop offset='1' stop-color='#ffe2b8' stop-opacity='0'/></radialGradient>
</defs>
<rect width='1600' height='1000' fill='url(#s)'/>
<circle cx='1130' cy='600' r='210' fill='url(#g)'/>
<circle cx='1130' cy='600' r='62' fill='#ffe3bd'/>
<path d='M0 650 C 240 575 520 610 780 670 S 1290 640 1600 575 L1600 1000 L0 1000Z' fill='url(#a)'/>
<path d='M0 770 C 320 690 600 730 880 800 S 1390 755 1600 715 L1600 1000 L0 1000Z' fill='url(#b)'/>
<path d='M0 885 C 400 805 720 865 1020 905 S 1460 870 1600 850 L1600 1000 L0 1000Z' fill='url(#c)'/>
</svg>`);

export const WALLPAPERS: Wallpaper[] = [
  { id: "dunes", name: "Dunes", background: dunes, tone: "dark" },
  {
    id: "dusk",
    name: "Crépuscule",
    tone: "dark",
    background:
      "radial-gradient(110% 80% at 15% 0%, #3b2f6b 0%, transparent 60%), radial-gradient(90% 70% at 100% 100%, #8a3b5c 0%, transparent 55%), linear-gradient(160deg, #141627 0%, #1d1830 55%, #2a1b2e 100%)",
  },
  {
    id: "lagoon",
    name: "Lagon",
    tone: "dark",
    background:
      "radial-gradient(100% 80% at 80% 10%, #1f6f78 0%, transparent 60%), radial-gradient(80% 70% at 0% 100%, #1d3f6e 0%, transparent 60%), linear-gradient(180deg, #0d1b26 0%, #0f2430 100%)",
  },
  {
    id: "graphite",
    name: "Graphite",
    tone: "dark",
    background: "radial-gradient(120% 90% at 50% 0%, #2a2c33 0%, #15161a 70%)",
  },
  {
    id: "sand",
    name: "Sable",
    tone: "light",
    background:
      "radial-gradient(100% 80% at 10% 0%, #fbe7cf 0%, transparent 60%), radial-gradient(90% 80% at 100% 100%, #f1c9a8 0%, transparent 60%), linear-gradient(180deg, #f6efe6 0%, #ecdccb 100%)",
  },
  {
    id: "mist",
    name: "Brume",
    tone: "light",
    background: "linear-gradient(160deg, #eef1f6 0%, #dfe4ec 55%, #d5dbe6 100%)",
  },
];

export function getWallpaperBackground(id: string, customUrl: string): string {
  if (id === "custom" && customUrl) return `url("${customUrl.replace(/"/g, "%22")}") center / cover no-repeat`;
  return (WALLPAPERS.find((wallpaper) => wallpaper.id === id) ?? WALLPAPERS[0]!).background;
}
