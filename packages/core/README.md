# kanoza-orgchart-core

Framework-free core of the Kanoza interactive org chart: tree, layout, store, viewport, search, export and theme.

Most apps want a wrapper instead: `kanoza-orgchart-react`, `kanoza-orgchart-vue` or `kanoza-orgchart-angular`.

**Not yet on npm.** See the [project README](https://github.com/RahulSolanki1487/kanoza-org-chart#install) for installing from a clone.

## Stylesheet

```ts
import 'kanoza-orgchart-core/styles.css';
```

## Using the controller

The controller holds the state and the layout; it does not draw. It can be created without a DOM.

```ts
import { createOrgChartController } from 'kanoza-orgchart-core';

const controller = createOrgChartController({
  data: [
    { id: '1', name: 'Avery Stone', title: 'Chief Executive' },
    { id: '2', parentId: '1', name: 'Mira Okafor', title: 'VP Engineering' },
  ],
});

const unsubscribe = controller.subscribe(() => draw());
const stopErrors = controller.on('dataError', ({ type, ids }) => console.warn(type, ids));

function draw(): void {
  for (const node of controller.getSnapshot().nodes) console.log(node.name, node.x, node.y);
}

draw();
controller.toggle('1');

// When done:
unsubscribe();
stopErrors();
controller.destroy();
```

A renderer draws `getSnapshot()` after each change, calls `attach(element)` in the browser for pan and zoom, and reports
each card's size with `reportSize(id, width, height)` and each photo that fails to load with `reportPhotoError(url)`,
after which the snapshot shows initials for it until new data is given. See the React wrapper for a complete example.

Full reference (fields, options, events, theming, security, limits): [project README](https://github.com/RahulSolanki1487/kanoza-org-chart#readme).

## Licence

MIT. Depends on `d3-flextree`, which is licensed under the WTFPL.
