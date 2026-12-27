import { describe, expect, it } from 'vitest';
import { treeKey } from './tree-keys';

const item = (id: string, level: number, expandable = false, expanded = false) => ({ id, level, expandable, expanded });
// a: b (b1), c (collapsed manager), d; z
const items = [
  item('a', 1, true, true),
  item('b', 2, true, true),
  item('b1', 3),
  item('c', 2, true),
  item('d', 2),
  item('z', 1),
];
const act = (key: string, id: string) => treeKey({ key }, items, id, 'vertical').action;
const focus = (id: string) => ({ type: 'focus', id });
const toggle = (id: string) => ({ type: 'toggle', id });

describe('treeKey', () => {
  it('moves between siblings, over their teams, and not into another team', () => {
    expect(act('ArrowRight', 'b')).toEqual(focus('c'));
    expect(act('ArrowLeft', 'c')).toEqual(focus('b'));
    expect(act('ArrowRight', 'a')).toEqual(focus('z'));
    expect(act('ArrowRight', 'd')).toBeNull();
    expect(act('ArrowRight', 'b1')).toBeNull();
  });

  it('expands before going down, and collapses before going up', () => {
    expect(act('ArrowDown', 'c')).toEqual(toggle('c'));
    expect(act('ArrowDown', 'a')).toEqual(focus('b'));
    expect(act('ArrowDown', 'd')).toBeNull();
    expect(act('ArrowUp', 'b')).toEqual(toggle('b'));
    expect(act('ArrowUp', 'b1')).toEqual(focus('b'));
    expect(act('ArrowUp', 'd')).toEqual(focus('a'));
    expect(act('ArrowUp', 'z')).toBeNull();
  });

  it('goes to the first and last visible node', () => {
    expect(act('Home', 'd')).toEqual(focus('a'));
    expect(act('End', 'a')).toEqual(focus('z'));
  });

  it('turns the arrows with the chart', () => {
    const turned = (key: string) => treeKey({ key }, items, 'b', 'horizontal').action;
    expect(turned('ArrowDown')).toEqual(focus('c'));
    expect(turned('ArrowRight')).toEqual(focus('b1'));
    expect(turned('ArrowLeft')).toEqual(toggle('b'));
  });

  it('leaves other keys and shortcuts to the browser', () => {
    for (const press of [{ key: 'Enter' }, { key: 'Escape' }, { key: 'ArrowLeft', altKey: true }]) {
      expect(treeKey(press, items, 'b', 'vertical').used).toBe(false);
    }
  });
});
