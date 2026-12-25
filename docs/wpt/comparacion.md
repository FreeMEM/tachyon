# Tachyon frente a Chrome, Firefox y Safari en WPT (Linux)

Tachyon: `docs/wpt/linux/`. Los otros: wpt.fyi, tanda alineada 5af3c135c9 (Chrome 156.0.8078.47, Firefox 158.0.1, Safari 27.0 (22625.1.29.11.27)). Solo las pruebas que están en los dos lados; cada prueba vale 1 (la parte de sus subpruebas que pasan), como en wpt.fyi. Lo hace `tools/wpt_comparar.py`.

| Carpeta | Pruebas | Tachyon | Chrome | Firefox | Safari |
|---|---:|---:|---:|---:|---:|
| CSS2/normal-flow | 524 | 93.7 % | 99.0 % | 98.9 % | 96.8 % |
| CSS2/tables | 306 | 97.1 % | 92.8 % | 98.4 % | 83.0 % |
| css-cascade | 102 | 63.8 % | 94.3 % | 88.5 % | 93.3 % |
| css-display | 19 | 84.2 % | 93.0 % | 89.5 % | 78.9 % |
| css-flexbox | 179 | 70.3 % | 99.9 % | 97.3 % | 94.2 % |
| css-position | 44 | 75.6 % | 97.7 % | 96.7 % | 93.1 % |
| css-variables | 54 | 85.6 % | 96.8 % | 95.0 % | 96.6 % |
| cssom | 261 | 67.8 % | 95.0 % | 96.7 % | 92.9 % |
| selectors | 136 | 47.9 % | 92.9 % | 88.2 % | 88.8 % |
| custom-elements | 42 | 81.9 % | 94.0 % | 96.1 % | 81.8 % |
| dom | 11 | 74.0 % | 90.2 % | 90.7 % | 81.2 % |
| dom/abort | 6 | 83.3 % | 100.0 % | 100.0 % | 100.0 % |
| dom/collections | 12 | 98.6 % | 95.8 % | 91.7 % | 100.0 % |
| dom/events | 99 | 83.1 % | 97.7 % | 94.4 % | 95.7 % |
| dom/lists | 5 | 97.3 % | 99.9 % | 99.9 % | 99.9 % |
| dom/nodes | 263 | 85.6 % | 97.3 % | 97.3 % | 97.1 % |
| dom/ranges | 50 | 94.4 % | 98.2 % | 96.0 % | 98.4 % |
| dom/traversal | 18 | 92.9 % | 98.4 % | 94.4 % | 82.8 % |
| domparsing | 49 | 74.8 % | 80.1 % | 80.7 % | 77.3 % |
| encoding | 46 | 76.4 % | 94.2 % | 94.1 % | 98.8 % |
| shadow-dom | 65 | 75.9 % | 97.2 % | 93.0 % | 89.2 % |
| url | 44 | 94.0 % | 94.3 % | 90.8 % | 98.9 % |
| web-animations | 1 | 48.2 % | 76.1 % | 76.1 % | 77.1 % |
| webstorage | 52 | 75.0 % | 96.9 % | 91.9 % | 90.0 % |
| xhr | 290 | 83.6 % | 94.9 % | 97.0 % | 95.4 % |
| **Todo** | | **82.0 %** | **96.0 %** | **95.8 %** | **92.8 %** |

Pruebas que Tachyon pasa enteras y alguno de los tres no: 191.

## Lo que más rinde: los tres la pasan entera y Tachyon no (497 pruebas, 332 pruebas enteras de pérdida)

