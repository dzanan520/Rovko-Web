/** Sadržaj svih ikona iz mape assets/icons. Vite ih ugradi u program pri prevođenju. */
const files = import.meta.glob<string>('../assets/icons/*.svg', {
  query: '?raw',
  import: 'default',
  eager: true,
});

/** Ikona kao SVG element. Boju preuzima od teksta oko sebe (currentColor). */
export function icon(name: string): SVGElement {
  const template = document.createElement('template');
  template.innerHTML = files[`../assets/icons/${name}.svg`];
  const svg = template.content.querySelector('svg')!;
  svg.classList.add('icon');
  return svg;
}
