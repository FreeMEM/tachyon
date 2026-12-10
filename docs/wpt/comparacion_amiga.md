# Tachyon frente a Chrome, Firefox y Safari en WPT (Amiga)

Tachyon: `docs/wpt/`. Los otros: wpt.fyi, tanda alineada 5af3c135c9 (Chrome 156.0.8078.47, Firefox 158.0.1, Safari 27.0 (22625.1.29.11.27)). Solo las pruebas que están en los dos lados; cada prueba vale 1 (la parte de sus subpruebas que pasan), como en wpt.fyi. Lo hace `tools/wpt_comparar.py`.

| Carpeta | Pruebas | Tachyon | Chrome | Firefox | Safari |
|---|---:|---:|---:|---:|---:|
| CSS2/normal-flow | 100 | 93.0 % | 100.0 % | 100.0 % | 98.0 % |
| CSS2/tables | 150 | 94.7 % | 99.3 % | 96.7 % | 97.3 % |
| dom | 11 | 47.1 % | 90.2 % | 90.7 % | 81.2 % |
| dom/abort | 6 | 66.7 % | 100.0 % | 100.0 % | 100.0 % |
| dom/collections | 12 | 98.6 % | 95.8 % | 91.7 % | 100.0 % |
| dom/events | 99 | 73.5 % | 97.7 % | 94.4 % | 95.7 % |
| dom/lists | 5 | 97.3 % | 99.9 % | 99.9 % | 99.9 % |
| dom/nodes | 263 | 69.7 % | 97.3 % | 97.3 % | 97.1 % |
| dom/ranges | 50 | 71.1 % | 98.2 % | 96.0 % | 98.4 % |
| dom/traversal | 18 | 87.3 % | 98.4 % | 94.4 % | 82.8 % |
| domparsing | 49 | 63.4 % | 80.1 % | 80.7 % | 77.3 % |
| encoding | 46 | 71.6 % | 94.2 % | 94.1 % | 98.8 % |
| url | 44 | 90.6 % | 94.3 % | 90.8 % | 98.9 % |
| webstorage | 52 | 38.6 % | 96.9 % | 91.9 % | 90.0 % |
| xhr | 290 | 57.8 % | 94.9 % | 97.0 % | 95.4 % |
| **Todo** | | **72.0 %** | **96.3 %** | **95.7 %** | **95.4 %** |

Pruebas que Tachyon pasa enteras y alguno de los tres no: 56.

## Lo que más rinde: los tres la pasan entera y Tachyon no (344 pruebas, 261 pruebas enteras de pérdida)