| Pierde | Carpeta | Prueba | Tachyon |
|---:|---|---|---:|
| 1.00 | css-flexbox | `/css/css-flexbox/negative-overflow-004-no-padding.html` | 0/96 |
| 1.00 | css-flexbox | `/css/css-flexbox/negative-overflow-002.html` | 0/72 |
| 1.00 | custom-elements | `/custom-elements/ElementInternals-role.html` | 0/68 |
| 1.00 | css-flexbox | `/css/css-flexbox/negative-overflow-003.html` | 0/48 |
| 1.00 | css-variables | `/css/css-variables/variables-animation-math-functions.html` | 0/36 |
| 1.00 | css-flexbox | `/css/css-flexbox/flex-item-compressible-002.html` | 0/15 |
| 1.00 | xhr | `/xhr/send-data-sharedarraybuffer.any.html` | 0/14 |
| 1.00 | xhr | `/xhr/status.h2.window.html` | 0/7 |
| 1.00 | selectors | `/css/selectors/webkit-pseudo-element.html` | 0/6 |
| 1.00 | css-flexbox | `/css/css-flexbox/align-items-baseline-row-vert.html` | 0/5 |
| 1.00 | cssom | `/css/cssom/CSSStyleRule-set-selectorText-namespace.html` | 0/5 |
| 1.00 | css-cascade | `/css/css-cascade/layer-counter-style-override.html` | 0/4 |
| 1.00 | css-cascade | `/css/css-cascade/layer-font-face-override.html` | 0/4 |
| 1.00 | css-cascade | `/css/css-cascade/scope-hover.html` | 0/4 |
| 1.00 | css-cascade | `/css/css-cascade/scope-name-defining-rules.html` | 0/4 |
| 1.00 | css-variables | `/css/css-variables/variable-first-letter.html` | 0/4 |
| 1.00 | css-variables | `/css/css-variables/variable-first-line.html` | 0/4 |
| 1.00 | cssom | `/css/cssom/CSS-namespace-object-class-string.html` | 0/4 |
| 1.00 | cssom | `/css/cssom/style-background-shorthand-overwrite.html` | 0/4 |
| 1.00 | dom/nodes | `/dom/nodes/getElementById-namespaced-id.html` | 0/4 |
| 1.00 | cssom | `/css/cssom/CSSStyleSheet-constructable-replace-on-regular-sheet.html` | 0/3 |
| 1.00 | cssom | `/css/cssom/base-uri.html` | 0/3 |
| 1.00 | cssom | `/css/cssom/caretPositionFromPoint-in-flex-container.html` | 0/3 |
| 1.00 | encoding | `/encoding/remove-only-one-bom.html` | 0/3 |
| 1.00 | selectors | `/css/selectors/nth-child-large-anplusb-clamp.html` | 0/3 |
| 1.00 | css-cascade | `/css/css-cascade/layer-cssom-order-reverse-at-property.html` | 0/2 |
| 1.00 | css-cascade | `/css/css-cascade/scope-implicit-external.html` | 0/2 |
| 1.00 | css-flexbox | `/css/css-flexbox/align-items-baseline-column-vert-rl-flexbox-item.html` | 0/2 |
| 1.00 | css-flexbox | `/css/css-flexbox/align-items-baseline-column-vert-rl-grid-item.html` | 0/2 |
| 1.00 | css-flexbox | `/css/css-flexbox/align-items-baseline-column-vert-rl-items.html` | 0/2 |
| 1.00 | css-flexbox | `/css/css-flexbox/align-items-baseline-column-vert-rl-table-item.html` | 0/2 |
| 1.00 | css-flexbox | `/css/css-flexbox/flex-item-percentage-height-img-001.html` | 0/2 |
| 1.00 | css-flexbox | `/css/css-flexbox/flex-shorthand-flex-basis-middle.html` | 0/2 |
| 1.00 | css-flexbox | `/css/css-flexbox/max-width-violation.html` | 0/2 |
| 1.00 | cssom | `/css/cssom/HTMLLinkElement-disabled-001.html` | 0/2 |
| 1.00 | cssom | `/css/cssom/computed-style-004.html` | 0/2 |
| 1.00 | cssom | `/css/cssom/css-style-reparse.html` | 0/2 |
| 1.00 | cssom | `/css/cssom/cssstyledeclaration-registered-custom-properties.html` | 0/2 |
| 1.00 | custom-elements | `/custom-elements/perform-microtask-checkpoint-before-construction.html` | 0/2 |
| 1.00 | dom/events | `/dom/events/Event-dispatch-throwing-multiple-globals.html` | 0/2 |
