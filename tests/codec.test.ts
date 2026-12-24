import { describe, expect, it } from 'vitest';
import { decode, encode } from '../src/engine/ProgramCodec';
import solutions from './solutions.json';

describe('ProgramCodec', () => {
  it('zapis i razbiranje su isti', () => {
    const code = 'main{F rep(4){if(free){F}else{L}} while(nobase){C}}f1{P R}';
    expect(encode(decode(code))).toBe(code);
  });

  it.each(solutions)('rješenje %s', (code) => {
    expect(encode(decode(code))).toBe(code);
  });

  it('prazan program i prazni spremnici', () => {
    expect(encode(decode('main{}'))).toBe('main{}');
    expect(encode(decode('main{rep(2){} if(mark){}else{}}'))).toBe('main{rep(2){} if(mark){}else{}}');
  });

  it('razmaci nisu važni', () => {
    expect(encode(decode(' main { F\n rep ( 3 ) { L } } '))).toBe('main{F rep(3){L}}');
  });

  it('broj ponavljanja drži između 2 i 9', () => {
    expect(encode(decode('main{rep(1){F} rep(50){F}}'))).toBe('main{rep(2){F} rep(9){F}}');
  });

  it.each([
    '',
    'F F',
    'main{F',
    'main{F}}',
    'main{X}',
    'main{rep(x){F}}',
    'main{rep(){F}}',
    'main{if(sunce){F}}',
    'main{F}f1',
  ])('odbija neispravan zapis: "%s"', (code) => {
    expect(() => decode(code)).toThrow();
  });
});