| Pierde | Carpeta | Prueba | Tachyon |
|---:|---|---|---:|
| 1.00 | dom/ranges | `/dom/ranges/Range-insertNode.html` | 0/1840 |
| 1.00 | encoding | `/encoding/single-byte-decoder-iframe.window.html` | 0/168 |
| 1.00 | dom/ranges | `/dom/ranges/StaticRange-constructor.html` | 0/17 |
| 1.00 | xhr | `/xhr/send-data-sharedarraybuffer.any.html` | 0/14 |
| 1.00 | dom/nodes | `/dom/nodes/CharacterData-surrogates.html` | 0/8 |
| 1.00 | xhr | `/xhr/access-control-and-redirects-async.any.html` | 0/7 |
| 1.00 | xhr | `/xhr/status.h2.window.html` | 0/7 |
| 1.00 | dom/events | `/dom/events/EventListener-invoke-legacy.html` | 0/6 |
| 1.00 | dom/nodes | `/dom/nodes/Attr-prefix.html` | 0/6 |
| 1.00 | dom/nodes | `/dom/nodes/remove-unscopable.html` | 0/6 |
| 1.00 | xhr | `/xhr/responsedocument-decoding.htm` | 0/6 |
| 1.00 | dom/nodes | `/dom/nodes/DOMImplementation-createDocument-no-browsing-context.html` | 0/5 |
| 1.00 | dom/nodes | `/dom/nodes/DocumentFragment-getElementById.html` | 0/5 |
| 1.00 | dom/nodes | `/dom/nodes/name-validation.html` | 0/5 |
| 1.00 | webstorage | `/webstorage/event_initstorageevent.window.html` | 0/5 |
| 1.00 | dom | `/dom/attributes-are-nodes.html` | 0/4 |
| 1.00 | dom/nodes | `/dom/nodes/Node-cloneNode-svg.html` | 0/4 |
| 1.00 | dom/nodes | `/dom/nodes/NodeList-live-mutations.window.html` | 0/4 |
| 1.00 | dom/nodes | `/dom/nodes/getElementById-namespaced-id.html` | 0/4 |
| 1.00 | dom/nodes | `/dom/nodes/Document-createEvent-touchevent.window.html` | 0/3 |
| 1.00 | xhr | `/xhr/send-receive-utf16.htm` | 0/3 |
| 1.00 | xhr | `/xhr/xhr-authorization-redirect.any.html` | 0/3 |
| 1.00 | dom/events | `/dom/events/Event-dispatch-throwing-multiple-globals.html` | 0/2 |
| 1.00 | dom/events | `/dom/events/handler-count.html?document` | 0/2 |
| 1.00 | dom/events | `/dom/events/handler-count.html?element` | 0/2 |
| 1.00 | dom/events | `/dom/events/handler-count.html?window` | 0/2 |
| 1.00 | dom/nodes | `/dom/nodes/Document-implementation.html` | 0/2 |
| 1.00 | dom/nodes | `/dom/nodes/Element-removeAttribute.html` | 0/2 |
| 1.00 | dom/nodes | `/dom/nodes/Node-normalize-2.html` | 0/2 |
| 1.00 | dom/nodes | `/dom/nodes/attributes-namednodemap-cross-document.window.html` | 0/2 |
| 1.00 | domparsing | `/domparsing/DOMParser-parseFromString-url-base-about.window.html` | 0/2 |
| 1.00 | domparsing | `/domparsing/svg-template.html` | 0/2 |
| 1.00 | encoding | `/encoding/textdecoder-eof.any.html` | 0/2 |
| 1.00 | xhr | `/xhr/access-control-basic-denied.htm` | 0/2 |
| 1.00 | xhr | `/xhr/access-control-basic-post-with-non-cors-safelisted-content-type.htm` | 0/2 |
| 1.00 | xhr | `/xhr/access-control-sandboxed-iframe-denied-without-wildcard.htm` | 0/2 |
| 1.00 | xhr | `/xhr/access-control-sandboxed-iframe-denied.htm` | 0/2 |
| 1.00 | xhr | `/xhr/cors-upload.any.html` | 0/2 |
| 1.00 | xhr | `/xhr/open-url-encoding.htm` | 0/2 |
| 1.00 | xhr | `/xhr/request-content-length.any.html` | 0/2 |
| 1.00 | xhr | `/xhr/response-body-errors.any.html` | 0/2 |
| 1.00 | xhr | `/xhr/send-conditional-cors.htm` | 0/2 |
| 1.00 | CSS2/normal-flow | `/css/CSS2/normal-flow/block-formatting-contexts-015.xht` | 0/1 |
| 1.00 | CSS2/normal-flow | `/css/CSS2/normal-flow/block-in-inline-margins-003.html` | 0/1 |
| 1.00 | CSS2/normal-flow | `/css/CSS2/normal-flow/block-replaced-height-002.xht` | 0/1 |
| 1.00 | CSS2/normal-flow | `/css/CSS2/normal-flow/block-replaced-height-006.xht` | 0/1 |
| 1.00 | CSS2/normal-flow | `/css/CSS2/normal-flow/block-replaced-height-007.xht` | 0/1 |
| 1.00 | CSS2/normal-flow | `/css/CSS2/normal-flow/block-replaced-width-002.xht` | 0/1 |
| 1.00 | CSS2/tables | `/css/CSS2/tables/border-collapse-empty-row.html` | 0/1 |
| 1.00 | CSS2/tables | `/css/CSS2/tables/border-collapse-offset-002.xht` | 0/1 |
| 1.00 | CSS2/tables | `/css/CSS2/tables/fixed-table-layout-003e08.xht` | 0/1 |
| 1.00 | CSS2/tables | `/css/CSS2/tables/separated-border-model-004d.xht` | 0/1 |
| 1.00 | CSS2/tables | `/css/CSS2/tables/separated-border-model-004e.xht` | 0/1 |
| 1.00 | dom | `/dom/idlharness.window.html?include=Node` | 0/1 |
| 1.00 | dom | `/dom/xpath-result-single-node-value-nullable.html` | 0/1 |
| 1.00 | dom/abort | `/dom/abort/abort-signal-timeout.html` | 0/1 |
| 1.00 | dom/abort | `/dom/abort/reason-constructor.html` | 0/1 |
| 1.00 | dom/events | `/dom/events/Event-dispatch-on-disabled-elements.html` | 0/1 |
| 1.00 | dom/events | `/dom/events/Event-isTrusted.any.html` | 0/1 |
| 1.00 | dom/events | `/dom/events/Event-timestamp-cross-realm-getter.html` | 0/1 |
