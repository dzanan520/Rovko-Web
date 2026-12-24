import { describe, expect, it } from 'vitest';
import levelsJson from '../src/data/levels.json';
import { NODE_RADIUS, routeLayout } from '../src/ui/route/routeLayout';

const chapters = levelsJson.levels.map((level) => level.chapter);

describe.each([360, 768, 900, 1280, 2560])('ruta na širini %i', (width) => {
  const { nodes, signs, height } = routeLayout(chapters, width, 700);

  it('sve misije stanu na ekran i ne diraju ploče ni jedna drugu', () => {
    expect(nodes).toHaveLength(20);
    expect(signs).toHaveLength(5);
    const r = NODE_RADIUS;
    nodes.forEach((node, i) => {
      expect(node.x).toBeGreaterThan(r);
      expect(node.x).toBeLessThan(width - r);
      expect(node.y).toBeGreaterThan(r);
      expect(node.y).toBeLessThan(height - r);
      for (const s of signs) {
        const outside = node.x + r < s.x || node.x - r > s.x + s.width
          || node.y + r < s.y || node.y - r > s.y + s.height;
        expect(outside).toBe(true);
      }
      for (const other of nodes.slice(i + 1)) {
        expect(Math.hypot(node.x - other.x, node.y - other.y)).toBeGreaterThan(2 * r + 10);
      }
    });
  });
});
