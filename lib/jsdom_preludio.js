// El entorno de navegador para el JavaScript de las páginas, encima de lo que pone lib/jsdom.dash
// en C (los nodos). tools/preludio.py lo convierte en lib/jsdom_preludio.dash. Lo que hace falta
// para jQuery 3 y las páginas de hoy: eventos (con window), temporizadores, style, classList,
// dataset, getComputedStyle, navigator, location, history, almacenamiento, matchMedia...
(function (g) {
    'use strict';
    var N = Object.getPrototypeOf(document);
    // Un prototipo por etiqueta, encima del de todos los nodos (tarea 38c5): lo que es solo de unas etiquetas (text de
    // <a> y <option>, href, src, name...) va en el suyo y no en todos, como en un navegador. El polymer-resin de
    // YouTube mira si una propiedad es nativa con `'text' in document.createElement('x-y')`: aquí todo elemento
    // tenía text y cambiaba el texto de cada yt-formatted-string por "zClosurez". lib/jsdom.dash pone el de su
    // etiqueta a cada elemento que pasa al JavaScript (__dashweb_protos).
    var PT = Object.create(null);
    // (setAttribute y removeAttribute de C, sin las envolturas de más abajo: el.style.x = ... cuando nadie observa)
    var ATR_PONER = N.setAttribute, ATR_QUITAR = N.removeAttribute;
    function proto(t) { return PT[t] || (PT[t] = Object.create(N)); }
    // (los nombres válidos de DOM desde 2025: elemento, atributo y prefijo; más abajo, partir y createElement. Salvo
    // donde Acid3 pide lo de antes, que manda sobre WPT: un < en un elemento no vale (Acid3 22 y 23, "di<v"))
    Object.defineProperty(g, '__dashweb_elemento_valido', {configurable: true, value: function (n) {
        if (!n || n.indexOf('<') >= 0) return false;
        var c = n.charCodeAt(0);
        if ((c >= 65 && c <= 90) || (c >= 97 && c <= 122)) return !/[\t\n\f\r \0\/>]/.test(n);
        if (c == 58 || c == 95 || c >= 128) return /^[A-Za-z0-9\-.:_\u0080-\uffff]*$/.test(n.slice(1));
        return false;
    }});
    Object.defineProperty(g, '__dashweb_atributo_valido', {configurable: true, value: function (n) { return !!n && !/[\t\n\f\r \0\/=>]/.test(n); }});
    Object.defineProperty(g, '__dashweb_prefijo_valido', {configurable: true, value: function (n) { return !!n && !/[\t\n\f\r \0\/>]/.test(n); }});
    Object.defineProperty(g, '__dashweb_protos', {value: PT});
    // data es de los nodos de texto y comentario (CharacterData), no de los elementos: el ytd-button-renderer de
    // YouTube recibía su data como "zClosurez" y sus botones salían sin texto
    (function () {
        var datos = Object.getOwnPropertyDescriptor(N, 'data');
        if (!datos) return;
        delete N.data;
        // (y length, el largo de data: CharacterData; no había, y Range-mutations y el código que mide un texto
        // recibían undefined)
        var largo = {get: function () { return this.data.length; }, configurable: true, enumerable: true};
        // (null es "", [LegacyNullToEmptyString]; WPT CharacterData-data)
        var ponerDatos = datos.set;
        datos.set = function (v) { ponerDatos.call(this, v === null ? '' : v); };
        Object.defineProperty(proto('#text'), 'data', datos);
        Object.defineProperty(proto('#comment'), 'data', datos);
        Object.defineProperty(proto('#text'), 'length', largo);
        Object.defineProperty(proto('#comment'), 'length', largo);
    })();

    // === Constructores (para instanceof) y constantes ===
    function Nodo() { throw new TypeError('Illegal constructor'); }
    Nodo.prototype = N;
    // Cada interfaz con su nombre y su instanceof: todas comparten el prototipo de los nodos (lo que una web añade a
    // HTMLElement.prototype llega a todos), pero `x instanceof HTMLIFrameElement` mira el tipo y la etiqueta (antes
    // todas eran Nodo y todo elemento era un iframe: React no salía de un bucle; tarea 37a3)
    var ce_construir = null;
    // (una raíz de attachShadow; ShadyDOM, el de YouTube, pone host y mode a fragmentos suyos que no lo son)
    function esSombra(r) { return r.nodeType == 11 && !!r.host && r.host.__sombra === r; }
    function esNodo(o) { return o !== null && typeof o == 'object' && N.isPrototypeOf(o); }
    function esSvg(o) { return o.localName == 'svg' || !!(o.parentNode && o.closest('svg')); }
    function interfaz(nombre, prueba) {
        // (HTMLElement como base de una clase de customElements: __construir, más abajo)
        var F = function () {
            if (new.target && new.target !== F && ce_construir && !F.__construir) return ce_construir(new.target, F);
            if (new.target && F.__construir) return F.__construir(new.target, arguments);
            throw new TypeError('Illegal constructor');
        };
        F.prototype = N;
        Object.defineProperty(F, 'name', {value: nombre});
        // (las clases que heredan de una interfaz heredan también esto: para ellas, el instanceof de siempre)
        Object.defineProperty(F, Symbol.hasInstance, {value: function (o) {
            return this === F ? esNodo(o) && prueba(o) : Function.prototype[Symbol.hasInstance].call(this, o);
        }});
        g[nombre] = F;
    }
    Object.defineProperty(Nodo, Symbol.hasInstance, {value: esNodo});
    g.Node = Nodo;
    var tipo = function (t) { return function (o) { return o.nodeType == t; }; };
    interfaz('Element', tipo(1));
    interfaz('HTMLElement', function (o) { return o.nodeType == 1 && !esSvg(o); });
    interfaz('SVGElement', function (o) { return o.nodeType == 1 && esSvg(o); });
    interfaz('SVGSVGElement', function (o) { return o.nodeType == 1 && o.localName == 'svg'; });
    interfaz('Document', tipo(9));
    interfaz('HTMLDocument', tipo(9));
    interfaz('DocumentFragment', tipo(11));
    interfaz('ShadowRoot', esSombra);
    interfaz('Text', function (o) { return o.nodeType == 3 || o.nodeType == 4; });  // (CDATASection hereda de Text)
    interfaz('Comment', tipo(8));
    interfaz('CharacterData', function (o) { return o.nodeType == 3 || o.nodeType == 4 || o.nodeType == 7 || o.nodeType == 8; });
    // (el polyfill de componentes web de YouTube prepara un prototipo para cada uno de estos; tarea 38)
    interfaz('CDATASection', tipo(4));
    interfaz('ProcessingInstruction', tipo(7));
    interfaz('DocumentType', tipo(10));
    interfaz('Attr', tipo(2));
    var ETIQUETAS = {Anchor: 'a', Area: 'area', Audio: 'audio', BR: 'br', Base: 'base', Body: 'body', Button: 'button',
        Canvas: 'canvas', Data: 'data', DataList: 'datalist', Details: 'details', Dialog: 'dialog', Div: 'div',
        DList: 'dl', Embed: 'embed', FieldSet: 'fieldset', Form: 'form', Head: 'head', HR: 'hr', Html: 'html',
        IFrame: 'iframe', Image: 'img', Input: 'input', Label: 'label', Legend: 'legend', LI: 'li', Link: 'link',
        Map: 'map', Meta: 'meta', Meter: 'meter', OList: 'ol', Object: 'object', OptGroup: 'optgroup',
        Option: 'option', Output: 'output', Paragraph: 'p', Picture: 'picture', Pre: 'pre', Progress: 'progress',
        Script: 'script', Select: 'select', Slot: 'slot', Source: 'source', Span: 'span', Style: 'style',
        TableCaption: 'caption', Table: 'table', TableRow: 'tr', TableSection: 'thead tbody tfoot',
        TableCell: 'td th', TableCol: 'col colgroup', Template: 'template', TextArea: 'textarea', Time: 'time',
        Title: 'title', Track: 'track', UList: 'ul', Video: 'video', Media: 'video audio',
        Heading: 'h1 h2 h3 h4 h5 h6', Quote: 'blockquote q', Mod: 'ins del',
        Menu: 'menu', Param: 'param', Directory: 'dir', Font: 'font', Marquee: 'marquee', Frame: 'frame', FrameSet: 'frameset'};
    // (Object.prototype.toString.call(el): "[object HTMLDivElement]")
    var CLASE_DE = {};
    Object.keys(ETIQUETAS).forEach(function (k) { if (k != 'Media') ETIQUETAS[k].split(' ').forEach(function (t) { CLASE_DE[t] = 'HTML' + k + 'Element'; }); });
    Object.defineProperty(N, Symbol.toStringTag, {configurable: true, get: function () {
        if (this === N || !__dashweb_es_nodo(this)) return undefined;
        var t = this.nodeType;
        if (t != 1) return t == 3 ? 'Text' : t == 8 ? 'Comment' : t == 9 ? 'HTMLDocument' : t == 11 ? 'DocumentFragment' : t == 10 ? 'DocumentType' : undefined;
        if (esSvg(this)) return 'SVGElement';
        var n = this.localName;
        return CLASE_DE[n] || (n.indexOf('-') > 0 || SIN_CLASE.indexOf(' ' + n + ' ') >= 0 ? 'HTMLElement' : 'HTMLUnknownElement');
    }});
    Object.keys(ETIQUETAS).forEach(function (k) {
        var es = {};
        ETIQUETAS[k].split(' ').forEach(function (t) { es[t] = true; });
        interfaz('HTML' + k + 'Element', function (o) { return o.nodeType == 1 && es[o.localName] === true && !esSvg(o); });
        var una = ETIQUETAS[k].split(' ');
        if (una.length == 1) {
            var F = g['HTML' + k + 'Element'];
            F.prototype = proto(una[0]);
            Object.defineProperty(F.prototype, 'constructor', {value: F, writable: true, configurable: true});
        }
    });
    // (las etiquetas de HTML sin clase propia: son HTMLElement; las que no son de HTML, HTMLUnknownElement, menos las que
    // tienen nombre de elemento propio, y el propio que no salió bien, también)
    var SIN_CLASE = ' abbr acronym address article aside b basefont bdi bdo big center cite code dd dfn dt em figcaption figure footer header hgroup i kbd main mark nav nobr noembed noframes noscript plaintext rb rp rt rtc ruby s samp search section small strike strong sub summary sup tt u var wbr listing xmp ';
    var CON_CLASE = ' ' + Object.keys(ETIQUETAS).map(function (k) { return ETIQUETAS[k]; }).join(' ') + ' ';
    interfaz('HTMLUnknownElement', function (o) {
        if (o.nodeType != 1 || esSvg(o)) return false;
        var n = ' ' + o.localName + ' ';
        return o.__desconocido === true || n.indexOf('-') < 0 && SIN_CLASE.indexOf(n) < 0 && CON_CLASE.indexOf(n) < 0 && o.namespaceURI == 'http://www.w3.org/1999/xhtml';
    });
    function Ventana() { throw new TypeError('Illegal constructor'); }
    Object.defineProperty(Ventana, 'name', {value: 'Window'});
    Object.defineProperty(Ventana, Symbol.hasInstance, {value: function (o) { return o === g; }});
    g.Window = Ventana;
    function Destino() {}
    Object.defineProperty(Destino, 'name', {value: 'EventTarget'});
    Object.defineProperty(Destino, Symbol.hasInstance, {value: function (o) {
        return o === g || esNodo(o) || (o !== null && typeof o == 'object' && typeof o.addEventListener == 'function');
    }});
    // (window los hereda de aquí, como en DOM: window.addEventListener === EventTarget.prototype.addEventListener, y con
    // otro this, para él; sin this, para window; WPT dom/window-extends-event-target)
    Destino.prototype.addEventListener = function (t, f, o) { escuchar(this == null ? g : this, t, f, o); };
    Destino.prototype.removeEventListener = function (t, f, o) { olvidar(this == null ? g : this, t, f, o); };
    Destino.prototype.dispatchEvent = function (e) { var t = this == null ? g : this; return t === g ? N.dispatchEvent.call(g, e) : despachar(t, e); };
    if (!g.EventTarget) g.EventTarget = Destino;
    // la cadena de prototipos de un navegador: window -> Window.prototype -> EventTarget.prototype, y los nodos ->
    // EventTarget.prototype (el polyfill de componentes web de YouTube copia addEventListener de
    // EventTarget.prototype y lo busca luego en window y en cada nodo: "not a function"; tarea 38)
    if (g.EventTarget === Destino) {
        // (y en medio, los elementos con id como variables globales, como en el estándar: __dashweb_nombres, en C)
        var NOM = g.__dashweb_nombres;
        delete g.__dashweb_nombres;
        if (NOM) Object.setPrototypeOf(NOM, Destino.prototype);
        Ventana.prototype = Object.create(NOM || Destino.prototype, {constructor: {value: Ventana, writable: true, configurable: true}});
        Object.setPrototypeOf(g, Ventana.prototype);
        Object.setPrototypeOf(N, Destino.prototype);
    }
    // (con las de nodos que ya no hay, que DOM sigue dando: ENTITY_REFERENCE_NODE, ENTITY_NODE y NOTATION_NODE)
    var CONST = {ELEMENT_NODE: 1, ATTRIBUTE_NODE: 2, TEXT_NODE: 3, CDATA_SECTION_NODE: 4, ENTITY_REFERENCE_NODE: 5,
                 ENTITY_NODE: 6, PROCESSING_INSTRUCTION_NODE: 7, COMMENT_NODE: 8,
                 DOCUMENT_NODE: 9, DOCUMENT_TYPE_NODE: 10, DOCUMENT_FRAGMENT_NODE: 11, NOTATION_NODE: 12,
                 DOCUMENT_POSITION_DISCONNECTED: 1, DOCUMENT_POSITION_PRECEDING: 2, DOCUMENT_POSITION_FOLLOWING: 4,
                 DOCUMENT_POSITION_CONTAINS: 8, DOCUMENT_POSITION_CONTAINED_BY: 16,
                 DOCUMENT_POSITION_IMPLEMENTATION_SPECIFIC: 32};
    Object.keys(CONST).forEach(function (k) { Nodo[k] = CONST[k]; N[k] = CONST[k]; });
    // namespaceURI: era un valor fijo en el prototipo de todos los nodos (XHTML), y un elemento de un <svg> decía XHTML
    // (D3 y otras crean los hijos con createElementNS(padre.namespaceURI, ...)). Ahora: lo que no es un elemento,
    // undefined; uno de un documento XML sin espacio de nombres (__xml, del analizador de XML), null; dentro de un
    // <svg>, SVG; si no, XHTML. Los de createElementNS llevan el suyo
    Object.defineProperty(N, 'namespaceURI', {configurable: true, enumerable: true, get: function () {
        if (this.__xml !== undefined) return null;
        if (this.nodeType !== 1) return undefined;
        return esSvg(this) ? 'http://www.w3.org/2000/svg' : 'http://www.w3.org/1999/xhtml';
    }});

    // === Eventos ===
    // isTrusted: un getter propio de cada evento, el mismo para todos ([LegacyUnforgeable]); la página no lo cambia;
    // los de Tachyon, con confiar() (WPT dom/events Event-isTrusted)
    var confiables = new WeakSet();
    var CONFIABLE = {get: function isTrusted() { return confiables.has(this); }, enumerable: true, configurable: true};
    function confiar(e, si) { if (si === false) confiables.delete(e); else confiables.add(e); return e; }
    function Ev(tipo, o) {
        if (arguments.length < 1) throw new TypeError("Failed to construct 'Event': 1 argument required, but only 0 present.");
        o = o || {};
        this.type = String(tipo);
        this.bubbles = !!o.bubbles;
        this.cancelable = !!o.cancelable;
        this.composed = !!o.composed;
        this.defaultPrevented = false;
        Object.defineProperty(this, 'isTrusted', CONFIABLE);
        this.timeStamp = __dashweb_reloj();
        this.target = this.currentTarget = this.srcElement = null;
        this.eventPhase = 0;
        this.detail = o.detail === undefined ? null : o.detail;
        this._parar = this._pararYa = false;
        // (solo lo que trae o: recorrer las 29 claves con forEach costaba casi tanto como despachar; tarea 61)
        for (var k in o) if (EV_COPIA[k] === 1 && o[k] !== undefined) this[k] = o[k];
    }
    var EV_COPIA = Object.create(null);
    ['key', 'code', 'keyCode', 'which', 'button', 'buttons', 'clientX', 'clientY', 'pageX', 'pageY',
     'screenX', 'screenY', 'altKey', 'ctrlKey', 'shiftKey', 'metaKey', 'relatedTarget', 'promise', 'reason',
     'pointerType', 'pointerId', 'isPrimary', 'movementX', 'movementY', 'offsetX', 'offsetY',
     'data', 'message', 'error'].forEach(function (k) { EV_COPIA[k] = 1; });
    // (en un oyente pasivo, preventDefault no hace nada; DOM, WPT dom/events)
    Ev.prototype.preventDefault = function () { if (this.cancelable && !this._pasivo) this.defaultPrevented = true; };
    Ev.prototype.stopPropagation = function () { this._parar = true; };
    Ev.prototype.stopImmediatePropagation = function () { this._parar = this._pararYa = true; };
    // (initEvent reinicia el evento, salvo mientras se despacha; el de createEvent queda inicializado)
    Ev.prototype.initEvent = function (t, b, c) {
        if (arguments.length < 1) throw new TypeError("Failed to execute 'initEvent' on 'Event': 1 argument required, but only 0 present.");
        if (this._despachando) return;
        this.type = String(t); this.bubbles = !!b; this.cancelable = !!c;
        this.defaultPrevented = false; this._parar = this._pararYa = false; this._inicializado = true;
        this.target = this.currentTarget = this.srcElement = null;
    };
    Object.defineProperty(Ev.prototype, 'returnValue', {configurable: true,
        get: function () { return !this.defaultPrevented; },
        set: function (v) { if (!v) this.preventDefault(); }});
    Object.defineProperty(Ev.prototype, 'cancelBubble', {configurable: true,
        get: function () { return !!this._parar; },
        set: function (v) { if (v) this._parar = true; }});
    Ev.prototype.composedPath = function () {
        var p = this._pasos;
        if (!p) return this._camino ? this._camino.slice() : [];
        // (DOM, "composedPath": sin lo que las sombras cerradas esconden al que escucha)
        var yo = this.currentTarget, k = 0, oculto = 0, i, r = [yo], nivel, tope;
        if (!yo) return [];
        for (i = p.length - 1; i >= 0; i--) { if (p[i].rc) oculto++; if (p[i].n === yo) { k = i; break; } if (p[i].sc) oculto--; }
        for (nivel = tope = oculto, i = k - 1; i >= 0; i--) {
            if (p[i].rc) nivel++;
            if (nivel <= tope) r.unshift(p[i].n);
            if (p[i].sc) { nivel--; if (nivel < tope) tope = nivel; }
        }
        for (nivel = tope = oculto, i = k + 1; i < p.length; i++) {
            if (p[i].sc) nivel++;
            if (nivel <= tope) r.push(p[i].n);
            if (p[i].rc) { nivel--; if (nivel < tope) tope = nivel; }
        }
        return r;
    };
    // (las constantes, en la interfaz y en su prototipo: ev.BUBBLING_PHASE; las clases de eventos las heredan)
    [Ev, Ev.prototype].forEach(function (o) { o.NONE = 0; o.CAPTURING_PHASE = 1; o.AT_TARGET = 2; o.BUBBLING_PHASE = 3; });
    // (las interfaces de eventos como las de WebIDL: length 1, prototype que no se cambia y en window sin salir en
    // for...in; WPT xhr/progressevent-interface)
    function interfazEv(nombre, F) {
        Object.defineProperty(F, 'length', {value: 1});
        Object.defineProperty(F, 'prototype', {writable: false});
        Object.defineProperty(g, nombre, {value: F, writable: true, configurable: true, enumerable: false});
    }
    interfazEv('Event', Ev);
    // Las clases de eventos con su herencia (MouseEvent es un UIEvent) y los campos de su diccionario, con sus valores
    // por omisión (new MouseEvent('click', {ctrlKey: true}); WPT dom/events)
    var MODS = {ctrlKey: false, shiftKey: false, altKey: false, metaKey: false};
    function mas(a, b) { var r = {}; [a, b].forEach(function (o) { for (var k in o) r[k] = o[k]; }); return r; }
    var CLASES = [
        ['CustomEvent', 'Event', {detail: null}],
        ['UIEvent', 'Event', {view: null, detail: 0, which: 0}],
        ['FocusEvent', 'UIEvent', {relatedTarget: null}],
        ['MouseEvent', 'UIEvent', mas(MODS, {screenX: 0, screenY: 0, clientX: 0, clientY: 0, button: 0, buttons: 0,
            relatedTarget: null, movementX: 0, movementY: 0})],
        ['WheelEvent', 'MouseEvent', {deltaX: 0, deltaY: 0, deltaZ: 0, deltaMode: 0}],
        ['PointerEvent', 'MouseEvent', {pointerId: 0, width: 1, height: 1, pressure: 0, tangentialPressure: 0,
            tiltX: 0, tiltY: 0, twist: 0, pointerType: '', isPrimary: false}],
        ['DragEvent', 'MouseEvent', {dataTransfer: null}],
        ['KeyboardEvent', 'UIEvent', mas(MODS, {key: '', code: '', location: 0, repeat: false, isComposing: false,
            charCode: 0, keyCode: 0})],
        ['InputEvent', 'UIEvent', {data: null, isComposing: false, inputType: '', dataTransfer: null}],
        ['CompositionEvent', 'UIEvent', {data: ''}],
        ['TouchEvent', 'UIEvent', mas(MODS, {touches: [], targetTouches: [], changedTouches: []})],
        ['ErrorEvent', 'Event', {message: '', filename: '', lineno: 0, colno: 0, error: undefined}],
        ['MessageEvent', 'Event', {data: null, origin: '', lastEventId: '', source: null, ports: []}],
        ['CloseEvent', 'Event', {wasClean: false, code: 0, reason: ''}],
        ['PopStateEvent', 'Event', {state: null}],
        ['HashChangeEvent', 'Event', {oldURL: '', newURL: ''}],
        ['PageTransitionEvent', 'Event', {persisted: false}],
        ['ProgressEvent', 'Event', {lengthComputable: false, loaded: 0, total: 0}],
        ['PromiseRejectionEvent', 'Event', {promise: undefined, reason: undefined}],
        ['AnimationEvent', 'Event', {animationName: '', elapsedTime: 0, pseudoElement: '', animation: null}],
        ['AnimationPlaybackEvent', 'Event', {currentTime: null, timelineTime: null}],
        ['TransitionEvent', 'Event', {propertyName: '', elapsedTime: 0, pseudoElement: '', animation: null}],
        ['StorageEvent', 'Event', {key: null, oldValue: null, newValue: null, url: '', storageArea: null}],
        ['SubmitEvent', 'Event', {submitter: null}],
        ['ToggleEvent', 'Event', {oldState: '', newState: '', source: null}],
        ['CommandEvent', 'Event', {source: null, command: ''}],
        ['FormDataEvent', 'Event', {formData: null}],
        ['ClipboardEvent', 'Event', {clipboardData: null}],
        ['BeforeUnloadEvent', 'Event', {}]];
    var CAMPOS_EV = {Event: {}};
    CLASES.forEach(function (q) {
        var nombre = q[0], padre = q[1] == 'Event' ? Ev : g[q[1]];
        CAMPOS_EV[nombre] = mas(CAMPOS_EV[q[1]], q[2]);
        var campos = CAMPOS_EV[nombre], animados = nombre == 'AnimationEvent' || nombre == 'TransitionEvent';
        var F = function (t, o) {
            if (arguments.length < 1) throw new TypeError("Failed to construct '" + nombre + "': 1 argument required.");
            // (view: null o una ventana; otra cosa, TypeError como en WebIDL)
            if (o && o.view != null && o.view !== g && !(o.view.frameElement && o.view.window === o.view) && 'view' in campos) throw new TypeError("Failed to construct '" + nombre + "': member view is not of type Window.");
            Ev.call(this, t, o);
            if (animados) { deAnimados(this, o, campos); return; }
            for (var k in campos) this[k] = o && o[k] !== undefined ? o[k] : campos[k];
            if (nombre == 'SubmitEvent' && this.submitter !== null && !(this.submitter instanceof HTMLElement)) throw new TypeError("Failed to construct 'SubmitEvent': Failed to read the 'submitter' property: The provided value is not of type 'HTMLElement'.");
            if (nombre == 'ToggleEvent' || nombre == 'CommandEvent') for (k in q[2]) Object.defineProperty(this, k, {value: k == 'source' ? this[k] : String(this[k]), enumerable: true, configurable: true, writable: k == 'source'});
            if (nombre == 'FormDataEvent' && !(this.formData instanceof g.FormData)) throw new TypeError("Failed to construct 'FormDataEvent': The provided value is not of type 'FormData'.");
            if (nombre == 'StorageEvent') this.url = String(this.url);   // (USVString: null es "null")
        };
        Object.defineProperty(F, 'name', {value: nombre});
        F.prototype = Object.create(padre.prototype);
        F.prototype.constructor = F;
        Object.setPrototypeOf(F, padre);
        // (ProgressEvent, como WebIDL: sus campos, accesores del prototipo que con otro objeto dan TypeError; cada
        // evento los tiene propios. Solo en este, que se crea poco: en los demás costaría en cada evento)
        if (nombre == 'ProgressEvent') Object.keys(q[2]).forEach(function (k) {
            Object.defineProperty(F.prototype, k, {enumerable: true, configurable: true,
                get: function () { if (!(this instanceof F)) throw new TypeError('Illegal invocation'); return campos[k]; },
                set: function (v) { Object.defineProperty(this, k, {value: v, writable: true, enumerable: true, configurable: true}); }});
        });
        // (estos dos tambien: solo se leen, y con sus tipos)
        if (animados) Object.keys(q[2]).forEach(function (k) {
            Object.defineProperty(F.prototype, k, {enumerable: true, configurable: true, get: function () { if (!this || !this._de) throw new TypeError('Illegal invocation'); return this._de[k]; }});
        });
        interfazEv(nombre, F);
    });
    function deAnimados(ev, o, campos) {
        var d = {};
        for (var k in campos) {
            var v = o && o[k] !== undefined ? o[k] : campos[k];
            if (k == 'elapsedTime') { v = +v; if (!isFinite(v)) throw new TypeError("Failed to read the 'elapsedTime' property: the value is not finite"); }
            else if (k == 'animation') { if (v !== null && !(v instanceof g.Animation)) throw new TypeError("Failed to read the 'animation' property: the value is not of type 'Animation'"); }
            else v = String(v);
            d[k] = v;
        }
        Object.defineProperty(ev, '_de', {value: d});
    }
    // (PromiseRejectionEvent: sin él, core-js da por roto el Promise de QuickJS y pone el suyo, escrito en
    // JavaScript: React en pre.opentimetrack.com tardaba 25 s; tarea 37a3)
    g.CustomEvent.prototype.initCustomEvent = function (t, b, c, d) {
        if (arguments.length < 1) throw new TypeError("Failed to execute 'initCustomEvent' on 'CustomEvent': 1 argument required, but only 0 present.");
        if (this._despachando) return;
        this.initEvent(t, b, c); this.detail = d === undefined ? null : d;
    };
    // (initStorageEvent: las claves y valores, null si no vienen; la dirección, texto; WPT webstorage)
    g.StorageEvent.prototype.initStorageEvent = function (t, b, c, k, v, n, u, a) {
        if (arguments.length < 1) throw new TypeError("Failed to execute 'initStorageEvent' on 'StorageEvent': 1 argument required, but only 0 present.");
        if (this._despachando) return;
        function nulo(x) { return x === undefined || x === null ? null : String(x); }
        this.initEvent(t, b, c);
        this.key = nulo(k); this.oldValue = nulo(v); this.newValue = nulo(n);
        this.url = u === undefined ? '' : String(u);
        this.storageArea = a === undefined ? null : a;
    };
    Object.defineProperty(g.StorageEvent.prototype.initStorageEvent, 'length', {value: 1});

    // (DOM: el oyente es una función o cualquier objeto, y de este se lee handleEvent en cada evento; con signal, se
    // quita al abortarla, y si ya lo está no se pone; signal: null es un TypeError)
    var PASIVOS = {touchstart: 1, touchmove: 1, wheel: 1, mousewheel: 1};
    // (las opciones se leen siempre, también con un oyente null, y en el orden de DOM: capture, once, passive, signal;
    // si no es un objeto, capture es su valor de verdad, como un boolean de WebIDL: 2.3 es true)
    var ANIMADOS = Object.create(null), vigilar = function () {};
    ['animationstart', 'animationend', 'animationiteration', 'animationcancel', 'webkitAnimationStart', 'webkitAnimationEnd', 'webkitAnimationIteration'].forEach(function (k) { ANIMADOS[k] = 1; });
    ['transitionrun', 'transitionstart', 'transitionend', 'transitioncancel', 'webkitTransitionEnd'].forEach(function (k) { ANIMADOS[k] = 2; });
    function escuchar(objeto, t, f, o) {
        var senal = null, captura, una = false, pasivo;
        if (o && typeof o == 'object') {
            captura = !!o.capture; una = !!o.once; pasivo = o.passive;
            if (pasivo !== undefined) pasivo = !!pasivo;
            // (signal: undefined es como no ponerlo, como en WebIDL: github.com lo pasa así)
            if ('signal' in o && o.signal !== undefined) {
                senal = o.signal;
                // (null u otra cosa que no es un objeto, TypeError; uno de un polyfill, por su evento abort)
                if (!senal || typeof senal != 'object') throw new TypeError("Failed to execute 'addEventListener': member signal is not of type AbortSignal.");
            }
        } else captura = !!o;
        if (!f || (typeof f != 'function' && typeof f != 'object')) return;
        if (senal && senal.aborted) return;
        var e = objeto.__ev || (Object.defineProperty(objeto, '__ev', {value: {}, writable: true}), objeto.__ev);
        var l = e[t] || (e[t] = []);
        for (var i = 0; i < l.length; i++) if (l[i].f === f && l[i].captura === captura) return;
        if (senal) {
            var quitar = function () { olvidar(objeto, t, f, captura); };
            if (senal._algos) senal._algos.push(quitar);
            else if (typeof senal.addEventListener == 'function') senal.addEventListener('abort', quitar, {once: true});
        }
        // (pasivo: el que lo dice, y por omisión touchstart, touchmove, wheel y mousewheel en la ventana, el documento,
        // <html> y <body>, como los navegadores)
        if (pasivo === undefined) pasivo = PASIVOS[t] === 1 && (objeto === g || objeto.nodeType == 9 ||
            (objeto.ownerDocument && (objeto === objeto.ownerDocument.documentElement || objeto === objeto.ownerDocument.body)));
        l.push({f: f, captura: captura, una: una, pasivo: pasivo});
        if (t == 'slotchange') sl_oyente();
        if (ANIMADOS[t]) vigilar(objeto, ANIMADOS[t]);
    }
    function olvidar(objeto, t, f, o) {
        var captura = o && typeof o == 'object' ? !!o.capture : !!o;
        var l = objeto.__ev && objeto.__ev[t];
        // (quitado: si el despacho en curso ya lo tenía en su copia de la lista, no se llama)
        if (l) for (var i = 0; i < l.length; i++) if (l[i].f === f && l[i].captura === captura) { l[i].quitado = true; l.splice(i, 1); return; }
    }
    // window.event: el evento que se está despachando mientras se llama a un oyente (no si el objeto está en una
    // sombra); undefined fuera (HTML; código viejo lo usa)
    var eventoActual, haySombras = false;
    Object.defineProperty(g, 'event', {get: function () { return eventoActual; }, set: function (v) {
        Object.defineProperty(g, 'event', {value: v, writable: true, configurable: true});
    }, configurable: true});
    function llamar(f, este, ev, actual) {
        var antes = eventoActual;
        eventoActual = actual;
        try {
            if (typeof f == 'function') return f.call(este, ev);
            var h = f.handleEvent;
            if (typeof h != 'function') throw new TypeError("'handleEvent' is not a function");
            return h.call(f, ev);
        }
        catch (e) { reportar(e, ventanaDeOyente(este)); }
        finally { eventoActual = antes; }
    }
    // Una excepción sin atrapar (de un oyente, de reportError): a la consola y, como en los navegadores, el evento
    // error en la ventana (y window.onerror con sus cinco argumentos)
    var reportando = false;
    // (la ventana de un marco, si el oyente es de ella o de un nodo de su documento: allí va el error, como en los
    // navegadores, que lo dan en la ventana del que lo lanzó; si no, la de la página)
    function ventanaDeOyente(o) {
        if (!o || o === g) return g;
        if (o.nodeType === undefined) return o.frameElement ? o : g;
        var d = o.nodeType == 9 ? o : o.ownerDocument, w = d && d.defaultView;
        return w && w !== g && w.frameElement ? w : g;
    }
    function reportar(e, w) {
        console.log('JS: ' + e + (e && e.stack ? ' | ' + String(e.stack).replace(/\n\s*/g, ' | ') : ''));
        if (reportando || !g.ErrorEvent) return;
        reportando = true;
        try {
            var ev = new g.ErrorEvent('error', {cancelable: true, message: e && e.message !== undefined ? String(e.message) : String(e), error: e});
            confiar(ev);
            despachar(w || g, ev);
        } catch (x) {}
        finally { reportando = false; }
    }
    g.reportError = function (e) {
        if (arguments.length < 1) throw new TypeError("Failed to execute 'reportError': 1 argument required, but only 0 present.");
        reportar(e);
    };
    // Los oyentes de un objeto (nodo o window) en una fase: 1 captura, 2 en el objetivo, 3 subida
    // (el on* de cada tipo: los prefijados de WebKit tienen el suyo en minúsculas, onwebkitanimationend para
    // webkitAnimationEnd, y su tipo en minúsculas no tiene ninguno; HTML)
    var MANEJADOR = Object.create(null);
    ['AnimationEnd', 'AnimationIteration', 'AnimationStart', 'TransitionEnd'].forEach(function (k) {
        MANEJADOR['webkit' + k] = 'onwebkit' + k.toLowerCase();
        MANEJADOR['webkit' + k.toLowerCase()] = '-';
    });
    // (cap: en el objetivo, la pasada de los de captura, que van antes que los demás; DOM)
    // (sombra: el que escucha estaba en una sombra al empezar el despacho; window.event no lo ve. DOM, "invocation
    // target in shadow tree", del camino: no cambia si el nodo se mueve después)
    function avisar(n, ev, fase, cap, sombra) {
        ev.currentTarget = n;
        ev.eventPhase = fase;
        var l = n.__ev && n.__ev[ev.type];
        var hn = fase != 1 && !cap ? MANEJADOR[ev.type] || 'on' + ev.type : null;
        var h = hn ? n[hn] : null;
        // (un on* que no es de la lista, del atributo)
        if (hn && h === undefined && n.nodeType == 1 && n.hasAttribute(hn)) {
            try { h = new Function('event', n.getAttribute(hn)); } catch (e) { console.log('JS: ' + e); }
        }
        if (typeof h != 'function' && !l) return;
        // (window.event: el evento, salvo si n está en una sombra)
        var actual = sombra ? undefined : ev;
        if (typeof h == 'function') {
            // (window.onerror recibe mensaje, fichero, línea, columna y error; true lo cancela)
            if (n === g && ev.type == 'error' && g.ErrorEvent && ev instanceof g.ErrorEvent) {
                if (llamar(function (e) { return h.call(g, e.message, e.filename, e.lineno, e.colno, e.error); }, n, ev, actual) === true && ev.cancelable) ev.defaultPrevented = true;
            } else if (llamar(h, n, ev, actual) === false && ev.cancelable) ev.defaultPrevented = true;
        }
        if (!l) return;
        l.slice().forEach(function (o) {
            if (ev._pararYa || o.quitado) return;
            if (o.captura ? fase == 3 || fase == 2 && !cap : fase == 1 || cap) return;
            if (o.una) olvidar(n, ev.type, o.f, o.captura);
            ev._pasivo = o.pasivo;
            llamar(o.f, n, ev, actual);
            ev._pasivo = false;
        });
    }
    // Shadow DOM (DOM, "retarget"): a, visto desde b; si a está en una sombra que no contiene a b, su anfitrión
    function raizSombra(n) {
        if (!n || !n.nodeType) return null;
        var r = n.getRootNode();
        return r.nodeType == 11 && r.host ? r : null;
    }
    function reapuntar(a, b) {
        for (;;) {
            var r = raizSombra(a);
            if (!r) return a;
            if (b && b.nodeType) for (var n = b; n; n = n.parentNode || (n.nodeType == 11 && n.host) || null) if (n === r) return a;
            a = r.host;
        }
    }
    function despachar(nodo, ev) {
        if (!(ev instanceof Ev)) { var e = new Ev(ev.type, {bubbles: true, cancelable: true}); Object.assign(e, ev); ev = e; }
        if (haySombras) return despacharSombras(nodo, ev);
        ev.target = ev.srcElement = nodo;
        var camino = [];
        for (var n = nodo.parentNode; n; n = n.parentNode) camino.push(n);
        if (nodo === g || camino.length && camino[camino.length - 1].nodeType == 9 || nodo.nodeType == 9) {
            // (el load de un elemento no llega a window, como dice el DOM: el padre de un documento es null con
            // load. Menéame se colgaba: web-vitals vuelve a poner su load de window, en captura, cada vez que le
            // llega uno y la página no está completa; con el de cada imagen, los oyentes se doblaban)
            if (nodo !== g && ev.type != 'load') camino.push(g);
        }
        ev._camino = [nodo].concat(camino);
        // (en la captura solo cuentan los oyentes: sin ellos, ni se llama; tarea 61)
        var t = ev.type;
        for (var i = camino.length - 1; i >= 0 && !ev._parar; i--) {
            var c = camino[i].__ev;
            if (c && c[t]) avisar(camino[i], ev, 1);
        }
        if (!ev._parar) { var c0 = nodo.__ev && nodo.__ev[t]; if (c0) avisar(nodo, ev, 2, true); }
        if (!ev._parar) avisar(nodo, ev, 2, false);
        if (ev.bubbles) for (i = 0; i < camino.length && !ev._parar; i++) avisar(camino[i], ev, 3);
        ev.currentTarget = null;
        ev.eventPhase = 0;
        // (después, sin camino y sin las marcas de parar: se puede volver a despachar; DOM)
        ev._camino = null;
        ev._parar = ev._pararYa = false;
        return !ev.defaultPrevented;
    }
    // Con sombras (DOM, "dispatch"): de un hijo de un anfitrión se sube por su <slot>; de una sombra, a su anfitrión, si
    // el evento es compuesto (o si se entró en ella por un slot). Al salir de la sombra del objetivo, el objetivo pasa a
    // ser el anfitrión, y lo que oye él va en la fase del objetivo. Cada paso: el nodo, su objetivo (o null), su
    // relatedTarget, si está en una sombra, y si es una raíz cerrada (o un slot de una) para composedPath
    function despacharSombras(nodo, ev) {
        var rel0 = ev.relatedTarget, lejos = rel0 && rel0.nodeType && raizSombra(rel0), rel = lejos ? reapuntar(rel0, nodo) : rel0;
        if (rel0 && rel === nodo && nodo !== rel0) {
            ev.currentTarget = null; ev.eventPhase = 0; ev._parar = ev._pararYa = false;
            ev.target = ev.srcElement = ev.relatedTarget = null;
            return !ev.defaultPrevented;
        }
        var pasos = [{n: nodo, o: nodo, r: rel, s: false, rc: nodo.nodeType == 11 && nodo.mode == 'closed' && !!nodo.host, sc: false}];
        var raiz0 = nodo.nodeType ? nodo.getRootNode() : null, raizO = raiz0, n = nodo, hondo = [];
        while (n && n !== g) {
            var p = null, o = null, porSlot = false;
            if (n.nodeType == 9) p = ev.type == 'load' ? null : g;
            else if (n.nodeType == 11 && n.host) {
                if (!ev.composed && n === raiz0) break;
                p = n.host;
                if (n === raizO) {
                    if (rel0 && (lejos ? reapuntar(rel0, p) : rel0) === p) break;
                    o = p; raizO = p.getRootNode();
                }
            } else if (n.nodeType) {
                p = n.parentNode;
                if (p && p.__sombra) { var sl = slotDe(n); if (sl) { p = sl; porSlot = true; } }
            }
            if (!p) break;
            var cierra = p.nodeType == 11 && p.host && p.mode == 'closed';
            pasos.push({n: p, o: o, r: lejos ? reapuntar(rel0, p) : rel0, s: false, rc: !!cierra, sc: porSlot && p.getRootNode().mode == 'closed'});
            n = p;
        }
        // (de fuera adentro: tras la raíz de una sombra, lo de dentro; al salir por un slot, el hijo del anfitrión es de
        // la de fuera)
        var dentro = 0, i, obj = nodo, u = 0;
        for (i = pasos.length - 1; i >= 0; i--) {
            var q = pasos[i], qn = q.n;
            if (qn.nodeType == 11 && qn.host) dentro++;
            q.s = dentro > 0;
            if (i > 0 && qn.localName == 'slot' && pasos[i - 1].n.parentNode !== qn) dentro--;
        }
        for (i = 0; i < pasos.length; i++) { if (pasos[i].o) { obj = pasos[i].o; u = i; } pasos[i].t = obj; }
        var ult = pasos[u], limpiar = !!raizSombra(ult.o) || !!(ult.r && ult.r.nodeType && raizSombra(ult.r)), t = ev.type;
        ev._pasos = pasos;
        ev._camino = pasos;
        function en(x) { ev.target = ev.srcElement = x.t; if (rel0) ev.relatedTarget = x.r; }
        for (i = pasos.length - 1; i >= 0 && !ev._parar; i--) {
            var x = pasos[i], c = x.n.__ev;
            if (c && c[t]) { en(x); avisar(x.n, ev, x.o ? 2 : 1, !!x.o, x.s); }
        }
        for (i = 0; i < pasos.length && !ev._parar; i++) {
            x = pasos[i];
            if (x.o || ev.bubbles) { en(x); avisar(x.n, ev, x.o ? 2 : 3, false, x.s); }
        }
        ev.target = ev.srcElement = ult.o;
        if (rel0) ev.relatedTarget = ult.r;
        ev.currentTarget = null;
        ev.eventPhase = 0;
        ev._camino = ev._pasos = null;
        ev._parar = ev._pararYa = false;
        if (limpiar) { ev.target = ev.srcElement = null; if ('relatedTarget' in ev) ev.relatedTarget = null; }
        return !ev.defaultPrevented;
    }
    // Los on* de HTML (onclick, ontransitionend...): null hasta que se ponen, en los elementos y en la ventana (WPT
    // dom/events). Sin los táctiles: 'ontouchstart' in window es como muchas webs deciden que es un móvil, y en Chrome de
    // escritorio no está
    ['abort', 'animationcancel', 'animationend', 'animationiteration', 'animationstart', 'auxclick', 'beforeinput',
     'blur', 'cancel', 'canplay', 'canplaythrough', 'change', 'click', 'close', 'contextmenu', 'copy', 'cuechange',
     'cut', 'dblclick', 'drag', 'dragend', 'dragenter', 'dragleave', 'dragover', 'dragstart', 'drop', 'durationchange',
     'emptied', 'ended', 'error', 'focus', 'focusin', 'focusout', 'formdata', 'input', 'invalid', 'keydown', 'keypress',
     'keyup', 'load', 'loadeddata', 'loadedmetadata', 'loadstart', 'mousedown', 'mouseenter', 'mouseleave', 'mousemove',
     'mouseout', 'mouseover', 'mouseup', 'paste', 'pause', 'play', 'playing', 'pointercancel', 'pointerdown',
     'pointerenter', 'pointerleave', 'pointermove', 'pointerout', 'pointerover', 'pointerup', 'progress', 'ratechange',
     'reset', 'resize', 'scroll', 'scrollend', 'seeked', 'seeking', 'select', 'selectionchange', 'selectstart',
     'slotchange', 'stalled', 'submit', 'suspend', 'timeupdate', 'toggle', 'transitioncancel', 'transitionend',
     'transitionrun', 'transitionstart', 'volumechange', 'waiting', 'webkitanimationend', 'webkitanimationiteration',
     'webkitanimationstart', 'webkittransitionend', 'wheel'].forEach(function (k) {
        var d = {configurable: true, enumerable: true,
            // (sin poner, el del atributo onx="...", ya como función; HTML)
            get: function () {
                var h = this.__on && this.__on[k];
                if (h !== undefined) return h;
                if (this.nodeType == 1 && this.hasAttribute('on' + k)) {
                    // (con el documento, el formulario y el elemento en el ámbito, como dice HTML: remove() es el del
                    // elemento, salvo lo que su Symbol.unscopables deja fuera; WPT dom/nodes remove-unscopable)
                    var f = this.form && typeof this.form == 'object' ? this.form : {};
                    try {
                        return new Function('__d', '__f', '__e', 'return function (event) { with (__d) with (__f) with (__e) {\n' +
                            this.getAttribute('on' + k) + '\n} };')(this.ownerDocument || document, f, this);
                    } catch (e) { console.log('JS: ' + e); }
                }
                return null;
            },
            set: function (v) {
                if (!this.__on) Object.defineProperty(this, '__on', {value: {}, configurable: true});
                this.__on[k] = typeof v == 'function' || (v && typeof v == 'object') ? v : null;
                if (this.__on[k] && ANIMADOS[k]) vigilar(this, ANIMADOS[k]);
            }};
        Object.defineProperty(N, 'on' + k, d);
        if (!Object.getOwnPropertyDescriptor(g, 'on' + k)) Object.defineProperty(g, 'on' + k, d);
    });
    // Los manejadores de la ventana en <body> y <frameset> (HTML: "Window-reflecting body element event handler set" y
    // WindowEventHandlers): body.onload, body.onstorage... son los de su ventana, y el atributo onstorage="..." de un
    // <body> también (compilado una vez, con la ventana, el documento y el <body> en el ámbito; un <body> de un marco,
    // con las globales del marco). WPT webstorage event_* y dom/events Body-FrameSet-Event-Handlers
    var VENTANA_EV = ['blur', 'error', 'focus', 'load', 'resize', 'scroll', 'afterprint', 'beforeprint', 'beforeunload',
        'hashchange', 'languagechange', 'message', 'messageerror', 'offline', 'online', 'pagehide', 'pageshow',
        'popstate', 'rejectionhandled', 'storage', 'unhandledrejection', 'unload'];
    function ventanaEv(o) {
        if (o && o.nodeType === undefined) return o;
        var d = o && o.ownerDocument;
        return d ? d.defaultView || null : null;
    }
    function compilarEv(w, el, k) {
        try {
            return new Function('__w', '__d', '__e', 'return function (event) { with (__w) with (__d) with (__e) {\n' +
                el.getAttribute('on' + k) + '\n} };')(w === g ? {} : w, el.ownerDocument || document, el);
        } catch (e) { console.log('JS: ' + e); return null; }
    }
    function onVentana(w) {
        if (!Object.prototype.hasOwnProperty.call(w, '__on')) Object.defineProperty(w, '__on', {value: {}, writable: true, configurable: true});
        return w.__on;
    }
    VENTANA_EV.forEach(function (k) {
        var d = {configurable: true, enumerable: true,
            get: function () {
                var w = ventanaEv(this);
                if (!w) return null;
                var on = onVentana(w), h = on[k];
                if (h !== undefined) return h;
                // (el atributo del <body> de la página, si no se puso otro; el onload de un marco ya lo corre
                // marcoScriptsHtml)
                var b = w.document && w.document.body;
                if (b && b.hasAttribute('on' + k) && !(k == 'load' && w !== g)) return (on[k] = compilarEv(w, b, k));
                return null;
            },
            set: function (v) {
                var w = ventanaEv(this);
                if (w) onVentana(w)[k] = typeof v == 'function' || (v && typeof v == 'object') ? v : null;
            }};
        Object.defineProperty(g, 'on' + k, d);
        Object.defineProperty(proto('body'), 'on' + k, d);
        Object.defineProperty(proto('frameset'), 'on' + k, d);
    });
    // (poner o quitar el atributo onx de un <body> o un <frameset>: el manejador de su ventana, ese o ninguno)
    (function () {
        var poner = N.setAttribute, quitar = N.removeAttribute;
        function ventanaDe(el, nombre) {
            if (el.nodeType != 1 || (el.localName != 'body' && el.localName != 'frameset')) return null;
            var m = /^on(.+)$/i.exec(String(nombre));
            if (!m || VENTANA_EV.indexOf(m[1].toLowerCase()) < 0) return null;
            var w = ventanaEv(el);
            return w ? [w, m[1].toLowerCase()] : null;
        }
        N.setAttribute = function (k, v) {
            var r = poner.apply(this, arguments), x = ventanaDe(this, k);
            if (x) onVentana(x[0])[x[1]] = compilarEv(x[0], this, x[1]);
            return r;
        };
        N.removeAttribute = function (k) {
            var r = quitar.apply(this, arguments), x = ventanaDe(this, k);
            if (x) onVentana(x[0])[x[1]] = null;
            return r;
        };
    })();
    N.addEventListener = function (t, f, o) { escuchar(this, t, f, o); };
    // (lo que no entra en el ámbito de un with con un nodo: ParentNode y ChildNode; DOM)
    (function () {
        var u = Object.create(null);
        ['before', 'after', 'replaceWith', 'remove', 'prepend', 'append'].forEach(function (k) { u[k] = true; });
        Object.defineProperty(N, Symbol.unscopables, {value: u, configurable: true});
    })();
    // getElementById de un DocumentFragment (NonElementParentNode; el documento tiene el suyo); WPT dom/nodes
    // DocumentFragment-getElementById
    if (!N.getElementById) N.getElementById = function (id) {
        id = String(id);
        if (id === '' || !this.querySelectorAll) return null;
        var l = this.querySelectorAll('[id]');
        for (var i = 0; i < l.length; i++) if (l[i].getAttribute('id') === id) return l[i];
        return null;
    };
    N.removeEventListener = function (t, f, o) { olvidar(this, t, f, o); };
    // (uno sin inicializar, el de createEvent sin initEvent, o que ya se está despachando: InvalidStateError)
    N.dispatchEvent = function (ev) {
        if (!(ev instanceof Ev)) throw new TypeError("Failed to execute 'dispatchEvent': parameter 1 is not of type 'Event'.");
        if (ev._despachando || ev._inicializado === false) g.__dashweb_lanzar('InvalidStateError', 'The event is already being dispatched or was not initialized.');
        // (lo que despacha una página no es de confianza, aunque sea un evento que lo era)
        if (ev.isTrusted === true) confiar(ev, false);
        ev._despachando = true;
        var el = this;
        // (lo que hace el clic después, input y change, ya con el despacho acabado: puede volver a despacharlo)
        try { return conActivacion(el, ev, function () { try { return despachar(el, ev); } finally { ev._despachando = false; } }); }
        finally { ev._despachando = false; }
    };
    // (addEventListener, removeEventListener y dispatchEvent de window: los de EventTarget.prototype; si no se ha
    // podido poner esa cadena de prototipos, los suyos)
    if (g.EventTarget !== Destino) {
        g.addEventListener = function (t, f, o) { escuchar(g, t, f, o); };
        g.removeEventListener = function (t, f, o) { olvidar(g, t, f, o); };
        g.dispatchEvent = function (ev) { return N.dispatchEvent.call(g, ev); };
    }
    // La activación de DOM (tarea 41d, WPT dom/events): un clic (MouseEvent click, de click() o de dispatchEvent) activa
    // el primero del camino que tiene algo que hacer: él, o subiendo si el evento sube. Antes del evento, lo previo
    // (un checkbox cambia, un radio se marca: Acid3 43 y 54); si alguien lo cancela, vuelve; si no, lo que hace: input y
    // change, enviar o vaciar su formulario, abrir o cerrar un <details> desde su <summary>, seguir un enlace, o el clic
    // en el control de un <label>. Un control desactivado no hace nada. (Los clics de verdad van por
    // __dashweb_despachar y lib/formularios.dash.)
    function tipoDe(el) { return el.localName == 'input' ? String(el.type).toLowerCase() : ''; }
    function interactivo(e) {
        var t = e.localName;
        return /^(button|embed|iframe|label|select|textarea)$/.test(t) || (t == 'input' && tipoDe(e) != 'hidden') ||
            (t == 'a' && e.hasAttribute('href')) || (t == 'img' && e.hasAttribute('usemap')) || (/^(audio|video)$/.test(t) && e.hasAttribute('controls'));
    }
    // (un campo desactivado por él, o por un <fieldset disabled> salvo en su primera <legend>)
    function apagado(e) {
        if (!/^(button|input|select|textarea|option|optgroup|fieldset)$/.test(e.localName)) return false;
        if (e.hasAttribute('disabled')) return true;
        for (var h = e, p = e.parentNode; p && p.nodeType == 1; h = p, p = p.parentNode) {
            if (p.localName != 'fieldset' || !p.hasAttribute('disabled')) continue;
            if (h.localName != 'legend') return true;
            for (var c = p.firstElementChild; c && c.localName != 'legend'; c = c.nextElementSibling);
            if (c !== h) return true;
        }
        return false;
    }
    function controlDe(lb) {
        var id = lb.getAttribute('for');
        if (id !== null) { var c = document.getElementById(id); return c && /^(button|input|meter|output|progress|select|textarea)$/.test(c.localName) && tipoDe(c) != 'hidden' ? c : null; }
        var l = lb.querySelectorAll('button, input, meter, output, progress, select, textarea');
        for (var i = 0; i < l.length; i++) if (tipoDe(l[i]) != 'hidden') return l[i];
        return null;
    }
    function conActivacion(objetivo, ev, hacer) {
        var act = null;
        if (ev.type == 'click' && ev instanceof g.MouseEvent) {
            // (subiendo por el camino, también desde un texto, si el evento sube)
            for (var e = objetivo; e; e = ev.bubbles ? e.parentNode : null) {
                if (e.nodeType == 1 && tieneActivacion(e)) { act = e; break; }
            }
        }
        idaClic = 0;
        if (!act) return hacer();
        var t = tipoDe(act), antes = null, previo = null;
        if (t == 'checkbox') { antes = act.checked; act.checked = !antes; }
        else if (t == 'radio') {
            antes = act.checked;
            // (el que estaba marcado en su grupo, para volver a él si alguien cancela)
            var nm = act.getAttribute('name');
            if (!antes && nm) {
                var raiz = act.form || act.getRootNode();
                previo = Array.prototype.find.call(raiz.querySelectorAll('input'), function (o) {
                    return o !== act && tipoDe(o) == 'radio' && o.getAttribute('name') === nm && o.checked && o.form === act.form;
                }) || null;
            }
            act.checked = true;
        }
        var sigue = hacer();
        if (antes !== null) {
            if (!sigue) { act.checked = antes; if (previo) previo.checked = true; return sigue; }
            // (input y change, solo si está en el documento)
            if ((t == 'checkbox' || !antes) && act.isConnected) {
                despachar(act, new Ev('input', {bubbles: true, composed: true}));
                __dashweb_alta(act, 4);
                // (los de su grupo, como él)
                if (act.type == 'radio' && act.name) [].forEach.call(act.form ? __dashweb_lista(act.form) : document.getElementsByName(act.name), function (o) {
                    if (o.type == 'radio' && o.name === act.name && o.form === act.form) __dashweb_alta(o, 4);
                });
                despachar(act, new Ev('change', {bubbles: true}));
            }
            return sigue;
        }
        if (sigue) { activar(act, objetivo); mandoBoton(act, objetivo); }
        return sigue;
    }
    // El evento submit y, si nadie lo cancela, el envío; no dentro de otro del mismo formulario (HTML, "firing submission
    // events")
    var enEnvio = new WeakSet();
    function pedirEnvio(f, boton) {
        if (enEnvio.has(f)) return;
        malEscrito = '';
        enEnvio.add(f);
        try {
            [].forEach.call(__dashweb_lista(f), function (c) { __dashweb_alta(c, 4); });
            if (!f.hasAttribute('novalidate') && !(boton && boton.hasAttribute('formnovalidate')) && !g.__dashweb_validar(f)) {
                // (el cursor, al primero que está mal)
                var mal = Array.prototype.filter.call(__dashweb_lista(f), function (c) { return c.willValidate && !c.validity.valid; })[0];
                if (mal) { malEscrito = mal.validationMessage; mal.focus(); }
                return;
            }
            if (despachar(f, confiar(new g.SubmitEvent('submit', {bubbles: true, cancelable: true, submitter: boton})))) enviarForm(f, boton);
        } finally { enEnvio.delete(f); }
    }
    proto('form').requestSubmit = function (boton) {
        if (boton === undefined || boton === null) boton = null;
        else {
            var n = boton.localName, t = boton.type;
            if (!(boton instanceof HTMLElement) || !((n == 'button' && t == 'submit') || (n == 'input' && (t == 'submit' || t == 'image')))) throw new TypeError('The specified element is not a submit button.');
            if (boton.form !== this) g.__dashweb_lanzar('NotFoundError', 'The specified element is not owned by this form element.');
        }
        if (enPagina(this)) pedirEnvio(this, boton);
    };
    function tieneActivacion(e) {
        var n = e.localName, t = tipoDe(e);
        // (aunque esté desactivado: un checkbox o un radio desactivados cambian con dispatchEvent, y un botón que se
        // desactiva en su onclick ya no envía; lo mira activar. click() en uno desactivado no hace nada; HTML)
        // (un <input>, siempre, aunque no haga nada: puede cambiar de type en su onclick, y no pulsa el enlace de fuera)
        if (n == 'input' || n == 'button') return true;
        if (n == 'a' || n == 'area') return e.hasAttribute('href');
        if (n == 'summary') {
            var d = e.parentNode;
            if (!d || d.localName != 'details') return false;
            for (var h = d.firstElementChild; h; h = h.nextElementSibling) if (h.localName == 'summary') return h === e;
            return false;
        }
        return n == 'label';
    }
    function activar(act, objetivo) {
        var n = act.localName, t = tipoDe(act);
        var tb = n == 'button' ? (act.getAttribute('type') || 'submit').toLowerCase() : '';
        var f = act.form;
        if ((n == 'input' || n == 'button') && apagado(act)) return;
        // (un botón de command sin type no envía nada)
        if (n == 'button' && act.type == 'submit' && !/^submit$/i.test(act.getAttribute('type') || '') && (act.hasAttribute('command') || act.hasAttribute('commandfor'))) return;
        // (un formulario fuera del documento no se envía)
        if ((t == 'submit' || t == 'image' || tb == 'submit') && f && enPagina(f)) {
            // (N.submit y no f.submit: un campo que se llama "submit" lo tapa)
            pedirEnvio(f, act);
        } else if ((t == 'reset' || tb == 'reset') && f) {
            N.reset.call(f);
        } else if (n == 'summary') {
            var d = act.parentNode;
            if (d.hasAttribute('open')) d.removeAttribute('open'); else d.setAttribute('open', '');
            setTimeout(function () { despachar(d, new Ev('toggle')); }, 0);
        } else if (n == 'a' || n == 'area') {
            // (no los que bajan un fichero, van a otra ventana o son javascript:: navegar aquí rompería la página)
            var tg = (act.getAttribute('target') || '').toLowerCase();
            var js = /^\s*javascript:/i.test(act.href);
            var mc = !js && !act.hasAttribute('download') && marcoDestino(act, act.getAttribute('target'));
            if (mc) marcoIr(mc, act.href);
            else if (!act.hasAttribute('download') && (tg == '' || tg == '_self' || tg == '_top' || tg == '_parent') && !js) location.href = act.href;
            // (uno javascript:, su código en una tarea, en el ámbito global, como al navegar a él; HTML)
            else if (js && !act.hasAttribute('download')) {
                var cod = String(act.href).replace(/^\s*javascript:/i, '');
                try { cod = decodeURIComponent(cod); } catch (e) {}
                g.setTimeout(function () { try { (0, eval)(cod); } catch (e) { console.log('JS: ' + e); } }, 0);
            }
        } else if (n == 'label') {
            // (si el clic fue en su control o en algo interactivo de dentro, no hace nada)
            for (var e = objetivo; e && e !== act; e = e.parentNode) if (e.nodeType == 1 && interactivo(e)) return;
            var c = controlDe(act);
            if (c && c !== objetivo) {
                if (clicDeVerdad) conClic(function () { c.focus(); });
                c.click();
            }
        }
    }
    N.click = function () {
        var el = this;
        if (el.nodeType == 1 && apagado(el)) return;
        if (enClic.has(el)) return;
        enClic.add(el);
        try {
            var ev = new g.MouseEvent('click', {bubbles: true, cancelable: true, composed: true, button: 0});
            conActivacion(el, ev, function () { return despachar(el, ev); });
        } finally { enClic.delete(el); }
    };
    var enClic = new WeakSet();   // (click() dentro de su propio clic no hace nada: HTML, "click in progress flag")
    // focus() y blur(), con sus avisos (HTML, "focus update steps"): blur y focusout en el que lo tenía, focus y focusin
    // en el nuevo, cada uno con el otro en relatedTarget; solo en lo que puede tener el foco (antes solo cambiaba
    // document.activeElement: los onfocus de una página no corrían). WPT dom/events shadow-relatedTarget
    function enfocable(el) {
        if (!enPagina(el) || inerte(el)) return false;
        var t = el.localName;
        if (/^(button|input|select|textarea)$/.test(t)) return !apagado(el) && !(t == 'input' && el.type == 'hidden');
        if ((t == 'a' || t == 'area') && el.hasAttribute('href')) return true;
        return t == 'iframe' || t == 'summary' || /^\s*-?\d/.test(el.getAttribute('tabindex') || '') || !!el.isContentEditable;
    }
    // (y :focus en el estilo; :focus-visible, si no vino de un clic en algo donde no se escribe)
    function marcarFoco(a, de) {
        __dashweb_foco(a, de, !!a && (!g.__dashweb_clic_foco || a.localName == 'textarea' || !!a.isContentEditable ||
            (a.localName == 'input' && !/^(checkbox|radio|button|submit|reset|file|image|range|color)$/.test(tipoDe(a)))));
    }
    function avisoFoco(el, tipo, otro) {
        var e = new g.FocusEvent(tipo, {bubbles: tipo == 'focusin' || tipo == 'focusout', composed: true, relatedTarget: otro});
        confiar(e);
        despachar(el, e);
    }
    var focoEn = null;
    function moverFoco(de, a) {
        focoEn = a ? null : document.body;
        marcarFoco(null, de);
        if (de && de.__escrito) { de.__escrito = false; __dashweb_alta(de, 4); despachar(de, confiar(new Ev('change', {bubbles: true}))); }
        if (de) { avisoFoco(de, 'blur', a); avisoFoco(de, 'focusout', a); }
        // (un oyente ya lo puso en otro sitio)
        if (!a || document.activeElement) return;
        focoEn = a;
        marcarFoco(a, null);
        avisoFoco(a, 'focus', de);
        if (document.activeElement === a) avisoFoco(a, 'focusin', de);
    }
    N.focus = function () {
        var de = document.activeElement;
        if (de === this || this.nodeType != 1 || !enfocable(this)) return;
        moverFoco(de && de !== document.body && enPagina(de) ? de : null, this);
    };
    // <canvas> (tarea 48a): getContext('2d') da el contexto de lib/lienzo.dash (dibuja en C en un búfer del lienzo,
    // del color de lo que tiene detrás para lo transparente); lo que aún no dibuja (texto, imágenes, degradados) no
    // hace nada. width y height, del lienzo: al cambiarlos, otro búfer
    function fondoDe(el) {
        for (var e = el; e && e.nodeType == 1; e = e.parentNode) {
            var c = g.getComputedStyle(e).backgroundColor;
            if (c && c != 'transparent' && c.replace(/ /g, '') != 'rgba(0,0,0,0)') return c;
        }
        return '#ffffff';
    }
    function nada() {}
    N.getContext = function (t) {
        if (this.localName != 'canvas' || String(t).toLowerCase() != '2d') return null;
        if (this.__lienzo) return this.__lienzo;
        var el = this, c = __dashweb_lienzo(this, parseInt(this.getAttribute('width')) || 300,
            parseInt(this.getAttribute('height')) || 150, fondoDe(this));
        if (!c) return null;
        c.canvas = this;
        c.createLinearGradient = c.createRadialGradient = c.createConicGradient = c.createPattern = function () {
            return {addColorStop: nada};
        };
        // (getImageData y putImageData, con los píxeles del lienzo: el C guarda lo opaco de cada uno; tarea 76b)
        c.createImageData = function (w, h) {
            if (w instanceof g.ImageData) return new g.ImageData(w.width, w.height);
            return new g.ImageData(Math.abs(w | 0), Math.abs(h | 0));
        };
        c.getImageData = function (x, y, w, h) {
            x = +x; y = +y; w = +w; h = +h;
            if (!isFinite(x) || !isFinite(y) || !isFinite(w) || !isFinite(h)) throw new TypeError("Failed to execute 'getImageData': The provided value is non-finite.");
            if ((w | 0) == 0 || (h | 0) == 0) throw new g.DOMException("The source width is 0.", 'IndexSizeError');
            if (w < 0) { x += w; w = -w; }
            if (h < 0) { y += h; h = -h; }
            w = w | 0; h = h | 0;
            return new g.ImageData(new Uint8ClampedArray(c.__leer(x, y, w, h)), w, h);
        };
        c.putImageData = function (im, dx, dy, x0, y0, w0, h0) {
            if (!(im instanceof g.ImageData)) throw new TypeError("Failed to execute 'putImageData': parameter 1 is not of type 'ImageData'.");
            if (x0 === undefined) { x0 = 0; y0 = 0; w0 = im.width; h0 = im.height; }
            x0 = +x0 || 0; y0 = +y0 || 0; w0 = +w0 || 0; h0 = +h0 || 0;
            if (w0 < 0) { x0 += w0; w0 = -w0; }
            if (h0 < 0) { y0 += h0; h0 = -h0; }
            c.__poner(im.data, im.width, im.height, +dx || 0, +dy || 0, x0 | 0, y0 | 0, (x0 + w0) | 0, (y0 + h0) | 0);
        };
        // (Path2D: el camino se rehace en el contexto y luego fill, stroke o clip; el camino de antes se pierde)
        ['fill', 'stroke'].forEach(function (k) {
            var f = c[k];
            c[k] = function (p) { if (p instanceof g.Path2D) { p.__en(c); } return f.call(c); };
        });
        c.drawFocusIfNeeded = function (a, b) {
            var el = b || a;
            if (!el || el.nodeType != 1 || document.activeElement !== el || !el.contains || !this.canvas.contains(el)) return;
            c.save(); c.strokeStyle = '#0060df'; c.lineWidth = 2;
            if (b) c.stroke(a); else c.stroke();
            c.restore();
        };
        c.drawImage = c.fillText = c.strokeText = c.setLineDash = c.clip = nada;
        c.measureText = function (t) { return {width: String(t).length * 7, actualBoundingBoxAscent: 10, actualBoundingBoxDescent: 3}; };
        c.getLineDash = function () { return []; };
        c.isPointInPath = c.isPointInStroke = function () { return false; };
        Object.defineProperty(this, 'width', {configurable: true, get: function () { return c.__w; },
            set: function (v) { v = Math.max(0, +v | 0); el.setAttribute('width', v); c.__tam(v, c.__h); }});
        Object.defineProperty(this, 'height', {configurable: true, get: function () { return c.__h; },
            set: function (v) { v = Math.max(0, +v | 0); el.setAttribute('height', v); c.__tam(c.__w, v); }});
        this.__lienzo = c;
        return c;
    };
    N.toDataURL = function () { return 'data:,'; };
    // ImageData (HTML, 4.12.5.1.15): ancho, alto y sus píxeles RGBA
    g.ImageData = function ImageData(a, b, c) {
        if (!(this instanceof ImageData)) throw new TypeError("Failed to construct 'ImageData': Please use the 'new' operator.");
        var d;
        if (a instanceof Uint8ClampedArray) {
            d = a; b = b >>> 0;
            if (!b || d.length % (4 * b)) throw new g.DOMException('The input data length is not a multiple of (4 * width).', 'IndexSizeError');
            c = c === undefined ? d.length / 4 / b : c >>> 0;
            if (c * b * 4 != d.length) throw new g.DOMException('The input data length is not equal to (4 * width * height).', 'IndexSizeError');
        } else {
            c = b >>> 0; b = a >>> 0;
            if (!b || !c) throw new g.DOMException('The source width is 0.', 'IndexSizeError');
            d = new Uint8ClampedArray(b * c * 4);
        }
        Object.defineProperty(this, 'width', {value: b, enumerable: true});
        Object.defineProperty(this, 'height', {value: c, enumerable: true});
        Object.defineProperty(this, 'data', {value: d, enumerable: true});
    };
    g.ImageData.prototype.colorSpace = 'srgb';
    // Path2D (HTML, 4.12.5.1.18): guarda las órdenes y las repite en el contexto al pintarlo; con un texto, el "d" de
    // SVG (M, L, H, V, C, S, Q, T, Z; A, como una línea al final)
    var ORDENES = ['moveTo', 'lineTo', 'closePath', 'rect', 'roundRect', 'arc', 'arcTo', 'ellipse', 'quadraticCurveTo', 'bezierCurveTo'];
    g.Path2D = function Path2D(p) {
        if (!(this instanceof Path2D)) throw new TypeError("Failed to construct 'Path2D': Please use the 'new' operator.");
        this.__o = [];
        if (p instanceof Path2D) this.__o = p.__o.slice();
        else if (p !== undefined) svgCamino(this, String(p));
    };
    ORDENES.forEach(function (k) {
        g.Path2D.prototype[k] = function () { this.__o.push([k, Array.prototype.slice.call(arguments)]); };
    });
    g.Path2D.prototype.addPath = function (p) {
        if (!(p instanceof g.Path2D)) throw new TypeError("Failed to execute 'addPath' on 'Path2D': parameter 1 is not of type 'Path2D'.");
        this.__o = this.__o.concat(p.__o);
    };
    g.Path2D.prototype.__en = function (c) {
        c.beginPath();
        for (var i = 0; i < this.__o.length; i++) if (typeof c[this.__o[i][0]] == 'function') c[this.__o[i][0]].apply(c, this.__o[i][1]);
    };
    function svgCamino(p, d) {
        var t = d.match(/[a-df-z]|[-+]?(?:\d+\.?\d*|\.\d+)(?:e[-+]?\d+)?/gi) || [], i = 0, cmd = '', x = 0, y = 0, x0 = 0, y0 = 0;
        var cx = 0, cy = 0, ant = '';
        function n() { return +t[i++]; }
        function hay() { return i < t.length && !/^[a-z]$/i.test(t[i]); }
        while (i < t.length) {
            if (/^[a-z]$/i.test(t[i])) cmd = t[i++];
            else if (!cmd) return;
            var rel = cmd == cmd.toLowerCase(), C = cmd.toUpperCase(), ox = rel ? x : 0, oy = rel ? y : 0, a, b, e, f;
            if (C == 'Z') { p.closePath(); x = x0; y = y0; ant = C; continue; }
            if (!hay()) return;
            if (C == 'M') { x = ox + n(); y = oy + n(); x0 = x; y0 = y; p.moveTo(x, y); cmd = rel ? 'l' : 'L'; }
            else if (C == 'L') { x = ox + n(); y = oy + n(); p.lineTo(x, y); }
            else if (C == 'H') { x = ox + n(); p.lineTo(x, y); }
            else if (C == 'V') { y = oy + n(); p.lineTo(x, y); }
            else if (C == 'C' || C == 'S') {
                if (C == 'C') { a = ox + n(); b = oy + n(); }
                else if (ant == 'C' || ant == 'S') { a = 2 * x - cx; b = 2 * y - cy; } else { a = x; b = y; }
                cx = ox + n(); cy = oy + n(); e = ox + n(); f = oy + n();
                p.bezierCurveTo(a, b, cx, cy, e, f); x = e; y = f;
            } else if (C == 'Q' || C == 'T') {
                if (C == 'Q') { cx = ox + n(); cy = oy + n(); }
                else if (ant == 'Q' || ant == 'T') { cx = 2 * x - cx; cy = 2 * y - cy; } else { cx = x; cy = y; }
                e = ox + n(); f = oy + n();
                p.quadraticCurveTo(cx, cy, e, f); x = e; y = f;
            } else if (C == 'A') {
                n(); n(); n(); n(); n(); x = ox + n(); y = oy + n(); p.lineTo(x, y);
            } else return;
            if (t[i - 1] === undefined || isNaN(x) || isNaN(y)) return;
            ant = C;
        }
    }
    N.blur = function () { if (document.activeElement === this && this !== document.body) moverFoco(this, null); };
    N.submit = function () { if (this.localName == 'form') enviarForm(this, null); };
    // form.reset(): el evento reset y, si nadie lo cancela, cada control a su valor del HTML
    N.reset = function () {
        if (this.localName != 'form' || enReset.has(this)) return;
        enReset.add(this);
        try { restablecer(this); } finally { enReset.delete(this); }
    };
    var enReset = new WeakSet();
    function restablecer(f) {
        if (!despachar(f, confiar(new Ev('reset', {bubbles: true, cancelable: true})))) return;
        [].forEach.call(__dashweb_lista(f), function (e) {
            __dashweb_alta(e, 5);
            if (e.localName == 'output') { var d = e.defaultValue; delete e.__defecto; e.textContent = d; }
            else if (e.__sel) delete e.__sel;
        });
        __dashweb_restablecer(f);
    }
    g.__dashweb_despachar = function (n, t) {
        // ("imagen:ancho:alto": llegó, o no, la imagen de un <img> (lib/documento.dash): complete, naturalWidth y load
        // o error, que no suben; una vez por imagen)
        if (t.slice(0, 7) == 'imagen:') {
            var m = t.split(':'), k = imgClave(n);
            if (n.__img === k) return true;
            n.__img = k; n.__nw = +m[1]; n.__nh = +m[2];
            return despachar(n, new Ev(+m[1] > 0 ? 'load' : 'error'));
        }
        if (t == 'click') return clicCompleto(n);
        // (Tachyon envía un formulario: se pulsó un botón, o Return en un campo, que es como pulsar su botón)
        if (t == 'enviar') {
            var f = __dashweb_form_de(n);
            if (f) pedirEnvio(f, esEnviar(n) ? n : botonDe(f));
            return true;
        }
        if (t == 'marco:desplazado') { if (n.__marco) { despachar(n.__marco, new Ev('scroll', {bubbles: true})); } return true; }
        if (t.slice(0, 6) == 'campo:') return campoAviso(n, t.split(':'), t);
        return despachar(n, new Ev(t, {bubbles: true, cancelable: true}));
    };
    // Un clic como en los navegadores: pointerdown, mousedown, pointerup, mouseup y click, con la posición del ratón,
    // button 0 y detail 1; solo el preventDefault del click cancela el enlace. Antes solo click, sin posición: los
    // vídeos relacionados de YouTube (yt-lockup-view-model) no reaccionaban (tarea 64e)
    // (en un <iframe> que se pinta, client, page y offset son de su ventana: desde la esquina de su hueco)
    var marcosPintados = false;
    function ratonEn(n, x, y) {
        var w = marcosPintados && n && n.ownerDocument !== document && n.ownerDocument && n.ownerDocument.defaultView, fe = w && w.frameElement;
        if (!fe) return {v: g, x: x, y: y, px: x + (g.scrollX || 0), py: y + (g.scrollY || 0)};
        // (un marco dentro de otro: desde el de fuera)
        if (fe.ownerDocument !== document) { var f = ratonEn(fe, x, y); x = f.x; y = f.y; }
        var r = fe.getBoundingClientRect(), cs = g.getComputedStyle(fe);
        x -= Math.round(r.left + (parseFloat(cs.borderLeftWidth) || 0) + (parseFloat(cs.paddingLeft) || 0));
        y -= Math.round(r.top + (parseFloat(cs.borderTopWidth) || 0) + (parseFloat(cs.paddingTop) || 0));
        return {v: w, x: x, y: y, px: x, py: y + __dashweb_marco_desde(fe)};
    }
    function clicCompleto(n) {
        // (lo inerte no recibe clics: los lleva el primero de fuera que no lo es, o nadie)
        n = sinInertes(n);
        var l = ratonEn(n, ratonX, ratonY);
        var o = {bubbles: true, cancelable: true, composed: true, view: l.v, clientX: l.x, clientY: l.y,
            pageX: l.px, pageY: l.py, screenX: ratonX, screenY: ratonY,
            offsetX: l.x, offsetY: l.y, button: 0, detail: 1, pointerType: 'mouse', pointerId: 1, isPrimary: true};
        function ev(C, tipo, botones) {
            o.buttons = botones;
            var e = new C(tipo, o);
            confiar(e);
            return e;
        }
        var act = null, a;
        for (a = n; a; a = a.parentNode || a.host) {
            // (en un control desactivado, nada)
            if (a.nodeType == 1 && /^(button|input|select|textarea)$/.test(a.localName) && apagado(a)) { cerrarFuera(n, l.x, l.y); return false; }
            if (!act && a.nodeType == 1 && tieneActivacion(a)) act = a;
        }
        despachar(n, ev(g.PointerEvent, 'pointerdown', 1));
        cerrarFuera(n, l.x, l.y);
        if (despachar(n, ev(g.MouseEvent, 'mousedown', 1))) {
            // (el foco, al apretar: a lo primero que pueda tenerlo hacia fuera; si no hay nada, a nadie)
            for (a = n; a && !(a.nodeType == 1 && enfocable(a)); ) a = a.parentNode || a.host;
            var de = document.activeElement;
            if (a) conClic(function () { a.focus(); });
            else if (de && de !== document.body && de.blur) de.blur();
        }
        despachar(n, ev(g.PointerEvent, 'pointerup', 0));
        despachar(n, ev(g.MouseEvent, 'mouseup', 0));
        var c = ev(g.MouseEvent, 'click', 0);
        // (marcar una casilla, la etiqueta de un control, abrir un <details> o limpiar un formulario se hace aquí, con sus
        // avisos; los enlaces, los botones de enviar y los desplegables, en src/dashweb.dash)
        if (act && (/^(label|summary)$/.test(act.localName) || /^(checkbox|radio|reset)$/.test(tipoDe(act)) ||
            (act.localName == 'button' && (act.getAttribute('type') || '').toLowerCase() == 'reset'))) {
            clicDeVerdad = true;
            try { conActivacion(n, c, function () { return despachar(n, c); }); } finally { clicDeVerdad = false; }
            return false;
        }
        if (!despachar(n, c)) return false;
        if (act && mandoBoton(act, n)) return false;
        // (un enlace a un marco de la página, o de dentro de uno, se abre en él)
        if (act && /^(a|area)$/.test(act.localName) && act.hasAttribute('href') && !act.hasAttribute('download') && !/^\s*javascript:/i.test(act.href)) {
            var m = marcoDestino(act, act.getAttribute('target'));
            if (m) { marcoApuntar(m, act.href); marcoIr(m, act.href); return false; }
        }
        return true;
    }
    var clicDeVerdad = false;
    function conClic(f) {
        g.__dashweb_clic_foco = true;
        try { f(); } finally { g.__dashweb_clic_foco = false; }
    }
    // El teclado y los campos (src/dashweb.dash): "campo:tecla:RAW:MODS:LETRA" (keydown y keypress; false, si alguien lo
    // cancela), "campo:suelta:..." (keyup), "campo:escrito:TIPO:DATOS" (input; el change, al dejar el campo),
    // "campo:elegido" (input y change de un <select>) y "campo:entrar" (Return: change y el clic del botón de enviar;
    // false, si no se envía)
    var TECLAS = {64: [' ', 32, 'Space'], 65: ['Backspace', 8], 66: ['Tab', 9], 67: ['Enter', 13, 'NumpadEnter'], 68: ['Enter', 13],
        69: ['Escape', 27], 70: ['Delete', 46], 72: ['PageUp', 33], 73: ['PageDown', 34], 76: ['ArrowUp', 38], 77: ['ArrowDown', 40],
        78: ['ArrowRight', 39], 79: ['ArrowLeft', 37], 112: ['Home', 36], 113: ['End', 35]};
    var SIGNOS = {';': 186, ':': 186, '=': 187, '+': 187, ',': 188, '<': 188, '-': 189, '_': 189, '.': 190, '>': 190, '/': 191, '?': 191};
    function teclaDe(tipo, raw, mods, letra) {
        var T = TECLAS[raw] || (raw >= 80 && raw < 90 ? ['F' + (raw - 79), raw + 32] : null), k = T ? T[0] : letra;
        if (!k) return null;
        var K = k.length == 1 ? k.toUpperCase() : '', alfa = /^[A-Z0-9]$/.test(K);
        var cod = T ? T[1] : alfa ? K.charCodeAt(0) : SIGNOS[k] || 0, car = 0;
        if (tipo == 'keypress') cod = car = raw == 67 || raw == 68 ? 13 : k.charCodeAt(0);
        return confiar(new g.KeyboardEvent(tipo, {bubbles: true, cancelable: true, composed: true, view: g, key: k,
            code: T ? T[2] || T[0] : alfa ? (/\d/.test(K) ? 'Digit' : 'Key') + K : '', keyCode: cod, which: cod, charCode: car,
            shiftKey: !!(mods & 1), ctrlKey: !!(mods & 2), altKey: !!(mods & 4), metaKey: !!(mods & 8)}));
    }
    // Tab y Mayúsculas+Tab: el foco, a lo siguiente que lo puede tener (primero lo que lleva un tabindex mayor que 0, por
    // su número; HTML, "sequential focus navigation"), y a la vista
    function tabular(atras) {
        var l = [], a = document.activeElement, i, v = vista();
        [].forEach.call(document.querySelectorAll('a[href], area[href], button, input, select, textarea, summary, iframe, [tabindex], [contenteditable]'), function (e) {
            var t = parseInt(e.getAttribute('tabindex'), 10) || 0;
            if (t < 0 || !enfocable(e) || !__dashweb_caja(e) || getComputedStyle(e).visibility != 'visible') return;
            // (de un grupo de radio, solo el marcado)
            if (e.localName == 'input' && e.type == 'radio' && !e.checked && e.name && document.querySelector('input[type=radio][name="' + CSS.escape(e.name) + '"]:checked')) return;
            l.push({e: e, t: t, i: l.length});
        });
        if (!l.length) return;
        l.sort(function (x, y) { return (x.t || 1e9) - (y.t || 1e9) || x.i - y.i; });
        for (i = 0; i < l.length; i++) if (l[i].e === a) break;
        if (i < l.length) i = (i + (atras ? l.length - 1 : 1)) % l.length;
        else {
            // (sin nada con el foco, desde lo que se está viendo)
            for (i = 0; i < l.length; i++) { var c = __dashweb_caja(l[i].e); if (c[1] + c[3] > v.desde) break; }
            i %= l.length;
        }
        l[i].e.focus();
        l[i].e.scrollIntoView({block: 'nearest'});
    }
    // Return y la barra espaciadora pulsan lo que tiene el foco: un enlace (solo Return), un botón, una casilla (espacio)
    function pulsarConTecla(raw) {
        var a = document.activeElement, t = a && a.localName, espacio = raw == 64;
        if (!a || a === document.body || (!espacio && raw != 67 && raw != 68)) return false;
        var tipo = t == 'input' ? tipoDe(a) : '';
        if (!(t == 'button' || t == 'summary' || (!espacio && (t == 'a' || t == 'area') && a.hasAttribute('href')) ||
            /^(submit|button|reset|image|file)$/.test(tipo) || (espacio && /^(checkbox|radio)$/.test(tipo)))) return false;
        a.click();
        return true;
    }
    function campoAviso(n, p, todo) {
        var a = document.activeElement || document.body, e, f, b;
        if (p[1] == 'tecla' || p[1] == 'suelta') {
            if (!a) return true;
            var raw = +p[2], mods = +p[3], letra = p.slice(4).join(':');
            e = teclaDe(p[1] == 'tecla' ? 'keydown' : 'keyup', raw, mods, letra);
            if (!e) return true;
            if (!despachar(a, e)) return false;
            if (p[1] == 'tecla' && raw == 69 && cerrarConEsc()) return false;
            if (p[1] == 'tecla' && raw == 66 && !(mods & 14)) { tabular(mods & 1); return false; }
            if (p[1] == 'tecla' && !(mods & 10) && (raw == 64 || raw == 67 || raw == 68 || (!TECLAS[raw] && letra)))
                return despachar(document.activeElement || a, teclaDe('keypress', raw, mods, letra)) && !pulsarConTecla(raw);
            return true;
        }
        if (p[1] == 'foco') { n.focus(); return true; }
        if (p[1] == 'escrito') {
            n.__escrito = true;
            return despachar(n, confiar(new g.InputEvent('input', {bubbles: true, composed: true, inputType: p[2], data: p.slice(3).join(':') || null})));
        }
        if (p[1] == 'elegido') {
            despachar(n, confiar(new Ev('input', {bubbles: true, composed: true})));
            __dashweb_alta(n, 4);
            return despachar(n, confiar(new Ev('change', {bubbles: true})));
        }
        if (p[1] == 'entrar') {
            if (n.__escrito) { n.__escrito = false; __dashweb_alta(n, 4); despachar(n, confiar(new Ev('change', {bubbles: true}))); }
            f = n.form;
            if (!f) return false;
            b = botonDe(f);
            if (b) return !apagado(b) && despachar(b, confiar(new g.MouseEvent('click', {bubbles: true, cancelable: true, composed: true, view: g})));
            // (sin botón de enviar, solo si no hay más campos donde escribir; HTML, "implicit submission")
            return Array.prototype.filter.call(__dashweb_lista(f), function (x) {
                return x.localName == 'input' && !/^(hidden|checkbox|radio|submit|image|reset|button|file|range|color)$/.test(tipoDe(x));
            }).length <= 1;
        }
        return true;
    }
    // complete, naturalWidth y naturalHeight de un <img>: los de la imagen que avisó dashweb, mientras no cambien
    // src ni srcset (sin ninguno, complete es true, como en los navegadores)
    function imgClave(n) { return n.getAttribute('src') + '|' + n.getAttribute('srcset'); }
    // El ratón (tarea 37f3): dashweb llama con el elemento que queda debajo (o null) y el de antes, en coordenadas
    // de la vista. Como los navegadores: out/leave en lo que se deja, over/enter en lo nuevo, y move.
    var ratonX = 0, ratonY = 0;
    g.__dashweb_raton = function (nuevo, viejo, x, y) {
        nuevo = nuevo && sinInertes(nuevo); viejo = viejo && sinInertes(viejo);
        var ln = ratonEn(nuevo, x, y), lv = ratonEn(viejo, x, y), l = lv;
        function ev(C, t, sube, rel) {
            return new C(t, {bubbles: sube, cancelable: sube, view: l.v, clientX: l.x, clientY: l.y, pageX: l.px,
                pageY: l.py, screenX: x, screenY: y, offsetX: l.x, offsetY: l.y, button: 0, buttons: 0,
                relatedTarget: rel || null, pointerType: 'mouse', pointerId: 1, isPrimary: true,
                movementX: x - ratonX, movementY: y - ratonY});
        }
        function cadena(n) { var l = []; for (; n && n.nodeType == 1; n = n.parentNode) l.push(n); return l; }
        if (nuevo !== viejo) {
            var cn = cadena(nuevo), cv = cadena(viejo), i;
            if (viejo) {
                despachar(viejo, ev(g.PointerEvent, 'pointerout', true, nuevo));
                despachar(viejo, ev(g.MouseEvent, 'mouseout', true, nuevo));
                for (i = 0; i < cv.length; i++) if (cn.indexOf(cv[i]) < 0) {
                    despachar(cv[i], ev(g.PointerEvent, 'pointerleave', false, nuevo));
                    despachar(cv[i], ev(g.MouseEvent, 'mouseleave', false, nuevo));
                }
            }
            l = ln;
            if (nuevo) {
                despachar(nuevo, ev(g.PointerEvent, 'pointerover', true, viejo));
                despachar(nuevo, ev(g.MouseEvent, 'mouseover', true, viejo));
                for (i = cn.length - 1; i >= 0; i--) if (cv.indexOf(cn[i]) < 0) {
                    despachar(cn[i], ev(g.PointerEvent, 'pointerenter', false, viejo));
                    despachar(cn[i], ev(g.MouseEvent, 'mouseenter', false, viejo));
                }
            }
        }
        l = ln;
        if (nuevo) {
            despachar(nuevo, ev(g.PointerEvent, 'pointermove', true, null));
            despachar(nuevo, ev(g.MouseEvent, 'mousemove', true, null));
        }
        ratonX = x; ratonY = y;
    };
    // (los nombres de DOM, sin mirar mayúsculas; otro da NotSupportedError; WPT dom/nodes Document-createEvent)
    var EVENTOS = ['beforeunloadevent', 'compositionevent', 'customevent', 'devicemotionevent', 'deviceorientationevent',
        'dragevent', 'event', 'events', 'focusevent', 'hashchangeevent', 'htmlevents', 'keyboardevent', 'messageevent',
        'mouseevent', 'mouseevents', 'storageevent', 'svgevents', 'textevent', 'uievent', 'uievents'];
    // (sin touchevent: Tachyon es de escritorio, sin "legacy touch event APIs"; WPT Document-createEvent-touchevent)
    document.createEvent = function (t) {
        if (arguments.length < 1) throw new TypeError("Failed to execute 'createEvent': 1 argument required.");
        var k = String(t).toLowerCase();
        if (EVENTOS.indexOf(k) < 0) g.__dashweb_lanzar('NotSupportedError', "The provided event type ('" + t + "') is invalid.");
        var ev = k == 'customevent' ? new g.CustomEvent('') : new Ev('');
        ev._inicializado = false;
        return ev;
    };
    // (los init* de DOM 2: initUIEvent y initMouseEvent dejan detail, view y lo del ratón; Acid3 30)
    Ev.prototype.initUIEvent = function (t, b, c, v, d) { if (this._despachando) return; this.initEvent(t, b, c); this.view = v === undefined ? null : v; this.detail = +d || 0; };
    Ev.prototype.initMouseEvent = function (t, b, c, v, d, sx, sy, cx, cy, ctrl, alt, shift, meta, boton, rel) {
        if (this._despachando) return;
        this.initUIEvent(t, b, c, v, d);
        this.screenX = sx | 0; this.screenY = sy | 0; this.clientX = cx | 0; this.clientY = cy | 0;
        this.ctrlKey = !!ctrl; this.altKey = !!alt; this.shiftKey = !!shift; this.metaKey = !!meta;
        this.button = boton | 0; this.relatedTarget = rel || null;
    };
    if (g.KeyboardEvent) g.KeyboardEvent.prototype.initKeyboardEvent = function (t, b, c, v, k, l, ctrl, alt, shift, meta) {
        if (this._despachando) return;
        this.initUIEvent(t, b, c, v, 0);
        this.key = k === undefined ? '' : String(k); this.location = l >>> 0;
        this.ctrlKey = !!ctrl; this.altKey = !!alt; this.shiftKey = !!shift; this.metaKey = !!meta;
    };
    // (un set* de Date sin argumentos deja la fecha en NaN, como dice ECMAScript; Acid3 86. En el Amiga, QuickJS con un
    // argumento NaN la deja en 1970: se pasa por setTime(NaN), que sí vale)
    ['setMilliseconds', 'setUTCMilliseconds', 'setSeconds', 'setUTCSeconds', 'setMinutes', 'setUTCMinutes', 'setHours',
     'setUTCHours', 'setDate', 'setUTCDate', 'setMonth', 'setUTCMonth', 'setFullYear', 'setUTCFullYear'].forEach(function (k) {
        var f = Date.prototype[k];
        if (typeof f != 'function') return;
        Object.defineProperty(Date.prototype, k, {writable: true, configurable: true, value: function () {
            return arguments.length ? f.apply(this, arguments) : this.setTime(NaN);
        }});
    });

    // === Temporizadores ===
    var cola = [], sig = 1;
    function poner(f, ms, args, rep) {
        if (typeof f == 'string') { var c = f; f = function () { (0, eval)(c); }; }
        if (typeof f != 'function') return 0;
        ms = +ms || 0; if (ms < 0) ms = 0;
        var id = sig++;
        cola.push({id: id, f: f, ms: ms, cuando: __dashweb_reloj() + ms, args: args, rep: rep});
        return id;
    }
    // Un mensaje (postMessage, MessagePort, Worker), en otra vuelta. Va por delante de los temporizadores largos ya
    // vencidos, que suelen ser un límite de espera: tras un script que ocupa la CPU 25 s, el "ya estoy" de un <iframe>
    // estaba detrás del límite de 20 s de quien lo esperaba (la casilla de reCAPTCHA en un Amiga). HTML deja elegir de
    // qué cola sale la siguiente tarea
    var TEMP_LARGO = 1000, esperasSeguidas = 0;
    function mensaje(f) { poner(f, 0, [], false); cola[cola.length - 1].mensaje = true; }
    g.setTimeout = function (f, ms) { return poner(f, ms, [].slice.call(arguments, 2), false); };
    g.setInterval = function (f, ms) { return poner(f, ms, [].slice.call(arguments, 2), true); };
    g.clearTimeout = g.clearInterval = function (id) {
        for (var i = 0; i < cola.length; i++) if (cola[i].id === id) { cola.splice(i, 1); return; }
    };
    // (a 15 imágenes por segundo, como las animaciones de CSS (ANIMACION_MS): a 60, cada imagen con su estilo, maqueta y
    // pintado se comía la CPU del Amiga entera; la bola Boing de dash.freemem.space, al 97 %; tarea 68, JaviTecH)
    g.requestAnimationFrame = function (f) { return poner(function () { f(__dashweb_reloj()); }, 66, [], false); };
    g.cancelAnimationFrame = g.clearTimeout;
    g.queueMicrotask = function (f) { Promise.resolve().then(f); };
    // requestIdleCallback (HTML; html5test lo mira, tarea 76b): cuando acaba lo que ya estaba en marcha (una vuelta de
    // temporizadores después), con 50 ms de plazo, el máximo que da la norma. React y otras dejan ahí lo que no corre
    g.requestIdleCallback = function (f, o) {
        if (typeof f != 'function') throw new TypeError("Failed to execute 'requestIdleCallback': parameter 1 is not a function.");
        return poner(function () {
            var fin = __dashweb_reloj() + 50;
            f({didTimeout: false, timeRemaining: function () { return Math.max(0, fin - __dashweb_reloj()); }});
        }, 1, [], false);
    };
    g.cancelIdleCallback = g.clearTimeout;
    // (con uno, de uno en uno: C la llama otra vez mientras dé -2, y entre una y otra corren las promesas, como entre
    // dos tareas de HTML; solo los que habían vencido al empezar la tanda. WPT webstorage event_no_duplicates: el
    // then de un evento escucha antes de que llegue el siguiente)
    var lote = null;
    function correrTemporizador(t, ahora) {
        var i = cola.indexOf(t);
        if (i < 0) return;
        if (t.rep) t.cuando = ahora + Math.max(t.ms, 10); else cola.splice(i, 1);
        try { t.f.apply(g, t.args); }
        catch (e) { console.log('JS: ' + e + (e && e.stack ? ' | ' + String(e.stack).replace(/\n\s*/g, ' | ') : '')); }
    }
    function vencidos(ahora, hasta) {
        return cola.filter(function (t) { return t.cuando <= ahora && t.id < hasta; })
            .sort(function (a, b) { return (a.ms >= TEMP_LARGO) - (b.ms >= TEMP_LARGO) || a.cuando - b.cuando || a.id - b.id; });
    }
    g.__dashweb_tick = function (uno) {
        var ahora;
        if (uno) {
            if (!lote) lote = {ahora: __dashweb_reloj(), hasta: sig};
            var l = vencidos(lote.ahora, lote.hasta);
            // (con mensajes nuevos por entregar, los largos esperan a la vuelta siguiente; no más de 100 seguidas)
            if (l.length && l[0].ms >= TEMP_LARGO && esperasSeguidas < 100 && cola.some(function (t) { return t.mensaje; })) {
                esperasSeguidas++;
                lote = null;
                return 0;
            }
            if (l.length && l[0].ms >= TEMP_LARGO) esperasSeguidas = 0;
            if (l.length) correrTemporizador(l[0], lote.ahora);
            if (l.length > 1) return -2;
            lote = null;
        } else {
            ahora = __dashweb_reloj();
            vencidos(ahora, Infinity).forEach(function (t) { correrTemporizador(t, ahora); });
        }
        if (!cola.length) return -1;
        var p = Infinity;
        cola.forEach(function (t) { if (t.cuando < p) p = t.cuando; });
        return Math.max(0, p - __dashweb_reloj());
    };

    // === Nodos: lo que se escribe en JavaScript sobre lo de C ===
    // (sus setters, sobre algo que no es un nodo de verdad, como el prototipo de una clase que hereda de HTMLElement,
    // dejan una propiedad normal: aquí todos los elementos comparten prototipo con lo de cada etiqueta, async de
    // <script>, host de <a>..., y Polymer, en YouTube, hace S.prototype.async = function...; tarea 38)
    function def(nombre, get, set, en) {
        Object.defineProperty(en || N, nombre, {get: get, configurable: true, set: function (v) {
            if (!__dashweb_es_nodo(this)) { Object.defineProperty(this, nombre, {value: v, writable: true, enumerable: true, configurable: true}); return; }
            if (set) set.call(this, v);
        }});
    }
    // la misma en el prototipo de cada una de esas etiquetas ("a area option")
    function defEn(etiquetas, nombre, get, set) {
        etiquetas.split(' ').forEach(function (e) { def(nombre, get, set, proto(e)); });
    }
    // Un accesor sin getter que una página pone en el prototipo de sus elementos sobre una propiedad de los nodos que
    // tiene getter (style...) se queda con el de los nodos: YouTube define así style en cada componente suyo
    // (Object.defineProperty(Z.prototype, 'style', {set: ..., get: undefined})) y luego le pone estilos a uno con
    // el.style.cssText = ...: "cannot set property 'cssText' of undefined", y su diálogo de cookies se quedaba debajo
    // de su fondo, sin posición ni z-index (tarea 38c5)
    (function () {
        var definir = Object.defineProperty, definirVarias = Object.defineProperties;
        function arreglar(o, k, d) {
            if (!d || d.get !== undefined || typeof d.set != 'function' || o === N || !N.isPrototypeOf(o)) return d;
            var nativo = Object.getOwnPropertyDescriptor(N, k);
            if (!nativo || !nativo.get) return d;
            var r = {};
            for (var p in d) r[p] = d[p];
            r.get = nativo.get;
            return r;
        }
        Object.defineProperty = function (o, k, d) { return definir(o, k, arreglar(o, k, d)); };
        Object.defineProperties = function (o, ds) {
            if (!ds || typeof ds != 'object' || o === N || !N.isPrototypeOf(o)) return definirVarias(o, ds);
            var r = {};
            Reflect.ownKeys(ds).forEach(function (k) { if (Object.prototype.propertyIsEnumerable.call(ds, k)) r[k] = arreglar(o, k, ds[k]); });
            return definirVarias(o, r);
        };
    })();
    N.hasChildNodes = function () { return this.childNodes.length > 0; };
    // (con {composed: true}, y en isConnected, se sale de una raíz de sombra por su host: lo de dentro de la sombra de un
    // elemento de la página está conectado; DOM "shadow-including root"; WPT domparsing positional-methods)
    N.getRootNode = function (o) {
        var n = this, cruzar = !!(o && o.composed);
        for (;;) {
            while (n.parentNode) n = n.parentNode;
            if (cruzar && n.nodeType == 11 && n.host) { n = n.host; continue; }
            return n;
        }
    };
    // (Text: el texto de los Text de al lado, seguidos, en orden; DOM)
    def('wholeText', function () {
        var t = this.nodeType;
        if (t != 3 && t != 4) return undefined;
        var a = this, r = '';
        while (a.previousSibling && (a.previousSibling.nodeType == 3 || a.previousSibling.nodeType == 4)) a = a.previousSibling;
        for (; a && (a.nodeType == 3 || a.nodeType == 4); a = a.nextSibling) r += a.data;
        return r;
    });
    def('isConnected', function () {
        var n = this;
        for (;;) {
            while (n.parentNode) n = n.parentNode;
            if (n.nodeType == 11 && n.host) { n = n.host; continue; }
            return n.nodeType == 9;
        }
    });
    // (en la página que se ve; isConnected vale también en un documento aparte o en el de un marco, donde no corren
    // <script> ni se cargan marcos)
    function enPagina(n) { return n.isConnected && n.getRootNode({composed: true}) === document; }
    // Shadow DOM: la raíz de sombra es un fragmento colgado de su anfitrión (__dashweb_sombra): se pinta en lugar de sus
    // hijos, con sus propias hojas (tarea 81a)
    var CON_SOMBRA = ' article aside blockquote body div footer h1 h2 h3 h4 h5 h6 header main nav p section span ';
    N.attachShadow = function attachShadow(o) {
        if (arguments.length < 1 || o === null || typeof o != 'object' || o.mode === undefined) throw new TypeError("Failed to execute 'attachShadow' on 'Element': Failed to read the 'mode' property from 'ShadowRootInit': Required member is undefined.");
        var modo = String(o.mode), reparto = o.slotAssignment === undefined ? 'named' : String(o.slotAssignment), nom = this.localName;
        if (modo != 'open' && modo != 'closed') throw new TypeError("Failed to execute 'attachShadow' on 'Element': The provided value '" + modo + "' is not a valid enum value of type ShadowRootMode.");
        if (reparto != 'named' && reparto != 'manual') throw new TypeError("Failed to execute 'attachShadow' on 'Element': The provided value '" + reparto + "' is not a valid enum value of type SlotAssignmentMode.");
        if (this.nodeType != 1 || this.namespaceURI != 'http://www.w3.org/1999/xhtml' || CON_SOMBRA.indexOf(' ' + nom + ' ') < 0 && !ce_nombre(nom))
            throw errorDom("Failed to execute 'attachShadow' on 'Element': This element does not support attachShadow", 'NotSupportedError');
        var def = ce.n && ce_def(this);
        if (def && def.sinSombra) throw errorDom("Failed to execute 'attachShadow' on 'Element': attachShadow() is disabled by disabledFeatures static field.", 'NotSupportedError');
        var ya = this.__sombra;
        if (ya && ya.__declarada && ya.mode == modo) { ya.__declarada = false; while (ya.firstChild) ya.removeChild(ya.firstChild); return ya; }
        if (ya) throw errorDom("Failed to execute 'attachShadow' on 'Element': Shadow root cannot be created on a host which already hosts a shadow tree.", 'NotSupportedError');
        haySombras = true;
        var r = document.createDocumentFragment();
        Object.defineProperty(r, 'host', {value: this});
        Object.defineProperty(r, 'mode', {value: modo});
        Object.defineProperty(r, 'slotAssignment', {value: reparto});
        ['delegatesFocus', 'clonable', 'serializable'].forEach(function (k) { Object.defineProperty(r, k, {value: !!o[k]}); });
        Object.defineProperty(r, 'cloneNode', {value: function () { throw errorDom("Failed to execute 'cloneNode' on 'Node': ShadowRoot nodes are not clonable.", 'NotSupportedError'); }, configurable: true});
        // (ShadowRoot es NonElementParentNode: getElementById busca dentro de ella)
        Object.defineProperty(r, 'getElementById', {value: function (id) {
            var res = null;
            (function bus(n) { for (var c = n.firstElementChild; c && !res; c = c.nextElementSibling) { if (c.id === String(id)) res = c; else bus(c); } })(this);
            return res;
        }, configurable: true, writable: true});
        // (también la cerrada, para las reacciones de customElements: lo de dentro de la sombra entra y sale con él)
        Object.defineProperty(this, '__sombra', {value: r, configurable: true});
        // (y en el DOM de Tachyon: lo de dentro se pinta en lugar de los hijos del anfitrión; tarea 81a)
        __dashweb_sombra(this, r);
        Object.defineProperty(r, 'activeElement', {configurable: true, get: function () {
            var a = document.activeElement && focoEn;
            if (!a || !raizSombra(a)) return null;
            a = reapuntar(a, r);
            return a.getRootNode() === r ? a : null;
        }});
        Object.defineProperty(r, 'elementFromPoint', {configurable: true, value: function (x, y) { return enPunto(r, x, y, arguments.length); }});
        Object.defineProperty(r, 'elementsFromPoint', {configurable: true, value: function (x, y) { return enPuntoTodos(r, x, y, arguments.length); }});
        return r;
    };
    // <template shadowrootmode="open"> (HTML, "declarative shadow DOM"): al leer una página (o con setHTMLUnsafe), lo de
    // dentro es la sombra del elemento que lo contiene
    function sombrasDeclaradas(raiz) {
        Array.prototype.slice.call(raiz.querySelectorAll('template[shadowrootmode]')).forEach(function (t) {
            var h = t.parentNode, m = String(t.getAttribute('shadowrootmode')).toLowerCase(), r;
            if (!h || h.nodeType != 1 || h.__sombra || m != 'open' && m != 'closed') return;
            try {
                r = h.attachShadow({mode: m, delegatesFocus: t.hasAttribute('shadowrootdelegatesfocus'), clonable: t.hasAttribute('shadowrootclonable'),
                    serializable: t.hasAttribute('shadowrootserializable')});
            } catch (e) { return; }
            Object.defineProperty(r, '__declarada', {value: true, writable: true});
            var c = t.content;
            h.removeChild(t);
            while (c.firstChild) r.appendChild(c.firstChild);
            sombrasDeclaradas(r);
        });
    }
    N.setHTMLUnsafe = function setHTMLUnsafe(h) {
        var d = this.localName == 'template' ? this.content : this;
        this.innerHTML = String(h);
        sombrasDeclaradas(d);
    };
    N.getHTML = function getHTML(o) {
        var con = !!(o && o.serializableShadowRoots), dadas = o && o.shadowRoots ? Array.from(o.shadowRoots) : [];
        if (!haySombras || !con && !dadas.length) return this.innerHTML;
        // (cada sombra que toca, como su <template> al principio de su anfitrión, en una copia)
        function copia(a) {
            var b = a.cloneNode(false), h, s = a.__sombra, t;
            if (s && (con && s.serializable || dadas.indexOf(s) >= 0)) {
                t = document.createElement('template');
                t.setAttribute('shadowrootmode', s.mode);
                [['delegatesFocus', 'shadowrootdelegatesfocus'], ['serializable', 'shadowrootserializable'], ['clonable', 'shadowrootclonable']].forEach(function (p) { if (s[p[0]]) t.setAttribute(p[1], ''); });
                for (h = s.firstChild; h; h = h.nextSibling) t.content.appendChild(copia(h));
                b.appendChild(t);
            }
            for (h = a.firstChild; h; h = h.nextSibling) b.appendChild(copia(h));
            return b;
        }
        var f = document.createElement('div'), yo = this;
        if (yo.nodeType == 1 && yo.__sombra) return copia(yo).innerHTML;
        for (var h = yo.firstChild; h; h = h.nextSibling) f.appendChild(copia(h));
        return f.innerHTML;
    };
    g.Document.parseHTMLUnsafe = function parseHTMLUnsafe(h) {
        var d = new g.DOMParser().parseFromString(String(h), 'text/html');
        sombrasDeclaradas(d);
        return d;
    };
    Object.defineProperty(N, 'shadowRoot', {configurable: true, enumerable: true, get: function () {
        if (this.nodeType != 1) return undefined;
        var r = this.__sombra;
        return r && r.mode == 'open' ? r : null;
    }});
    N.closest = function (s) {
        for (var n = this; n && n.nodeType == 1; n = n.parentNode) if (n.matches(s)) return n;
        return null;
    };
    // Geometría de la última maqueta (tarea 37b): __dashweb_caja(n) da [x, y, ancho, alto] en la página (null si no
    // se maquetó) y __dashweb_vista() [ancho, alto, desplazamiento, alto de la página] de lo que se ve
    function vista() {
        var v = __dashweb_vista();
        return {ancho: v[0] || 640, alto: v[1] || 480, desde: pedido !== null ? pedido : v[2] || 0, total: v[3] || 0};
    }
    function esRaiz(el) { return el === document.documentElement || el === document.body || el === document.scrollingElement; }
    function rect(x, y, w, h) {
        return {x: x, y: y, left: x, top: y, width: w, height: h, right: x + w, bottom: y + h,
                toJSON: function () { return {x: x, y: y, left: x, top: y, width: w, height: h, right: x + w, bottom: y + h}; }};
    }
    g.DOMRect = function (x, y, w, h) { return rect(x || 0, y || 0, w || 0, h || 0); };
    Object.defineProperty(document, 'scrollingElement', {get: function () { return document.documentElement; }, configurable: true});
    N.getBoundingClientRect = function () {
        var c = __dashweb_caja(this);
        if (!c) return rect(0, 0, this.offsetWidth, this.offsetHeight);
        // (la página de un <iframe> no se desplaza con la de fuera, sino dentro de él)
        var enMarco = marcosPintados && this.ownerDocument !== document && this.ownerDocument && this.ownerDocument.defaultView;
        var desde = enMarco ? (enMarco.frameElement ? __dashweb_marco_desde(enMarco.frameElement) : 0) :
            marcosPintados && this.ownerDocument !== document ? 0 : vista().desde, pega = 0;
        if (c.length > 7) pega = Math.max(0, Math.min(desde + c[6] - c[5], c[7] - c[5]));
        return rect(c[0], c[1] + pega - (c[4] ? 0 : desde), c[2], c[3]);
    };
    N.getClientRects = function () {
        var r = this.getBoundingClientRect();
        return r.width || r.height ? [r] : [];
    };
    // (null en body, html y lo fijo, como en un navegador: el sticky-sidebar de amigatronics.com sube por offsetParent
    // hasta null, y body daba body: un bucle sin fin; tarea 55)
    def('offsetParent', function () {
        if (this === document.body || this === document.documentElement) return null;
        if (!__dashweb_caja(this) && !this.offsetWidth) return null;
        if (getComputedStyle(this).position == 'fixed') return null;
        // (por el árbol que se pinta, con las sombras: el que está en una que este nodo no ve, no vale; CSSOM View)
        for (var p = padrePintado(this); p && p.nodeType == 1; p = padrePintado(p)) {
            if (p === document.body) return p;
            var pos = getComputedStyle(p).position;
            if (pos && pos != 'static' && (!haySombras || reapuntar(p, this) === p)) return p;
        }
        return document.body;
    });
    function padrePintado(n) {
        var p = n.parentNode;
        if (!haySombras || !p) return p;
        if (p.__sombra) return slotDe(n);
        return p.nodeType == 11 && p.host || p;
    }
    function desdePadre(el, i) {
        // (el de body es siempre 0; CSSOM View: quien suma por offsetParent contaba dos veces su margen)
        if (el === document.body) return 0;
        var c = __dashweb_caja(el);
        if (!c) return 0;
        var op = el.offsetParent, pc = op && op !== document.body ? __dashweb_caja(op) : null;
        // (desde el borde de su relleno, no desde el de su caja: CSSOM View)
        return c[i] - (pc ? pc[i] + bordeDe(op, i ? 'top' : 'left') : 0);
    }
    def('offsetLeft', function () { return desdePadre(this, 0); });
    def('offsetTop', function () { return desdePadre(this, 1); });
    def('scrollTop', function () { return esRaiz(this) ? vista().desde : 0; },
        function (v) { if (esRaiz(this)) g.scrollTo(0, +v || 0); });
    def('scrollLeft', function () { return 0; }, function () {});
    function bordeDe(el, l) { return __dashweb_desborde(el, l == 'top' ? 2 : l == 'right' ? 3 : l == 'bottom' ? 4 : 5) || 0; }
    // (lo que va en línea y no es una imagen o un control no tiene client*: 0)
    function enLinea(el) { return calc(el, 'display') == 'inline' && !/^(img|input|select|textarea|button|video|canvas|iframe|svg|object|embed)$/.test(el.localName); }
    def('clientTop', function () { return enLinea(this) ? 0 : bordeDe(this, 'top'); });
    def('clientLeft', function () { return enLinea(this) ? 0 : bordeDe(this, 'left'); });
    function dentro(el, i) {
        if (enLinea(el)) return 0;
        return Math.max(0, i ? el.offsetHeight - bordeDe(el, 'top') - bordeDe(el, 'bottom') : el.offsetWidth - bordeDe(el, 'left') - bordeDe(el, 'right'));
    }
    // scrollWidth y scrollHeight: hasta donde llega lo de dentro, y al menos lo que se ve (en una caja que recorta, con
    // su relleno de abajo o de la derecha tras lo que va en el flujo)
    function desplazable(el, i) {
        var v = dentro(el, i), c = v && __dashweb_caja(el), f = c ? __dashweb_desborde(el, i) : null;
        return f === null ? v : Math.max(v, f);
    }
    def('scrollWidth', function () { return esRaiz(this) ? vista().ancho : desplazable(this, 0); });
    def('scrollHeight', function () { return esRaiz(this) ? Math.max(vista().total, vista().alto) : desplazable(this, 1); });
    // (la raíz de un <iframe> que se pinta: lo que se ve de él, el hueco sin su borde ni su relleno; si no, -1)
    function huecoDe(el, lado, a, b) {
        var d = marcosPintados && el.localName == 'html' ? el.ownerDocument : document;
        var fe = d !== document && d.documentElement === el && d.defaultView && d.defaultView.frameElement;
        if (!fe) return -1;
        var cs = g.getComputedStyle(fe), r = fe['offset' + lado];
        [a, b].forEach(function (l) { r -= (parseFloat(cs['border' + l + 'Width']) || 0) + (parseFloat(cs['padding' + l]) || 0); });
        return Math.max(0, Math.round(r));
    }
    def('clientWidth', function () { var h = huecoDe(this, 'Width', 'Left', 'Right'); return this === document.documentElement ? vista().ancho : h >= 0 ? h : dentro(this, 0); });
    def('clientHeight', function () { var h = huecoDe(this, 'Height', 'Top', 'Bottom'); return this === document.documentElement ? vista().alto : h >= 0 ? h : dentro(this, 1); });
    // Desplazar desde el JavaScript (tarea 37c): queda pedido en __dashweb_desplazar y dashweb lo aplica al volver;
    // mientras, scrollY ya dice el nuevo. Al moverse la vista, dashweb llama a __dashweb_desplazado (evento scroll).
    var pedido = null;
    function desplazarA(y) {
        y = Math.round(+y || 0);
        var v = vista(), max = Math.max(0, v.total - v.alto);
        if (y > max) y = max;
        if (y < 0) y = 0;
        pedido = y;
        g.__dashweb_desplazar = y;
    }
    function arriba(x, y) { return x !== null && typeof x == 'object' ? x.top : y; }
    N.scrollIntoView = function (o) {
        var c = __dashweb_caja(this);
        if (!c) return;
        // (en la página de un marco, dentro de él)
        var fm = marcosPintados && this.ownerDocument !== document && this.ownerDocument.defaultView && this.ownerDocument.defaultView.frameElement;
        if (fm) { __dashweb_marco_desde(fm, Math.max(0, Math.round(c[1]))); return; }
        var v = vista(), y = c[1], b = o !== null && typeof o == 'object' ? o.block : o === false ? 'end' : 'start';
        if (b == 'center') y = c[1] + c[3] / 2 - v.alto / 2;
        else if (b == 'end') y = c[1] + c[3] - v.alto;
        else if (b == 'nearest') {
            if (c[1] >= v.desde && c[1] + c[3] <= v.desde + v.alto) return;
            y = c[1] < v.desde ? c[1] : c[1] + c[3] - v.alto;
        }
        desplazarA(y);
    };
    N.scrollTo = N.scroll = function (x, y) { if (esRaiz(this)) g.scrollTo(x, y); };
    N.scrollBy = function (x, y) { if (esRaiz(this)) g.scrollBy(x, y); };
    g.__dashweb_desplazado = function () {
        pedido = null;
        despachar(document, new Ev('scroll', {bubbles: true}));
    };
    // (DOM, "convert nodes into a node": lo que no es un nodo, a texto, también null y undefined; con varios, juntos en
    // un DocumentFragment, que se mete de una vez y se comprueba entero)
    function unNodo(lista, d) {
        d = d.nodeType == 9 ? d : d.ownerDocument || document;
        var ns = [].map.call(lista, function (a) { return esNodo(a) ? a : d.createTextNode(String(a)); });
        if (ns.length == 1) return ns[0];
        var f = d.createDocumentFragment();
        ns.forEach(function (n) { meterAntes(f, n, null); });
        return f;
    }
    // append, before, remove... con los insertBefore y removeChild del preludio (prim, al final del MutationObserver),
    // no con los de la página: el polyfill de customElements envuelve los dos y, si unos llaman a los otros, cada
    // movimiento le llegaba dos veces (en un navegador no se llaman): el buscador de YouTube se pintaba dos veces
    // (tarea 38c9)
    var prim = {ins: N.insertBefore, rem: N.removeChild, rep: N.replaceChild};
    function meterAntes(p, n, ref) { return prim.ins.call(p, n, ref || null); }
    // ("pre-insert": primero las comprobaciones, con su HierarchyRequestError o NotFoundError)
    function preMeter(p, n, ref) { validoMeter(n, p, ref || null); return meterAntes(p, n, ref); }
    // (el hermano de antes o de después que no está entre los que se meten: "viable sibling")
    function viable(y, lista, atras) {
        var de = [].filter.call(lista, esNodo), h = atras ? y.previousSibling : y.nextSibling;
        while (h && de.indexOf(h) >= 0) h = atras ? h.previousSibling : h.nextSibling;
        return h;
    }
    N.append = function () { preMeter(this, unNodo(arguments, this), null); };
    N.prepend = function () { preMeter(this, unNodo(arguments, this), this.firstChild); };
    N.before = function () {
        var p = this.parentNode;
        if (!p) return;
        var v = viable(this, arguments, true), n = unNodo(arguments, p);
        preMeter(p, n, v ? v.nextSibling : p.firstChild);
    };
    N.after = function () {
        var p = this.parentNode;
        if (!p) return;
        var v = viable(this, arguments, false);
        preMeter(p, unNodo(arguments, p), v);
    };
    N.replaceWith = function () {
        var p = this.parentNode;
        if (!p) return;
        var v = viable(this, arguments, false), n = unNodo(arguments, p);
        if (this.parentNode === p) prim.rep.call(p, n, this);
        else preMeter(p, n, v);
    };
    N.remove = function () { if (this.parentNode) prim.rem.call(this.parentNode, this); };
    // (insertAdjacentElement y Text: una posición que no es de las cuatro, SyntaxError; antes o después sin padre, null)
    function posAdyacente(donde) {
        donde = String(donde).toLowerCase();
        if (!/^(beforebegin|afterbegin|beforeend|afterend)$/.test(donde))
            g.__dashweb_lanzar('SyntaxError', "The value provided ('" + donde + "') is not one of 'beforeBegin', 'afterBegin', 'beforeEnd', or 'afterEnd'.");
        return donde;
    }
    N.insertAdjacentElement = function (donde, e) {
        donde = posAdyacente(donde);
        if ((donde == 'beforebegin' || donde == 'afterend') && !this.parentNode) return null;
        if (donde == 'beforebegin') meterAntes(this.parentNode, e, this);
        else if (donde == 'afterbegin') meterAntes(this, e, this.firstChild);
        else if (donde == 'beforeend') meterAntes(this, e, null);
        else meterAntes(this.parentNode, e, this.nextSibling);
        return e;
    };
    N.insertAdjacentText = function (donde, t) {
        donde = posAdyacente(donde);
        t = (this.ownerDocument || document).createTextNode(t);
        if (donde == 'afterbegin') meterAntes(this, t, this.firstChild);
        else if (donde == 'beforeend') meterAntes(this, t, null);
        else if (this.parentNode) meterAntes(this.parentNode, t, donde == 'beforebegin' ? this : this.nextSibling);
    };
    // append, prepend, before, after y replaceWith con HTML y HTMLUnsafe (HTML, 2025): el HTML en un fragmento, como el
    // innerHTML de un <template>; las seguras quitan los <script>, los on... y lo de sanitizer.removeElements; las
    // Unsafe con {runScripts: true} los ejecutan (un <script> nuevo por cada uno). before, after y replaceWith, sin
    // padre no hacen nada; con un documento, un fragmento suelto o <html> de padre, HierarchyRequestError
    (function () {
        // (con el contexto de donde va, como el innerHTML: en un <div>, un <td> se pierde; en una tabla, un <select> o un
        // <template>, el analizador de <template>; WPT domparsing positional-methods)
        var CTX_TEMPLATE = /^(table|thead|tbody|tfoot|tr|colgroup|select|optgroup|head|template)$/;
        function fragmento(html, inseguro, op, ctx) {
            var f, quitar = inseguro ? [] : ['script'];
            if (ctx && ctx.nodeType == 11 && ctx.host) ctx = ctx.host;
            if (ctx && ctx.nodeType == 1 && !CTX_TEMPLATE.test(ctx.localName)) {
                var dv = document.createElement('div');
                dv.innerHTML = String(html);
                f = document.createDocumentFragment();
                while (dv.firstChild) f.appendChild(dv.firstChild);
            } else {
                var t = document.createElement('template');
                t.innerHTML = String(html);
                f = t.content;
            }
            var san = op && op.sanitizer;
            if (san && Array.isArray(san.removeElements))
                san.removeElements.forEach(function (x) { x = typeof x == 'string' ? x : x && x.name; if (x && /^[\w-]+$/.test(x)) quitar.push(x); });
            if (quitar.length) Array.prototype.slice.call(f.querySelectorAll(quitar.join(','))).forEach(function (e) { e.parentNode.removeChild(e); });
            if (!inseguro) Array.prototype.forEach.call(f.querySelectorAll('*'), function (e) {
                Array.prototype.slice.call(e.attributes).forEach(function (a) { if (/^on/i.test(a.name)) e.removeAttribute(a.name); });
            });
            // (sin runScripts, sus <script> ya empezados: al meterlos no corren; WPT domparsing positional-methods)
            if (inseguro && !(op && op.runScripts)) Array.prototype.forEach.call(f.querySelectorAll('script'), function (v) {
                if (!v.__dashweb_hecho) { Object.defineProperty(v, '__dashweb_hecho', {value: true}); scriptsInertes++; }
            });
            if (inseguro && op && op.runScripts) Array.prototype.slice.call(f.querySelectorAll('script')).forEach(function (v) {
                var n = document.createElement('script');
                Array.prototype.forEach.call(v.attributes, function (a) { n.setAttribute(a.name, a.value); });
                n.text = v.text;
                v.parentNode.replaceChild(n, v);
            });
            return f;
        }
        function padre(n) {
            var p = n.parentNode;
            if (!p) return null;
            if (p.nodeType == 9 || (p.nodeType == 11 && !p.host && !p.__plantilla) || (p.nodeType == 1 && p.localName == 'html'))
                g.__dashweb_lanzar('HierarchyRequestError', 'The parent is not a valid context for parsing HTML.');
            return p;
        }
        function dentro(n) { return n.nodeType == 1 && n.localName == 'template' ? n.content : n; }
        // (appendHTML y prependHTML en un <html>, aunque esté suelto, HierarchyRequestError)
        function esHtml(n) {
            if (n.nodeType == 1 && n.localName == 'html' && n.namespaceURI == 'http://www.w3.org/1999/xhtml')
                g.__dashweb_lanzar('HierarchyRequestError', 'The element is not a valid context for parsing HTML.');
        }
        // (las seguras sobre un <script> de HTML o de SVG, o con uno de padre, no hacen nada: HTML, whatwg/html#12753;
        // WPT domparsing positional-html-into-script-safe)
        function esScript(n) {
            return !!n && n.nodeType == 1 && n.localName == 'script' &&
                (n.namespaceURI == 'http://www.w3.org/1999/xhtml' || n.namespaceURI == 'http://www.w3.org/2000/svg');
        }
        [['', false], ['Unsafe', true]].forEach(function (v) {
            var suf = v[0], ins = v[1];
            N['appendHTML' + suf] = function (h, op) { if (!ins && esScript(this)) return; esHtml(this); dentro(this).appendChild(fragmento(h, ins, op, this)); };
            N['prependHTML' + suf] = function (h, op) { if (!ins && esScript(this)) return; esHtml(this); var d = dentro(this); d.insertBefore(fragmento(h, ins, op, this), d.firstChild); };
            N['beforeHTML' + suf] = function (h, op) { var p = padre(this); if (p && !(!ins && esScript(p))) p.insertBefore(fragmento(h, ins, op, p), this); };
            N['afterHTML' + suf] = function (h, op) { var p = padre(this); if (p && !(!ins && esScript(p))) p.insertBefore(fragmento(h, ins, op, p), this.nextSibling); };
            N['replaceWithHTML' + suf] = function (h, op) { var p = padre(this); if (p && !(!ins && esScript(p))) p.replaceChild(fragmento(h, ins, op, p), this); };
        });
        // insertAdjacentHTML (DOM Parsing): el HTML con el contexto de donde va (antes o después, el padre; sin padre o con
        // el documento, NoModificationAllowedError; dentro de un <html> o con un fragmento de padre, un <body>); sus
        // <script>, ya empezados: al meterlos en otro sitio no corren (WPT domparsing insert_adjacent_html e
        // insert-adjacent-parent-errors)
        N.insertAdjacentHTML = function (donde, html) {
            donde = posAdyacente(donde);
            var fuera = donde == 'beforebegin' || donde == 'afterend', ctx = fuera ? this.parentNode : this;
            if (fuera && (!ctx || ctx.nodeType == 9))
                g.__dashweb_lanzar('NoModificationAllowedError', "Failed to execute 'insertAdjacentHTML' on 'Element': The element has no parent.");
            if (ctx.nodeType != 1 || (ctx.localName == 'html' && ctx.namespaceURI == 'http://www.w3.org/1999/xhtml'))
                ctx = {nodeType: 1, localName: 'body'};
            this.insertAdjacentElement(donde, fragmento(html, true, null, ctx));
        };
        // outerHTML = html (DOM Parsing): sin padre, nada; con un documento de padre, NoModificationAllowedError; si no,
        // el elemento se cambia por el HTML leído con el contexto del padre (de un fragmento, un <body>); sus <script>,
        // ya empezados, como los de innerHTML. Antes no tenía setter (WPT domparsing outerhtml-02 y 03)
        var dOuter = Object.getOwnPropertyDescriptor(N, 'outerHTML');
        if (dOuter && dOuter.get && !dOuter.set) Object.defineProperty(N, 'outerHTML', {get: dOuter.get, configurable: true,
            enumerable: dOuter.enumerable, set: function (v) {
                if (!__dashweb_es_nodo(this)) { Object.defineProperty(this, 'outerHTML', {value: v, writable: true, enumerable: true, configurable: true}); return; }
                var p = this.parentNode;
                if (!p) return;
                if (p.nodeType == 9) g.__dashweb_lanzar('NoModificationAllowedError', "Failed to set the 'outerHTML' property on 'Element': This element's parent is of type '#document'.");
                p.replaceChild(fragmento(v === null ? '' : String(v), true, null, p.nodeType == 11 && !p.host ? {nodeType: 1, localName: 'body'} : p), this);
            }});
        // setHTML: los hijos, cambiados por el HTML seguro (como appendHTML tras vaciarlo)
        N.setHTML = function (h, op) {
            if (esScript(this)) return;
            var d = dentro(this);
            while (d.firstChild) d.removeChild(d.firstChild);
            d.appendChild(fragmento(h, false, op, this));
        };
    })();
    N.getAttributeNames = function () { return this.attributes.map(function (a) { return a.name; }); };
    N.toggleAttribute = function (a, si) {
        if (si === undefined) si = !this.hasAttribute(a);
        if (si) this.setAttribute(a, ''); else this.removeAttribute(a);
        return si;
    };
    N.getAttributeNS = function (ns, a) { return this.getAttribute(a); };
    N.setAttributeNS = function (ns, a, v) { this.setAttribute(a, v); };
    N.removeAttributeNS = function (ns, a) { this.removeAttribute(a); };
    N.hasAttributes = function () { return this.attributes.length > 0; };
    // los nodos de atributo ({name, value} de attributes): React los quita uno a uno al rehacer un elemento cuando el
    // HTML del servidor no cuadra (tachyon.freemem.space: "not a function" y la página entera fuera)
    N.getAttributeNode = function (n) {
        var v = this.getAttribute(n);
        return v === null ? null : {name: String(n).toLowerCase(), localName: String(n).toLowerCase(), value: v, ownerElement: this, specified: true};
    };
    N.removeAttributeNode = function (a) { this.removeAttribute(a.name); return a; };
    // attributes vivo, como el NamedNodeMap de los navegadores: su length y sus índices son los de ahora (el de C da
    // una copia). React lo lee una vez y quita atributos hasta que length es 0: con la copia, un bucle sin fin
    // (tachyon.freemem.space: la página entera parada, sin hidratar)
    var copiaAtributos = Object.getOwnPropertyDescriptor(N, 'attributes').get;
    Object.defineProperty(N, 'attributes', {configurable: true, enumerable: true, get: function () {
        var el = this;
        if (el.nodeType !== 1) return copiaAtributos.call(el);
        if (!el.__atributos) {
            // (sobre un objeto, no un Array: el length de un Array no se puede esconder de ownKeys; WPT
            // namednodemap-supported-property-names)
            // (la copia de C, la misma mientras no cambie el DOM: cada length y cada [i] la pedían entera, y recorrer
            // los atributos de 200 elementos costaba 3 s en la máquina RTG; tarea 61)
            var copia = null, version = -1;
            var copiaAtr = function () {
                var v = __dashweb_version();
                if (v !== version) { copia = copiaAtributos.call(el); version = v; }
                return copia;
            };
            Object.defineProperty(el, '__atributos', {configurable: true, enumerable: false, value: new Proxy({}, {
                get: function (t, k) {
                    var lista = copiaAtr();
                    if (k === 'length') return lista.length;
                    if (typeof k === 'string' && /^[0-9]+$/.test(k)) return lista[+k] && g.__dashweb_attr_ns(el, lista[+k]);
                    if (k === 'item') return function (i) { return lista[i] ? g.__dashweb_attr_ns(el, lista[i]) : null; };
                    if (k === 'getNamedItem') return function (n) { return el.getAttributeNode(n); };
                    if (k === 'setNamedItem') return function (a) { return el.setAttributeNode(a); };
                    if (k === 'removeNamedItem') return function (n) { var a = el.getAttributeNode(n); el.removeAttribute(n); return a; };
                    var v = lista[k];
                    if (typeof v === 'function') return v.bind(lista);
                    if (v === undefined && typeof k === 'string' && el.hasAttribute(k)) return el.getAttributeNode(k);
                    return v;
                },
                has: function (t, k) { return k in copiaAtr(); },
                // los índices y los nombres de los atributos (como en los navegadores)
                ownKeys: function () {
                    var lista = copiaAtr(), r = [], i;
                    for (i = 0; i < lista.length; i++) r.push(String(i));
                    for (i = 0; i < lista.length; i++) if (r.indexOf(lista[i].name) < 0) r.push(lista[i].name);
                    return r;
                },
                getOwnPropertyDescriptor: function (t, k) {
                    var lista = copiaAtr();
                    if (typeof k === 'string' && /^[0-9]+$/.test(k)) {
                        return +k < lista.length ? {value: g.__dashweb_attr_ns(el, lista[+k]), writable: false, enumerable: true, configurable: true} : undefined;
                    }
                    return typeof k === 'string' && el.hasAttribute(k) ? {value: el.getAttributeNode(k), writable: false, enumerable: false, configurable: true} : undefined;
                }
            })});
        }
        return el.__atributos;
    }});
    N.setAttributeNode = function (a) {
        var antes = this.getAttributeNode(a.name);
        this.setAttribute(a.name, a.value);
        return antes;
    };
    def('innerText', function () { return this.textContent; }, function (v) { this.textContent = v; });
    // HTMLCollection (src_c/tachyon.c, viva; tarea 41d): se recorre como un Array (for...of), sin forEach; children es
    // siempre la misma
    HTMLCollection.prototype[Symbol.iterator] = Array.prototype.values;
    // NodeList: no había (y el polyfill de siempre, "if (window.NodeList && !NodeList.prototype.forEach)", y quien
    // pregunta instanceof NodeList daban ReferenceError). childNodes es una lista viva de src_c/tachyon.c (la misma
    // colección que children, con este prototipo); las de querySelectorAll son Arrays. El prototipo hereda de
    // Array.prototype (forEach, item...) e instanceof dice true con un Array (WPT dom/nodes)
    function NodeList() { throw new TypeError('Illegal constructor'); }
    NodeList.prototype = Object.create(Array.prototype, {constructor: {value: NodeList, writable: true, configurable: true}});
    NodeList.prototype.item = function (i) { return this[i >>> 0] || null; };
    Object.defineProperty(NodeList.prototype, Symbol.toStringTag, {value: 'NodeList', configurable: true});
    Object.defineProperty(NodeList, Symbol.hasInstance, {value: function (o) {
        return this === NodeList ? Array.isArray(o) || NodeList.prototype.isPrototypeOf(o) : Function.prototype[Symbol.hasInstance].call(this, o);
    }});
    g.NodeList = NodeList;
    (function () {
        var hijos = Object.getOwnPropertyDescriptor(N, 'children').get, de = new WeakMap();
        def('children', function () {
            var c = de.get(this);
            if (!c) { c = hijos.call(this); de.set(this, c); }
            return c;
        });
    })();
    def('childElementCount', function () { return this.children.length; });
    def('firstElementChild', function () { return this.children[0] || null; });
    def('lastElementChild', function () { var c = this.children; return c[c.length - 1] || null; });
    def('title', function () { return this.getAttribute('title') || ''; }, function (v) { this.setAttribute('title', v); });

    // atributos que se leen como propiedades
    // (las de todos los elementos, sin etiquetas; las demás, en las suyas)
    var MEDIOS = 'audio video', FORMULARIO = 'button fieldset input label legend object output select textarea option';
    [['name', 'a button fieldset form iframe img input map meta object output param select slot textarea embed frame'],
     ['href', 'a area link base'], ['src', 'img script iframe embed video audio source track input frame'],
     ['alt', 'img area input'], ['rel', 'a area link form'], ['target', 'a area form base'],
     ['placeholder', 'input textarea'], ['lang'], ['dir'], ['action', 'form'], ['method', 'form'], ['role'],
     ['width', 'img canvas video iframe embed object input source'],
     ['height', 'img canvas video iframe embed object input source'], ['htmlFor:for', 'label output'],
     ['accessKey:accesskey'], ['tabIndex:tabindex'], ['slot'], ['content', 'meta'], ['charset', 'meta script'],
     ['media', 'link style source meta'], ['download', 'a area'], ['hreflang', 'a link'],
     ['label', 'option optgroup track'], ['pattern', 'input'], ['accept', 'input'],
     ['autocomplete', 'input form select textarea'], ['enctype', 'form'], ['srcset', 'img source'],
     ['sizes', 'img source link'], ['loading', 'img iframe'], ['crossOrigin:crossorigin', 'img script link ' + MEDIOS],
     ['integrity', 'script link'], ['referrerPolicy:referrerpolicy', 'a area img iframe link script'],
     ['httpEquiv:http-equiv', 'meta'], ['ping', 'a area']].forEach(function (q) {
        var k = q[0], en = q[1];
        var p = k.split(':'), a = p[1] || p[0];
        var completa = p[0] == 'href' || p[0] == 'src' || p[0] == 'action';
        (en ? defEn.bind(null, en) : def)(p[0], function () {
            var v = this.getAttribute(a);
            if (p[0] == 'tabIndex') return v === null ? -1 : +v;
            if (v === null) return p[0] == 'action' && this.localName == 'form' ? String(document.URL || '') : '';
            // href, src y action se leen como dirección completa, como en los navegadores (Next.js hace
            // new URL(document.currentScript.src))
            if (completa) { try { return new URL(v, String(document.baseURI || location.href)).href; } catch (e) { return v; } }
            return v;
        }, function (v) { this.setAttribute(a, v); });
    });
    defEn('img', 'complete', function () {
        return (!this.getAttribute('src') && !this.getAttribute('srcset')) || this.__img === imgClave(this);
    });
    defEn('img', 'naturalWidth', function () { return this.__img === imgClave(this) ? this.__nw : 0; });
    defEn('img', 'naturalHeight', function () { return this.__img === imgClave(this) ? this.__nh : 0; });
    // img.decode(): cuando ya está (se decodifica al llegar) o, si no llega o no tiene, EncodingError
    proto('img').decode = function decode() {
        var n = this;
        return new Promise(function (si, no) {
            function mal() { no(new g.DOMException('The source image cannot be decoded.', 'EncodingError')); }
            if (!n.getAttribute('src') && !n.getAttribute('srcset')) return mal();
            if (n.complete) return n.naturalWidth > 0 ? si() : mal();
            function fin(e) {
                n.removeEventListener('load', fin); n.removeEventListener('error', fin);
                if (e.type == 'load') si(); else mal();
            }
            n.addEventListener('load', fin); n.addEventListener('error', fin);
        });
    };
    // una <img> con src fuera del documento (new Image()) también se carga y recibe load o error, como en los
    // navegadores: muchas webs miran así qué formatos hay (html5test esperaba los de webp, avif... sin fin; tarea 76b)
    (function () {
        var poner = N.setAttribute;
        N.setAttribute = function (k, v) {
            var r = poner.call(this, k, v);
            if (this.localName === 'img' && /^(src|srcset)$/i.test(String(k)) && !this.isConnected) __dashweb_img_suelta(this);
            return r;
        };
    })();
    // <video> y <audio> (HTMLMediaElement), como un navegador con un elemento sin nada que pueda reproducir (lo
    // reproduce Tachyon por su cuenta, lib/videos.dash): videoWidth y videoHeight 0, en pausa, sin duración. YouTube
    // saca la proporción de su vídeo de videoWidth/videoHeight (0 y 0 le dan 16:9) y, con undefined, el alto de su
    // reproductor salía NaN y medía 0 (tarea 64c)
    (function () {
        function m(el) {
            if (!el.__medio) Object.defineProperty(el, '__medio', {value: {t: 0, vol: 1, mudo: el.hasAttribute('muted'), vel: 1, velDef: 1, pausa: true}, configurable: true});
            return el.__medio;
        }
        function rangos() {
            function fuera() { throw new RangeError('Index out of range'); }
            return {length: 0, start: fuera, end: fuera};
        }
        defEn('video', 'videoWidth', function () { return 0; });
        defEn('video', 'videoHeight', function () { return 0; });
        [['readyState', 0], ['networkState', 0], ['ended', false], ['seeking', false], ['error', null], ['currentSrc', '']].forEach(function (p) {
            defEn('video audio', p[0], function () { return p[1]; });
        });
        defEn('video audio', 'duration', function () { return NaN; });
        defEn('video audio', 'paused', function () { return m(this).pausa; });
        [['currentTime', 't'], ['volume', 'vol'], ['playbackRate', 'vel'], ['defaultPlaybackRate', 'velDef']].forEach(function (p) {
            defEn('video audio', p[0], function () { return m(this)[p[1]]; }, function (v) { m(this)[p[1]] = +v || 0; });
        });
        defEn('video audio', 'muted', function () { return m(this).mudo; }, function (v) { m(this).mudo = !!v; });
        ['buffered', 'played', 'seekable'].forEach(function (k) { defEn('video audio', k, rangos); });
        ['video', 'audio'].forEach(function (t) {
            var P = proto(t);
            P.canPlayType = function () { return ''; };
            P.load = function () {};
            P.pause = function () { m(this).pausa = true; };
            P.play = function () {
                var E = g.DOMException || Error;
                return Promise.reject(new E('The element has no supported sources.', 'NotSupportedError'));
            };
        });
    })();
    var docInerte = null;
    // <template>: su content es un fragmento con sus hijos, como en un navegador (Polymer, en YouTube, clona
    // template.content y lo mete con appendChild: era el texto del atributo content de <meta> y daba "not a node";
    // tarea 38). Se lleva lo que tenga dentro cada vez que se pide (llegue del HTML o de un innerHTML de después).
    (function () {
        defEn('template', 'content', function () {
            // (el <template> de SVG o MathML no es de HTML: un elemento cualquiera; WPT domparsing svg-template)
            if (this.parentNode && this.namespaceURI != 'http://www.w3.org/1999/xhtml') return undefined;
            var f = this.__contenido;
            if (!f) {
                f = document.createDocumentFragment();
                // (su documento es otro, sin ventana: lo de dentro no se mejora ni corre hasta que sale de ahí)
                if (!docInerte) docInerte = document.implementation.createDocument('http://www.w3.org/1999/xhtml', 'html', null);
                Object.defineProperty(f, '__doc', {value: docInerte, writable: true, configurable: true});
                Object.defineProperty(this, '__contenido', {value: f, configurable: true});
                Object.defineProperty(f, '__plantilla', {value: this, configurable: true});
            }
            while (this.firstChild) f.appendChild(this.firstChild);
            return f;
        });
        var clonar = N.cloneNode;
        // (las sombras con clonable: true se copian con su anfitrión)
        function sombrasClonadas(a, b, hondo) {
            var s = a.__sombra;
            if (s && s.clonable && !b.__sombra) {
                var r = b.attachShadow({mode: s.mode, clonable: true, delegatesFocus: s.delegatesFocus, serializable: s.serializable, slotAssignment: s.slotAssignment});
                for (var h = s.firstChild; h; h = h.nextSibling) r.appendChild(h.cloneNode(true));
            }
            if (hondo) for (var x = a.firstElementChild, y = b.firstElementChild; x && y; x = x.nextElementSibling, y = y.nextElementSibling) sombrasClonadas(x, y, true);
        }
        N.cloneNode = function (hondo) {
            // (un documento: otro aparte, del mismo tipo, con copias de sus hijos; WPT dom/events Event-dispatch-bubbles)
            if (this.nodeType == 9) {
                var d = document.implementation.createHTMLDocument('');
                while (d.firstChild) d.removeChild(d.firstChild);
                if (hondo) for (var h = this.firstChild; h; h = h.nextSibling) d.appendChild(h.cloneNode(true));
                ['URL', 'documentURI', 'contentType', 'characterSet', 'charset', 'inputEncoding', 'compatMode'].forEach(function (k) {
                    var v = this[k];
                    if (typeof v == 'string') Object.defineProperty(d, k, {value: v, writable: true, configurable: true});
                }, this);
                return d;
            }
            var c = clonar.call(this, hondo), este = this;
            if (hondo && this.localName == 'template' && this.__contenido) c.content.appendChild(this.__contenido.cloneNode(true));
            // (el nombre que puso createElementNS y los apuntes de los atributos con espacio de nombres, también;
            // WPT dom/nodes Node-cloneNode)
            if (Object.prototype.hasOwnProperty.call(this, 'tagName')) ['prefix', 'tagName', 'nodeName', 'localName', 'namespaceURI'].forEach(function (k) {
                var d = Object.getOwnPropertyDescriptor(este, k);
                if (d) Object.defineProperty(c, k, d);
            });
            if (this.__ans) {
                Object.defineProperty(c, '__ans', {value: Object.create(null), configurable: true});
                for (var k in this.__ans) c.__ans[k] = this.__ans[k];
            }
            // (el clon de un <script> ya empezado, también: los de DOMParser no corren al pasarlos a la página con
            // cloneNode o importNode; solo se mira si DOMParser marcó alguno; WPT domparsing xml-scripting-support-disabled)
            if (scriptsInertes) {
                if (this.__dashweb_hecho) Object.defineProperty(c, '__dashweb_hecho', {value: true});
                else if (hondo && this.nodeType != 3 && c.getElementsByTagName) {
                    var sa = this.getElementsByTagName('script'), sb = c.getElementsByTagName('script');
                    for (var si = 0; si < sa.length && si < sb.length; si++) {
                        if (sa[si].__dashweb_hecho && !sb[si].__dashweb_hecho) Object.defineProperty(sb[si], '__dashweb_hecho', {value: true});
                    }
                }
            }
            // (el clon de un elemento propio se mejora, como lo que hace el analizador)
            if (this.__is !== undefined) ce_poner(c, '__is', this.__is);
            var dq = (this.__doc || docInerte) && this.ownerDocument;
            if (dq && dq !== document) ce_poner(c, '__doc', dq);
            if (haySombras && this.nodeType == 1) sombrasClonadas(this, c, hondo);
            if (ce && ce.n) ce_puestos(c, false, true);
            return c;
        };
    })();
    // (cuántos <script> marcó DOMParser como ya empezados: con 0, cloneNode no los busca)
    var scriptsInertes = 0;
    // una sola página: traer un nodo es clonarlo
    // (y pasa a ser de este documento: lo de un <template>, ya con sus elementos propios mejorados)
    document.importNode = function (n, hondo) {
        var c = n.cloneNode(!!hondo);
        if (c.nodeType != 2 && c.ownerDocument !== this) {
            ce_poner(c, '__doc', this === document ? undefined : this);
            if (ce.n) ce_puestos(c, false, true);
        }
        return c;
    };
    // (sale de donde estaba y pasa a ser de este documento, con lo de dentro: __doc, para mientras esté suelto; un
    // documento no se adopta, y una raíz de sombra tampoco; WPT Document-adoptNode, adoption)
    document.adoptNode = function (n) {
        if (arguments.length < 1 || !esNodo(n)) throw new TypeError("Failed to execute 'adoptNode' on 'Document': parameter 1 is not of type 'Node'.");
        if (n.nodeType == 9) g.__dashweb_lanzar('NotSupportedError', 'The node provided is of type \'#document\', which may not be adopted.');
        if (esSombra(n)) g.__dashweb_lanzar('HierarchyRequestError', 'The node provided is a shadow root, which may not be adopted.');
        if (n.parentNode) n.parentNode.removeChild(n);
        var dv = n.ownerDocument;
        if (dv !== this)
            try { Object.defineProperty(n, '__doc', {value: this === document ? undefined : this, writable: true, configurable: true}); } catch (e) {}
        if (ce.n && dv !== this) { var l = []; ce_adoptados(n, dv, this, l); ce_vaciar(l); }
        return n;
    };
    // las partes de la dirección de un enlace (a.hash, a.pathname...: HTMLHyperlinkElementUtils)
    function urlEnlace(el) {
        var v = el.getAttribute('href');
        if (v === null) return null;
        try { return new URL(v, String(document.baseURI || location.href)); } catch (e) { return null; }
    }
    ['protocol', 'host', 'hostname', 'port', 'pathname', 'search', 'hash', 'origin', 'username', 'password'].forEach(function (k) {
        // (solo en <a> y <area>: ShadyDOM pone fragmento.host = el elemento de su raíz de sombra; tarea 38)
        // (HTML: sin href o con una dirección que no se analiza, protocol ":" y lo demás "", y los setters no hacen
        // nada; WPT url/a-element)
        defEn('a area', k, function () {
            var u = urlEnlace(this);
            if (u === null) return k == 'protocol' ? ':' : '';
            return u[k];
        }, function (v) {
            if (k == 'origin') return;
            var u = urlEnlace(this);
            if (u === null) return;
            u[k] = v;
            this.setAttribute('href', u.href);
        });
    });
    defEn('a button embed input link object ol ul li menu script source style select textarea', 'type', function () {
        var v = this.getAttribute('type');
        return v !== null ? v.toLowerCase() : this.localName == 'input' ? 'text' : this.localName == 'button' ? 'submit' : '';
    }, function (v) { this.setAttribute('type', v); });
    [['disabled', 'button fieldset input optgroup option select textarea link style'], ['defaultSelected:selected', 'option'],
     ['readOnly:readonly', 'input textarea'], ['multiple', 'input select'], ['required', 'input select textarea'],
     ['hidden'], ['autofocus'], ['async', 'script'], ['defer', 'script'], ['noValidate:novalidate', 'form'],
     ['open', 'details dialog'], ['reversed', 'ol'], ['controls', MEDIOS], ['autoplay', MEDIOS], ['loop', MEDIOS], ['muted', MEDIOS]].forEach(function (q) {
        var p = q[0].split(':'), a = p[1] || p[0];
        (q[1] ? defEn.bind(null, q[1]) : def)(p[0], function () { return this.hasAttribute(a); },
            function (v) { if (v) this.setAttribute(a, ''); else this.removeAttribute(a); });
    });
    // (con setter: React los pone al montar un <input>, y en modo estricto asignar a uno sin setter es un error que
    // tiraba la página entera; tarea 37h)
    defEn('input', 'defaultChecked', function () { return this.hasAttribute('checked'); },
        function (v) { if (v) this.setAttribute('checked', ''); else this.removeAttribute('checked'); });
    delete N.defaultValue;
    function textoSuyo(n) { var t = ''; for (var h = n.firstChild; h; h = h.nextSibling) if (h.nodeType == 3 || h.nodeType == 4) t += h.data; return t; }
    defEn('input', 'defaultValue', function () { return this.getAttribute('value') || ''; }, function (v) { this.setAttribute('value', String(v)); });
    defEn('textarea', 'defaultValue', function () { return textoSuyo(this); }, function (v) { this.textContent = String(v); });
    defEn('textarea', 'textLength', function () { return this.value.length; });
    // <output>: su value es su texto; el de partida se guarda al cambiarlo
    defEn('output', 'value', function () { return this.textContent; }, function (v) {
        if (this.__defecto === undefined) Object.defineProperty(this, '__defecto', {value: this.textContent, writable: true, configurable: true});
        this.textContent = String(v);
    });
    defEn('output', 'defaultValue', function () { return this.__defecto === undefined ? this.textContent : this.__defecto; }, function (v) {
        if (this.__defecto === undefined) this.textContent = String(v); else this.__defecto = String(v);
    });
    [['size', 'select', 0], ['size', 'input', 20], ['cols', 'textarea', 20], ['rows', 'textarea', 2]].forEach(function (q) {
        defEn(q[1], q[0], function () { var m = /^[ \t\n\f\r]*\+?(\d+)/.exec(this.getAttribute(q[0]) || ''); return m && (+m[1] > 0 || !q[2]) && +m[1] < 2147483648 ? +m[1] : q[2]; },
            function (v) {
                v = v >>> 0;
                if (!v && this.localName == 'input') g.__dashweb_lanzar('IndexSizeError', "The value provided is 0, which is an invalid size.");
                this.setAttribute(q[0], String(v && v < 2147483648 ? v : q[2]));
            });
    });
    // Las listas vivas de los formularios (__dashweb_lista, src_c/tachyon.c), siempre la misma para cada elemento
    var LISTAS = new WeakMap();
    function listaViva(el, clase, sel) {
        var m = LISTAS.get(el), k = clase + (sel || '');
        if (!m) LISTAS.set(el, m = {});
        return m[k] || (m[k] = sel === undefined ? __dashweb_lista(el, clase) : __dashweb_lista(el, clase, sel));
    }
    function clase(nombre, padre) {
        var F = {[nombre]: function () { throw new TypeError('Illegal constructor'); }}[nombre];
        F.prototype = Object.create(padre.prototype, {constructor: {value: F, writable: true, configurable: true}});
        Object.defineProperty(F.prototype, Symbol.toStringTag, {value: nombre, configurable: true});
        Object.defineProperty(g, nombre, {value: F, writable: true, configurable: true});
        return F;
    }
    function accesor(o, k, get, set) { Object.defineProperty(o, k, {get: get, set: set, enumerable: true, configurable: true}); }
    var OPS = clase('HTMLOptionsCollection', HTMLCollection).prototype, DUENO = new WeakMap();
    var CAMPOS = clase('HTMLFormControlsCollection', HTMLCollection).prototype, RADIOS = clase('RadioNodeList', NodeList).prototype;
    PT['#opciones'] = OPS;
    PT['#campos'] = CAMPOS;
    function opciones(s) { var o = __dashweb_lista(s); if (!DUENO.has(o)) DUENO.set(o, s); return o; }
    // varios campos con el mismo nombre: una RadioNodeList viva; del documento, una HTMLCollection
    PT['#varios'] = function (n, k) {
        var m = LISTAS.get(n), hay = m && m['9' + k];
        if (hay) return hay;
        if (n.nodeType == 9) return listaViva(n, 8, k);
        var l = listaViva(n, 9, k);
        Object.setPrototypeOf(l, RADIOS);
        return l;
    };
    accesor(RADIOS, 'value', function () {
        for (var i = 0; i < this.length; i++) if (this[i].localName == 'input' && this[i].type == 'radio' && this[i].checked) return this[i].getAttribute('value') === null ? 'on' : this[i].value;
        return '';
    }, function (v) {
        v = String(v);
        for (var i = 0; i < this.length; i++) {
            var e = this[i], a = e.getAttribute('value');
            if (e.localName == 'input' && e.type == 'radio' && (a === null ? 'on' : a) == v) { e.checked = true; return; }
        }
    });
    CAMPOS.namedItem = function (k) {
        k = String(k);
        var v = k && !/^\d+$/.test(k) ? Object.getOwnPropertyDescriptor(this, k) : null;
        if (v) return v.value;
        return HTMLCollection.prototype.namedItem.call(this, k);
    };
    // select.length = n: quita las que sobran o añade vacías
    function largoSelect(s, n) {
        var o = opciones(s), k = o.length;
        n = n >>> 0;
        if (n > k) { if (n > 100000) return; for (; k < n; k++) s.appendChild(document.createElement('option')); }
        else while (k > n) { k--; N.remove.call(o[k]); }
    }
    PT['#poner'] = function (s, i, v) {
        var o = opciones(s);
        if (v === null || v === undefined) { if (i < o.length) N.remove.call(o[i]); return; }
        if (!(v instanceof HTMLOptionElement)) throw new TypeError("Failed to set an indexed property on 'HTMLOptionsCollection': parameter 2 is not of type 'HTMLOptionElement'.");
        if (i > o.length) largoSelect(s, i);
        if (i < o.length) o[i].parentNode.replaceChild(v, o[i]); else s.appendChild(v);
    };
    function anadir(s, el, antes) {
        if (!(el instanceof HTMLOptionElement) && !(el instanceof HTMLOptGroupElement)) throw new TypeError("Failed to execute 'add' on 'HTMLSelectElement': The provided value is not of type '(HTMLOptGroupElement or HTMLOptionElement)'.");
        if (antes !== null && antes !== undefined && typeof antes != 'object') antes = opciones(s)[antes | 0] || null;
        if (N.contains.call(el, s)) g.__dashweb_lanzar('HierarchyRequestError', 'The new child element contains the parent.');
        if (antes) {
            if (antes === s || !s.contains(antes)) g.__dashweb_lanzar('NotFoundError', 'The node before which the new node is to be inserted is not a child of this node.');
            if (antes === el) return;
            antes.parentNode.insertBefore(el, antes);
        } else s.appendChild(el);
    }
    function elegida(s) {
        var o = opciones(s), l = listaViva(s, 7);
        return l.length ? Array.prototype.indexOf.call(o, l[0]) : -1;
    }
    function elegir(s, i) {
        var o = opciones(s)[i];
        __dashweb_sin_opcion(s);
        if (i >= 0 && o) o.selected = true;
    }
    accesor(OPS, 'length', function () { return Object.getOwnPropertyDescriptor(HTMLCollection.prototype, 'length').get.call(this); },
        function (n) { largoSelect(DUENO.get(this), n); });
    OPS.add = function (el, antes) { anadir(DUENO.get(this), el, antes); };
    OPS.remove = function (i) { var o = this[i | 0]; if (o && (i | 0) >= 0) N.remove.call(o); };
    accesor(OPS, 'selectedIndex', function () { return elegida(DUENO.get(this)); }, function (i) { elegir(DUENO.get(this), i | 0); });
    defEn('select', 'options', function () { return opciones(this); }, function () {});
    defEn('datalist', 'options', function () { return listaViva(this, 6); });
    defEn('select', 'selectedIndex', function () { return elegida(this); }, function (i) { elegir(this, i | 0); });
    defEn('select', 'selectedOptions', function () { return listaViva(this, 7); });
    defEn('a area option script title', 'text', function () { return this.textContent; }, function (v) { this.textContent = v; });
    // (con form="id", el de ese id de su árbol, si está en la página; si no, el que lo contiene)
    // (el de una <option>, el de su <select>; el de una <legend>, el de su <fieldset>; formulario_de de lib/formularios.dash)
    function formDe(el) {
        if (el.localName == 'option') { el = selectDe(el); if (!el) return null; }
        else if (el.localName == 'legend') { el = el.parentNode; if (!el || el.localName != 'fieldset') return null; }
        return __dashweb_form_de(el);
    }
    function selectDe(o) {
        var grupo = false;
        for (var p = o.parentNode; p; p = p.parentNode) {
            var n = p.localName;
            if (n == 'select') return p;
            if (n == 'option' || n == 'datalist' || n == 'hr' || (n == 'optgroup' && grupo)) return null;
            if (n == 'optgroup') grupo = true;
        }
        return null;
    }
    defEn(FORMULARIO, 'form', function () { return formDe(this); });
    // (selected de un option: si está elegido, como checked; el atributo es defaultSelected; tarea 41c)
    (function () {
        var m = Object.getOwnPropertyDescriptor(N, 'checked');
        if (m) defEn('option', 'selected', m.get, m.set);
    })();
    // option: su texto sin <script> y con los blancos juntos, su label y su sitio
    (function () {
        function junta(n) {
            var t = '';
            for (var h = n.firstChild; h; h = h.nextSibling) {
                if (h.nodeType == 3 || h.nodeType == 4) t += h.data;
                else if (h.nodeType == 1 && !(h.localName == 'script' && /^http:\/\/www\.w3\.org\/(1999\/xhtml|2000\/svg)$/.test(h.namespaceURI))) t += junta(h);
            }
            return t;
        }
        defEn('option', 'text', function () { return junta(this).replace(/[ \t\n\f\r]+/g, ' ').replace(/^ | $/g, ''); }, function (v) { this.textContent = v; });
        defEn('option', 'label', function () { var v = this.getAttribute('label'); return v === null ? this.text : v; }, function (v) { this.setAttribute('label', v); });
        defEn('option', 'value', function () { var v = this.getAttribute('value'); return v === null ? this.text : v; }, function (v) { this.setAttribute('value', v); });
        defEn('option', 'index', function () { var s = selectDe(this); return s ? Math.max(0, Array.prototype.indexOf.call(opciones(s), this)) : 0; });
    })();
    // form.elements y fieldset.elements: vivas, por posición y por name o id (form.campo y form[0], en src_c/tachyon.c)
    defEn('form', 'elements', function () { return __dashweb_lista(this); });
    defEn('fieldset', 'elements', function () {
        var l = listaViva(this, 5);
        if (Object.getPrototypeOf(l) !== HTMLCollection.prototype) Object.setPrototypeOf(l, HTMLCollection.prototype);
        return l;
    });
    defEn('fieldset', 'type', function () { return 'fieldset'; });
    defEn('output', 'type', function () { return 'output'; });
    defEn('select', 'type', function () { return this.multiple ? 'select-multiple' : 'select-one'; });
    defEn('textarea', 'type', function () { return 'textarea'; });
    defEn('form', 'length', function () { return __dashweb_lista(this).length; });
    defEn('select', 'length', function () { return opciones(this).length; }, function (n) { largoSelect(this, n); });
    proto('form')[Symbol.iterator] = proto('select')[Symbol.iterator] = Array.prototype.values;
    proto('select').add = function (el, antes) { anadir(this, el, antes); };
    proto('select').remove = function (i) {
        if (arguments.length == 0) { if (this.parentNode) this.parentNode.removeChild(this); return; }
        opciones(this).remove(i);
    };
    proto('select').item = function (i) { return opciones(this).item(i); };
    proto('select').namedItem = function (k) { return opciones(this).namedItem(k); };
    // los atributos con unos pocos valores
    function elige(etiquetas, k, a, vale, falta, mal) {
        defEn(etiquetas, k, function () {
            var v = this.getAttribute(a);
            if (v === null) return falta;
            v = v.toLowerCase();
            return vale.indexOf(v) >= 0 ? v : mal;
        }, function (v) { this.setAttribute(a, v); });
    }
    var ENC = ['application/x-www-form-urlencoded', 'multipart/form-data', 'text/plain'], MET = ['get', 'post', 'dialog'];
    elige('form', 'method', 'method', MET, 'get', 'get');
    elige('form', 'enctype', 'enctype', ENC, ENC[0], ENC[0]);
    elige('form', 'encoding', 'enctype', ENC, ENC[0], ENC[0]);
    elige('button input', 'formMethod', 'formmethod', MET, '', 'get');
    elige('button input', 'formEnctype', 'formenctype', ENC, '', ENC[0]);
    elige('button', 'type', 'type', ['submit', 'reset', 'button'], 'submit', 'submit');
    elige('input', 'type', 'type', ['hidden', 'text', 'search', 'tel', 'url', 'email', 'password', 'date', 'month', 'week', 'time',
        'datetime-local', 'number', 'range', 'color', 'checkbox', 'radio', 'file', 'submit', 'image', 'reset', 'button'], 'text', 'text');
    // autocomplete: en un <form>, on u off; en un campo, sus palabras si valen (HTML, "autofill")
    elige('form', 'autocomplete', 'autocomplete', ['on', 'off'], 'on', 'on');
    (function () {
        var NORMAL = ('name honorific-prefix given-name additional-name family-name honorific-suffix nickname username new-password ' +
            'current-password one-time-code organization-title organization street-address address-line1 address-line2 address-line3 ' +
            'address-level4 address-level3 address-level2 address-level1 country country-name postal-code cc-name cc-given-name ' +
            'cc-additional-name cc-family-name cc-number cc-exp cc-exp-month cc-exp-year cc-csc cc-type transaction-currency ' +
            'transaction-amount language bday bday-day bday-month bday-year sex url photo').split(' ');
        var CONTACTO = ('tel tel-country-code tel-national tel-area-code tel-local tel-local-prefix tel-local-suffix tel-extension ' +
            'email impp').split(' ');
        defEn('input select textarea', 'autocomplete', function () {
            var v = this.getAttribute('autocomplete');
            if (v === null) return '';
            var l = v.toLowerCase().split(/[ \t\n\f\r]+/).filter(Boolean), i = l.length - 1, r;
            if (i < 0) return '';
            if (l[i] == 'on' || l[i] == 'off') return l.length > 1 || (this.localName == 'input' && this.type == 'hidden') ? '' : l[i];
            r = l[i];
            if (r == 'webauthn') { if (--i < 0) return r; r = l[i] + ' ' + r; }
            var c = CONTACTO.indexOf(l[i]) >= 0;
            if (!c && NORMAL.indexOf(l[i]) < 0) return '';
            i--;
            if (c && i >= 0 && /^(home|work|mobile|fax|pager)$/.test(l[i])) r = l[i--] + ' ' + r;
            if (i >= 0 && /^(shipping|billing)$/.test(l[i])) r = l[i--] + ' ' + r;
            if (i >= 0 && l[i].slice(0, 8) == 'section-') r = l[i--] + ' ' + r;
            return i < 0 ? r : '';
        }, function (v) { this.setAttribute('autocomplete', v); });
    })();
    // <meter> y <progress>: sus números, dentro de sus límites
    (function () {
        function num(el, a, falta) {
            var m = /^[ \t\n\f\r]*([-+]?(?:\d+(?:\.\d+)?|\.\d+)(?:[eE][-+]?\d+)?)/.exec(el.getAttribute(a) || '');
            return m && isFinite(+m[1]) ? +m[1] : falta;
        }
        function poner(a) {
            return function (v) { v = +v; if (!isFinite(v)) throw new TypeError("Failed to set the '" + a + "' property: The provided double value is non-finite."); this.setAttribute(a, String(v)); };
        }
        function entre(v, a, b) { return v < a ? a : v > b ? b : v; }
        var M = {
            min: function (e) { return num(e, 'min', 0); },
            max: function (e) { return Math.max(M.min(e), num(e, 'max', 1)); },
            value: function (e) { return entre(num(e, 'value', 0), M.min(e), M.max(e)); },
            low: function (e) { return entre(num(e, 'low', M.min(e)), M.min(e), M.max(e)); },
            high: function (e) { return entre(num(e, 'high', M.max(e)), M.low(e), M.max(e)); },
            optimum: function (e) { return entre(num(e, 'optimum', (M.min(e) + M.max(e)) / 2), M.min(e), M.max(e)); }
        };
        Object.keys(M).forEach(function (k) { defEn('meter', k, function () { return M[k](this); }, poner(k)); });
        function pmax(e) { var m = num(e, 'max', 1); return m > 0 ? m : 1; }
        defEn('progress', 'max', function () { return pmax(this); }, function (v) { v = +v; if (!isFinite(v)) poner('max').call(this, v); if (v > 0) this.setAttribute('max', String(v)); });
        defEn('progress', 'value', function () { return entre(num(this, 'value', 0), 0, pmax(this)); }, poner('value'));
        defEn('progress', 'position', function () { return this.hasAttribute('value') ? this.value / this.max : -1; });
    })();

    // Worker (tarea 76): el script va en un contexto de QuickJS aparte (__dashweb_reino, src_c/tachyon.c), con su
    // global (self, postMessage, onmessage, importScripts, close, los temporizadores, fetch, XMLHttpRequest...); los
    // mensajes, copiados de un contexto al otro como con structuredClone y entregados después. Corre por turnos con la
    // página (no a la vez: el Amiga tiene una CPU), y a lo más 8 por página
    (function () {
        var COMPARTIDO = ['fetch', 'XMLHttpRequest', 'Headers', 'Request', 'Response', 'TextEncoder', 'TextDecoder', 'atob',
            'btoa', 'Blob', 'File', 'FileReader', 'URL', 'URLSearchParams', 'performance', 'crypto', 'AbortController',
            'AbortSignal', 'FormData', 'console', 'navigator', 'ImageData', 'indexedDB'];
        function Worker(url, opts) {
            if (!(this instanceof Worker)) throw new TypeError("Failed to construct 'Worker': Please use the 'new' operator.");
            var w = this, r = __dashweb_reino(), vivo = true, listo = false, pendientes = [], oyentes = {};
            if (!r) g.__dashweb_lanzar('NotSupportedError', 'No more workers can be started on this page.');
            url = new URL(String(url), String(document.baseURI || location.href)).href;
            var G = r.global;
            G.self = G;
            G.location = new URL(url);
            COMPARTIDO.forEach(function (k) { if (g[k] !== undefined) G[k] = g[k]; });
            G.name = opts && opts.name ? String(opts.name) : '';
            function despues(f, ms, args, rep) {
                var h = function () { if (vivo) f.apply(G, args); };
                return rep ? g.setInterval(h, ms) : g.setTimeout(h, ms);
            }
            G.setTimeout = function (f, ms) { return typeof f == 'function' ? despues(f, ms, [].slice.call(arguments, 2), false) : 0; };
            G.setInterval = function (f, ms) { return typeof f == 'function' ? despues(f, ms, [].slice.call(arguments, 2), true) : 0; };
            G.clearTimeout = G.clearInterval = function (id) { g.clearTimeout(id); };
            G.queueMicrotask = function (f) { Promise.resolve().then(function () { if (vivo) f(); }); };
            G.structuredClone = function (v) { return r.copiarDentro(v); };
            G.addEventListener = function (t, f) { var l = oyentes[t] || (oyentes[t] = []); if (l.indexOf(f) < 0) l.push(f); };
            G.removeEventListener = function (t, f) { var l = oyentes[t], i = l ? l.indexOf(f) : -1; if (i >= 0) l.splice(i, 1); };
            function error(e) {
                despachar(w, new g.ErrorEvent('error', {cancelable: true, message: e && e.message !== undefined ? String(e.message) : String(e), error: null, filename: url}));
            }
            function aWorker(t, ev) {
                var l = (oyentes[t] || []).slice();
                if (typeof G['on' + t] == 'function') l.unshift(G['on' + t]);
                l.forEach(function (h) {
                    try { if (typeof h == 'function') h.call(G, ev); else if (h && typeof h.handleEvent == 'function') h.handleEvent(ev); }
                    catch (e) { error(e); }
                });
            }
            G.postMessage = function (data) {
                if (!vivo) return;
                var c = r.copiarFuera(data);
                mensaje(function () { if (vivo) despachar(w, new g.MessageEvent('message', {data: c})); });
            };
            G.close = function () { terminar(); };
            G.importScripts = function () {
                for (var i = 0; i < arguments.length; i++) {
                    var u = new URL(String(arguments[i]), url).href, x = new g.XMLHttpRequest();
                    x.open('GET', u, false);
                    x.send();
                    if (x.status < 200 || x.status > 299) g.__dashweb_lanzar('NetworkError', "Failed to execute 'importScripts': The script at '" + u + "' failed to load.");
                    var e = r.evaluar(x.responseText, u);
                    if (e) throw new Error(e);
                }
            };
            function terminar() { if (!vivo) return; vivo = false; pendientes = []; r.cerrar(); }
            w.terminate = terminar;
            w.postMessage = function (data) {
                if (!vivo) return;
                var c = r.copiarDentro(data);
                var entregar = function () { if (vivo) aWorker('message', {type: 'message', data: c, target: G, currentTarget: G, origin: '', ports: [], source: null}); };
                if (listo) mensaje(entregar); else pendientes.push(entregar);
            };
            g.fetch(url).then(function (res) {
                if (!res.ok) throw new Error('HTTP ' + res.status);
                return res.text();
            }).then(function (codigo) {
                if (!vivo) return;
                var e = r.evaluar(codigo, url);
                if (e) error(e);
                listo = true;
                pendientes.forEach(function (f) { g.setTimeout(f, 0); });
                pendientes = [];
            }, function () {
                if (vivo) { despachar(w, new Ev('error', {cancelable: true})); terminar(); }
            });
        }
        Worker.prototype = Object.create(Destino.prototype);
        Worker.prototype.constructor = Worker;
        Worker.prototype.onmessage = Worker.prototype.onerror = Worker.prototype.onmessageerror = null;
        Worker.prototype[Symbol.toStringTag] = 'Worker';
        g.Worker = Worker;
    })();

    // contentEditable, isContentEditable y document.designMode (HTML, tarea 76): lo que dicen los atributos y el
    // documento (Tachyon aún no deja escribir en ellos)
    (function () {
        def('contentEditable', function () {
            var v = this.getAttribute('contenteditable');
            if (v === null) return 'inherit';
            v = v.toLowerCase();
            return v === '' || v == 'true' ? 'true' : v == 'false' ? 'false' : v == 'plaintext-only' ? 'plaintext-only' : 'inherit';
        }, function (v) {
            v = String(v).toLowerCase();
            if (v == 'inherit') this.removeAttribute('contenteditable');
            else if (v == 'true' || v == 'false' || v == 'plaintext-only') this.setAttribute('contenteditable', v);
            else g.__dashweb_lanzar('SyntaxError', "The value provided ('" + v + "') is not one of 'true', 'false', 'plaintext-only', or 'inherit'.");
        });
        def('isContentEditable', function () {
            for (var e = this; e && e.nodeType == 1; e = e.parentNode) {
                var v = e.getAttribute('contenteditable');
                if (v !== null) { v = v.toLowerCase(); if (v === '' || v == 'true' || v == 'plaintext-only') return true; if (v == 'false') return false; }
            }
            return !!(this.ownerDocument && this.ownerDocument.designMode == 'on');
        });
        // translate, spellcheck y draggable (HTML, tarea 76b): lo que dicen sus atributos, heredado de fuera los dos
        // primeros. Tachyon no traduce, no corrige ni arrastra, pero así lo leen y lo ponen las webs (y html5test)
        function heredado(e, a, si, no) {
            for (; e && e.nodeType == 1; e = e.parentNode) {
                var v = e.getAttribute(a);
                if (v !== null) { v = v.toLowerCase(); if (v === '' || v == si) return true; if (v == no) return false; }
            }
            return null;
        }
        def('translate', function () { return heredado(this, 'translate', 'yes', 'no') !== false; },
            function (v) { this.setAttribute('translate', v ? 'yes' : 'no'); });
        def('spellcheck', function () {
            var v = heredado(this, 'spellcheck', 'true', 'false');
            if (v !== null) return v;
            // (sin decir nada: sí en lo que se escribe, como Firefox)
            return this.localName == 'textarea' || (this.localName == 'input' && /^(text|search|url|email)?$/.test((this.getAttribute('type') || '').toLowerCase())) || this.isContentEditable;
        }, function (v) { this.setAttribute('spellcheck', v ? 'true' : 'false'); });
        def('draggable', function () {
            var v = (this.getAttribute('draggable') || '').toLowerCase();
            if (v == 'true') return true;
            if (v == 'false') return false;
            return this.localName == 'img' || (this.localName == 'a' && this.hasAttribute('href'));
        }, function (v) { this.setAttribute('draggable', v ? 'true' : 'false'); });
        var modo = 'off';
        Object.defineProperty(document, 'designMode', {configurable: true, get: function () { return modo; },
            set: function (v) { v = String(v).toLowerCase(); if (v == 'on' || v == 'off') modo = v; }});
    })();

    // === Formularios de HTML5 (tarea 76; html5test los mira): el valor saneado según el tipo, valueAsNumber y
    // valueAsDate, stepUp y stepDown, la validación (validity, checkValidity, reportValidity, setCustomValidity), la
    // selección de los campos de texto, indeterminate, files, list, labels y los form* de los botones ===
    (function () {
        var vd = Object.getOwnPropertyDescriptor(N, 'value');
        var CON_SELECCION = {text: 1, search: 1, url: 1, tel: 1, password: 1};
        var NUMERO = /^-?(?:\d+(?:\.\d+)?|\.\d+)(?:[eE][-+]?\d+)?$/;
        var COLOR = /^#[0-9a-fA-F]{6}$/;
        var CORREO = /^[a-zA-Z0-9.!#$%&'*+\/=?^_`{|}~-]+@[a-zA-Z0-9](?:[a-zA-Z0-9-]{0,61}[a-zA-Z0-9])?(?:\.[a-zA-Z0-9](?:[a-zA-Z0-9-]{0,61}[a-zA-Z0-9])?)*$/;
        var SALTOS = /[\r\n]/g, BORDES = /^[ \t\n\f\r]+|[ \t\n\f\r]+$/g;
        var DIA = 86400000;
        function dos(n, k) { var s = String(n); while (s.length < (k || 2)) s = '0' + s; return s; }
        function diasMes(y, m) { return m == 2 ? ((y % 4 == 0 && y % 100 != 0) || y % 400 == 0 ? 29 : 28) : [31, 0, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31][m - 1]; }
        function utc(y, m, d) { var t = new Date(0); t.setUTCFullYear(y, m - 1, d); t.setUTCHours(0, 0, 0, 0); return t.getTime(); }
        // cada tipo de fecha u hora: de texto a número (ms, o meses en month) y al revés; null si no vale
        function fecha(s) {
            var m = /^(\d{4,})-(\d\d)-(\d\d)$/.exec(s);
            if (!m || +m[1] < 1 || +m[2] < 1 || +m[2] > 12 || +m[3] < 1 || +m[3] > diasMes(+m[1], +m[2])) return null;
            return utc(+m[1], +m[2], +m[3]);
        }
        function hora(s) {
            var m = /^(\d\d):(\d\d)(?::(\d\d)(?:\.(\d{1,3}))?)?$/.exec(s);
            if (!m || +m[1] > 23 || +m[2] > 59 || (m[3] && +m[3] > 59)) return null;
            return ((+m[1] * 60 + +m[2]) * 60 + (+m[3] || 0)) * 1000 + (m[4] ? +(m[4] + '00').slice(0, 3) : 0);
        }
        function semanas(y) {
            var d = new Date(utc(y, 1, 1)).getUTCDay(), b = (y % 4 == 0 && y % 100 != 0) || y % 400 == 0;
            return d == 4 || (b && d == 3) ? 53 : 52;
        }
        function lunes1(y) { var t = utc(y, 1, 4), d = (new Date(t).getUTCDay() + 6) % 7; return t - d * DIA; }
        var TIPOS = {
            date: {leer: fecha, escribir: function (n) { var t = new Date(n); return dos(t.getUTCFullYear(), 4) + '-' + dos(t.getUTCMonth() + 1) + '-' + dos(t.getUTCDate()); }, paso: DIA, fecha: true},
            month: {leer: function (s) { var m = /^(\d{4,})-(\d\d)$/.exec(s); return !m || +m[1] < 1 || +m[2] < 1 || +m[2] > 12 ? null : (+m[1] - 1970) * 12 + +m[2] - 1; },
                escribir: function (n) { var y = Math.floor(n / 12) + 1970, m = n - (y - 1970) * 12 + 1; return dos(y, 4) + '-' + dos(m); }, paso: 1, meses: true, fecha: true},
            week: {leer: function (s) { var m = /^(\d{4,})-W(\d\d)$/.exec(s); return !m || +m[1] < 1 || +m[2] < 1 || +m[2] > semanas(+m[1]) ? null : lunes1(+m[1]) + (+m[2] - 1) * 7 * DIA; },
                escribir: function (n) {
                    var t = new Date(n), d = (t.getUTCDay() + 6) % 7, j = new Date(n - d * DIA + 3 * DIA), y = j.getUTCFullYear();
                    return dos(y, 4) + '-W' + dos(Math.floor((j.getTime() - lunes1(y) - 3 * DIA) / (7 * DIA)) + 1);
                }, paso: 7 * DIA, fecha: true},
            time: {leer: hora, escribir: function (n) {
                n = ((n % DIA) + DIA) % DIA;
                var s = dos(Math.floor(n / 3600000)) + ':' + dos(Math.floor(n / 60000) % 60), sg = Math.floor(n / 1000) % 60, ms = n % 1000;
                if (sg || ms) s += ':' + dos(sg) + (ms ? '.' + dos(ms, 3) : '');
                return s;
            }, paso: 60000, fecha: true},
            'datetime-local': {leer: function (s) { var p = /^([^T ]+)[T ]([^T ]+)$/.exec(s), f = p && fecha(p[1]), h = p && hora(p[2]); return f === null || h === null || !p ? null : f + h; },
                escribir: function (n) { return TIPOS.date.escribir(Math.floor(n / DIA) * DIA) + 'T' + TIPOS.time.escribir(n % DIA); }, paso: 60000},
            number: {leer: function (s) { return NUMERO.test(s) && isFinite(+s) ? +s : null; }, escribir: function (n) { return String(n); }, paso: 1},
            range: {leer: function (s) { return NUMERO.test(s) && isFinite(+s) ? +s : null; }, escribir: function (n) { return String(n); }, paso: 1}
        };
        function metodo(etiquetas, k, f) {
            etiquetas.split(' ').forEach(function (t) { Object.defineProperty(proto(t), k, {value: f, writable: true, configurable: true}); });
        }
        function tipo(el) { return el.localName == 'input' ? tipoDe(el) : ''; }
        function limite(el, k, t) { var v = el.getAttribute(k); var n = v === null ? null : TIPOS[t].leer(v); return n === null ? null : n; }
        // range: entre su mínimo (0) y su máximo (100), en su paso; sin valor, en medio
        function rango(el, n) {
            var min = limite(el, 'min', 'range'), max = limite(el, 'max', 'range');
            if (min === null) min = 0;
            if (max === null || max < min) max = Math.max(min, 100);
            if (n === null) n = max < min ? min : min + (max - min) / 2;
            n = Math.min(max, Math.max(min, n));
            var paso = pasoDe(el, 'range');
            if (paso) { n = min + Math.round((n - min) / paso) * paso; if (n > max) n -= paso; }
            return n;
        }
        function sanear(el, v) {
            var t = tipo(el);
            v = String(v);
            if (TIPOS[t]) {
                var n = TIPOS[t].leer(t == 'datetime-local' ? v : v);
                if (t == 'range') return String(rango(el, n));
                if (n === null) return '';
                return t == 'datetime-local' ? TIPOS[t].escribir(n) : (t == 'number' ? v : v);
            }
            if (t == 'color') return COLOR.test(v) ? v.toLowerCase() : '#000000';
            if (t == 'url' || t == 'email') return v.replace(SALTOS, '').replace(BORDES, '');
            if (CON_SELECCION[t]) return v.replace(SALTOS, '');
            return v;
        }
        Object.defineProperty(N, 'value', {configurable: true, enumerable: vd.enumerable,
            get: function () {
                var v = vd.get.call(this), n = this.localName;
                if (n == 'input' && tipo(this) == 'file') return this.files.length ? 'C:\\fakepath\\' + this.files[0].name : '';
                return n == 'input' ? sanear(this, v) : n == 'textarea' && v.indexOf('\r') >= 0 ? v.replace(/\r\n?/g, '\n') : v;
            },
            set: function (v) {
                var n = this.localName;
                if (n != 'input' && n != 'textarea') { vd.set.call(this, v); return; }
                if (v === null) v = '';
                if (n == 'input' && tipo(this) == 'file') {
                    if (String(v) !== '') g.__dashweb_lanzar('InvalidStateError', "Failed to set the 'value' property on 'HTMLInputElement': This input element accepts a filename, which may only be programmatically set to the empty string.");
                    this.files = listaFicheros([]);
                    return;
                }
                // (con otro valor, el cursor se va al final)
                var antes = conSeleccion(this) ? this.value : null;
                vd.set.call(this, n == 'input' ? sanear(this, v) : String(v));
                if (antes !== null && (v = this.value) !== antes) { var s = sel(this); s.i = s.f = v.length; s.d = 'none'; }
            }});
        // el paso: step (o el de su tipo), en las unidades de valueAsNumber; 0 con step="any"
        function pasoDe(el, t) {
            var s = el.getAttribute('step'), base = TIPOS[t].paso;
            if (s !== null && s.toLowerCase() == 'any') return 0;
            var n = s !== null && NUMERO.test(s) ? +s : 0;
            if (!(n > 0)) n = t == 'time' || t == 'datetime-local' ? 60 : 1;
            if (t == 'time' || t == 'datetime-local') return n * 1000;
            return t == 'date' ? n * DIA : t == 'week' ? n * 7 * DIA : n * (t == 'month' ? 1 : 1);
        }
        defEn('input', 'valueAsNumber', function () {
            var t = tipo(this);
            if (!TIPOS[t]) return NaN;
            var n = TIPOS[t].leer(this.value);
            return n === null ? NaN : n;
        }, function (n) {
            var t = tipo(this);
            if (!TIPOS[t]) g.__dashweb_lanzar('InvalidStateError', "This input element does not support Number values.");
            n = +n;
            this.value = isFinite(n) ? TIPOS[t].escribir(n) : '';
        });
        defEn('input', 'valueAsDate', function () {
            var t = tipo(this);
            if (!TIPOS[t] || !TIPOS[t].fecha) return null;
            var n = TIPOS[t].leer(this.value);
            if (n === null) return null;
            return new Date(TIPOS[t].meses ? utc(Math.floor(n / 12) + 1970, n % 12 + 1, 1) : n);
        }, function (d) {
            var t = tipo(this);
            if (!TIPOS[t] || !TIPOS[t].fecha) g.__dashweb_lanzar('InvalidStateError', "This input element does not support Date values.");
            if (d === null) { this.value = ''; return; }
            if (!(d instanceof Date)) throw new TypeError("The provided value is not a Date.");
            var n = d.getTime();
            if (TIPOS[t].meses) n = (d.getUTCFullYear() - 1970) * 12 + d.getUTCMonth();
            this.value = isFinite(n) ? TIPOS[t].escribir(n) : '';
        });
        function paso(el, k) {
            var t = tipo(el);
            if (!TIPOS[t]) g.__dashweb_lanzar('InvalidStateError', "This form element is not steppable.");
            var p = pasoDe(el, t);
            if (!p) g.__dashweb_lanzar('InvalidStateError', "This form element does not have an allowed value step.");
            var n = TIPOS[t].leer(el.value), min = limite(el, 'min', t), max = limite(el, 'max', t);
            if (n === null) n = t == 'range' ? rango(el, null) : 0;
            n += p * (k === undefined ? 1 : +k || 0);
            if (min !== null && n < min) n = min;
            if (max !== null && n > max) n = max;
            el.value = TIPOS[t].escribir(n);
        }
        metodo('input', 'stepUp', function (k) { paso(this, k); });
        metodo('input', 'stepDown', function (k) { paso(this, k === undefined ? -1 : -k); });
        [['min', 'input'], ['max', 'input'], ['step', 'input'], ['list:list', ''], ['dirName:dirname', 'input textarea'],
         ['wrap', 'textarea'], ['acceptCharset:accept-charset', 'form'], ['formEnctype:formenctype', 'input button'], ['formMethod:formmethod', 'input button'],
         ['formTarget:formtarget', 'input button']].forEach(function (q) {
            if (!q[1]) return;
            var p = q[0].split(':'), a = p[1] || p[0];
            defEn(q[1], p[0], function () { var v = this.getAttribute(a); return v === null ? '' : v; },
                function (v) { this.setAttribute(a, String(v)); });
        });
        defEn('input button', 'formNoValidate', function () { return this.hasAttribute('formnovalidate'); },
            function (v) { if (v) this.setAttribute('formnovalidate', ''); else this.removeAttribute('formnovalidate'); });
        defEn('input button', 'formAction', function () {
            var v = this.getAttribute('formaction');
            if (v === null) { var f = this.form; return f ? f.action : String(document.URL || ''); }
            try { return new URL(v, String(document.baseURI || location.href)).href; } catch (e) { return v; }
        }, function (v) { this.setAttribute('formaction', String(v)); });
        ['minLength:minlength', 'maxLength:maxlength'].forEach(function (k) {
            var p = k.split(':');
            defEn('input textarea', p[0], function () { var v = this.getAttribute(p[1]); return v !== null && /^\d+$/.test(v.trim()) ? +v : -1; },
                function (v) { v = +v; if (v < 0) g.__dashweb_lanzar('IndexSizeError', 'The value provided is negative.'); this.setAttribute(p[1], String(v | 0)); });
        });
        defEn('input', 'list', function () {
            var id = this.getAttribute('list'), d = id && this.isConnected ? this.getRootNode().getElementById(id) : null;
            return d && d.localName == 'datalist' ? d : null;
        });
        defEn('input', 'indeterminate', function () { return !!this.__indet; },
            function (v) { Object.defineProperty(this, '__indet', {value: !!v, writable: true, configurable: true}); });
        // files: una FileList (vacía mientras no se elija nada; la página puede poner la de un DataTransfer)
        defEn('input', 'files', function () {
            if (tipo(this) != 'file') return null;
            if (!this.__files) Object.defineProperty(this, '__files', {value: listaFicheros([]), writable: true, configurable: true});
            return this.__files;
        }, function (v) {
            if (tipo(this) != 'file' || v === null || v === undefined) return;
            if (!(v instanceof g.FileList)) throw new TypeError("Failed to set the 'files' property on 'HTMLInputElement': Failed to convert value to 'FileList'.");
            Object.defineProperty(this, '__files', {value: v, writable: true, configurable: true});
        });
        // labels: las <label> que lo nombran con for o lo llevan dentro
        var ETIQ = new WeakMap();
        defEn('button input meter output progress select textarea', 'labels', function () {
            var el = this, r = ETIQ.get(this);
            if (this.localName == 'input' && tipo(this) == 'hidden') return null;
            if (!r) {
                r = __dashweb_coleccion(this.isConnected ? this.getRootNode() : document, function (l) { return l.localName == 'label' && l.control === el; });
                Object.setPrototypeOf(r, NodeList.prototype);
                if (this.isConnected) ETIQ.set(this, r);
            }
            return r;
        });
        defEn('label', 'control', function () {
            var f = this.getAttribute('for');
            if (f !== null) { var e = this.ownerDocument.getElementById(f); return e && /^(button|input|meter|output|progress|select|textarea)$/.test(e.localName) && tipoDe(e) != 'hidden' ? e : null; }
            return this.querySelector('button, input:not([type=hidden]), meter, output, progress, select, textarea');
        });
        defEn('label', 'form', function () { var c = this.control; return c ? c.form : null; });
        // la selección de un campo de texto (sin caret de verdad: lo que pide la página)
        function conSeleccion(el) { return el.localName == 'textarea' || (el.localName == 'input' && CON_SELECCION[tipo(el)]); }
        function sel(el) { if (!el.__sel) Object.defineProperty(el, '__sel', {value: {i: 0, f: 0, d: 'none'}, configurable: true}); var s = el.__sel, n = String(el.value).length; if (s.i > n) s.i = n; if (s.f > n) s.f = n; return s; }
        [['selectionStart', 'i'], ['selectionEnd', 'f'], ['selectionDirection', 'd']].forEach(function (q) {
            defEn('input textarea', q[0], function () { return conSeleccion(this) ? sel(this)[q[1]] : null; }, function (v) {
                if (!conSeleccion(this)) g.__dashweb_lanzar('InvalidStateError', "The input element's type does not support selection.");
                var s = sel(this);
                if (q[1] == 'd') s.d = v == 'forward' || v == 'backward' ? v : 'none';
                else { s[q[1]] = Math.min(String(this.value).length, v >>> 0); if (s.f < s.i) { if (q[1] == 'i') s.f = s.i; else s.i = s.f; } }
            });
        });
        metodo('input textarea', 'setSelectionRange', function (i, f, d) {
            if (!conSeleccion(this)) g.__dashweb_lanzar('InvalidStateError', "The input element's type does not support selection.");
            var s = sel(this), n = String(this.value).length;
            var antes = s.i + ',' + s.f + s.d;
            s.i = Math.min(n, i >>> 0); s.f = Math.min(n, f >>> 0);
            if (s.f < s.i) s.i = s.f;
            s.d = d == 'forward' || d == 'backward' ? d : 'none';
            avisaSel(this, antes);
        });
        // (el evento select, después, si cambió)
        function avisaSel(el, antes) {
            var s = sel(el);
            if (antes != s.i + ',' + s.f + s.d) setTimeout(function () { despachar(el, confiar(new Ev('select', {bubbles: true}))); }, 0);
        }
        metodo('input textarea', 'setRangeText', function (texto, i, f, modo) {
            if (!conSeleccion(this)) g.__dashweb_lanzar('InvalidStateError', "The input element's type does not support selection.");
            if (arguments.length == 0) throw new TypeError("Failed to execute 'setRangeText': 1 argument required, but only 0 present.");
            if (arguments.length == 2) throw new TypeError("Failed to execute 'setRangeText': 3 arguments required, but only 2 present.");
            var s = sel(this), v = String(this.value), a = s.i, b = s.f, n = v.length;
            texto = String(texto);
            if (arguments.length == 1) { i = a; f = b; } else { i = i >>> 0; f = f >>> 0; }
            if (modo === undefined) modo = 'preserve';
            if (['select', 'start', 'end', 'preserve'].indexOf(modo) < 0) throw new TypeError("The provided value '" + modo + "' is not a valid enum value of type SelectionMode.");
            if (i > f) g.__dashweb_lanzar('IndexSizeError', 'The provided start value (' + i + ') is larger than the provided end value (' + f + ').');
            i = Math.min(i, n); f = Math.min(f, n);
            this.value = v.slice(0, i) + texto + v.slice(f);
            var fin = i + texto.length, d = texto.length - (f - i);
            if (modo == 'select') { a = i; b = fin; } else if (modo == 'start') a = b = i; else if (modo == 'end') a = b = fin;
            else {
                a = a > f ? a + d : a > i ? i : a;
                b = b > f ? b + d : b > i ? fin : b;
            }
            s = sel(this);
            var antes = s.i + ',' + s.f + s.d;
            s.i = a; s.f = b; s.d = 'none';
            avisaSel(this, antes);
        });
        metodo('input textarea', 'select', function () { if (conSeleccion(this)) { var s = sel(this), a = s.i + ',' + s.f + s.d; s.i = 0; s.f = String(this.value).length; s.d = 'none'; avisaSel(this, a); } });
        // validación (HTML, "constraint validation")
        var VALIDABLES = 'button fieldset input object output select textarea';
        function validable(el) {
            if (el.localName == 'input' && /^(hidden|reset|button)$/.test(tipo(el))) return false;
            if (el.localName == 'button' && el.type != 'submit') return false;
            if (/^(fieldset|object|output)$/.test(el.localName)) return false;
            if (apagado(el) || (el.closest('datalist') && el.localName != 'textarea')) return false;
            if ((el.localName == 'input' || el.localName == 'textarea') && el.readOnly && tipo(el) != 'checkbox' && tipo(el) != 'radio') return false;
            return true;
        }
        function falta(el) {
            if (!el.hasAttribute('required')) return false;
            var t = tipo(el);
            if (t == 'checkbox') return !el.checked;
            if (t == 'radio') {
                if (el.checked) return false;
                var n = el.name, f = el.form || el.ownerDocument;
                return !n || !Array.prototype.some.call(f.querySelectorAll('input[type=radio]'), function (o) { return o.name == n && o.checked; });
            }
            if (t == 'file') return true;
            if (el.localName == 'select') {
                // (sin ninguna, o solo la primera si dice "elige una": sin valor, en un desplegable y fuera de un <optgroup>)
                var o = el.options[0], s = el.selectedOptions;
                return !s.length || (s.length == 1 && s[0] === o && !el.multiple && el.size <= 1 && o.value === '' && o.parentNode === el);
            }
            return String(el.value) === '';
        }
        function estado(el) {
            var v = String(el.value), t = tipo(el), r = {valueMissing: false, typeMismatch: false, patternMismatch: false, tooLong: false,
                tooShort: false, rangeUnderflow: false, rangeOverflow: false, stepMismatch: false, badInput: false, customError: !!el.__aviso};
            if (validable(el)) {
                r.valueMissing = falta(el);
                if (v !== '' && el.localName == 'input') {
                    if (t == 'email') r.typeMismatch = !(el.multiple ? v.split(',') : [v]).every(function (x) { return CORREO.test(x.replace(BORDES, '')); });
                    else if (t == 'url') { try { new URL(v); } catch (e) { r.typeMismatch = true; } }
                    var p = el.getAttribute('pattern');
                    if (p !== null && CON_SELECCION[t] || p !== null && t == 'email') {
                        try { r.patternMismatch = !new RegExp('^(?:' + p + ')$', 'v').test(v); } catch (e) { try { r.patternMismatch = !new RegExp('^(?:' + p + ')$', 'u').test(v); } catch (e2) {} }
                    }
                    if (TIPOS[t]) {
                        var n = TIPOS[t].leer(v), min = limite(el, 'min', t), max = limite(el, 'max', t), pp = pasoDe(el, t);
                        if (n !== null) {
                            r.rangeUnderflow = min !== null && n < min;
                            r.rangeOverflow = max !== null && n > max;
                            if (pp && t != 'range') {
                                var base = min !== null ? min : (limite(el, 'value', t) || 0), k = (n - base) / pp;
                                r.stepMismatch = Math.abs(k - Math.round(k)) > 1e-9;
                            }
                        }
                    }
                }
            }
            r.valid = !(r.valueMissing || r.typeMismatch || r.patternMismatch || r.tooLong || r.tooShort || r.rangeUnderflow ||
                r.rangeOverflow || r.stepMismatch || r.badInput || r.customError);
            return r;
        }
        function ValidityState() { throw new TypeError('Illegal constructor'); }
        g.ValidityState = ValidityState;
        defEn(VALIDABLES, 'validity', function () {
            var el = this, o = Object.create(ValidityState.prototype);
            ['valueMissing', 'typeMismatch', 'patternMismatch', 'tooLong', 'tooShort', 'rangeUnderflow', 'rangeOverflow', 'stepMismatch',
             'badInput', 'customError', 'valid'].forEach(function (k) { Object.defineProperty(o, k, {get: function () { return estado(el)[k]; }, enumerable: true}); });
            return o;
        });
        defEn(VALIDABLES, 'willValidate', function () { return validable(this); });
        metodo(VALIDABLES, 'setCustomValidity', function (m) {
            Object.defineProperty(this, '__aviso', {value: String(m), writable: true, configurable: true});
        });
        defEn(VALIDABLES, 'validationMessage', function () {
            if (!validable(this)) return '';
            var r = estado(this);
            if (r.valid) return '';
            if (r.customError) return this.__aviso;
            return r.valueMissing ? 'Please fill out this field.' : r.typeMismatch ? 'Please enter a valid value.' : r.patternMismatch ? 'Please match the requested format.' :
                r.rangeUnderflow ? 'Value must be greater than or equal to ' + this.min + '.' : r.rangeOverflow ? 'Value must be less than or equal to ' + this.max + '.' :
                'Please enter a valid value.';
        });
        function comprobar(el) {
            if (!validable(el) || estado(el).valid) return true;
            despachar(el, new Ev('invalid', {cancelable: true}));
            return false;
        }
        function comprobarForm(f) {
            var bien = true;
            Array.prototype.slice.call(__dashweb_lista(f)).forEach(function (c) { if (!comprobar(c)) bien = false; });
            return bien;
        }
        Object.defineProperty(g, '__dashweb_validar', {value: comprobarForm});
        ['checkValidity', 'reportValidity'].forEach(function (k) {
            metodo(VALIDABLES, k, function () { return comprobar(this); });
            metodo('form', k, function () { return comprobarForm(this); });
        });
    })();

    // classList como dice DOM (DOMTokenList; tarea 41d, WPT): los tokens son un conjunto ordenado (sin repetidos),
    // "" da SyntaxError y uno con blancos InvalidCharacterError antes de tocar nada; sin atributo y sin tokens no se
    // crea el atributo; el mismo objeto cada vez
    function ListaTokens(el, atr) { this.__el = el; this.__atr = atr; this.__yo = this; }
    // Las palabras de rel que entiende Tachyon (las "supported tokens" de HTML): en <link>, solo stylesheet; en <a>,
    // <area> y <form>, noopener y noreferrer, que se cumplen siempre (nunca manda Referer y window.open no deja
    // ventana de origen)
    // (dns-prefetch y preconnect son avisos que el navegador puede no seguir: los entiende y no hace nada; preload no, que
    // loadCSS y otras confían entonces en que el navegador traiga la hoja y avise con load. En sandbox, las de HTML)
    var PALABRAS = {'link rel': ['stylesheet', 'dns-prefetch', 'preconnect'], 'a rel': ['noopener', 'noreferrer'],
                    'area rel': ['noopener', 'noreferrer'], 'form rel': ['noopener', 'noreferrer'],
                    'iframe sandbox': ['allow-downloads', 'allow-forms', 'allow-modals', 'allow-orientation-lock',
                        'allow-pointer-lock', 'allow-popups', 'allow-popups-to-escape-sandbox', 'allow-presentation',
                        'allow-same-origin', 'allow-scripts', 'allow-top-navigation',
                        'allow-top-navigation-by-user-activation', 'allow-top-navigation-to-custom-protocols']};
    // (el objeto de verdad, no su Proxy: una sola vuelta por la trampa en cada método; tarea 61)
    function yo(x) { return x.__yo || x; }
    // los tokens del atributo, partidos solo si su texto cambió (classList.contains partía el class en cada llamada:
    // ~0,65 ms cada una en la máquina RTG; tarea 61). Es la lista guardada: quien la cambie, sobre una copia
    // (las expresiones regulares, una vez: escritas dentro, QuickJS hacía un RegExp nuevo en cada llamada; classList.add
    // y remove costaban ~0,9 ms el par en la máquina RTG; tarea 76)
    var BLANCOS = /[ \t\n\f\r]+/, UN_BLANCO = /[ \t\n\f\r]/;
    function tokens(lt) {
        var v = lt.__el.getAttribute(lt.__atr), r = [];
        if (v === lt.__v && lt.__l) return lt.__l;
        if (v !== null) { var ps = String(v).split(BLANCOS); for (var j = 0; j < ps.length; j++) if (ps[j] && r.indexOf(ps[j]) < 0) r.push(ps[j]); }
        lt.__v = v;
        lt.__l = r;
        return r;
    }
    function validar(t) {
        t = String(t);
        if (t === '') g.__dashweb_lanzar('SyntaxError', 'The token provided must not be empty.');
        if (UN_BLANCO.test(t)) g.__dashweb_lanzar('InvalidCharacterError', "The token provided ('" + t + "') contains HTML space characters, which are not valid in tokens.");
        return t;
    }
    function actualizar(lt, l) {
        if (!l.length && !lt.__el.hasAttribute(lt.__atr)) return;
        var v = l.join(' ');
        // (sin MutationObserver ni elementos a medida, directo a C; tarea 76)
        if (mo_vivos || ce.n) lt.__el.setAttribute(lt.__atr, v); else ATR_PONER.call(lt.__el, lt.__atr, v);
        // (la lista recién escrita queda guardada: la próxima operación no lee y parte el atributo otra vez)
        if (lt.__el.getAttribute(lt.__atr) === v) { lt.__v = v; lt.__l = l; }
    }
    ListaTokens.prototype = {
        get length() { return tokens(yo(this)).length; },
        get value() { var t = yo(this), v = t.__el.getAttribute(t.__atr); return v === null ? '' : v; },
        set value(v) { var t = yo(this); t.__el.setAttribute(t.__atr, String(v)); },
        item: function (i) { var l = tokens(yo(this)); i = i >>> 0; return i < l.length ? l[i] : null; },
        contains: function (t) { return tokens(yo(this)).indexOf(String(t)) >= 0; },
        add: function () {
            var q = [], j, t = yo(this);
            for (j = 0; j < arguments.length; j++) q.push(validar(arguments[j]));
            var l = tokens(t).slice();
            for (j = 0; j < q.length; j++) if (l.indexOf(q[j]) < 0) l.push(q[j]);
            actualizar(t, l);
        },
        remove: function () {
            var q = [], j, t = yo(this);
            for (j = 0; j < arguments.length; j++) q.push(validar(arguments[j]));
            var l = tokens(t), r = [];
            for (j = 0; j < l.length; j++) if (q.indexOf(l[j]) < 0) r.push(l[j]);
            actualizar(t, r);
        },
        toggle: function (t, si) {
            t = validar(t);
            var l = tokens(yo(this)).slice(), i = l.indexOf(t);
            if (i >= 0) {
                if (si === undefined || !si) { l.splice(i, 1); actualizar(yo(this), l); return false; }
                return true;
            }
            if (si !== undefined && !si) return false;
            l.push(t);
            actualizar(yo(this), l);
            return true;
        },
        replace: function (a, b) {
            a = validar(a); b = validar(b);
            var l = tokens(yo(this)), i = l.indexOf(a);
            if (i < 0) return false;
            // (el nuevo, donde estaba el primero de los dos; sin repetidos)
            var r = [];
            l.forEach(function (t) { var x = t === a || t === b ? b : t; if (r.indexOf(x) < 0) r.push(x); });
            actualizar(yo(this), r);
            return true;
        },
        // (las palabras que entiende Tachyon, según el atributo; class no tiene: TypeError, como dice DOM. html5test
        // pregunta link.relList.supports('dns-prefetch') y el TypeError paraba toda su prueba; tarea 76b)
        supports: function (t) {
            var s = PALABRAS[yo(this).__el.localName + ' ' + yo(this).__atr];
            if (!s) throw new TypeError("DOMTokenList has no supported tokens.");
            return s.indexOf(String(t).toLowerCase()) >= 0;
        },
        toString: function () { return this.value; },
        // (iterable con índices, como dice WebIDL: los de Array.prototype, que leen length y lt[i])
        forEach: Array.prototype.forEach,
        keys: Array.prototype.keys,
        values: Array.prototype.values,
        entries: Array.prototype.entries
    };
    ListaTokens.prototype[Symbol.iterator] = Array.prototype.values;
    ListaTokens.prototype[Symbol.toStringTag] = 'DOMTokenList';
    g.DOMTokenList = ListaTokens;
    function listaDe(el, atr, k) {
        if (!el[k]) {
            var lt = new ListaTokens(el, atr);
            // (se recorre como una lista: lt[0]; Lenis lo hace, tarea 37a3)
            Object.defineProperty(el, k, {value: new Proxy(lt, {get: function (t, p) {
                // (la expresión regular, solo si empieza por cifra: esta trampa se pasa en cada classList.add o contains)
                if (typeof p == 'string' && p.charCodeAt(0) <= 57 && p.charCodeAt(0) >= 48 && /^\d+$/.test(p)) { var l = tokens(t); return +p < l.length ? l[+p] : undefined; }
                // (sin bind: los métodos, llamados sobre la lista, leen __el por aquí; bind hacía una función nueva en
                // cada classList.add o contains, y forEach o keys no eran los de Array.prototype: WPT dom/lists)
                return t[p];
            }, has: function (t, p) {
                // (Array.prototype.forEach mira si está cada índice antes de leerlo)
                if (typeof p == 'string' && /^\d+$/.test(p)) return +p < tokens(t).length;
                return p in t;
            }, set: function (t, p, v) { t[p] = v; return true; }}), configurable: true});
        }
        return el[k];
    }
    def('classList', function () { return listaDe(this, 'class', '__clases'); },
        function (v) { this.setAttribute('class', String(v)); });
    defEn('a area link form', 'relList', function () { return listaDe(this, 'rel', '__rels'); },
        function (v) { this.setAttribute('rel', String(v)); });

    // dataset: los atributos data-*
    // (el mismo objeto para cada elemento, como en los navegadores, y sin RegExp nuevos: cada acceso a el.dataset
    // creaba un Proxy; ~0,4 ms en la máquina RTG; tarea 76)
    var MAYUSCULAS_DATA = /[A-Z]/g;
    function aGuionData(c) { return '-' + c.toLowerCase(); }
    def('dataset', function () {
        var el = this;
        if (el.__dataset !== undefined) return el.__dataset;
        function atr(k) { return 'data-' + String(k).replace(MAYUSCULAS_DATA, aGuionData); }
        var ds = new Proxy({}, {
            get: function (t, k) { if (typeof k != 'string') return undefined; var v = el.getAttribute(atr(k)); return v === null ? undefined : v; },
            set: function (t, k, v) { el.setAttribute(atr(k), v); return true; },
            has: function (t, k) { return el.hasAttribute(atr(k)); },
            deleteProperty: function (t, k) { el.removeAttribute(atr(k)); return true; },
            ownKeys: function () {
                return el.attributes.filter(function (a) { return a.name.indexOf('data-') == 0; }).map(function (a) {
                    return a.name.slice(5).replace(/-([a-z])/g, function (m, c) { return c.toUpperCase(); });
                });
            },
            getOwnPropertyDescriptor: function (t, k) {
                var v = el.getAttribute(atr(k));
                return v === null ? undefined : {value: v, enumerable: true, configurable: true, writable: true};
            }
        });
        try { Object.defineProperty(el, '__dataset', {value: ds, configurable: true}); } catch (x) {}
        return ds;
    });

    // style: el atributo style como objeto (el.style.color = 'red', cssText, setProperty...)
    // (los nombres ya pasados a guiones, guardados; y las expresiones regulares, una vez: el.style.width = ... costaba
    // ~0,9 ms en la máquina RTG, cada vez dos replace, el atributo partido entero y sus RegExp nuevos; tarea 76)
    var GUIONES = Object.create(null), PREFIJO = /^(webkit|moz|ms)([A-Z])/, MAYUSCULA = /[A-Z]/g;
    function aGuion(c) { return '-' + c.toLowerCase(); }
    function guion(p) {
        var r = GUIONES[p];
        if (r !== undefined) return r;
        r = p == 'cssFloat' ? 'float' : String(p).replace(PREFIJO, '-$1$2').replace(MAYUSCULA, aGuion);
        if (typeof p == 'string') GUIONES[p] = r;
        return r;
    }
    // (como las reglas: ".55" es 0.55, que jQuery mira para saber si hay opacity, y un ";" dentro de url() no corta.
    // Los bloques no se tocan: el mismo texto en muchos elementos se parte una vez)
    var ESTILOS_LEIDOS = new Map();
    function leerEstilo(t) {
        t = String(t || '');
        var e = ESTILOS_LEIDOS.get(t);
        if (!e) {
            e = leerBloque(t);
            if (ESTILOS_LEIDOS.size >= 64) ESTILOS_LEIDOS.clear();
            if (t.length < 400) ESTILOS_LEIDOS.set(t, e);
        }
        return e;
    }
    // el atributo style de el ya partido (guardado mientras su texto no cambie): no se toca; quien lo cambie, sobre una
    // copia (copiaEstilo)
    function estiloDe(el) {
        var t = el.getAttribute('style');
        if (el.__est !== undefined && el.__est_t === t) return el.__est;
        var e = leerEstilo(t);
        fijarEstilo(el, e, t);
        return e;
    }
    // (no enumerables: Object.keys de un elemento no las ve)
    function fijarEstilo(el, e, t) {
        try {
            if (el.__est === undefined) {
                Object.defineProperty(el, '__est', {value: e, writable: true, configurable: true});
                Object.defineProperty(el, '__est_t', {value: t, writable: true, configurable: true});
            } else { el.__est = e; el.__est_t = t; }
        } catch (x) {}
    }
    function copiaEstilo(e) {
        var o = {}, k;
        for (k in e.o) o[k] = e.o[k];
        return {o: o, orden: e.orden.slice()};
    }
    function escribirEstilo(el, e) {
        var o = {}, orden = [], partes = [];
        for (var j = 0; j < e.orden.length; j++) {
            var k = e.orden[j], v = e.o[k];
            if (v === undefined || v === '') continue;
            o[k] = v; orden.push(k); partes.push(k + ': ' + v + ';');
        }
        var t = partes.join(' ');
        // (sin MutationObserver ni elementos a medida, nada que avisar: directo a C, sin cuatro envolturas; tarea 76)
        if (mo_vivos || ce.n) { if (t) el.setAttribute('style', t); else el.removeAttribute('style'); }
        else if (t) ATR_PONER.call(el, 'style', t);
        else { ATR_QUITAR.call(el, 'style'); if (el.__ans) delete el.__ans.style; }
        // (lo escrito, ya partido: lo mismo que daría leerlo; si el atributo quedó distinto, se leerá otra vez)
        // (mio: solo la tiene este elemento, y estiloYa la cambia en el sitio)
        fijarEstilo(el, {o: o, orden: orden, mio: true}, el.getAttribute('style'));
    }
    // el.style.k = v, con k suelta (no una abreviada) y v ya como la guarda el CSSOM: cambia la del elemento en el sitio,
    // sin copiarla ni leer el atributo otra vez. false si hay que ir por el camino largo
    function estiloYa(el, k, v) {
        if (mo_vivos || ce.n) return false;
        var e = estiloDe(el);
        if (e.mio !== true) return false;
        var o = e.o, l = e.orden, t = '', i;
        if (o[k] === v) return true;
        if (o[k] === undefined) l.push(k);
        o[k] = v;
        for (i = 0; i < l.length; i++) t += (i ? ' ' : '') + l[i] + ': ' + o[l[i]] + ';';
        ATR_PONER.call(el, 'style', t);
        el.__est_t = t;
        return true;
    }
    // === Las propiedades de CSS (CSSOM; WPT css/cssom) ===
    // Las sueltas, con su valor inicial ("*" delante: una longitud; "#": un color); las abreviadas, con las suyas. Con
    // ellas, el.style no acepta lo que no vale, 'grid' in el.style dice la verdad y getComputedStyle da px, rgb()...
    var CSS_INI = {}, CSS_LARGO = {}, CSS_COLOR = {}, CSS_ABR = {}, CSS_LOGICA = {}, CSS_ORDEN = [];
    ('accent-color=auto align-content=normal align-items=normal align-self=auto alignment-baseline=auto baseline-source=auto baseline-shift=0px page-orientation= page-break-before= page-break-after= page-break-inside= animation-composition=replace animation-delay=0s animation-direction=normal animation-duration=0s animation-fill-mode=none ' +
     'animation-iteration-count=1 animation-name=none animation-play-state=running animation-timeline=auto animation-timing-function=ease appearance=none aspect-ratio=auto backdrop-filter=none backface-visibility=visible ' +
     'background-attachment=scroll background-blend-mode=normal background-clip=border-box #background-color=rgba(0,_0,_0,_0) background-image=none background-origin=padding-box background-position-x=0% background-position-y=0% background-repeat=repeat background-size=auto ' +
     'border-collapse=separate *border-spacing=0px #border-bottom-color=currentcolor *border-bottom-left-radius=0px *border-bottom-right-radius=0px border-bottom-style=none *border-bottom-width=medium ' +
     'border-image-outset=0 border-image-repeat=stretch border-image-slice=100% border-image-source=none border-image-width=1 #border-left-color=currentcolor border-left-style=none *border-left-width=medium ' +
     '#border-right-color=currentcolor border-right-style=none *border-right-width=medium #border-top-color=currentcolor *border-top-left-radius=0px *border-top-right-radius=0px border-top-style=none *border-top-width=medium ' +
     '*bottom=auto box-decoration-break=slice box-shadow=none box-sizing=content-box break-after=auto break-before=auto break-inside=auto caption-side=top #caret-color=auto clear=none clip=auto clip-path=none clip-rule=nonzero #color=rgb(0,_0,_0) color-scheme=normal ' +
     'column-count=auto column-fill=balance *column-gap=normal #column-rule-color=currentcolor column-rule-style=none *column-rule-width=medium column-span=none *column-width=auto contain=none *contain-intrinsic-height=none *contain-intrinsic-width=none container-name=none container-type=normal content=normal content-visibility=visible ' +
     'counter-increment=none counter-reset=none counter-set=none cursor=auto cx=0px cy=0px d=none direction=ltr display=inline dominant-baseline=auto empty-cells=show fill=rgb(0,_0,_0) fill-opacity=1 fill-rule=nonzero filter=none ' +
     '*flex-basis=auto flex-direction=row flex-grow=0 flex-shrink=1 flex-wrap=nowrap float=none #flood-color=rgb(0,_0,_0) flood-opacity=1 font-family=serif font-feature-settings=normal font-kerning=auto font-language-override=normal font-optical-sizing=auto *font-size=medium font-size-adjust=none ' +
     'font-stretch=normal font-style=normal font-synthesis=weight_style_small-caps font-variant=normal font-variant-alternates=normal font-variant-caps=normal font-variant-east-asian=normal font-variant-ligatures=normal font-variant-numeric=normal font-variant-position=normal font-variation-settings=normal font-weight=normal forced-color-adjust=auto ' +
     'grid-auto-columns=auto grid-auto-flow=row grid-auto-rows=auto grid-column-end=auto grid-column-start=auto grid-row-end=auto grid-row-start=auto grid-template-areas=none grid-template-columns=none grid-template-rows=none *height=auto hyphens=manual image-orientation=from-image image-rendering=auto isolation=auto ' +
     'justify-content=normal justify-items=normal justify-self=auto *left=auto *letter-spacing=normal #lighting-color=rgb(255,_255,_255) line-break=auto *line-height=normal list-style-image=none list-style-position=outside list-style-type=disc *margin-bottom=0px *margin-left=0px *margin-right=0px *margin-top=0px marker-end=none marker-mid=none marker-start=none ' +
     'mask-clip=border-box mask-composite=add mask-image=none mask-mode=match-source mask-origin=border-box mask-position=0%_0% mask-repeat=repeat mask-size=auto mask-type=luminance *max-height=none *max-width=none *min-height=auto *min-width=auto mix-blend-mode=normal object-fit=fill object-position=50%_50% offset-anchor=auto offset-distance=0px offset-path=none offset-position=normal offset-rotate=auto ' +
     'opacity=1 order=0 orphans=2 #outline-color=currentcolor *outline-offset=0px outline-style=none *outline-width=medium overflow-anchor=auto overflow-wrap=normal overflow-x=visible overflow-y=visible overscroll-behavior-x=auto overscroll-behavior-y=auto *padding-bottom=0px *padding-left=0px *padding-right=0px *padding-top=0px page=auto paint-order=normal ' +
     'perspective=none perspective-origin=50%_50% pointer-events=auto position=static print-color-adjust=economy quotes=auto r=0px resize=none *right=auto rotate=none *row-gap=normal ruby-align=space-around ruby-position=over rx=auto ry=auto scale=none scroll-behavior=auto *scroll-margin-bottom=0px *scroll-margin-left=0px *scroll-margin-right=0px *scroll-margin-top=0px ' +
     '*scroll-padding-bottom=auto *scroll-padding-left=auto *scroll-padding-right=auto *scroll-padding-top=auto scroll-snap-align=none scroll-snap-stop=normal scroll-snap-type=none scrollbar-color=auto scrollbar-gutter=auto scrollbar-width=auto shape-image-threshold=0 shape-margin=0px shape-outside=none shape-rendering=auto #stop-color=rgb(0,_0,_0) stop-opacity=1 ' +
     'stroke=none stroke-dasharray=none stroke-dashoffset=0px stroke-linecap=butt stroke-linejoin=miter stroke-miterlimit=4 stroke-opacity=1 *stroke-width=1px *tab-size=8 table-layout=auto text-align=start text-align-last=auto text-anchor=start text-combine-upright=none #text-decoration-color=currentcolor text-decoration-line=none text-decoration-skip-ink=auto text-decoration-style=solid *text-decoration-thickness=auto ' +
     '#text-emphasis-color=currentcolor text-emphasis-position=over text-emphasis-style=none *text-indent=0px text-justify=auto text-orientation=mixed text-overflow=clip text-rendering=auto text-shadow=none text-transform=none text-underline-offset=auto text-underline-position=auto text-wrap-mode=wrap text-wrap-style=auto *top=auto touch-action=auto ' +
     'transform=none transform-box=view-box transform-origin=50%_50% transform-style=flat transition-behavior=normal transition-delay=0s transition-duration=0s transition-property=all transition-timing-function=ease translate=none unicode-bidi=normal user-select=auto vector-effect=none *vertical-align=baseline view-transition-name=none visibility=visible ' +
     'white-space=normal white-space-collapse=collapse widows=2 *width=auto will-change=auto word-break=normal *word-spacing=0px writing-mode=horizontal-tb x=0px y=0px z-index=auto zoom=1 ' +
     '-webkit-line-clamp=none -webkit-box-orient=horizontal -webkit-box-pack=start -webkit-box-align=stretch -webkit-box-flex=0 -webkit-font-smoothing=auto #-webkit-tap-highlight-color=rgba(0,_0,_0,_0.18) #-webkit-text-fill-color=currentcolor #-webkit-text-stroke-color=currentcolor *-webkit-text-stroke-width=0px -webkit-overflow-scrolling=auto -webkit-touch-callout=default -webkit-text-size-adjust=auto text-size-adjust=auto speak=normal src= unicode-range= font-display= size= ascent-override= descent-override= line-gap-override= size-adjust=').split(' ').forEach(function (p) {
        var i = p.indexOf('='), k = p.slice(0, i), c = k[0];
        if (c == '*' || c == '#') { k = k.slice(1); (c == '*' ? CSS_LARGO : CSS_COLOR)[k] = 1; }
        CSS_INI[k] = p.slice(i + 1).replace(/_/g, ' ');
        if (CSS_INI[k] && k[0] != '-') CSS_ORDEN.push(k);
    });
    CSS_ORDEN.sort();
    // (tipo: 4 los cuatro lados, 2 dos iguales, t en cualquier orden, y los que van por su cuenta)
    ('margin=4:margin-top,margin-right,margin-bottom,margin-left padding=4:padding-top,padding-right,padding-bottom,padding-left inset=4:top,right,bottom,left ' +
     'border-width=4:border-top-width,border-right-width,border-bottom-width,border-left-width border-style=4:border-top-style,border-right-style,border-bottom-style,border-left-style border-color=4:border-top-color,border-right-color,border-bottom-color,border-left-color ' +
     'border-top=b:border-top-width,border-top-style,border-top-color border-right=b:border-right-width,border-right-style,border-right-color border-bottom=b:border-bottom-width,border-bottom-style,border-bottom-color border-left=b:border-left-width,border-left-style,border-left-color ' +
     'outline=b:outline-width,outline-style,outline-color column-rule=b:column-rule-width,column-rule-style,column-rule-color ' +
     'border=B:border-top-width,border-right-width,border-bottom-width,border-left-width,border-top-style,border-right-style,border-bottom-style,border-left-style,border-top-color,border-right-color,border-bottom-color,border-left-color ' +
     'border-radius=r:border-top-left-radius,border-top-right-radius,border-bottom-right-radius,border-bottom-left-radius overflow=2:overflow-x,overflow-y overscroll-behavior=2:overscroll-behavior-x,overscroll-behavior-y gap=2:row-gap,column-gap grid-gap=2:row-gap,column-gap ' +
     'place-content=2:align-content,justify-content place-items=2:align-items,justify-items place-self=2:align-self,justify-self flex=f:flex-grow,flex-shrink,flex-basis flex-flow=t:flex-direction,flex-wrap list-style=t:list-style-position,list-style-image,list-style-type ' +
     'text-decoration=t:text-decoration-line,text-decoration-thickness,text-decoration-style,text-decoration-color grid-row=/:grid-row-start,grid-row-end grid-column=/:grid-column-start,grid-column-end grid-area=/:grid-row-start,grid-column-start,grid-row-end,grid-column-end ' +
     'background=g:background-image,background-position-x,background-position-y,background-size,background-repeat,background-attachment,background-origin,background-clip,background-color background-position=p:background-position-x,background-position-y ' +
     'font=F:font-style,font-variant,font-weight,font-stretch,font-size,line-height,font-family transition=x:transition-property,transition-duration,transition-timing-function,transition-delay ' +
     'animation=x:animation-duration,animation-timing-function,animation-delay,animation-iteration-count,animation-direction,animation-fill-mode,animation-play-state,animation-name columns=t:column-width,column-count ' +
     'grid-template=x:grid-template-rows,grid-template-columns,grid-template-areas grid=x:grid-template-rows,grid-template-columns,grid-template-areas,grid-auto-rows,grid-auto-columns,grid-auto-flow border-image=i:border-image-source,border-image-slice,border-image-width,border-image-outset,border-image-repeat ' +
     'mask=x:mask-image,mask-position,mask-size,mask-repeat,mask-origin,mask-clip,mask-composite,mask-mode scroll-margin=4:scroll-margin-top,scroll-margin-right,scroll-margin-bottom,scroll-margin-left scroll-padding=4:scroll-padding-top,scroll-padding-right,scroll-padding-bottom,scroll-padding-left ' +
     'text-emphasis=x:text-emphasis-style,text-emphasis-color text-wrap=x:text-wrap-mode,text-wrap-style container=x:container-name,container-type contain-intrinsic-size=2:contain-intrinsic-width,contain-intrinsic-height ' +
     'margin-inline=2:margin-inline-start,margin-inline-end margin-block=2:margin-block-start,margin-block-end padding-inline=2:padding-inline-start,padding-inline-end padding-block=2:padding-block-start,padding-block-end inset-inline=2:inset-inline-start,inset-inline-end inset-block=2:inset-block-start,inset-block-end ' +
     'border-inline-start=b:border-inline-start-width,border-inline-start-style,border-inline-start-color border-inline-end=b:border-inline-end-width,border-inline-end-style,border-inline-end-color border-block-start=b:border-block-start-width,border-block-start-style,border-block-start-color border-block-end=b:border-block-end-width,border-block-end-style,border-block-end-color ' +
     '-webkit-text-stroke=b:-webkit-text-stroke-width,,-webkit-text-stroke-color all=x:').split(' ').forEach(function (p) {
        var i = p.indexOf('='), l = p.slice(i + 3);
        CSS_ABR[p.slice(0, i)] = {t: p[i + 1], l: l ? l.split(',') : []};
    });
    // (las lógicas, en horizontal: [de izquierda a derecha, al revés])
    ['block-start:top:top', 'block-end:bottom:bottom', 'inline-start:left:right', 'inline-end:right:left'].forEach(function (q) {
        q = q.split(':');
        ['margin-', 'padding-', 'inset-', 'scroll-margin-', 'scroll-padding-'].forEach(function (p) { var f = p == 'inset-' ? '' : p; CSS_LOGICA[p + q[0]] = [f + q[1], f + q[2]]; });
        ['-width', '-style', '-color'].forEach(function (p) { CSS_LOGICA['border-' + q[0] + p] = ['border-' + q[1] + p, 'border-' + q[2] + p]; });
    });
    [['inline-size', 'width'], ['block-size', 'height']].forEach(function (q) { ['', 'min-', 'max-'].forEach(function (p) { CSS_LOGICA[p + q[0]] = [p + q[1], p + q[1]]; }); });
    var CSS_ALIAS = {'word-wrap': 'overflow-wrap', 'grid-row-gap': 'row-gap', 'grid-column-gap': 'column-gap', 'color-adjust': 'print-color-adjust', 'font-width': 'font-stretch'};
    // El nombre de siempre de una propiedad (los -webkit- que tienen el suyo sin prefijo), o '' si no se conoce
    function cssNombre(k) {
        if (k in CSS_INI || k in CSS_ABR || k in CSS_LOGICA) return k;
        if (CSS_ALIAS[k]) return CSS_ALIAS[k];
        var m = /^-(?:webkit|moz|ms)-(.+)$/.exec(k);
        return m && (m[1] in CSS_INI || m[1] in CSS_ABR) ? m[1] : '';
    }
    function cssConocida(k) { return k.slice(0, 2) == '--' ? k.length > 2 : cssNombre(k) !== ''; }
    // El nombre con guiones de una propiedad de el.style (left, zIndex, cssFloat), o '' si no lo es; guardados
    var SABIDAS = Object.create(null);
    function propiedadDe(k) {
        var n = SABIDAS[k];
        if (n !== undefined) return n;
        if (k == 'cssText' || k == 'length' || k == 'parentRule' || k.slice(0, 2) == '--') return '';
        n = guion(k);
        if (!cssConocida(n)) return '';
        return SABIDAS[k] = n;
    }
    // Trozos de un valor separados por c (blancos si es ' ') fuera de comillas y paréntesis
    function cssPartir(v, c) {
        var r = [], n = v.length, prof = 0, q = '', t = '';
        for (var i = 0; i < n; i++) {
            var x = v[i];
            if (q) { t += x; if (x == '\\') t += v[++i] || ''; else if (x == q) q = ''; continue; }
            if (x == '"' || x == "'") q = x;
            else if (x == '(' || x == '[') prof++;
            else if (x == ')' || x == ']') prof--;
            if (!prof && (c == ' ' ? x == ' ' || x == '\n' || x == '\t' || x == '\r' || x == '\f' : x == c)) { if (t || c != ' ') r.push(t.trim()); t = ''; }
            else t += x;
        }
        if (t || c != ' ') r.push(t.trim());
        return r;
    }
    // Un identificador con sus escapes (CSSOM, "serialize an identifier")
    function cssEscapar(s) {
        s = String(s);
        for (var r = '', i = 0, n = s.length; i < n; i++) {
            var x = s[i], c = s.charCodeAt(i);
            if (!c) r += '\ufffd';
            else if (c < 32 || c == 127 || c >= 48 && c <= 57 && (!i || i == 1 && s[0] == '-')) r += '\\' + c.toString(16) + ' ';
            else if (n == 1 && x == '-') r += '\\-';
            else r += c >= 128 || /[-\w]/.test(x) ? x : '\\' + x;
        }
        return r;
    }
    function cssDesescapar(s) {
        return s.indexOf('\\') < 0 ? s : s.replace(/\\(?:([0-9a-f]{1,6})\s?|([\s\S]))/gi, function (m, h, x) { if (!h) return x; h = parseInt(h, 16); return h && h < 0x110000 && (h < 0xd800 || h > 0xdfff) ? String.fromCodePoint(h) : '\ufffd'; });
    }
    // Un número como lo escriben los navegadores (hasta 6 cifras)
    function cssNum(n) { var s = String(+n.toPrecision(6)); return s.indexOf('e') < 0 ? s : String(Math.round(n * 1e6) / 1e6); }
    // Un color con su espacio ("lab 50 none 10 0.5", de lib/color5.dash) como lo escriben los navegadores
    function cssColor5(c) {
        c = c.split(' ').map(function (x, i) { return !i || x == 'none' ? x : cssNum(+x); });
        var n = c[0], a = c[4] == '1' ? '' : ' / ' + c[4], pc = /^h/.test(n) ? '%' : '';
        if (pc) for (var i = 2; i < 4; i++) if (c[i] != 'none') c[i] += pc;
        c = c.slice(1, 4).join(' ') + a + ')';
        return pc || /^(ok)?l/.test(n) ? n + '(' + c : 'color(' + n + ' ' + c;
    }
    // Un color como rgb() o rgba(); null si no se entiende
    function cssColor(v) {
        var c = __dashweb_color(v);
        if (typeof c == 'string') return cssColor5(c);
        if (c < 0) return null;
        var a = Math.floor(c / 16777216), n = c % 16777216, t = (n >> 16) + ', ' + ((n >> 8) & 255) + ', ' + (n & 255);
        if (a == 255) return 'rgb(' + t + ')';
        var d = Math.round(a / 2.55) / 100;
        if (Math.round(d * 255) != a) d = Math.round(a / 0.255) / 1000;
        return 'rgba(' + t + ', ' + d + ')';
    }
    // Un color tal como se escribió (CSSOM, "serialize a CSS value"): los de siempre, como rgb(); color-mix() y los
    // relativos, con sus colores y sus cuentas arregladas; null si está mal escrito
    var COL_CUENTA = /^(-webkit-calc|calc|min|max|clamp|round|mod|rem|abs|sign|sin|cos|tan|a?sin|acos|atan2?|pow|sqrt|hypot|log|exp)\(/;
    function colDicho(v) {
        v = v.replace(/\/\*[\s\S]*?\*\//g, ' ').trim();
        if (/[^\x00-\x7f]/.test(v)) return null;
        v = v.toLowerCase();
        var p = v.indexOf('('), c, f, d, l, r, i, t, a;
        if (p < 0) {
            if (v == 'currentcolor' || v == 'transparent' || !/^[a-z]+$/.test(v)) return v[0] == '#' ? cssColor(v) : /^[a-z]+$/.test(v) ? v : null;
            return cssColor(v) !== null || /^(window|windowtext|menu|menutext|infobackground|infotext)$/.test(v) ? v : null;
        }
        f = v.slice(0, p);
        if (f == 'device-cmyk') return v;
        if (f == 'color-layers') {
            l = cssPartir(v.slice(p + 1, -1), ',');
            r = /^(normal|multiply|screen|overlay|darken|lighten|color-dodge|color-burn|hard-light|soft-light|difference|exclusion|hue|saturation|color|luminosity)$/.test(l[0]) ? [l.shift()] : [];
            if (r[0] == 'normal') r = [];
            l = l.map(colDicho);
            return l.length && l.indexOf(null) < 0 ? f + '(' + r.concat(l).join(', ') + ')' : null;
        }
        c = __dashweb_color(v);
        if (c < 0) return null;
        d = v.slice(p + 1, -1).trim();
        function cuenta(x) { return ctaCanon('', x); }
        function comp(x) {
            if (COL_CUENTA.test(x)) return cuenta(x);
            var m = /^([-+]?[\d.]+(?:e[-+]?\d+)?)(.*)$/.exec(x);
            return m ? cssNum(+m[1]) + m[2] : x;
        }
        if (f == 'light-dark') return f + '(' + cssPartir(d, ',').map(colDicho).join(', ') + ')';
        if (f == 'contrast-color') return f + '(' + colDicho(d) + ')';
        if (f == 'color-mix') {
            l = cssPartir(d, ',');
            r = '';
            if (/^in\s/.test(l[0])) {
                t = cssPartir(l.shift(), ' ');
                if (t[1] == 'xyz') t[1] = 'xyz-d65';
                r = t[2] == 'shorter' ? 'in ' + t[1] : t.join(' ');
                r = r == 'in oklab' ? '' : r + ', ';
            }
            var ps = [], suma = 0, faltan = 0, llanos = true;
            t = l.map(function (x) {
                var y = cssPartir(x, ' '), q = null;
                if (y.length > 1) q = /^[-+.\d]/.test(y[0]) || COL_CUENTA.test(y[0]) ? y.shift() : y.pop();
                if (q === null) faltan++;
                else if (COL_CUENTA.test(q)) { llanos = false; q = cuenta(q); }
                else { q = parseFloat(q); suma += q; }
                ps.push(q);
                return colDicho(y[0]);
            });
            if (llanos && t.length > 1) {
                if (faltan && faltan < t.length) ps = ps.map(function (q) { return q === null ? Math.max(0, 100 - suma) / faltan : q; });
                if (ps.every(function (q) { return q === null || Math.abs(q - 100 / t.length) < 1e-6; })) ps = [];
            }
            return f + '(' + r + t.map(function (x, j) { return x + (ps[j] === undefined || ps[j] === null ? '' : ' ' + (typeof ps[j] == 'number' ? cssNum(ps[j]) + '%' : ps[j])); }).join(', ') + ')';
        }
        l = cssPartir(d, '/');
        a = l[1];
        t = cssPartir(l[0], ' ');
        if (t[0] == 'from') {
            r = f.replace(/^(rgb|hsl)a$/, '$1');
            i = 2;
            l = 'from ' + colDicho(t[1]);
            if (f == 'color') { l += ' ' + (t[2] == 'xyz' ? 'xyz-d65' : t[2]); i = 3; }
            var antes = ctaNombres;
            ctaNombres = (f == 'alpha' ? '' : f == 'color' ? /^xyz/.test(t[2]) ? 'x y z ' : 'r g b ' : f.replace(/^ok|a$/g, '').split('').join(' ') + ' ').split(' ').concat('alpha');
            try {
                r += '(' + [l].concat(t.slice(i).map(comp)).join(' ') + (a ? ' / ' + comp(a) : '') + ')';
            } finally { ctaNombres = antes; }
            return r;
        }
        // (una cuenta se queda escrita en los colores nuevos, y en los de siempre solo si depende de la letra o la ventana)
        var viejo = /^(rgb|hsl)a?$|^hwb$/.test(f);
        if (!/\(/.test(d) || viejo && !/[\d.](r?em|r?ex|r?ch|r?lh|v\w+|cq\w+)\b/.test(d)) return cssColor(v);
        if (viejo) {
            if (v.indexOf(',') >= 0 && cssPartir(d, ',').length > 2) { t = cssPartir(d, ','); a = t[3]; t = t.slice(0, 3); }
            r = t.map(function (x, j) { return COL_CUENTA.test(x) ? cuenta(x) : x == 'none' ? x : cssNum(f[0] == 'r' || j ? Math.max(0, Math.min(f[0] == 'r' ? 255 : 100, parseFloat(x) * (/%$/.test(x) && f[0] == 'r' ? 2.55 : 1))) : parseFloat(x)); });
            return f.replace(/^(rgb|hsl)a$/, '$1') + '(' + r.join(' ') + (a ? ' / ' + (COL_CUENTA.test(a) ? cuenta(a) : cssNum(parseFloat(a) / (/%$/.test(a) ? 100 : 1))) : '') + ')';
        }
        c = String(c).split(' ');
        if (f == 'color') t.shift();
        r = t.map(function (x, j) { return COL_CUENTA.test(x) ? cuenta(x) : c[j + 1] == 'none' ? 'none' : cssNum(+c[j + 1]); }).join(' ');
        a = a && COL_CUENTA.test(a) ? cuenta(a) : c[4] == 'none' ? c[4] : cssNum(+c[4]);
        return f + '(' + (f == 'color' ? c[0] + ' ' : '') + r + (a == '1' ? '' : ' / ' + a) + ')';
    }
    var GLOBALES_CSS = /^(inherit|initial|unset|revert|revert-layer)$/i;
    var PX_SUELTO = /^-?(0|[1-9]\d*)(\.\d*[1-9])?px$/, LARGO = /^[-+]?(\d+\.?\d*|\.\d+)(e[-+]?\d+)?(px|em|rem|ex|ch|[sld]?v(?:w|h|i|b|min|max)|cm|mm|q|in|pt|pc|r?lh|r?cap|r?ic|rex|rch|cqw|cqh|cqi|cqb|cqmin|cqmax|%)$/i;
    var FUNCION_LARGO = /^(-webkit-calc|calc|min|max|clamp|env|attr|fit-content|round|mod|rem|abs|sign|anchor|anchor-size|calc-size|sqrt|pow|hypot|exp|log|sin|cos|tan|asin|acos|atan2?)\(/i;
    var PALABRA_LARGO = {'line-height': 'normal', 'letter-spacing': 'normal', 'word-spacing': 'normal', 'column-gap': 'normal', 'row-gap': 'normal', 'flex-basis': 'auto content',
        'vertical-align': 'baseline sub super text-top text-bottom middle top bottom', 'font-size': 'xx-small x-small small medium large x-large xx-large xxx-large smaller larger math',
        'text-indent': '', 'border-spacing': '', 'text-decoration-thickness': 'auto from-font', 'column-width': 'auto', 'tab-size': '', 'outline-width': 'thin medium thick', 'column-rule-width': 'thin medium thick', '-webkit-text-stroke-width': 'thin medium thick', 'stroke-width': ''};
    // === Las cuentas de CSS (Values 4, 10): calc(), min(), clamp(), round(), sin()... ===
    // Un árbol de nodos: {v, u}, un número con su unidad, o {o, h, e}: '+', '*', '-' (cambia el signo), '/' (el inverso)
    // o el nombre de una función, con sus hijos y, en round(), su modo
    var CTA = /^(-webkit-calc|calc|min|max|clamp|round|mod|rem|sin|cos|tan|asin|acos|atan2?|pow|sqrt|hypot|log|exp|abs|sign|progress|sibling-index|sibling-count)\(/i,
        CTA_HAY = /(?:^|[\s,(\/])(?:-webkit-calc|calc|min|max|clamp|round|mod|rem|sin|cos|tan|asin|acos|atan2?|pow|sqrt|hypot|log|exp|abs|sign|progress|sibling-index|sibling-count)\(/i,
        CTA_NO = /[^\w-](attr|anchor|anchor-size|calc-size|inherit|random|random-item|media-progress|container-progress|ident|if|size)\(/i,
        CTA_N = {calc: [1, 1], min: [1, 1e9], max: [1, 1e9], clamp: [3, 3], round: [1, 2], mod: [2, 2], rem: [2, 2], sin: [1, 1], cos: [1, 1], tan: [1, 1], asin: [1, 1], acos: [1, 1], atan: [1, 1], atan2: [2, 2],
            pow: [2, 2], sqrt: [1, 1], hypot: [1, 1e9], log: [1, 2], exp: [1, 1], abs: [1, 1], sign: [1, 1], progress: [3, 3]},
        CTA_U = {px: [1, 'px'], 'in': [96, 'px'], cm: [96 / 2.54, 'px'], mm: [96 / 25.4, 'px'], q: [96 / 101.6, 'px'], pt: [4 / 3, 'px'], pc: [16, 'px'], deg: [1, 'deg'], grad: [0.9, 'deg'], rad: [180 / Math.PI, 'deg'], turn: [360, 'deg'],
            s: [1, 's'], ms: [0.001, 's'], hz: [1, 'hz'], khz: [1000, 'hz'], dppx: [1, 'dppx'], x: [1, 'dppx'], dpi: [1 / 96, 'dppx'], dpcm: [2.54 / 96, 'dppx'], fr: [1, 'fr']},
        CTA_T = {deg: 'a', s: 't', hz: 'f', dppx: 'r', fr: 'x', '%': 'p'};
    var ctaNombres = null;
    // El árbol de una cuenta ("calc(1px + 2em)"); null si está mal escrita
    function ctaLeer(t) {
        var i = 0, n = t.length, mal = {};
        function blancos() { var j = i; while (i < n && /\s/.test(t[i])) i++; return i > j; }
        function suma() {
            var h = [producto()], j, b, c;
            for (;;) {
                j = i; b = blancos(); c = t[i];
                if (c != '+' && c != '-') { i = j; break; }
                if (!b || !/\s/.test(t[i + 1] || '')) throw mal;
                i++;
                b = producto();
                h.push(c == '-' ? {o: '-', h: [b]} : b);
            }
            return h.length > 1 ? {o: '+', h: h} : h[0];
        }
        function producto() {
            var h = [uno()], j, b, c;
            for (;;) {
                j = i; blancos(); c = t[i];
                if (c != '*' && c != '/') { i = j; break; }
                i++;
                b = uno();
                h.push(c == '/' ? {o: '/', h: [b]} : b);
            }
            return h.length > 1 ? {o: '*', h: h} : h[0];
        }
        // (un paréntesis sin cerrar se cierra solo al final)
        function cierra() { blancos(); if (i < n && t[i++] != ')') throw mal; }
        function uno() {
            blancos();
            var r = t.slice(i, i + 200), m, f, h, e, x;
            if (r[0] == '(') { i++; x = suma(); cierra(); return x; }
            if ((m = CTA.exec(r))) {
                i += m[0].length;
                f = m[1].toLowerCase().replace('-webkit-', '');
                h = [];
                if (f.slice(0, 7) == 'sibling') { cierra(); return {o: f, h: h}; }
                if (f == 'progress') { blancos(); if ((x = /^no-clamp\s/i.exec(t.slice(i, i + 40)))) { i += x[0].length; e = 'no-clamp'; } }
                if (f == 'round') { blancos(); if ((x = /^(nearest|up|down|to-zero)\s*,/i.exec(t.slice(i, i + 40)))) { i += x[0].length; e = x[1].toLowerCase(); } }
                for (;;) {
                    blancos();
                    if (f == 'clamp' && h.length != 1 && (x = /^none\s*(?=[,)]|$)/i.exec(t.slice(i, i + 40)))) { i += x[0].length; h.push(null); }
                    else h.push(suma());
                    blancos();
                    if (t[i] != ',') break;
                    i++;
                }
                cierra();
                if (h.length < CTA_N[f][0] || h.length > CTA_N[f][1]) throw mal;
                if (f == 'calc') return h[0];
                if (f == 'clamp' && !(h[0] && h[2])) return h[0] ? {o: 'max', h: [h[0], h[1]]} : h[2] ? {o: 'min', h: [h[1], h[2]]} : h[1];
                return {o: f, h: h, e: e};
            }
            // (un componente del color de partida, en rgb(from ...): colDicho)
            if (ctaNombres && (m = /^[a-z]+(?![\w(-])/i.exec(r)) && ctaNombres.indexOf(m[0].toLowerCase()) >= 0) {
                i += m[0].length;
                return {o: '~', h: [], s: m[0].toLowerCase()};
            }
            if ((m = /^([-+]?(?:\d+\.\d+|\d+|\.\d+)(?:e[-+]?\d+)?)(%|[a-z]+)?/i.exec(r))) {
                i += m[0].length;
                e = (m[2] || '').toLowerCase();
                if (e && e != '%' && !CTA_U[e] && !LARGO.test('1' + e)) throw mal;
                return {v: +m[1], u: e};
            }
            if ((m = /^(pi|e|-?infinity|nan)(?![\w-])/i.exec(r))) {
                i += m[0].length;
                return {v: {pi: Math.PI, e: Math.E, infinity: Infinity, '-infinity': -Infinity, nan: NaN}[m[1].toLowerCase()], u: ''};
            }
            throw mal;
        }
        t = t.replace(/\/\*[^]*?\*\//g, ' ');
        n = t.length;
        try { var a = suma(); blancos(); return i < n ? null : a; } catch (x) { if (x === mal) return null; throw x; }
    }
    // El tipo: {} un número, {l: 1} una longitud, a ángulo, t tiempo, f frecuencia, r resolución, x fr, p %; null si no cuadra.
    // (con pl, un % vale como una longitud)
    function ctaTipo(n, pl) {
        var r = {}, k, i, x;
        if (!n.o) { if (n.u) r[n.u == '%' && pl ? 'l' : CTA_T[(CTA_U[n.u] || [0, n.u])[1]] || 'l'] = 1; return r; }
        var h = n.h.map(function (y) { return ctaTipo(y, pl); });
        if (h.indexOf(null) >= 0) return null;
        if (n.o == '-') return h[0];
        if (!h.length) return {};
        if (n.o == '/') { for (k in h[0]) r[k] = -h[0][k]; return r; }
        if (n.o == '*') {
            for (i = 0; i < h.length; i++) for (k in h[i]) { x = (r[k] || 0) + h[i][k]; if (x) r[k] = x; else delete r[k]; }
            return r;
        }
        if (n.o == 'round' && h.length == 1) return ctaClave(h[0]) ? null : h[0];
        for (i = 1; i < h.length; i++) if (ctaClave(h[i]) != ctaClave(h[0])) return null;
        k = ctaClave(h[0]);
        if (n.o == 'sin' || n.o == 'cos' || n.o == 'tan') return !k || k == 'a' ? {} : null;
        if (n.o == 'atan2') return {a: 1};
        if (/^(asin|acos|atan)$/.test(n.o)) return k ? null : {a: 1};
        if (/^(pow|sqrt|log|exp)$/.test(n.o)) return k ? null : {};
        return n.o == 'sign' || n.o == 'progress' ? {} : h[0];
    }
    function ctaClave(t) { return Object.keys(t).sort().map(function (k) { return t[k] == 1 ? k : k + t[k]; }).join(' '); }
    function ctaRedondo(m, a, b) {
        if (a != a || b != b || !b || Math.abs(a) == Infinity && Math.abs(b) == Infinity) return NaN;
        if (Math.abs(a) == Infinity) return a;
        b = Math.abs(b);
        var neg = a < 0 || 1 / a < 0;
        if (b == Infinity) return m == 'up' && a > 0 ? Infinity : m == 'down' && a < 0 ? -Infinity : neg ? -0 : 0;
        if (a % b == 0) return a;
        var q = a / b, d = Math.floor(q) * b, u = Math.ceil(q) * b, r = m == 'up' ? u : m == 'down' ? d : m == 'to-zero' ? (neg ? u : d) : a - d < u - a ? d : u;
        return r || (neg ? -0 : 0);
    }
    // Un seno, coseno o tangente, exacto en los ángulos rectos
    function ctaSeno(f, x) {
        var g = x.u == 'deg' ? x.v : x.v * 180 / Math.PI, c = Math.round(g / 90), r = g * Math.PI / 180;
        if (Math.abs(g - c * 90) < 1e-9 * Math.max(1, Math.abs(g))) {
            c = (c % 4 + 4) % 4;
            if (f == 'tan') return c == 1 ? Infinity : c == 3 ? -Infinity : g < 0 || 1 / g < 0 ? -0 : 0;
            c = f == 'cos' ? [1, 0, -1, 0][c] : [0, 1, 0, -1][c];
            return c || (f == 'sin' && (g < 0 || 1 / g < 0) ? -0 : 0);
        }
        return Math[f](r);
    }
    // El árbol simplificado (Values 4, 10.10.1); px(v, u): las unidades que se saben, en px (o undefined); pl: los % son de una
    // longitud, y no se sabe cuál es mayor
    function ctaSimple(n, px, pl) {
        var x, i, j, y;
        if (!n.o) {
            if ((x = CTA_U[n.u])) return {v: n.v * x[0], u: x[1]};
            if (n.u && px && (x = px(n.v, n.u)) !== undefined) return {v: x, u: 'px'};
            return n;
        }
        if (!n.h.length) return px && px.el && px.el.parentElement ? {v: n.o == 'sibling-count' ? px.el.parentElement.children.length : [].indexOf.call(px.el.parentElement.children, px.el) + 1, u: ''} : n;
        var o = n.o, h = n.h.map(function (z) { return ctaSimple(z, px, pl); }), a = h[0], uno = true;
        for (i = 0; i < h.length; i++) if (h[i].o || h[i].u != a.u) uno = false;
        // (menos una suma de números: cada uno, con el signo cambiado)
        if (o == '-' && a.o == '+' && !a.h.some(function (z) { return z.o; })) return {o: '+', h: a.h.map(function (z) { return {v: -z.v, u: z.u}; })};
        if (o == '-') return a.o == '-' ? a.h[0] : a.o ? {o: o, h: h} : {v: -a.v, u: a.u};
        if (o == '/') return a.o == '/' ? a.h[0] : a.o || a.u ? {o: o, h: h} : {v: 1 / a.v, u: ''};
        if (o == '+') {
            for (i = 0, y = []; i < h.length; i++) y = y.concat(h[i].o == '+' ? h[i].h : [h[i]]);
            for (i = 0, h = []; i < y.length; i++) {
                x = null;
                if (!y[i].o) for (j = 0; j < h.length; j++) if (!h[j].o && h[j].u == y[i].u) x = h[j];
                if (x) h[h.indexOf(x)] = {v: x.v + y[i].v, u: x.u}; else h.push(y[i]);
            }
            return h.length == 1 ? h[0] : {o: o, h: h};
        }
        if (o == '*') {
            for (i = 0, y = []; i < h.length; i++) y = y.concat(h[i].o == '*' ? h[i].h : [h[i]]);
            var k = 1, hay = false, us = {}, solo = true;
            for (i = 0, h = []; i < y.length; i++) {
                if (!y[i].o && !y[i].u) { k *= y[i].v; hay = true; continue; }
                h.push(y[i]);
                x = y[i].o == '/' ? y[i].h[0] : y[i];
                if (x.o) solo = false; else us[x.u] = (us[x.u] || 0) + (x === y[i] ? 1 : -1);
            }
            if (!h.length) return {v: k, u: ''};
            if (solo) {
                for (x in us) if (!us[x]) delete us[x];
                x = Object.keys(us);
                if (!x.length || x.length == 1 && us[x[0]] == 1) {
                    for (i = 0; i < h.length; i++) k = h[i].o ? k / h[i].h[0].v : k * h[i].v;
                    return {v: k, u: x[0] || ''};
                }
            }
            if (hay && h.length == 1 && h[0].o == '+' && !h[0].h.some(function (z) { return z.o; })) return {o: '+', h: h[0].h.map(function (z) { return {v: z.v * k, u: z.u}; })};
            if (hay) h.unshift({v: k, u: ''});
            return {o: o, h: h};
        }
        if (o == 'min' || o == 'max') {
            // (lo que se puede comparar, ya comparado)
            for (i = 0, y = []; i < h.length; i++) {
                x = null;
                if (!h[i].o && !(pl && h[i].u == '%')) for (j = 0; j < y.length; j++) if (!y[j].o && y[j].u == h[i].u) x = y[j];
                if (x) y[y.indexOf(x)] = {v: Math[o](x.v, h[i].v), u: x.u}; else y.push(h[i]);
            }
            return y.length == 1 ? y[0] : {o: o, h: y};
        }
        n = {o: o, h: h, e: n.e};
        if (!uno || pl && a.u == '%') return n;
        var v = a.v, w = h[1] && h[1].v;
        switch (o) {
        case 'clamp': return {v: Math.max(v, Math.min(w, h[2].v)), u: a.u};
        case 'round': return {v: ctaRedondo(n.e || 'nearest', v, h[1] ? w : 1), u: a.u};
        case 'rem': return {v: v % w, u: a.u};
        case 'mod':
            if (Math.abs(w) == Infinity && isFinite(v)) x = (v < 0 || 1 / v < 0) == (w < 0) ? v : NaN;
            else { x = v % w; if (x && x < 0 != w < 0) x += w; else if (x === 0) x = w < 0 ? -0 : 0; }
            return {v: x, u: a.u};
        case 'sin': case 'cos': case 'tan': return {v: ctaSeno(o, a), u: ''};
        case 'asin': case 'acos': case 'atan': return {v: Math[o](v) * 180 / Math.PI, u: 'deg'};
        case 'atan2': return {v: Math.atan2(v, w) * 180 / Math.PI, u: 'deg'};
        case 'pow': return {v: v != v || w != w ? NaN : Math.pow(v, w), u: ''};
        case 'progress': x = h[2].v == w ? (n.e && v != w ? (v - w) * Infinity : 0) : (v - w) / (h[2].v - w); return {v: n.e ? x : Math.max(0, Math.min(1, x)), u: ''};
        case 'sqrt': return {v: Math.sqrt(v), u: ''};
        case 'hypot': return {v: h.some(function (z) { return z.v != z.v; }) ? NaN : Math.hypot.apply(null, h.map(function (z) { return z.v; })), u: a.u};
        case 'log': return {v: h[1] ? w == 1 ? NaN : Math.log(v) / Math.log(w) : Math.log(v), u: ''};
        case 'exp': return {v: Math.exp(v), u: ''};
        case 'abs': return {v: Math.abs(v), u: a.u};
        case 'sign': return {v: Math.sign(v), u: ''};
        }
        return n;
    }
    function ctaNum(v, u) { return isFinite(v) ? cssNum(v) + u : (v != v ? 'NaN' : v > 0 ? 'infinity' : '-infinity') + (u ? ' * 1' + u : ''); }
    // (los hijos de una suma o un producto: los números, los %, las unidades por orden, y lo demás)
    function ctaOrden(h) {
        var c = function (x) { return x.o ? '~' : x.u == '%' ? '!' : x.u; };
        return h.map(function (x, i) { return [c(x), i, x]; }).sort(function (a, b) { return a[0] < b[0] ? -1 : a[0] > b[0] ? 1 : a[1] - b[1]; }).map(function (x) { return x[2]; });
    }
    function ctaTexto(n, suelto) {
        if (!n.o) return ctaNum(n.v, n.u);
        if (n.s) return n.s;
        var r, h;
        if (n.o == '-') r = '-1 * ' + ctaTexto(n.h[0]);
        else if (n.o == '/') r = '1 / ' + ctaTexto(n.h[0]);
        else if (n.o == '+') {
            h = ctaOrden(n.h);
            r = ctaTexto(h[0]);
            h.slice(1).forEach(function (x) { r += x.o == '-' ? ' - ' + ctaTexto(x.h[0]) : !x.o && x.v < 0 ? ' - ' + ctaNum(-x.v, x.u) : ' + ' + ctaTexto(x); });
        } else if (n.o == '*') {
            h = ctaOrden(n.h);
            r = ctaTexto(h[0]);
            h.slice(1).forEach(function (x) { r += x.o == '/' ? ' / ' + ctaTexto(x.h[0]) : ' * ' + ctaTexto(x); });
        } else return n.o + '(' + (n.e && n.e != 'nearest' ? n.e + (n.o == 'progress' ? ' ' : ', ') : '') + n.h.map(function (x) { return ctaTexto(x, true); }).join(', ') + ')';
        return suelto ? r : '(' + r + ')';
    }
    // La cuenta entera: calc(...) o la función
    function ctaEntera(n) { return /^[a-z]/.test(n.o || '') ? ctaTexto(n) : 'calc(' + ctaTexto(n, true) + ')'; }
    // Lo que admite cada propiedad (o la función que tiene fuera): los tipos, separados por comas; undefined si no se sabe
    function ctaAdmite(k, f) {
        if (/^(rotate|skew|hue-rotate)/.test(f)) return 'a';
        if (/^(scale|matrix|brightness|contrast|saturate|grayscale|sepia|invert|cubic-bezier|steps)/.test(f)) return ',p';
        if (/^(translate|perspective|blur)/.test(f)) return 'l';
        if (f) return undefined;
        if (k == 'line-height' || k == 'tab-size' || k == 'stroke-width') return ',l';
        if (CSS_LARGO[k]) return 'l';
        if (/^(z-index|order|orphans|widows|flex-grow|flex-shrink|column-count|font-weight|max-lines)$/.test(k)) return '';
        if (/opacity$/.test(k) || k == 'scale' || k == 'zoom') return ',p';
        if (/-(delay|duration)$/.test(k)) return 't';
        if (k == 'image-resolution') return 'r';
        return undefined;
    }
    // v con cada cuenta cambiada por lo que diga hacer(árbol, k, f, pl); null si alguna no vale
    function ctaCambiar(k, v, hacer) {
        var r = '', i = 0, n = v.length, q = '', fs = [], f = '', c, m, a, j, p, ad, pl, ti;
        while (i < n) {
            c = v[i];
            if (q) { if (c == '\\') { r += c; c = v[++i] || ''; } else if (c == q) q = ''; r += c; i++; continue; }
            if (c == '"' || c == "'") { q = c; r += c; i++; continue; }
            if (/[a-z-]/i.test(c) && !/[\w-]/.test(v[i - 1] || '')) {
                if ((m = CTA.exec(v.slice(i, i + 16)))) {
                    for (j = i + m[0].length, p = 1; j < n && p; j++) if (v[j] == '(') p++; else if (v[j] == ')') p--;
                    a = ctaLeer(v.slice(i, j));
                    ad = ctaAdmite(k, fs[fs.length - 1] || '');
                    pl = ad === undefined || ad.indexOf('l') >= 0;
                    if (!a || !(ti = ctaTipo(a, pl)) || ad !== undefined && !/[lp]/.test(ad) && /%/.test(v.slice(i, j))) return null;
                    ti = ctaClave(ti);
                    if (ad === undefined ? ti && !/^[a-z]$/.test(ti) : ad.split(',').indexOf(ti) < 0) return null;
                    r += hacer(a, pl);
                    i = j;
                    continue;
                }
                m = /^[\w-]+/.exec(v.slice(i));
                r += m[0]; i += m[0].length; f = m[0].toLowerCase();
                if (f == 'url' && v[i] == '(') { j = v.indexOf(')', i); if (j < 0) j = n; r += v.slice(i, j); i = j; }
                else if (v[i] == '(') { fs.push(f); r += '('; i++; }
                continue;
            }
            if (c == '(') fs.push(''); else if (c == ')') fs.pop();
            r += c; i++;
        }
        return r;
    }
    function ctaCanon(k, v) { return ctaCambiar(k, v, function (a, pl) { return ctaEntera(ctaSimple(a, null, pl)); }); }
    // (lo calculado: em, vw... en px, y con base también los %; un infinito, el número más grande que se guarda)
    function ctaCalcular(el, k, v, ps, base) {
        return ctaCambiar(k, v, function (a, pl) {
            function px(n, u) { var x; return u == '%' ? base === undefined || !pl ? undefined : n * base / 100 : isNaN(x = aPx(1, u, el, ps, k)) ? undefined : n * x; }
            px.el = ps ? null : el;
            var r = ctaSimple(a, px, pl);
            if (r.o) return ctaEntera(r);
            return (r.v != r.v || r.u == 'deg' && !isFinite(r.v) ? '0' : isFinite(r.v) ? cssNum(r.v) : r.v > 0 ? '33554400' : '-33554400') + r.u;
        });
    }
    // Un valor como lo guarda el CSSOM (los colores en rgb(), 0px, url("...")); null si no vale para esa propiedad
    // (las palabras y los colores con # que ya se miraron: display, color...; y un translate de una animación, tal cual)
    var CANONES = new Map(), PALABRA_SUELTA = /^(#|[a-z-]+$)/i,
        TRASLADO = /^translate(\(-?\d+(\.\d+)?px, -?\d+(\.\d+)?px\)|3d\(-?\d+(\.\d+)?px, -?\d+(\.\d+)?px, -?\d+(\.\d+)?px\)|[XYZ]\(-?\d+(\.\d+)?px\))$/;
    function cssCanon(k, v) {
        if (k == 'opacity') { if (/^(0|1|0\.\d+)$/.test(v)) return cssNum(+v); }
        else if (k == 'transform' && TRASLADO.test(v)) return v;
        if (v.length > 24 || !PALABRA_SUELTA.test(v)) return cssCanonDe(k, v);
        var c = k + ':' + v, r = CANONES.get(c);
        if (r === undefined) {
            r = cssCanonDe(k, v);
            if (CANONES.size >= 300) CANONES.clear();
            CANONES.set(c, r);
        }
        return r;
    }
    function cssCanonDe(k, v) {
        if (k.slice(0, 10) == 'transition') hayTr = true;
        if (PX_SUELTO.test(v)) { if (CSS_LARGO[k]) return v[0] == '-' && /^(padding|width|height|min-|max-|border|outline-width|font-size|column|row|flex)/.test(k) && +v.slice(0, -2) ? null : v; }
        if (k.slice(0, 2) == '--') return v;
        var vl = v.toLowerCase();
        if (GLOBALES_CSS.test(vl)) return vl;
        if (vl.indexOf('var(') >= 0) return __dashweb_css_vale(n || k, v) ? v : null;
        if (vl.indexOf('env(') >= 0) return v;
        if (/[{};]/.test(v.replace(/"[^"]*"|'[^']*'|url\([^)]*\)/g, ''))) return null;
        var n = cssNombre(k);
        if (CSS_LOGICA[n]) n = CSS_LOGICA[n][0];
        if (CSS_COLOR[n]) {
            if (vl.indexOf('/*') >= 0) vl = v.replace(/\/\*[\s\S]*?\*\//g, ' ').trim().toLowerCase();
            if (/[^\x00-\x7f]/.test(v)) return null;
            if (vl == 'currentcolor' || vl == 'transparent') return vl;
            if (vl == 'auto') return n == 'caret-color' ? vl : null;
            if (vl == 'invert' && n == 'outline-color') return vl;
            if (vl.indexOf('(') > 0) return colDicho(v);
            if (/^[a-z]+$/.test(vl)) return cssColor(vl) === null ? (/^(canvas|canvastext|linktext|visitedtext|activetext|buttonface|buttontext|buttonborder|field|fieldtext|highlight|highlighttext|selecteditem|selecteditemtext|mark|marktext|graytext|accentcolor|accentcolortext|window|windowtext|menu|menutext|infobackground|infotext)$/.test(vl) ? vl : null) : vl;
            if (vl[0] == '#' || /^(rgb|hsl)a?\(|^hwb\(/.test(vl)) { if (!__dashweb_css_vale('color', v)) return null; return cssColor(v); }
            return /^[a-z-]+\(.*\)$/.test(vl) ? v : null;
        }
        if (CSS_IMAGEN[n]) return listaCanon(v, CSS_IMAGEN[n], imgCanon);
        if (v.indexOf('(') > 0 && CTA_HAY.test(v) && !CTA_NO.test(' ' + v)) { if ((v = ctaCanon(n || k, v)) === null) return null; vl = v.toLowerCase(); }
        if (CSS_CAPA[n]) return listaCanon(vl, /^(border|object)/.test(n), CSS_CAPA[n]);
        if (CSS_LARGO[n]) {
            var ps = n == 'border-spacing' || /-radius$/.test(n) ? cssPartir(v, ' ') : [v];
            if (ps.length > 2) return null;
            for (var i = 0; i < ps.length; i++) {
                var p = ps[i].toLowerCase();
                if (p === '0' || p === '-0' || p === '+0' || p === '0.0') { ps[i] = n == 'line-height' || n == 'tab-size' || n == 'stroke-width' ? '0' : '0px'; continue; }
                if (LARGO.test(p)) {
                    if (p[0] == '-' && parseFloat(p) && !/^(margin|top|right|bottom|left|letter|word|text-indent|outline-offset|vertical|scroll-margin)/.test(n)) return null;
                    var q = LARGO.exec(p);
                    ps[i] = cssNum(parseFloat(p)) + q[3];
                    continue;
                }
                if (/^[-+]?(\d+\.?\d*|\.\d+)(e[-+]?\d+)?$/.test(p)) {
                    if (n == 'line-height' || n == 'tab-size' || n == 'stroke-width') { if (p[0] == '-') return null; ps[i] = cssNum(+p); continue; }
                    if (document.compatMode == 'BackCompat') { ps[i] = cssNum(+p) + 'px'; continue; }
                    return null;
                }
                if (FUNCION_LARGO.test(p)) { if (p.indexOf(',') >= 0) ps[i] = cssLimpio(ps[i]); continue; }
                var pal = PALABRA_LARGO[n];
                if (pal === undefined) pal = /^border-.*-width$/.test(n) ? 'thin medium thick' : /^(margin|top|right|bottom|left|scroll-padding)/.test(n) ? 'auto' :
                    /^max-/.test(n) ? 'none min-content max-content fit-content stretch -webkit-fill-available -moz-available' : /^(min-)?(width|height)$/.test(n) ? 'auto min-content max-content fit-content stretch -webkit-fill-available -moz-available intrinsic min-intrinsic' :
                    /^contain-intrinsic/.test(n) ? 'none auto' : '';
                if ((' ' + pal + ' ').indexOf(' ' + p + ' ') < 0) return null;
                ps[i] = p;
            }
            if (ps.length == 2 && ps[0] == ps[1]) ps.length = 1;
            return ps.join(' ');
        }
        if (n == 'aspect-ratio' && !CTA.test(v)) {
            // auto, 3 / 2, 1.5 (que es 1.5 / 1) y auto con cualquiera de los dos; sin negativos
            var ar = /^(auto\s+)?\+?(\d+\.?\d*|\.\d+)(?:\s*\/\s*\+?(\d+\.?\d*|\.\d+))?(\s+auto)?$/.exec(vl);
            if (vl == 'auto') return vl;
            if (!ar || ar[1] && ar[4]) return null;
            return (ar[1] || ar[4] ? 'auto ' : '') + cssNum(+ar[2]) + ' / ' + (ar[3] === undefined ? '1' : cssNum(+ar[3]));
        }
        if (n == 'opacity' || n == 'flex-grow' || n == 'flex-shrink' || n == 'order' || n == 'z-index' || /-opacity$/.test(n)) {
            if (n == 'z-index' && vl == 'auto') return vl;
            if (CTA.test(v)) return cssPartir(v, ' ').length == 1 ? v : null;
            if (/^[-+]?(\d+\.?\d*|\.\d+)%$/.test(vl) && /opacity$/.test(n)) return cssNum(parseFloat(vl) / 100);
            if (!/^[-+]?(\d+\.?\d*|\.\d+)(e[-+]?\d+)?$/.test(vl)) return null;
            if ((n == 'order' || n == 'z-index') && vl.indexOf('.') >= 0 || /^flex/.test(n) && +vl < 0) return null;
            return cssNum(+vl);
        }
        if (/-style$/.test(n) && !CSS_ABR[n] && /^(border|outline|column-rule)/.test(n)) return vl == 'auto' && n != 'outline-style' ? null : /^(none|hidden|dotted|dashed|solid|double|groove|ridge|inset|outset|auto)$/.test(vl) ? vl : null;
        if (n == 'display' && !/^(none|contents|block|inline|inline-block|flex|inline-flex|grid|inline-grid|table|inline-table|table-row|table-cell|table-column|table-caption|table-row-group|table-header-group|table-footer-group|table-column-group|list-item|flow-root|run-in|ruby|ruby-text|ruby-base|ruby-text-container|ruby-base-container|math|-webkit-box|-webkit-inline-box|-webkit-flex|-webkit-inline-flex|-ms-flexbox|-ms-grid)$/.test(vl))
            return /^(block|inline|run-in|flow|flow-root|flex|grid|table|ruby|list-item)( (block|inline|run-in|flow|flow-root|flex|grid|table|ruby|list-item)){1,2}$/.test(vl) ? vl : null;
        if (/^overflow-[xy]$/.test(n)) return /^(visible|hidden|clip|scroll|auto|overlay)$/.test(vl) ? vl : null;
        if (VALE_SOLO[n]) return VALE_SOLO[n].test(vl) ? cssLimpio(vl) : null;
        if (!(CTA_HAY.test(v) && ctaAdmite(n || k, '') !== undefined) && !__dashweb_css_vale(n || k, v)) return null;
        if (n == 'content' || n == 'quotes') v = v.replace(/"(?:[^"\\]|\\.)*"|'((?:[^'\\]|\\.)*)'/g, function (m, q) { return q === undefined ? m : '"' + q.replace(/\\'/g, "'").replace(/"/g, '\\"') + '"'; }).replace(/\bcounter\(\s*([-\w]+)\s*,\s*decimal\s*\)/gi, 'counter($1)');
        if (/^[a-z][a-z -]*$/i.test(v) && !(CSS_ABR[n] && /^[42br2Bgpi]$/.test(CSS_ABR[n].t)) && !/^(font|animation|content|counter|container|grid|quotes|will-change|view-)/.test(n)) return vl.replace(/\s+/g, ' ');
        if (CSS_ABR[n] && /^[42br2Bfgpi]$/.test(CSS_ABR[n].t)) {
            var x = cssAbrir(n, v);
            return x ? cssJuntar(n, function (p) { return x[p]; }) || cssLimpio(v) : null;
        }
        return cssLimpio(v);
    }
    // Las que se miran aquí (lib/estilo.dash no las usa)
    var LARGO_O = '|[-+]?(\\d+\\.?\\d*|\\.\\d+)([a-z]+|%)|[-+]?0|calc\\(.*\\))$',
        VALE_SOLO = {'page-break-before': /^(auto|always|avoid|left|right)$/, 'page-break-after': /^(auto|always|avoid|left|right)$/, 'page-break-inside': /^(auto|avoid)$/,
            'baseline-source': /^(auto|first|last)$/, 'baseline-shift': new RegExp('^(sub|super|top|center|bottom' + LARGO_O), 'page-orientation': /^(upright|rotate-left|rotate-right)$/,
            size: /^(auto|(portrait|landscape)|(a[345]|b[45]|jis-b[45]|letter|legal|ledger)( (portrait|landscape))?|(portrait|landscape) (a[345]|b[45]|jis-b[45]|letter|legal|ledger)|\d*\.?\d+(px|mm|cm|in|pt|pc|q|em)( \d*\.?\d+(px|mm|cm|in|pt|pc|q|em))?)$/};
    // Una posición (background-position) como [x, y], cada una con su lado y su distancia; null si no vale
    function cssPosicion(v) {
        var p = cssPartir(v, ' '), l = [], i, a, b;
        if (!p.length || p.length > 4) return null;
        for (i = 0; i < p.length; i++) {
            if (/^(left|right|top|bottom|center)$/.test(p[i])) l.push([p[i]]);
            else {
                if ((a = cssCanon('left', p[i])) === null || a == 'auto' || GLOBALES_CSS.test(a)) return null;
                a = a.replace(/^-0(?=[a-z%])/, '0');
                // (con tres o cuatro partes, la distancia va detrás de su lado)
                if (p.length > 2) { b = l[l.length - 1]; if (!b || b.length > 1 || b[0] == 'center') return null; b.push(a); }
                else l.push([a]);
            }
        }
        if (l.length > 2) return null;
        if (l.length == 1) { if (p.length > 1) return null; l = /^(top|bottom)$/.test(l[0][0]) ? [['center'], l[0]] : [l[0], ['center']]; }
        var h = /^(left|right)$/, w = /^(top|bottom)$/, c = /^(left|right|top|bottom|center)$/;
        if (w.test(l[0][0]) || h.test(l[1][0])) { if (!c.test(l[0][0]) || !c.test(l[1][0])) return null; l.reverse(); }
        if (w.test(l[0][0]) || h.test(l[1][0])) return null;
        return [l[0].join(' '), l[1].join(' ')];
    }
    // Una lista (separada por comas, si no es de las de un solo valor) con cada parte como la escribe uno()
    function listaCanon(v, sola, uno) {
        var l = cssPartir(v, ','), i;
        if (sola === true && l.length > 1) return null;
        for (i = 0; i < l.length; i++) if (!l[i] || (l[i] = uno(l[i])) === null) return null;
        return l.join(', ');
    }
    // Las que llevan una imagen (true: solo una)
    var CSS_IMAGEN = {'background-image': 1, 'mask-image': 1, 'border-image-source': true, 'list-style-image': true}, SIN_SIGNO = /^\+?(\d+\.?\d*|\.\d+)(e[-+]?\d+)?$/;
    // De una a max medidas sin signo, juntas como en margin (las de la expresión valen tal cual)
    function medidas(v, max, vale, sin, resto) {
        var p = cssPartir(v, ' '), i, a;
        if (!p.length || p.length > max) return null;
        for (i = 0; i < p.length; i++) {
            if (vale.test(p[i])) continue;
            if (sin && SIN_SIGNO.test(p[i])) { p[i] = cssNum(+p[i]); continue; }
            if (sin && CTA.test(p[i]) && (a = ctaCanon('order', p[i])) !== null) { p[i] = a; continue; }
            if ((a = cssCanon('width', p[i])) === null || !/^[\d.]|\(/.test(a) || resto && resto.test(a)) return null;
            p[i] = a;
        }
        return p;
    }
    function cuatroLados(p) {
        p = [p[0], p[1] || p[0], p[2] || p[0], p[3] || p[1] || p[0]];
        return p[1] == p[3] ? p[0] == p[2] ? p[0] == p[1] ? p[0] : p[0] + ' ' + p[1] : p[0] + ' ' + p[1] + ' ' + p[2] : p.join(' ');
    }
    // Un lado de background-position: left, 10px, right 10%
    function ladoCanon(re) {
        return function (v) {
            var p = cssPartir(v, ' '), a;
            if (v == 'center' || p.length == 1 && re.test(v)) return v;
            if (p.length > 2 || p.length == 2 && !re.test(p[0])) return null;
            a = cssCanon('left', p[p.length - 1]);
            return a === null || !/^[-+.\d]|\(/.test(a) ? null : p.length == 2 ? p[0] + ' ' + a : a;
        };
    }
    function palabrasCanon(re) { return function (v) { return re.test(v) ? v : null; }; }
    function posCanon(v) { v = cssPosicion(v); return v && v.join(' '); }
    var NADA = /^$/, CSS_CAPA = {
        'background-attachment': palabrasCanon(/^(scroll|fixed|local)$/), 'background-origin': palabrasCanon(/^(border|padding|content)-box$/),
        'background-clip': function (v) { return v == 'text border-area' ? 'border-area text' : /^((border|padding|content)-box|border-area( text)?|text)$/.test(v) ? v : null; },
        'object-fit': function (v) {
            var p = v.split(/\s+/), i = p.indexOf('scale-down');
            if (p.length == 1) return /^(fill|contain|cover|none|scale-down)$/.test(v) ? v : null;
            if (p.length > 2 || i < 0) return null;
            v = p[1 - i];
            return v == 'contain' ? 'scale-down' : v == 'cover' ? 'cover scale-down' : null;
        },
        'background-position': posCanon, 'object-position': function (v) { return cssPartir(v, ' ').length == 3 ? null : posCanon(v); },
        'background-position-x': ladoCanon(/^(left|right|x-start|x-end)$/), 'background-position-y': ladoCanon(/^(top|bottom|y-start|y-end)$/),
        'background-repeat': function (v) {
            if (v == 'repeat-x' || v == 'repeat-y') return v;
            var p = cssPartir(v, ' ');
            if (p.length > 2 || !p.every(function (x) { return /^(repeat|no-repeat|space|round)$/.test(x); })) return null;
            return p.length == 1 || p[0] == p[1] ? p[0] : v == 'repeat no-repeat' ? 'repeat-x' : v == 'no-repeat repeat' ? 'repeat-y' : p.join(' ');
        },
        'background-size': function (v) {
            if (v == 'cover' || v == 'contain') return v;
            var p = medidas(v, 2, /^auto$/);
            return p && (p[0] == 'auto' && (p[1] || p[0]) == 'auto' ? 'auto' : p[0] + ' ' + (p[1] || 'auto'));
        },
        'border-image-slice': function (v) {
            var f = /^fill\s|\sfill$/.test(v), p = medidas(v.replace(/^fill\s+|\s+fill$/, ''), 4, NADA, true, /[a-z]$/);
            return p && cuatroLados(p) + (f ? ' fill' : '');
        },
        'border-image-width': function (v) { var p = medidas(v, 4, /^auto$/, true); return p && cuatroLados(p); },
        'border-image-outset': function (v) { var p = medidas(v, 4, NADA, true, /%/); return p && cuatroLados(p); },
        'border-image-repeat': function (v) { var p = cssPartir(v, ' '); return p.length < 3 && p.every(function (x) { return /^(stretch|repeat|round|space)$/.test(x); }) ? p[1] && p[1] != p[0] ? p.join(' ') : p[0] : null; },
        'box-shadow': function (v) { return sombraCanon(v, 4); }, 'text-shadow': function (v) { return sombraCanon(v, 3); }
    };
    // Una sombra: el color, las medidas (la tercera, sin signo) e inset
    function sombraCanon(v, max) {
        var p = cssPartir(v, ' '), l = [], q = '', c, a, i;
        if (v == 'none') return v;
        for (i = 0; i < p.length; i++) {
            if (p[i] == 'inset' && max == 4) q += 'i';
            else if ((a = cssCanon('left', p[i])) !== null && /^[-+.\d]|\(/.test(a)) { if (/%/.test(a) || l.length == 2 && a[0] == '-') return null; l.push(a); q += 'l'; }
            else if ((a = colDicho(p[i])) !== null) { c = a; q += 'c'; }
            else return null;
        }
        if (l.length > max || !/^[ic]{0,2}ll+[ic]{0,2}$/.test(q) || /i.*i|c.*c/.test(q)) return null;
        return (c ? c + ' ' : '') + l.join(' ') + (/i/.test(q) ? ' inset' : '');
    }
    // Una imagen de CSS; con el elemento (y su pseudoelemento), lo calculado: los colores en rgb() y las medidas en px
    function imgCanon(v, el, ps) {
        var f = /^[-\w]*(?=\()/.exec(v), l, i, r;
        if (!f) return v.toLowerCase() == 'none' ? 'none' : null;
        if (typeof el != 'object') el = null;
        f = f[0].toLowerCase();
        if (/^(repeating-)?(linear|radial|conic)-gradient$/.test(f)) return degCanon(f, v, el, ps);
        if (f == 'image' || f == 'cross-fade' || f == 'light-dark') {
            if (v[v.length - 1] != ')') return null;
            l = cssPartir(v.slice(f.length + 1, -1), ',');
            if (f == 'image') {
                if (l.length > 1 || (r = colDicho(l[0])) === null) return null;
                return 'image(' + (el ? colCalc(el, r, ps) : r) + ')';
            }
            for (i = 0; i < l.length; i++) {
                var p = cssPartir(l[i], ' '), pc = '';
                if (f == 'cross-fade' && p.length == 2) {
                    pc = /%$|^calc\(/.test(p[0]) ? p.shift() : p.pop();
                    if (el) pc = CTA.test(pc) ? ctaCalcular(el, 'scale', pc, ps) || pc : pc;
                    if (/^[-\d.]+%$/.test(pc)) pc = cssNum(Math.max(0, Math.min(100, parseFloat(pc)))) + '%';
                    if (/^[\d.]+%$/.test(pc) ? parseFloat(pc) > 100 : !CTA.test(pc) || (pc = ctaCanon('scale', pc)) === null || !/%/.test(pc) || /px|em/.test(pc)) return null;
                }
                if (p.length != 1 || (r = imgCanon(p[0], el, ps)) === null && (f != 'cross-fade' || (r = colDicho(p[0])) === null || el && !(r = colCalc(el, r, ps)))) return null;
                l[i] = r + (pc ? ' ' + pc : '');
            }
            return (f == 'light-dark' && l.length != 2) ? null : f + '(' + l.join(', ') + ')';
        }
        if (/^(-webkit-)?image-set$/.test(f) && /light-dark\(\s*["']/.test(v)) return null;
        return /^(url|src|(-webkit-)?image-set|-webkit-[a-z-]+|(-moz-)?element|paint)$/.test(f) && __dashweb_css_vale('background-image', v) ? cssLimpio(v) : null;
    }
    function colCalc(el, c, ps) { return c == 'currentcolor' ? colorDe(el, ps) : cssColor(c) || (/^[a-z]+$/i.test(c) ? 'rgb(0, 0, 0)' : c); }
    // Un lado de una posición, calculado: left y top son 0%; right 10px, calc(100% - 10px)
    function ladoCalc(el, v, ps) {
        var p = cssPartir(v, ' '), fin = /^(right|bottom|x-end|y-end)$/.test(p[0]), d = p[p.length - 1];
        if (v == 'center') return '50%';
        if (p.length == 1 && /^[a-z-]+$/.test(v)) return fin ? '100%' : '0%';
        if (!fin) return largoDe(el, 'left', d, ps);
        return /^[-+.\de]+%$/.test(d) ? cssNum(100 - parseFloat(d)) + '%' : largoDe(el, 'left', 'calc(100% - ' + d + ')', ps);
    }
    // Un degradado: (la forma y el sitio) (in espacio), y los colores con sus lugares. Lo que es de fábrica no se escribe
    function degCanon(f, v, el, ps) {
        if (v[v.length - 1] != ')') return null;
        var t = f.replace('repeating-', '')[0], l = cssPartir(v.slice(f.length + 1, -1).toLowerCase(), ','), h = '', m = '', i, q, a, x, viejos = true, antes;
        function largo(x) {
            var a = cssCanon('left', x);
            return a === null || !/^[-+.\d]|\(/.test(a) ? null : el ? largoDe(el, 'left', a, ps) : a;
        }
        function angulo(x) {
            if (x == '0') return '0deg';
            if (CTA.test(x)) return el ? ctaCalcular(el, 'rotate', 'rotate(' + x + ')', ps).slice(7, -1) : (x = ctaCanon('rotate', 'rotate(' + x + ')')) && x.slice(7, -1);
            var q = /^([-+]?(?:\d+\.?\d*|\.\d+)(?:e[-+]?\d+)?)(deg|grad|rad|turn)$/.exec(x);
            return q ? el ? cssNum(q[1] * GRADOS[q[2]]) + 'deg' : cssNum(+q[1]) + q[2] : null;
        }
        function lugar(x) {
            if (t != 'c') return largo(x);
            if (/^[-+.\d]+%$/.test(x)) return largo(x);
            // (ángulos y % juntos: se hace la cuenta como si fueran px)
            if (CTA.test(x) && x.indexOf('%') > 0) { x = x.replace(/([\d.])deg/g, '$1px'); x = el ? ctaCalcular(el, 'left', x, ps) : ctaCanon('left', x); return x && x.replace(/([\d.])px/g, '$1deg'); }
            return angulo(x);
        }
        // {c: color, s: lo que se escribe} o {h: un lugar suelto}
        function tope(x) {
            var q = cssPartir(x, ' '), c = null, a = [], i, y;
            for (i = 0; i < q.length; i++) {
                if (/^[-+.\d]|^[a-z-]+\(/.test(q[i]) && (y = lugar(q[i])) !== null) a.push(y);
                else if (c === null && (!i || i == q.length - 1) && (c = colDicho(q[i])) !== null) y = 0;
                else return null;
            }
            if (c === null) return a.length == 1 ? {h: 1, s: a[0]} : null;
            if (a.length > 2) return null;
            if (/^(color|(ok)?la?ch|(ok)?lab|color-mix)\(|\(from /.test(c)) viejos = false;
            return {c: c, s: [el ? colCalc(el, c, ps) : c].concat(a).join(' ')};
        }
        if (l.indexOf('') >= 0) return null;
        if (!(x = tope(l[0])) || x.h) { h = l.shift(); viejos = true; }
        for (i = 0, antes = 1; i < l.length; i++) {
            if (!(x = tope(l[i])) || x.h && antes) return null;
            antes = x.h; l[i] = x.s;
        }
        if (antes || !l.length) return null;
        q = cssPartir(h, ' ');
        if ((i = q.indexOf('in')) >= 0) {
            a = q.splice(i, q[i + 3] == 'hue' ? 4 : 2);
            if (i && i < q.length || !/^((ok)?lab|srgb(-linear)?|display-p3(-linear)?|a98-rgb|prophoto-rgb|rec2020|xyz(-d50|-d65)?|hsl|hwb|(ok)?lch)$/.test(a[1])) return null;
            if (a[2] && (!/^(hsl|hwb|(ok)?lch)$/.test(a[1]) || !/^(shorter|longer|increasing|decreasing)$/.test(a[2]))) return null;
            if (a[2] == 'shorter') a.length = 2;
            if (a[1] == 'xyz') a[1] = 'xyz-d65';
            m = a.join(' ');
            if (m == (viejos ? 'in srgb' : 'in oklab')) m = '';
        }
        h = q.join(' ');
        if (t == 'l') {
            if (q[0] == 'to') { if (!/^to (left|right|top|bottom|(left|right) (top|bottom)|(top|bottom) (left|right))$/.test(h)) return null; if (h == 'to bottom') h = ''; }
            else if (h) { if (q.length > 1 || (h = angulo(h)) === null) return null; if (h == '180deg') h = ''; }
        } else if (h) {
            h = '';
            if ((i = q.indexOf('at')) >= 0) {
                a = q.splice(i).slice(1);
                if (a.length == 3 || !(a = cssPosicion(a.join(' ')))) return null;
                if (el) a = a.map(function (x) { return ladoCalc(el, x, ps); });
                a = a.join(' ');
                h = a == 'center center' || el && a == '50% 50%' ? '' : 'at ' + a;
            }
            if (t == 'c') {
                if (q.length) { if (q.length != 2 || q[0] != 'from' || (a = angulo(q[1])) === null) return null; if (a != '0deg') h = 'from ' + a + (h ? ' ' + h : ''); }
            } else if (q.length) {
                x = '';
                a = q.filter(function (y) { if (y != 'circle' && y != 'ellipse') return true; x += y; });
                if (x && x != 'circle' && x != 'ellipse' || a.length == q.length - 1 && q[0] != x && q[q.length - 1] != x) return null;
                if (a.length == 1 && /^(closest|farthest)-(side|corner)$/.test(a[0])) a = a[0] == 'farthest-corner' ? '' : a[0];
                else if (a.length) {
                    if (a.length > 2 || a.length == 2 && x == 'circle' || a.length == 1 && (x == 'ellipse' || /%/.test(a[0]))) return null;
                    a = a.map(largo);
                    if (a.some(function (y) { return y === null || y[0] == '-' && y != '-0px'; })) return null;
                    a = a.join(' '); x = '';
                } else a = '';
                h = [x == 'circle' ? x : '', a, h].filter(Boolean).join(' ');
            }
        }
        h = [h, m].filter(Boolean).join(' ');
        return f + '(' + (h ? h + ', ' : '') + l.join(', ') + ')';
    }
    // Lo calculado de los fondos, border-image y object-position
    function fondoCalc(el, k, v, ps) {
        if (CSS_IMAGEN[k]) return cssPartir(v, ',').map(function (x) { return imgCanon(x, el, ps) || cssLimpio(x); }).join(', ');
        v = listaCanon(v.toLowerCase(), 0, CSS_CAPA[k]) || v;
        return cssPartir(v, ',').map(function (x) {
            if (/^background-position-/.test(k)) return ladoCalc(el, x, ps);
            if (k == 'object-position') return (cssPosicion(x) || [x]).map(function (y) { return ladoCalc(el, y, ps); }).join(' ');
            x = cssPartir(x, ' ').map(function (y) { return SIN_SIGNO.test(y) || /^[a-z-]+$/.test(y) ? y : (y = CTA.test(y) ? ctaCalcular(el, k, y, ps) || y : largoDe(el, 'width', y, ps), y[0] == '-' ? '0' + y.replace(/^[-.\d]+/, '') : y); });
            if (/^border-image-/.test(k) && x[x.length - 1] != 'fill') return k == 'border-image-repeat' ? x.join(' ') : cuatroLados(x);
            return x.join(' ');
        }).join(', ');
    }
    // (los blancos y las comas en su sitio, las url entre comillas)
    function cssLimpio(v) {
        if (/["']/.test(v) && v.indexOf('url(') < 0) return v;
        if (v.indexOf('-0') >= 0) v = v.replace(/(^|[\s,(])-0(?=[a-z%\s,)]|$)/gi, '$10');
        return v.replace(/url\(\s*([^"')\s][^)]*?)\s*\)/gi, 'url("$1")').replace(/("[^"]*")|\s*,\s*|\s+/g, function (m, q) { return q ? q : m.indexOf(',') >= 0 ? ', ' : ' '; }).replace(/(^|[\s,(])([-+]?)\.(?=\d)/g, '$1$20.').trim();
    }
    // Las sueltas de una abreviada: {margin-top: ...}; null si no vale o no se sabe partir
    function cssAbrir(k, v) {
        var a = CSS_ABR[k], r = {}, l = a.l, ps, i, c;
        if (GLOBALES_CSS.test(v) || v.indexOf('var(') >= 0) { l.forEach(function (p) { r[p] = GLOBALES_CSS.test(v) ? v : ''; }); return r; }
        function pon1(p, x) { c = cssCanon(p, x); if (c === null) return false; r[p] = c; return true; }
        if (a.t == '4' || a.t == '2' || a.t == 'r') {
            var barra = a.t == 'r' ? cssPartir(v, '/') : [v];
            if (barra.length > 2 || barra.length == 2 && !barra[1]) return null;
            ps = cssPartir(barra[0], ' ');
            if (!ps.length || ps.length > (a.t == '2' ? 2 : 4)) return null;
            if (a.t == '2') ps = [ps[0], ps[1] === undefined ? ps[0] : ps[1]];
            else ps = [ps[0], ps[1] === undefined ? ps[0] : ps[1], ps[2] === undefined ? ps[0] : ps[2], ps[3] === undefined ? (ps[1] === undefined ? ps[0] : ps[1]) : ps[3]];
            if (barra[1]) { var b = cssPartir(barra[1], ' '); b = [b[0], b[1] || b[0], b[2] || b[0], b[3] || b[1] || b[0]]; ps = ps.map(function (x, j) { return x + ' ' + b[j]; }); }
            for (i = 0; i < l.length; i++) if (!pon1(l[i], ps[i])) return null;
            return r;
        }
        if (a.t == 'b' || a.t == 'B') {
            var w, s, co;
            ps = cssPartir(v, ' ');
            if (!ps.length || ps.length > 3) return null;
            for (i = 0; i < ps.length; i++) {
                if (s === undefined && (c = cssCanon('outline-style', ps[i])) !== null && (k == 'outline' || c != 'auto')) s = c;
                else if (w === undefined && (c = cssCanon('border-top-width', ps[i])) !== null) w = c;
                else if (co === undefined && (c = cssCanon('border-top-color', ps[i])) !== null) co = c;
                else return null;
            }
            l.forEach(function (p) { if (p) r[p] = /-width$/.test(p) ? w || 'medium' : /-style$/.test(p) ? s || 'none' : co || 'currentcolor'; });
            return r;
        }
        if (a.t == 'f') {
            ps = cssPartir(v.toLowerCase(), ' ');
            if (v == 'none') ps = ['0', '0', 'auto'];
            else if (v == 'auto') ps = ['1', '1', 'auto'];
            else if (v == 'initial') ps = ['0', '1', 'auto'];
            var gr, sh, ba;
            for (i = 0; i < ps.length; i++) {
                if (/^(\d+\.?\d*|\.\d+)$/.test(ps[i]) && (gr === undefined || sh === undefined)) { if (gr === undefined) gr = ps[i]; else sh = ps[i]; }
                else if (ba === undefined && (c = cssCanon('flex-basis', ps[i])) !== null) ba = c;
                else return null;
            }
            if (!ps.length) return null;
            r['flex-grow'] = gr === undefined ? '1' : cssNum(+gr); r['flex-shrink'] = sh === undefined ? '1' : cssNum(+sh); r['flex-basis'] = ba === undefined ? '0%' : ba;
            return r;
        }
        if (a.t == '/') {
            ps = cssPartir(v, '/');
            l.forEach(function (p, j) { r[p] = ps[j] || (l.length == 4 ? ps[j - 2] || ps[0] : ps[0]); if (!ps[j] && /^(\d|-|span)/.test(r[p])) r[p] = 'auto'; });
            return r;
        }
        if (a.t == 't') {
            l.forEach(function (p) { r[p] = CSS_INI[p]; });
            ps = cssPartir(v, ' ');
            for (i = 0; i < ps.length; i++) {
                var x = ps[i].toLowerCase();
                if (k == 'flex-flow') { if (/^(row|column)/.test(x)) r[l[0]] = x; else if (/wrap/.test(x)) r[l[1]] = x; else return null; }
                else if (k == 'list-style') { if (/^(in|out)side$/.test(x)) r[l[0]] = x; else if (/^url\(/.test(x)) r[l[1]] = cssLimpio(ps[i]); else r[l[2]] = ps[i]; }
                else if (k == 'columns') { if (/^\d+$/.test(x)) r[l[1]] = x; else if (x != 'auto') r[l[0]] = x; }
                else if (/^(underline|overline|line-through|none|blink)$/.test(x)) r[l[0]] = r[l[0]] == 'none' ? x : r[l[0]] + ' ' + x;
                else if (/^(solid|double|dotted|dashed|wavy)$/.test(x)) r[l[2]] = x;
                else if ((c = cssCanon('text-decoration-color', x)) !== null) r[l[3]] = c;
                else if ((c = cssCanon('text-decoration-thickness', x)) !== null) r[l[1]] = c;
                else return null;
            }
            return r;
        }
        if (a.t == 'g') return fondoAbrir(l, v);
        if (a.t == 'p') {
            ps = cssPartir(v.toLowerCase(), ',').map(cssPosicion);
            if (ps.indexOf(null) >= 0) return null;
            l.forEach(function (p, j) { r[p] = ps.map(function (x) { return x[j]; }).join(', '); });
            return r;
        }
        if (a.t == 'i') {
            var bi = [[], [], []], rep = [], src;
            if (cssPartir(v, ',').length > 1) return null;
            barra = cssPartir(v, '/');
            if (barra.length > 3) return null;
            for (i = 0; i < barra.length; i++) {
                ps = cssPartir(barra[i], ' ');
                for (var j = 0; j < ps.length; j++) {
                    x = ps[j].toLowerCase();
                    c = /^(stretch|repeat|round|space)$/.test(x);
                    if (!c && x != 'none' && (!/^[a-z-]+\(/.test(x) || CTA.test(x))) { bi[i].push(x); continue; }
                    if (i == 1 && barra.length == 3) return null;
                    if (c) rep.push(x); else { if (src !== undefined || (src = cssCanon(l[0], ps[j])) === null) return null; }
                }
            }
            if (barra.length > 1 && !bi[0].length || barra.length == 2 && !bi[1].length || barra.length == 3 && !bi[2].length) return null;
            l.forEach(function (p) { r[p] = CSS_INI[p]; });
            if (src) r[l[0]] = src;
            for (i = 0; i < 3; i++) if (bi[i].length && !pon1(l[i + 1], bi[i].join(' '))) return null;
            return rep.length && !pon1(l[4], rep.join(' ')) ? null : r;
        }
        if (a.t == 'F') {
            ps = cssPartir(v, ' ');
            l.forEach(function (p) { r[p] = 'normal'; });
            for (i = 0; i < ps.length; i++) {
                x = ps[i].toLowerCase();
                if (/^(italic|oblique)$/.test(x)) r['font-style'] = x;
                else if (/^(bold|bolder|lighter|[1-9]00)$/.test(x)) r['font-weight'] = x;
                else if (x == 'small-caps') r['font-variant'] = x;
                else if (/^(ultra-|extra-|semi-)?(condensed|expanded)$/.test(x)) r['font-stretch'] = x;
                else if (x != 'normal') break;
            }
            if (i >= ps.length - 1) return null;
            x = ps[i].split('/');
            if ((c = cssCanon('font-size', x[0])) === null) return null;
            r['font-size'] = c;
            i++;
            if (ps[i] == '/') { x[1] = ps[i + 1]; i += 2; } else if (ps[i] && ps[i][0] == '/') { x[1] = ps[i].slice(1); i++; }
            if (x[1]) r['line-height'] = x[1];
            if (i >= ps.length) return null;
            r['font-family'] = cssLimpio(ps.slice(i).join(' '));
            return r;
        }
        return null;
    }
    // background, capa a capa: {background-image: "a, b", ...}
    function fondoAbrir(l, v) {
        var capas = cssPartir(v, ','), r = {}, n, i, x, c, ps, o, pos, tam, fase, rep, cajas, esp, img, ata, junto;
        for (n = 0; n < capas.length; n++) {
            pos = []; tam = []; rep = []; cajas = []; esp = []; img = ata = c = undefined; fase = 0; o = {};
            ps = cssPartir(cssPartir(capas[n], '/').join(' / '), ' ');
            if (!ps.length) return null;
            for (i = 0; i < ps.length; i++) {
                x = ps[i].toLowerCase();
                if (x == '/') { if (fase || !pos.length || !/^(left|right|top|bottom|center)$|^[-+.\d]/.test(ps[i - 1].toLowerCase()) && !CTA.test(ps[i - 1])) return null; fase = 1; continue; }
                if (fase == 1 && tam.length < 2 && (/^(auto|cover|contain)$/.test(x) || /^[-+.\d]/.test(x) || CTA.test(x))) { tam.push(x); continue; }
                if (fase == 1) { if (!tam.length) return null; fase = 2; }
                junto = i && /^(left|right|top|bottom|center)$|^[-+.\d]/.test(ps[i - 1].toLowerCase()) || i && CTA.test(ps[i - 1]);
                if (/^(repeat|no-repeat|repeat-x|repeat-y|space|round)$/.test(x)) rep.push(x);
                else if (/^(fixed|scroll|local)$/.test(x)) { if (ata) return null; ata = x; }
                else if (/^(border|padding|content)-box$/.test(x)) cajas.push(x);
                else if (x == 'border-area' || x == 'text') esp.push(x);
                else if (/^(left|right|top|bottom|center)$|^[-+.\d]/.test(x) || CTA.test(x)) { if (fase || pos.length && !junto) return null; pos.push(x); }
                else if (img === undefined && (x == 'none' || x.indexOf('(') > 0) && (img = cssCanon(l[0], ps[i])) !== null) continue;
                else if (n == capas.length - 1 && c === undefined && (c = cssCanon(l[8], ps[i])) !== null) img = img || undefined;
                else return null;
            }
            if (cajas.length > (esp.length ? 1 : 2)) return null;
            if (pos.length) { if (!(x = cssPosicion(pos.join(' ')))) return null; o[l[1]] = x[0]; o[l[2]] = x[1]; }
            if (img) o[l[0]] = img;
            if (tam.length && (o[l[3]] = cssCanon(l[3], tam.join(' '))) === null || rep.length && (o[l[4]] = cssCanon(l[4], rep.join(' '))) === null) return null;
            if (ata) o[l[5]] = ata;
            if (cajas.length || esp.length) { o[l[6]] = cajas[0] || 'border-box'; if ((o[l[7]] = esp.length ? cssCanon(l[7], esp.join(' ')) : cajas[1] || cajas[0]) === null) return null; }
            for (i = 0; i < 8; i++) { x = o[l[i]] || CSS_INI[l[i]]; r[l[i]] = n ? r[l[i]] + ', ' + x : x; }
        }
        r[l[8]] = c || 'transparent';
        return r;
    }
    function fondoJuntar(l, v) {
        var p = v.slice(0, 8).map(function (x) { return cssPartir(x, ','); }), n = p[0].length, r = [], i, s, q;
        if (p.some(function (x) { return x.length != n; })) return '';
        for (i = 0; i < n; i++) {
            q = p.map(function (x) { return x[i]; }); s = [];
            if (q[0] != 'none') s.push(q[0]);
            var tam = q[3] != 'auto' && q[3] != 'auto auto';
            if (q[1] != '0%' || q[2] != '0%' || tam) s.push(q[1] + ' ' + q[2] + (tam ? ' / ' + q[3] : ''));
            if (q[4] != 'repeat') s.push(q[4]);
            if (q[5] != 'scroll') s.push(q[5]);
            if (q[6] != 'padding-box' || q[7] != 'border-box') s.push(q[6] == q[7] || q[6] == 'border-box' && /^(border-area|text)/.test(q[7]) ? q[7] : q[6] + ' ' + q[7]);
            if (i == n - 1 && v[8] != CSS_INI[l[8]] && v[8] != 'transparent') s.push(v[8]);
            r.push(s.join(' ') || 'none');
        }
        return r.join(', ');
    }
    // El valor de una abreviada a partir de las suyas; '' si no se puede
    function cssJuntar(k, de) {
        var a = CSS_ABR[k], l = a.l, v = [];
        for (var i = 0; i < l.length; i++) { var x = l[i] ? de(l[i]) : ''; if (x === undefined || x === '' && l[i]) return ''; v.push(x); }
        if (!v.length) return '';
        if (GLOBALES_CSS.test(v[0]) || v.some(function (x) { return GLOBALES_CSS.test(x); })) return v.every(function (x) { return x === v[0]; }) ? v[0] : '';
        function cuatro(v) { return v[1] == v[3] ? v[0] == v[2] ? v[0] == v[1] ? v[0] : v[0] + ' ' + v[1] : v[0] + ' ' + v[1] + ' ' + v[2] : v.join(' '); }
        if (a.t == '4') return cuatro(v);
        if (a.t == '2') return v[0] == v[1] ? v[0] : v[0] + ' ' + v[1];
        if (a.t == 'r') {
            var h = v.map(function (x) { return cssPartir(x, ' ')[0]; }), w = v.map(function (x) { var s = cssPartir(x, ' '); return s[1] || s[0]; });
            h = cuatro(h); w = cuatro(w);
            return h == w ? h : h + ' / ' + w;
        }
        if (a.t == 'B') {
            for (i = 0; i < 12; i += 4) if (v[i] != v[i + 1] || v[i] != v[i + 2] || v[i] != v[i + 3]) return '';
            v = [v[0], v[4], v[8]];
            a = {t: 'b'};
        }
        if (a.t == 'b') {
            var s = v.filter(function (x, j) { return x && x != (j == 0 ? 'medium' : j == 1 ? 'none' : 'currentcolor'); });
            return s.length ? s.join(' ') : k == '-webkit-text-stroke' ? v[0] : 'medium';
        }
        if (a.t == 'f') return v.join(' ');
        if (a.t == '/') { if (l.length == 2) return v[1] == 'auto' || v[0] == v[1] ? v[0] : v.join(' / '); while (v.length > 1 && v[v.length - 1] == 'auto') v.pop(); return v.join(' / '); }
        if (a.t == 't') {
            s = v.filter(function (x, j) { return x != CSS_INI[l[j]]; });
            return s.length ? s.join(' ') : v[0];
        }
        if (a.t == 'p') {
            v = v.map(function (x) { return cssPartir(x, ','); });
            return v[0].length != v[1].length ? '' : v[0].map(function (x, j) { return x + ' ' + v[1][j]; }).join(', ');
        }
        if (a.t == 'g') return fondoJuntar(l, v);
        if (a.t == 'i') {
            s = v[3] != '0' ? v[1] + ' / ' + (v[2] != '1' ? v[2] + ' ' : '') + '/ ' + v[3] : v[2] != '1' ? v[1] + ' / ' + v[2] : v[1] != '100%' ? v[1] : '';
            return [v[0] == 'none' ? '' : v[0], s, v[4] == 'stretch' ? '' : v[4]].filter(Boolean).join(' ') || 'none';
        }
        if (a.t == 'F') {
            s = [];
            for (i = 0; i < 4; i++) if (v[i] != 'normal' && v[i] != '400' && v[i] != '100%') s.push(v[i]);
            return s.concat(v[4] + (v[5] != 'normal' ? ' / ' + v[5] : ''), v[6]).join(' ');
        }
        return '';
    }
    // === Un bloque de declaraciones como objeto: el.style, rule.style (CSSStyleDeclaration) ===
    function CSSStyleDeclaration() { throw new TypeError('Illegal constructor'); }
    // (la de los elementos y las reglas, y la de @page con sus descriptores)
    function CSSStyleProperties() { throw new TypeError('Illegal constructor'); }
    function CSSPageDescriptors() { throw new TypeError('Illegal constructor'); }
    function bloqueDe(o) { if (!(o instanceof CSSStyleDeclaration) || Object.prototype.hasOwnProperty.call(o, 'constructor')) throw new TypeError('Illegal invocation'); return o; }
    function nombrar(d, k) { ['get', 'set'].forEach(function (q) { if (d[q]) Object.defineProperty(d[q], 'name', {value: q + ' ' + k, configurable: true}); }); }
    function faltan(hay, n, k) { if (hay < n) throw new TypeError("Failed to execute '" + k + "' on 'CSSStyleDeclaration': " + n + ' argument' + (n > 1 ? 's' : '') + ' required, but only ' + hay + ' present.'); }
    function bloqueAcceso(C, k, fijo) {
        var d = Object.getOwnPropertyDescriptor({get v() { return bloqueDe(this)[k]; }, set v(x) { bloqueDe(this)[k] = x; }}, 'v');
        if (fijo) d.set = undefined;
        nombrar(d, k);
        Object.defineProperty(C.prototype, k, {get: d.get, set: d.set, enumerable: true, configurable: true});
    }
    [CSSStyleDeclaration, CSSStyleProperties, CSSPageDescriptors].forEach(function (C) {
        if (C !== CSSStyleDeclaration) { C.prototype = Object.create(CSSStyleDeclaration.prototype); Object.setPrototypeOf(C, CSSStyleDeclaration); }
        Object.defineProperty(C.prototype, 'constructor', {value: C, writable: true, configurable: true});
        Object.defineProperty(C.prototype, Symbol.toStringTag, {value: C.name, configurable: true});
        Object.defineProperty(C, 'prototype', {writable: false});
        Object.defineProperty(g, C.name, {value: C, writable: true, configurable: true});
    });
    bloqueAcceso(CSSStyleDeclaration, 'cssText'); bloqueAcceso(CSSStyleDeclaration, 'length', 1); bloqueAcceso(CSSStyleDeclaration, 'parentRule', 1);
    bloqueAcceso(CSSStyleProperties, 'cssFloat');
    var DE_PAGINA = {margin: 1, 'margin-top': 1, 'margin-right': 1, 'margin-bottom': 1, 'margin-left': 1, size: 1, 'page-orientation': 1, marks: 1, bleed: 1}, DEL_BLOQUE = {cssText: 1, length: 1, parentRule: 1, cssFloat: 1};
    Object.keys(DE_PAGINA).forEach(function (k) { bloqueAcceso(CSSPageDescriptors, k); if (k.indexOf('-') > 0) bloqueAcceso(CSSPageDescriptors, aCamello(k)); });
    [['getPropertyValue', 1], ['getPropertyPriority', 1], ['setProperty', 2], ['removeProperty', 1], ['item', 1]].forEach(function (m) {
        var f = {f: function () { bloqueDe(this); faltan(arguments.length, m[1], m[0]); return this[m[0]].apply(this, arguments); }}.f;
        Object.defineProperty(f, 'name', {value: m[0]}); Object.defineProperty(f, 'length', {value: m[1]});
        Object.defineProperty(CSSStyleDeclaration.prototype, m[0], {value: f, writable: true, enumerable: true, configurable: true});
    });
    var CAMELLOS = null;
    function aCamello(k) { return k == 'float' ? 'cssFloat' : k.replace(/^-(?=webkit)/, '').replace(/-([a-z])/g, function (m, c) { return c.toUpperCase(); }); }
    function camellos() {
        if (!CAMELLOS) { CAMELLOS = []; Object.keys(CSS_INI).concat(Object.keys(CSS_ABR), Object.keys(CSS_LOGICA)).sort().forEach(function (k) { CAMELLOS.push(aCamello(k)); if (k.indexOf('-') >= 0 || k == 'float') CAMELLOS.push(k); }); }
        return CAMELLOS;
    }
    function sinImportante(v) { return v.indexOf('!') < 0 ? v : v.replace(/\s*!\s*important\s*$/i, ''); }
    // lo que dice de k un bloque ya partido: lo suyo, lo de una abreviada que la tiene, o la abreviada con las suyas
    function leerDe(e, k) {
        var v = e.o[k];
        // (all solo dice algo si nadie la contradice)
        if (k == 'all' && v !== undefined) return e.orden.some(function (p) { return deAll(p) && e.o[p] !== v; }) ? '' : v;
        if (v !== undefined) return v;
        k = CSS_ALIAS[k] || (k[0] == '-' && k[1] != '-' && !(k in CSS_INI) ? cssNombre(k) : k);
        if ((v = e.o[k]) !== undefined) return v;
        if (k in CSS_ABR) {
            var imp = 0, n = 0;
            v = cssJuntar(k, function (p) { var x = leerDe(e, p); n++; if (/!important$/.test(x)) imp++; return sinImportante(x); });
            return v && imp ? imp == n ? v + ' !important' : '' : v;
        }
        for (var i = e.orden.length - 1; i >= 0; i--) {
            var a = e.orden[i];
            if (a in CSS_ABR && CSS_ABR[a].l.indexOf(k) >= 0) {
                v = e.o[a];
                var x = cssAbrir(a, sinImportante(v));
                return x && x[k] ? x[k] + (/!important$/.test(v) ? ' !important' : '') : '';
            }
        }
        return e.o.all !== undefined && deAll(k) ? e.o.all : '';
    }
    // Las que abarca all: todas menos direction, unicode-bidi y las de la página
    function deAll(k) { return k != 'all' && k != 'direction' && k != 'unicode-bidi' && k.slice(0, 2) != '--'; }
    function ponerEn(e, k, v, leyendo) {
        if (k == 'all') {
            // (se lleva las de antes; al leer un bloque, menos las importantes si ella no lo es)
            e.orden = e.orden.filter(function (p) { if (!deAll(p) || leyendo && /!important$/.test(e.o[p]) && !/!important$/.test(v)) return true; delete e.o[p]; return false; });
        } else if (e.o.all === v && deAll(k)) {
            // (lo mismo que ya dice all)
            if (k in e.o) { delete e.o[k]; e.orden.splice(e.orden.indexOf(k), 1); }
            return;
        }
        // (una abreviada quita las sueltas de antes; todo va al final si no estaba)
        if (k in CSS_ABR) {
            var l = CSS_ABR[k].l, quita = e.orden.filter(function (p) { return p != k && (l.indexOf(p) >= 0 || p in CSS_ABR && CSS_ABR[p].l.length && CSS_ABR[p].l.every(function (x) { return l.indexOf(x) >= 0; })); });
            if (quita.length) { quita.forEach(function (p) { delete e.o[p]; }); e.orden = e.orden.filter(function (p) { return quita.indexOf(p) < 0; }); }
        }
        if (!(k in e.o)) e.orden.push(k);
        e.o[k] = v;
    }
    function quitarDe(e, k) {
        var hay = false;
        function fuera(p) { if (p in e.o) { delete e.o[p]; e.orden.splice(e.orden.indexOf(p), 1); hay = true; } }
        if (k == 'all') e.orden.filter(deAll).forEach(fuera);
        else if (k in CSS_ABR) CSS_ABR[k].l.forEach(fuera);
        else for (var i = 0; i < e.orden.length; i++) {
            // (una suelta de una abreviada: se queda partida en las demás)
            var a = e.orden[i];
            if (a in CSS_ABR && CSS_ABR[a].l.indexOf(k) >= 0) {
                var v = e.o[a], imp = /!important$/.test(v), x = cssAbrir(a, sinImportante(v));
                if (!x) break;
                delete e.o[a];
                var l = CSS_ABR[a].l.filter(function (p) { return p != k && x[p]; });
                l.forEach(function (p) { e.o[p] = x[p] + (imp ? ' !important' : ''); });
                Array.prototype.splice.apply(e.orden, [i, 1].concat(l));
                hay = true;
                break;
            }
        }
        fuera(k);
        return hay;
    }
    var JUNTAR = ['margin', 'padding', 'overflow', 'outline', 'list-style', 'border-width', 'border-style', 'border-color'];
    // (cssText junta las sueltas de una abreviada si están todas, seguidas o no, y con la misma importancia; CSSOM 6.6.1)
    function juntadas(e) {
        var r = e;
        if (e.orden.length > 1) JUNTAR.forEach(function (k) {
            var l = CSS_ABR[k].l, imp, v;
            // (margin: 1px; margin-left: 2px también es una)
            var tapada = r.o[k] !== undefined;
            if (tapada && !l.some(function (p) { return p in r.o; })) return;
            var suyo = {};
            l.forEach(function (p) { suyo[p] = tapada ? leerDe(r, p) || undefined : r.o[p]; });
            if (!l.every(function (p, i) { var x = suyo[p]; if (x === undefined || x.indexOf('var(') >= 0) return false; x = /!important$/.test(x); if (!i) imp = x; return x == imp; })) return;
            v = cssJuntar(k, function (p) { return sinImportante(suyo[p]); });
            if (!v) return;
            var o = {}, puesto = false, orden = [];
            r.orden.forEach(function (p) { if (p != k && l.indexOf(p) < 0) { orden.push(p); o[p] = r.o[p]; } else if (!puesto) { puesto = true; orden.push(k); o[k] = v + (imp ? ' !important' : ''); } });
            r = {o: o, orden: orden};
        });
        return r;
    }
    function textoDe(e) { return e.orden.map(function (k) { return k + ': ' + e.o[k].replace(/([^ ])!important$/, '$1 !important') + ';'; }).join(' '); }
    // leer(): el bloque partido (no se toca); escribir(e): el nuevo; texto(t): cssText = t
    function bloqueEstilo(leer, escribir, texto, regla, el, ok) {
        var api = {
            getPropertyValue: function (k) { faltan(arguments.length, 1, 'getPropertyValue'); k = String(k); return sinImportante(leerDe(leer(), k.slice(0, 2) == '--' ? k : k.toLowerCase())); },
            getPropertyPriority: function (k) { faltan(arguments.length, 1, 'getPropertyPriority'); return /!important$/.test(leerDe(leer(), String(k).toLowerCase())) ? 'important' : ''; },
            setProperty: function (k, v) {
                var prio = arguments[2];
                faltan(arguments.length, 2, 'setProperty');
                k = String(k);
                if (k.slice(0, 2) != '--') k = k.toLowerCase();
                v = v === null ? '' : String(v).trim();
                if (v === '') { api.removeProperty(k); return; }
                prio = prio === null || prio === undefined ? '' : String(prio);
                if (prio && prio.toLowerCase() != 'important') return;
                if (!cssConocida(k)) return;
                if (k.slice(0, 2) != '--') { v = cssCanon(k, v); if (v === null || v === '') return; }
                if (CSS_ALIAS[k]) k = CSS_ALIAS[k];
                if (prio) v += ' !important';
                if (ok && !ok(k, v)) return;
                if (el && !(k in CSS_ABR) && estiloYa(el, k, v)) return;
                var a = leer();
                if (a.o[k] === v && !(k in CSS_ABR) && a.orden[a.orden.length - 1] == k) { escribir(a); return; }
                var e = copiaEstilo(a);
                ponerEn(e, k, v);
                escribir(e);
            },
            // (sin this: YouTube la llama suelta, (0, s.removeProperty)(k); tarea 38c5)
            removeProperty: function (k) {
                faltan(arguments.length, 1, 'removeProperty');
                k = String(k);
                if (k.slice(0, 2) != '--') k = k.toLowerCase();
                var v = api.getPropertyValue(k), e = copiaEstilo(leer());
                if (quitarDe(e, CSS_ALIAS[k] || k)) escribir(e);
                return v;
            },
            item: function (i) { faltan(arguments.length, 1, 'item'); return leer().orden[i >>> 0] || ''; }
        };
        // (sus métodos, sueltos pero sin contar como propios: están en el prototipo)
        return new Proxy(Object.create(CSSStyleProperties.prototype), {
            get: function (t, k) {
                var n = SABIDAS[k];
                if (n !== undefined) return sinImportante(leerDe(leer(), n));
                if (typeof k != 'string') return k === Symbol.iterator ? function () { return leer().orden.slice()[Symbol.iterator](); } : t[k];
                if (api.hasOwnProperty(k)) return api[k];
                if (k == 'cssText') return textoDe(juntadas(leer()));
                if (k == 'length') return leer().orden.length;
                if (k == 'parentRule') return regla || null;
                if (k != 'cssFloat' && k in t) return t[k];
                var c = k.charCodeAt(0);
                if (c <= 57 && c >= 48 && /^\d+$/.test(k)) return leer().orden[+k];
                n = propiedadDe(k);
                return n ? api.getPropertyValue(n) : undefined;
            },
            set: function (t, k, v) {
                var n = typeof k == 'string' ? propiedadDe(k) : '', c;
                if (n) {
                    // (el caso de siempre: un valor que vale, en la propiedad suelta de un elemento)
                    if (el && v !== null && !(n in CSS_ABR) && !CSS_ALIAS[n]) {
                        v = String(v).trim();
                        if (v !== '') { c = cssCanon(n, v); if (c === null || c === '' || estiloYa(el, n, c)) return true; }
                    }
                    api.setProperty(n, v);
                } else if (k == 'cssText') texto(v === null || v === undefined ? '' : String(v));
                else if (k != 'length' && k != 'parentRule') t[k] = v;
                return true;
            },
            has: function (t, k) { return k in t || k == 'cssText' || k == 'length' || k == 'parentRule' || typeof k == 'string' && k.slice(0, 2) != '--' && (cssConocida(guion(k)) || /^\d+$/.test(k) && +k < leer().orden.length); },
            ownKeys: function (t) { return leer().orden.map(function (x, i) { return String(i); }).concat(camellos().filter(function (x) { return !(x in t); }), Object.keys(t)); },
            getOwnPropertyDescriptor: function (t, k) {
                var d = Object.getOwnPropertyDescriptor(t, k);
                if (d) return d;
                if (typeof k != 'string' || DEL_BLOQUE[k] || !(cssConocida(guion(k)) || /^\d+$/.test(k) && +k < leer().orden.length)) return undefined;
                return {value: this.get(t, k), writable: true, enumerable: true, configurable: true};
            }
        });
    }
    // Las declaraciones de un texto, ya como las guarda el CSSOM (lo que no vale, fuera)
    function leerBloque(t, ok) {
        var e = {o: {}, orden: []};
        cssPartir(String(t).replace(/\/\*[\s\S]*?(\*\/|$)/g, ''), ';').forEach(function (d) {
            var i = d.indexOf(':');
            if (i <= 0) return;
            var k = d.slice(0, i).trim(), v = d.slice(i + 1).trim(), imp = false;
            if (k.slice(0, 2) != '--') k = k.toLowerCase();
            if (!cssConocida(k)) return;
            v = v.replace(/\s*!\s*important\s*$/i, function () { imp = true; return ''; });
            if (k.slice(0, 2) != '--' && (!v || (v = cssCanon(k, v)) === null)) return;
            k = CSS_ALIAS[k] || k;
            // (una importante no la pisa otra que no lo es)
            if (!imp && /!important$/.test(e.o[k] || '')) return;
            if (k in e.o) { delete e.o[k]; e.orden.splice(e.orden.indexOf(k), 1); }
            // (ok: las que valen en un @page o un @position-try; las demás, fuera antes de que un all se lleve otras)
            v = imp ? v + ' !important' : v;
            if (!ok || ok(k, v)) ponerEn(e, k, v, true);
        });
        return e;
    }
    def('style', function () {
        var el = this;
        if (el.__estilo) return el.__estilo;
        el.__estilo = bloqueEstilo(function () { return estiloDe(el); }, function (e) { escribirEstilo(el, e); },
            function (t) { if (t) el.setAttribute('style', textoDe(leerBloque(t))); else el.removeAttribute('style'); }, null, el);
        return el.__estilo;
    }, function (v) { this.style.cssText = v; });

    // === getComputedStyle: lo calculado por lib/estilo.dash, como lo dan los navegadores (px, rgb(), números) ===
    function calc(el, k) {
        var v = el.style.getPropertyValue(k);
        return v !== '' ? v : __dashweb_calculado(el, k);
    }
    // (lo del CSS sin medir la caja: img.width)
    g.__dashweb_estilo_dado = calc;
    var PX_POR = {px: 1, 'in': 96, cm: 96 / 2.54, mm: 96 / 25.4, q: 96 / 101.6, pt: 4 / 3, pc: 16};
    // el: el elemento, o {el, ps} de un pseudoelemento
    // Las partes de transition y animation, en listas con una por cada coma
    function abrirAnim(k, v) {
        var r = {};
        cssPartir(v, ',').forEach(function (uno) {
            var o = {}, tiempos = 0;
            CSS_ABR[k].l.forEach(function (p) { o[p] = CSS_INI[p] || ''; });
            cssPartir(uno, ' ').forEach(function (x) {
                var xl = x.toLowerCase(), p = null;
                if (/^[-+.\d][-+.\de]*m?s$/.test(xl) || CTA.test(xl)) { p = tiempos++ ? '-delay' : '-duration'; if (CTA.test(xl)) x = ctaCalcular(null, 'transition' + p, x) || '0s'; x = cssNum(/ms$/.test(xl) ? parseFloat(x) / 1000 : parseFloat(x)) + 's'; }
                else if (/^(ease|linear|ease-in|ease-out|ease-in-out|step-start|step-end)$|^(cubic-bezier|steps|linear)\(/.test(xl)) p = '-timing-function';
                else if (k == 'transition') p = /^(normal|allow-discrete)$/.test(xl) ? '-behavior' : '-property';
                else if (xl == 'infinite' || /^[\d.]+$/.test(xl)) p = '-iteration-count';
                else if (/^(normal|reverse|alternate|alternate-reverse)$/.test(xl)) p = '-direction';
                else if (/^(forwards|backwards|both)$/.test(xl)) p = '-fill-mode';
                else if (/^(running|paused)$/.test(xl)) p = '-play-state';
                else p = '-name';
                o[k + p] = x;
            });
            for (var q in o) r[q] = r[q] === undefined ? o[q] : r[q] + ', ' + o[q];
        });
        return r;
    }
    function crudoDe(el, k, ps) {
        if (SOBRE && SOBRE.k === k && SOBRE.el === el && !ps) return SOBRE.v;
        var v = ps ? __dashweb_calculado(el, k, ps) : __dashweb_calculado(el, k);
        if (v !== '' && (ps || v !== CSS_INI[k]) || k.slice(0, 2) == '--') return v;
        if (!ps) { v = el.style.getPropertyValue(k); if (v == 'inherit' && el.parentElement) return crudoDe(el.parentElement, k); if (v !== '' && v != 'inherit' && v.indexOf('var(') < 0) return GLOBALES_CSS.test(v) ? CSS_INI[k] || '' : v; v = ''; }
        // (lib/estilo.dash guarda overflow sin partir)
        if ((k == 'overflow-x' || k == 'overflow-y') && (v = __dashweb_calculado(el, 'overflow', ps || 0)) && v != 'visible') { x = v.split(/\s+/); return x[k == 'overflow-y' && x[1] ? 1 : 0]; }
        if (/^border-.*-radius$/.test(k) && (v = __dashweb_calculado(el, 'border-radius', ps || 0))) { var x = cssAbrir('border-radius', v); if (x) return x[k]; }
        if (/^background-position-[xy]$/.test(k) && (v = __dashweb_calculado(el, 'background-position', ps || 0))) { x = cssAbrir('background-position', v); if (x) return x[k]; }
        // (lo que dice el atajo: animation: x 1s, transition: opacity .2s)
        if ((x = /^(transition|animation)-/.exec(k))) {
            if ((v = __dashweb_calculado(el, x[1], ps || 0) || (x[1] == 'animation' ? __dashweb_calculado(el, '-webkit-animation', ps || 0) : '')) && v != 'none' && (x = abrirAnim(x[1], v)) && x[k]) return x[k];
            return CSS_INI[k];
        }
        return CSS_INI[k] || '';
    }
    function letraDe(el, ps) { return parseFloat(crudoDe(el, 'font-size', ps)) || 16; }
    function aPx(n, u, el, ps, k) {
        u = u.toLowerCase();
        if (PX_POR[u]) return n * PX_POR[u];
        if (u == 'em') return n * (k == 'font-size' && el.parentElement ? letraDe(el.parentElement) : letraDe(el, ps));
        if (u == 'rem') return n * letraDe(el.ownerDocument.documentElement || el);
        if (u == 'ex' || u == 'ch') return n * letraDe(el, ps) / 2;
        if (u == 'ic') return n * letraDe(el, ps);
        if (u == 'cap') return n * letraDe(el, ps) * 0.7;
        if (/^r(ex|ch|cap|ic|lh)$/.test(u)) return aPx(n, u.slice(1), el.ownerDocument.documentElement || el);
        if (u == 'lh') { if (k == 'line-height') { if (!el.parentElement) return n * 1.2 * letraDe(el); el = el.parentElement; } var l = parseFloat(largoDe(el, 'line-height', crudoDe(el, 'line-height', ps), ps)); return n * (l || letraDe(el, ps) * 1.2); }
        var o = el && el.ownerDocument, v = o && o !== document && o.__vista ? o.__vista.split(' ') : [g.innerWidth, g.innerHeight], w = v[0] / 100, h = v[1] / 100, m;
        m = /^(?:[sld]?v|cq)(w|h|i|b|min|max)$/.exec(u);
        if (!m) return NaN;
        return n * (m[1] == 'w' || m[1] == 'i' ? w : m[1] == 'h' || m[1] == 'b' ? h : m[1] == 'min' ? Math.min(w, h) : Math.max(w, h));
    }
    // Una longitud en px; con base, también los %
    function largoDe(el, k, v, ps, base) {
        if (PX_SUELTO.test(v)) return v;
        var vl = v.toLowerCase(), m = LARGO.exec(vl);
        if (m) {
            var n = parseFloat(vl);
            if (m[3] == '%') return base === undefined ? cssNum(n) + '%' : cssNum(n * base / 100) + 'px';
            n = aPx(n, m[3], el, ps, k);
            return isNaN(n) ? v : cssNum(n) + 'px';
        }
        if (vl === '0') return k == 'line-height' ? '0px' : '0px';
        if (/^[-+]?(\d+\.?\d*|\.\d+)$/.test(vl)) return k == 'line-height' ? cssNum(+vl * letraDe(el, ps)) + 'px' : k == 'tab-size' ? cssNum(+vl) : cssNum(+vl) + 'px';
        if (CTA.test(vl) && !CTA_NO.test(' ' + vl)) {
            var r = ctaCalcular(el, k, v, ps, base);
            if (r === null) return v;
            if (k == 'line-height' && /^[-.\d]+$/.test(r)) r = cssNum(r * letraDe(el, ps)) + 'px';
            return r[0] == '-' && /^(padding|width|height|min-|max-|border|outline-width|font-size|column|row|flex|line-height|tab-size)/.test(k) ? '0' + r.replace(/^[-.\d]+/, '') : r;
        }
        return vl;
    }
    function conCaja(el) { return !!__dashweb_caja(el); }
    // El bloque que contiene a el, en coordenadas de la ventana: {x, y, w, h}
    function contenedorDe(el, pos) {
        var p = el.parentElement, r;
        if (pos == 'fixed') while (p && __dashweb_calculado(p, 'transform') == 'none') p = p.parentElement;
        if (pos == 'fixed' && !p) return {x: 0, y: 0, w: document.documentElement.clientWidth || g.innerWidth, h: g.innerHeight};
        if (pos == 'absolute') {
            while (p && __dashweb_calculado(p, 'position') == 'static' && __dashweb_calculado(p, 'transform') == 'none') p = p.parentElement;
            if (!p) { r = document.documentElement.getBoundingClientRect(); return {x: r.left, y: r.top, w: document.documentElement.clientWidth || g.innerWidth, h: g.innerHeight}; }
        } else if (pos != 'fixed') while (p && /^(inline|contents)$/.test(__dashweb_calculado(p, 'display'))) p = p.parentElement;
        if (!p) return {x: 0, y: 0, w: g.innerWidth, h: g.innerHeight};
        r = p.getBoundingClientRect();
        var b = [2, 3, 4, 5].map(function (i) { return __dashweb_desborde(p, i) || 0; }), q = {x: r.left + b[3], y: r.top + b[0], w: r.width - b[1] - b[3], h: r.height - b[0] - b[2]};
        if (pos != 'absolute' && pos != 'fixed') {
            var c = ['top', 'right', 'bottom', 'left'].map(function (l) { return parseFloat(resuelto(p, 'padding-' + l)) || 0; });
            q.x += c[3]; q.y += c[0]; q.w -= c[1] + c[3]; q.h -= c[0] + c[2];
        }
        return q;
    }
    function usado(el, k, v) {
        // (un elemento en línea que no es una imagen o un control: auto, como los navegadores)
        if (__dashweb_calculado(el, 'display') == 'inline' && !/^(img|input|select|textarea|button|video|canvas|iframe|svg|object|embed)$/.test(el.localName)) return 'auto';
        var r = {width: el.offsetWidth, height: el.offsetHeight};
        if (!conCaja(el)) return largoDe(el, k, v === '' ? 'auto' : v);
        if (PX_SUELTO.test(v) && /^(auto|0px)$/.test(__dashweb_calculado(el, 'min-' + k)) && __dashweb_calculado(el, 'max-' + k) == 'none' && !/flex|grid/.test(el.parentElement ? __dashweb_calculado(el.parentElement, 'display') : '')) return cssNum(parseFloat(v)) + 'px';
        var n = k == 'width' ? r.width : r.height;
        if (calc(el, 'box-sizing') != 'border-box') {
            var lados = k == 'width' ? [3, 5] : [2, 4];
            lados.forEach(function (l) { n -= Math.floor(parseFloat(resuelto(el, 'padding-' + ['top', 'right', 'bottom', 'left'][l - 2])) || 0) + (__dashweb_desborde(el, l) || 0); });
        }
        return cssNum(Math.max(0, n)) + 'px';
    }
    function lugarDe(el, k, v) {
        var pos = __dashweb_calculado(el, 'position'), eje = k == 'top' || k == 'bottom', otro = {top: 'bottom', bottom: 'top', left: 'right', right: 'left'}[k];
        if (pos == 'static' || !conCaja(el)) return largoDe(el, k, v);
        if (pos == 'sticky') {
            if (v == 'auto') return v;
            // (los % de una pegajosa, de la caja que se desplaza)
            for (var q = el.parentElement; q && /^(visible|clip)$/.test(resuelto(q, 'overflow-x')); ) q = q.parentElement;
            var dentro = q && q !== document.documentElement && q !== document.body ? q[eje ? 'clientHeight' : 'clientWidth'] - (eje ? ['top', 'bottom'] : ['left', 'right']).reduce(function (s, l) { return s + (parseFloat(resuelto(q, 'padding-' + l)) || 0); }, 0) : eje ? g.innerHeight : document.documentElement.clientWidth || g.innerWidth;
            return largoDe(el, k, v, 0, dentro);
        }
        var c = contenedorDe(el, pos), base = eje ? c.h : c.w;
        if (v != 'auto') return largoDe(el, k, v, 0, base);
        if (pos == 'relative') {
            var o = crudoDe(el, otro);
            return o == 'auto' ? '0px' : cssNum(-parseFloat(largoDe(el, otro, o, 0, base)) || 0) + 'px';
        }
        var r = el.getBoundingClientRect(), m = parseFloat(resuelto(el, 'margin-' + k)) || 0;
        return cssNum((k == 'top' ? r.top - c.y : k == 'left' ? r.left - c.x : k == 'bottom' ? c.y + c.h - r.bottom : c.x + c.w - r.right) - m) + 'px';
    }
    function margenAuto(el, k) {
        if (!conCaja(el) || __dashweb_calculado(el, 'position') != 'static' || k == 'margin-top' || k == 'margin-bottom') return '0px';
        var c = contenedorDe(el, 'static'), r = el.getBoundingClientRect();
        return cssNum(Math.max(0, k == 'margin-left' ? r.left - c.x : c.x + c.w - r.right)) + 'px';
    }
    var GRADOS = {deg: 1, grad: 0.9, rad: 180 / Math.PI, turn: 360};
    // transform como matriz (Swiper y otros la leen para saber dónde va una capa)
    function matrizDe(el, v) {
        var m = [1, 0, 0, 1, 0, 0], re = /([a-z0-9]+)\(([^()]*(?:\([^()]*\)[^()]*)*)\)/gi, f, r;
        function por(b) { m = [m[0] * b[0] + m[2] * b[1], m[1] * b[0] + m[3] * b[1], m[0] * b[2] + m[2] * b[3], m[1] * b[2] + m[3] * b[3], m[0] * b[4] + m[2] * b[5] + m[4], m[1] * b[4] + m[3] * b[5] + m[5]]; }
        function ang(x) { var q = /^([-+.\de]+)([a-z]*)$/i.exec(x.trim()); return q ? +q[1] * (GRADOS[q[2].toLowerCase()] || 1) * Math.PI / 180 : NaN; }
        function lar(x, eje) { if (!x) return 0; x = x.trim(); if (/%|calc/.test(x) && !r) r = el.getBoundingClientRect(); return parseFloat(largoDe(el, 'left', x, 0, r ? eje ? r.height : r.width : 0)); }
        while ((f = re.exec(v))) {
            var n = f[1].toLowerCase(), a = cssPartir(f[2], ','), x = parseFloat(a[0]), s;
            if (n == 'matrix' && a.length == 6) por(a.map(Number));
            else if (n == 'translate' || n == 'translate3d' && !parseFloat(a[2])) por([1, 0, 0, 1, lar(a[0], 0), lar(a[1], 1)]);
            else if (n == 'translatex') por([1, 0, 0, 1, lar(a[0], 0), 0]);
            else if (n == 'translatey') por([1, 0, 0, 1, 0, lar(a[0], 1)]);
            else if (n == 'translatez' && !x) continue;
            else if (n == 'scale' || n == 'scale3d' && +a[2] == 1) por([x, 0, 0, a[1] === undefined ? x : parseFloat(a[1]), 0, 0]);
            else if (n == 'scalex') por([x, 0, 0, 1, 0, 0]);
            else if (n == 'scaley') por([1, 0, 0, x, 0, 0]);
            else if (n == 'rotate' || n == 'rotatez') { s = ang(a[0]); por([Math.cos(s), Math.sin(s), -Math.sin(s), Math.cos(s), 0, 0]); }
            else if (n == 'skewx' || n == 'skew') por([1, a[1] ? Math.tan(ang(a[1])) : 0, Math.tan(ang(a[0])), 1, 0, 0]);
            else if (n == 'skewy') por([1, Math.tan(ang(a[0])), 0, 1, 0, 0]);
            else return cssLimpio(v);
        }
        return m.some(isNaN) ? cssLimpio(v) : 'matrix(' + m.map(function (x) { return cssNum(Math.abs(x) < 1e-7 ? 0 : x); }).join(', ') + ')';
    }
    function sombraDe(el, v, ps, tope) {
        return cssPartir(v, ',').map(function (s) {
            var c = null, l = [], dentro = '';
            cssPartir(s, ' ').forEach(function (t) {
                var x = t.toLowerCase();
                if (x == 'inset') dentro = ' inset';
                else if (/^[-+.\d]|^calc\(/.test(x)) l.push(largoDe(el, 'box-shadow', x, ps));
                else c = x == 'currentcolor' ? null : colCalc(el, t, ps);
            });
            while (l.length < tope) l.push('0px');
            return (c || colorDe(el, ps)) + ' ' + l.join(' ') + dentro;
        }).join(', ');
    }
    function colorDe(el, ps) { return cssColor(crudoDe(el, 'color', ps)) || 'rgb(0, 0, 0)'; }
    // El valor que da getComputedStyle (CSSOM, "resolved value")
    function resuelto(el, k, ps) {
        if (k.slice(0, 2) == '--') return __dashweb_calculado(el, k, ps || 0).trim();
        k = CSS_ALIAS[k] || k;
        if (CSS_LOGICA[k]) k = CSS_LOGICA[k][__dashweb_calculado(el, 'direction') == 'rtl' ? 1 : 0];
        var i, v;
        if (k in CSS_ABR) {
            if (k == 'transition' || k == 'animation' || k == 'mask' || k == 'grid-template' || k == 'grid') { v = __dashweb_calculado(el, k, ps || 0); return v ? cssLimpio(v) : k == 'transition' ? 'all' : 'none'; }
            return cssJuntar(k, function (p) { return resuelto(el, p, ps); });
        }
        if (!(k in CSS_INI)) { v = cssNombre(k); if (!v || v == k) return ''; k = v; if (k in CSS_ABR) return resuelto(el, k, ps); }
        v = crudoDe(el, k, ps);
        if (v === '') return '';
        if (CSS_COLOR[k]) {
            var vl = v.toLowerCase();
            if (vl == 'currentcolor' || vl == 'auto') return k == 'color' && el.parentElement ? colorDe(el.parentElement) : colorDe(el, ps);
            return cssColor(v) || (/^[a-z]+$/.test(vl) ? 'rgb(0, 0, 0)' : v);
        }
        if (k == 'width' || k == 'height') return ps ? largoDe(el, k, v, ps, conCaja(el) ? parseFloat(resuelto(el, k)) || 0 : undefined) : usado(el, k, v);
        if (/^border-(top|right|bottom|left)-width$|^outline-width$|^column-rule-width$/.test(k)) {
            i = crudoDe(el, k.replace('-width', '-style'), ps);
            if (i == 'none' || i == 'hidden' && k != 'outline-width') return '0px';
            v = v.toLowerCase();
            if (v == 'thin' || v == 'medium' || v == 'thick') return v == 'thin' ? '1px' : v == 'medium' ? '3px' : '5px';
            v = parseFloat(largoDe(el, k, v, ps));
            return (v > 0 && v < 1 ? 1 : Math.floor(v)) + 'px';
        }
        if (k == 'top' || k == 'right' || k == 'bottom' || k == 'left') return ps ? largoDe(el, k, v, ps) : lugarDe(el, k, v);
        if (/^(margin|padding)-/.test(k)) {
            if (v == 'auto') return ps ? '0px' : margenAuto(el, k);
            return /%/.test(v) && !ps && conCaja(el) ? largoDe(el, k, v, ps, contenedorDe(el, __dashweb_calculado(el, 'position')).w) : largoDe(el, k, v, ps);
        }
        if (k == 'min-width' || k == 'min-height') {
            v = largoDe(el, k, v, ps);
            if (v != 'auto') return v;
            // (auto solo donde significa algo: en un flex o un grid, o con aspect-ratio; y si se ve)
            if (ps || !(el.parentElement && /flex|grid/.test(__dashweb_calculado(el.parentElement, 'display'))) && crudoDe(el, 'aspect-ratio') == 'auto') return '0px';
            for (i = el; i; i = i.parentElement) if (__dashweb_calculado(i, 'display') == 'none') return '0px';
            return v;
        }
        if (/-radius$/.test(k)) return v.indexOf(' ') < 0 ? largoDe(el, k, v, ps) : (v = cssPartir(v, ' ').map(function (x) { return largoDe(el, k, x, ps); }), v[1] === undefined || v[0] == v[1] ? v[0] : v.join(' '));
        if (k == 'border-spacing') { v = v.split(' ').map(function (x) { return largoDe(el, k, x, ps); }); return v[1] && v[1] != v[0] ? v[0] + ' ' + v[1] : v[0]; }
        if (CSS_LARGO[k]) return largoDe(el, k, v, ps);
        if (k == 'display') {
            v = v.toLowerCase();
            if (/\bmath\b/.test(v) && (ps || el.namespaceURI != 'http://www.w3.org/1998/Math/MathML')) v = /block/.test(v) ? 'block' : 'inline';
            // (la raiz y los hijos de un flex o grid, tambien a traves de display: contents, son bloques)
            if (!ps && v == 'inline' && /^(button|input|select|textarea|meter|progress)$/.test(el.localName)) v = 'inline-block';
            var raizD = !ps && el === el.ownerDocument.documentElement, pd = ps ? el : el.parentElement, enFila = false;
            if (!raizD && (v.slice(0, 6) == 'inline')) {
                for (; pd; pd = pd.parentElement) {
                    var dp = __dashweb_calculado(pd, 'display');
                    if (dp == 'contents') continue;
                    enFila = /^(inline-)?(flex|grid)$/.test(dp);
                    break;
                }
            }
            if (raizD && v == 'contents') return 'block';
            if (v.slice(0, 6) == 'inline' && (raizD || enFila || crudoDe(el, 'float', ps) != 'none' || /^(absolute|fixed)$/.test(crudoDe(el, 'position', ps))))
                return {inline: 'block', 'inline-block': 'block', 'inline-flex': 'flex', 'inline-grid': 'grid', 'inline-table': 'table'}[v] || v;
            return v;
        }
        if (k == 'font-weight') return v == 'bold' ? '700' : v == 'normal' ? '400' : v == 'bolder' ? '700' : v == 'lighter' ? '100' : v;
        if (k == 'opacity') { if (CTA.test(v)) v = ctaCalcular(el, k, v, ps) || v; v = /%$/.test(v) ? parseFloat(v) / 100 : +v; return isNaN(v) ? '1' : cssNum(Math.max(0, Math.min(1, v))); }
        if ((CSS_IMAGEN[k] || CSS_CAPA[k] && !/shadow$/.test(k)) && v != 'none') return fondoCalc(el, k, v, ps);
        if (CTA_HAY.test(v) && !CTA_NO.test(' ' + v)) v = ctaCalcular(el, k, v, ps) || v;
        if (k == 'rotate' || /-(delay|duration)$/.test(k)) v = v.replace(/(^|[\s,])([-+]?[\d.]+(?:e[-+]?\d+)?)(ms|grad|rad|turn)(?=$|[\s,])/gi, function (m, a, n, u) { u = CTA_U[u.toLowerCase()]; return a + cssNum(n * u[0]) + u[1]; });
        if (k == 'transform') return v == 'none' ? v : matrizDe(el, v);
        if (k == 'transform-origin' || k == 'perspective-origin') {
            if (ps || !conCaja(el)) return v;
            var r = el.getBoundingClientRect(), o = v.toLowerCase().split(/\s+/).map(function (x) { return {left: '0%', top: '0%', center: '50%', right: '100%', bottom: '100%'}[x] || x; });
            return largoDe(el, 'left', o[0], 0, el.offsetWidth || r.width) + ' ' + largoDe(el, 'top', o[1] || '50%', 0, el.offsetHeight || r.height);
        }
        if (k == 'box-shadow' || k == 'text-shadow') return v == 'none' ? v : sombraDe(el, v, ps, k[0] == 'b' ? 4 : 3);
        if (k == 'content') return v == 'normal' && ps ? 'none' : v;
        if (k == 'flex-grow' || k == 'flex-shrink' || k == 'z-index' || k == 'order') return isNaN(+v) ? v.toLowerCase() : k[0] == 'f' ? cssNum(Math.max(0, +v)) : cssNum(Math.floor(+v + 0.5));
        if (k == 'overflow-x' || k == 'overflow-y') {
            v = v.toLowerCase(); i = crudoDe(el, k == 'overflow-x' ? 'overflow-y' : 'overflow-x', ps);
            return v == 'overlay' ? 'auto' : v == 'visible' && !/^(visible|clip)$/.test(i) ? 'auto' : v == 'clip' && !/^(visible|clip)$/.test(i) ? 'hidden' : v;
        }
        return /^[a-z-]+$/i.test(v) && !/^(font-family|animation-name|grid-|counter|will-change|view-)/.test(k) ? v.toLowerCase() : cssLimpio(v);
    }
    // Lo que vale una propiedad a mitad de una animacion o de una transicion (CSS Transitions, CSS Animations y Web
    // Animations): solo cuando un script lo lee con getComputedStyle, sin tocar la pagina. SOBRE es el valor con que se
    // calcula una propiedad en vez del suyo; efectosWeb y avanceDe los pone Web Animations, mas abajo
    var SOBRE = null, efectosWeb = null, avanceDe = null, hayTr = false, alFinal = false, avisaTr = null, cssVivas = null, objetoCss = null;
    var animado = (function () {
        var HEREDA = /^(color|cursor|direction|visibility|quotes|orphans|widows|line-height|letter-spacing|word-spacing|word-break|white-space.*|text-(align|align-last|indent|transform|shadow|rendering|underline-.*|emphasis.*|wrap.*|justify|orientation)|font(-.*)?|list-style-.*|border-(collapse|spacing)|caption-side|empty-cells|tab-size|overflow-wrap|hyphens|fill.*|stroke.*|pointer-events|image-rendering|caret-color|accent-color|color-scheme|-webkit-text-.*|writing-mode|paint-order|marker-.*|clip-rule|text-anchor|shape-rendering|dominant-baseline)$/;
        var POSITIVA = /^(padding|width$|height$|min-|max-|border|outline-width|column|row-gap|flex-|font-size|font-stretch|line-height|tab-size|perspective$|background-size|mask-size|stroke-(width|miterlimit)|r$|rx$|ry$|inline-size|block-size)/;
        var ENTERA = /^(z-index|order|column-count|orphans|widows|-webkit-line-clamp)$/;
        var REPITE = /^(background|mask)-(position(-x|-y)?|size)$/;
        var QUIETA = /^(animation|transition)-/;
        var SUELTA = /^(background-(repeat|clip|origin|attachment|image|blend-mode)|mask-(repeat|clip|origin|image|mode|composite)|border-image-(source|repeat)|list-style-image|content|font-family|quotes|will-change|counter-.*|display|position|float|clear|overflow.*)$/;
        var MEDIDA_USADA = /^(width|height|top|right|bottom|left|margin-.*|padding-.*|min-(width|height)|transform-origin|perspective-origin)$/;
        // el valor de una propiedad con v puesto en ese elemento (sinVar: con sus var() ya puestas)
        function sinVar(el, v) {
            for (var i = 0, m; i < 8 && (m = /var\(\s*(--[^\s,()]+)\s*(?:,((?:[^()]|\([^()]*\))*))?\)/.exec(v)); i++) {
                var x = __dashweb_calculado(el, m[1], 0).trim() || (m[2] || '').trim();
                v = v.slice(0, m.index) + x + v.slice(m.index + m[0].length);
            }
            return v;
        }
        function valor(el, k, v) {
            var m;
            v = sinVar(el, String(v).trim());
            if (v === '') v = 'unset';
            if (GLOBALES_CSS.test(v)) {
                m = v.toLowerCase();
                if (m == 'inherit' || m != 'initial' && HEREDA.test(k)) { if (el.parentElement) return base(el.parentElement, k); }
                v = CSS_INI[k] || '';
            }
            if (/^transform$/.test(k)) return v;
            if (MEDIDA_USADA.test(k)) return k.indexOf('origin') < 0 ? largoDe(el, k, v, 0) : cssLimpio(v);
            var antes = SOBRE;
            SOBRE = {el: el, k: k, v: v};
            try { return resuelto(el, k, 0); } finally { SOBRE = antes; }
        }
        // el suyo, sin animaciones
        function base(el, k) { return k == 'transform' || MEDIDA_USADA.test(k) ? valor(el, k, crudoDe(el, k, 0) || CSS_INI[k] || '') : resuelto(el, k, 0); }
        // lo que se devuelve al script
        function final(el, k, v) {
            if (k == 'transform') return v == 'none' ? v : matrizDe(el, v);
            if (/^(width|height)$/.test(k)) {
                if (!/^[-.\d]|^calc\(/.test(v) || !conCaja(el)) return conCaja(el) && (v == 'auto' || v === crudoDe(el, k, 0)) ? resuelto(el, k, 0) : v;
                return /%/.test(v) ? largoDe(el, k, v, 0, contenedorDe(el, __dashweb_calculado(el, 'position'))[k == 'width' ? 'w' : 'h']) : v;
            }
            if (!/^(top|right|bottom|left|margin-.*|padding-.*|min-.*)$/.test(k)) return valor(el, k, v);
            var antes = SOBRE;
            SOBRE = {el: el, k: k, v: v};
            try { return resuelto(el, k, 0); } finally { SOBRE = antes; }
        }
        // un trozo: {t: tipo, n: numero, p: tanto por ciento}
        function trozo(s) {
            var m;
            if ((m = /^([-+]?(?:\d+\.?\d*|\.\d+)(?:e[-+]?\d+)?)([a-z%]*)$/i.exec(s))) return m[2] == '%' ? {t: 'l', n: 0, p: +m[1], c: 2} : m[2] == 'px' ? {t: 'l', n: +m[1], p: 0, c: 1} : {t: 'n' + m[2], n: +m[1], p: 0};
            if ((m = /^calc\(\s*([-+]?[\d.]+(?:e[-+]?\d+)?)%\s*([-+])\s*([\d.]+(?:e[-+]?\d+)?)px\s*\)$/.exec(s))) return {t: 'l', n: +(m[2] + m[3]), p: +m[1], c: 3};
            if ((m = /^calc\(\s*([-+]?[\d.]+(?:e[-+]?\d+)?)px\s*([-+])\s*([\d.]+(?:e[-+]?\d+)?)%\s*\)$/.exec(s))) return {t: 'l', n: +m[1], p: +(m[2] + m[3]), c: 3};
            if (/^(rgba?|color|lab|lch|oklab|oklch|hsla?|hwb)\(/.test(s)) return {t: 'c', s: s};
            if ((m = /^([a-z-]+)\((.*)\)$/i.exec(s)) && !/^url$/i.test(m[1])) return {t: 'f' + m[1].toLowerCase(), s: s, a: cssPartir(m[2], ',')};
            return {t: 'p', s: s};
        }
        function num(x) { return cssNum(Math.abs(x) < 1e-9 ? 0 : x); }
        function largo(n, p, c) { return c == 1 ? num(n) + 'px' : c == 2 ? num(p) + '%' : 'calc(' + num(p) + '% ' + (n < 0 ? '- ' : '+ ') + num(Math.abs(n)) + 'px)'; }
        function rgba(s) { var m = /^rgba?\(\s*([\d.]+), ([\d.]+), ([\d.]+)(?:, ([\d.]+))?\)$/.exec(s); return m ? [+m[1], +m[2], +m[3], m[4] === undefined ? 1 : +m[4]] : null; }
        function color(a, b, x, y) {
            var u = rgba(a), v = rgba(b), al, r;
            if ((!u || !v) && x + y == 1) { y = Math.max(0, Math.min(1, y)); x = 1 - y; }
            if (!u || !v) return x + y == 1 ? cssColor('color-mix(in oklab, ' + a + ' ' + num(x * 100) + '%, ' + b + ')') || null : y < 0.5 ? a : b;
            al = Math.max(0, Math.min(1, u[3] * x + v[3] * y));
            r = [0, 1, 2].map(function (i) { return al ? Math.max(0, Math.min(255, Math.round((u[i] * u[3] * x + v[i] * v[3] * y) / al + 1e-6))) : 0; });
            return al >= 1 ? 'rgb(' + r.join(', ') + ')' : 'rgba(' + r.join(', ') + ', ' + cssNum(Math.round(al * 1000 + 1e-6) / 1000) + ')';
        }
        // x veces a mas y veces b (mezclar: 1 - q y q; sumar: 1 y 1); null si no casan
        function une(k, a, b, x, y) {
            if (a === b && x + y == 1) return a;
            var u = trozo(a), v = trozo(b);
            if (u.t != v.t) return null;
            if (x + y == 1 && !(x && y) && u.t[0] != 'f' && !(y && k.slice(0, 13) == 'background-po')) return y ? b : a;
            if (u.t == 'l') {
                var n = u.n * x + v.n * y, p = u.p * x + v.p * y, c = u.c | v.c;
                if (c != 3 && POSITIVA.test(k)) { n = Math.max(0, n); p = Math.max(0, p); }
                return largo(n, p, c);
            }
            if (u.t == 'c') return color(a, b, x, y);
            if (u.t == 'p') return null;
            if (u.t[0] == 'n') {
                n = u.n * x + v.n * y;
                if (k == 'opacity') n = Math.max(0, Math.min(1, n));
                else if (k == 'font-weight') n = Math.max(1, Math.min(1000, n));
                else if (ENTERA.test(k)) { n = Math.floor(n + 0.5); if (k != 'z-index' && k != 'order') n = Math.max(1, n); }
                else if (POSITIVA.test(k)) n = Math.max(0, n);
                return num(n) + u.t.slice(1);
            }
            if (u.a.length != v.a.length) return null;
            var r = lista('', u.a, v.a, x, y);
            return r && u.t.slice(1) + '(' + r.join(', ') + ')';
        }
        function lista(k, a, b, x, y) {
            for (var r = [], i = 0; i < a.length; i++) { var t = une(k, a[i], b[i], x, y); if (t === null) return null; r.push(t); }
            return r;
        }
        function espacios(k, a, b, x, y) {
            var u = cssPartir(a, ' '), v = cssPartir(b, ' '), i;
            // (dos medidas que se escriben como una si son iguales)
            if (/radius$|^border-spacing$|^(background|mask)-size$/.test(k) && u.length != v.length) { if (u.length == 1 && (k.slice(-4) != 'size' || u[0] == 'auto')) u.push(u[0]); if (v.length == 1 && (k.slice(-4) != 'size' || v[0] == 'auto')) v.push(v[0]); }
            if (/^border-image-(slice|width|outset)$/.test(k)) {
                var fa = u.indexOf('fill'), fb = v.indexOf('fill');
                if (fa >= 0) u.splice(fa, 1);
                if (fb >= 0) v.splice(fb, 1);
                if (fa >= 0 != fb >= 0) return null;
                [u, v].forEach(function (l) { if (l.length < 2) l[1] = l[0]; if (l.length < 3) l[2] = l[0]; if (l.length < 4) l[3] = l[1]; });
                i = lista(k, u, v, x, y);
                return i && i.join(' ') + (fa >= 0 ? ' fill' : '');
            }
            if (u.length != v.length) return null;
            i = lista(k, u, v, x, y);
            return i && i.join(' ');
        }
        function sombra(s) {
            var r = {c: 'rgba(0, 0, 0, 0)', l: [], d: false};
            cssPartir(s, ' ').forEach(function (t) { if (t == 'inset') r.d = true; else if (/^[-+.\d]/.test(t)) r.l.push(t); else r.c = t; });
            return r;
        }
        function sombras(k, a, b, x, y) {
            var u = a == 'none' ? [] : cssPartir(a, ',').map(sombra), v = b == 'none' ? [] : cssPartir(b, ',').map(sombra), r = [], n = k == 'box-shadow' ? 4 : 3;
            for (var i = 0; i < Math.max(u.length, v.length); i++) {
                var p = u[i], q = v[i], nada = {c: 'rgba(0, 0, 0, 0)', l: ['0px', '0px', '0px', '0px'].slice(0, n)};
                if (!p) p = nada; if (!q) q = nada;
                if (u[i] && v[i] && p.d != q.d) return null;
                var l = lista('', p.l, q.l, x, y);
                if (!l) return null;
                l[2] = Math.max(0, parseFloat(l[2])) + 'px';
                r.push(color(p.c, q.c, x, y) + ' ' + l.join(' ') + (p.d || q.d ? ' inset' : ''));
            }
            return r.join(', ') || 'none';
        }
        // transform y filter: funcion a funcion; si no casan, transform por matrices
        function funciones(k, el, a, b, x, y) {
            var u = a == 'none' ? [] : cssPartir(a, ' '), v = b == 'none' ? [] : cssPartir(b, ' '), r = [], i, n = Math.max(u.length, v.length);
            function neutra(f) {
                var m = /^([\w-]+)\((.*)\)$/.exec(f), uno = /^(scale|brightness|contrast|opacity|saturate)/i.test(m ? m[1] : '');
                if (!m || /^(matrix|perspective|drop-shadow|url)/i.test(m[1])) return null;
                return m[1] + '(' + cssPartir(m[2], ',').map(function (t) { return uno ? '1' : t.replace(/^[-+]?[\d.]+(e[-+]?\d+)?/i, '0').replace(/^calc.*/, '0px'); }).join(', ') + ')';
            }
            function llano(f) { return k == 'transform' ? f.replace(/^translate[xy]?\(.*/i, function (t) { var m = /^translate([xy]?)\((.*)\)$/i.exec(t), l = cssPartir(m[2], ','), e = m[1].toLowerCase(); return 'translate(' + (e == 'y' ? '0px, ' + l[0] : l[0] + ', ' + (l[1] || '0px')) + ')'; }).replace(/^scale[xy]?\(.*/i, function (t) { var m = /^scale([xy]?)\((.*)\)$/i.exec(t), l = cssPartir(m[2], ','), e = m[1].toLowerCase(); return 'scale(' + (e == 'y' ? '1, ' + l[0] : l[0] + ', ' + (e ? '1' : l[1] || l[0])) + ')'; }).replace(/([-+]?[\d.]+)(rad|turn|grad)\b/g, function (m, c, t) { return num(c * GRADOS[t]) + 'deg'; }).replace(/\b0(?=[,)])(?!.*scale)/g, function (z) { return z; }) : f; }
            for (i = 0; i < n; i++) {
                var p = u[i] && medidas1(el, llano(u[i])), q = v[i] && medidas1(el, llano(v[i]));
                if (!p) p = neutra(q); if (!q) q = neutra(p || '');
                var t = p && q ? une('', p, q, x, y) : null;
                if (t === null || t === undefined) { r = null; break; }
                if (k == 'filter') t = t.replace(/^(blur|brightness|contrast|grayscale|invert|opacity|saturate|sepia)\(-[^)]*\)/, function (m, f) { return f + (f == 'blur' ? '(0px)' : '(0)'); }).replace(/^(grayscale|invert|opacity|sepia)\(([\d.]+)\)/, function (m, f, c) { return f + '(' + Math.min(1, +c) + ')'; });
                r.push(t);
            }
            if (r) return r.join(' ') || 'none';
            if (k != 'transform') return null;
            var A = matriz(el, a), B = matriz(el, b);
            return A && B ? recompon(A, B, x, y) : null;
        }
        function medidas1(el, f) { return f.replace(/([-+]?(?:\d+\.?\d*|\.\d+))(em|rem|pt|pc|in|cm|mm|q|ex|ch|v[wh]|vmin|vmax)\b/gi, function (m, n, u) { var p = aPx(+n, u, el, 0); return isNaN(p) ? m : cssNum(p) + 'px'; }); }
        function matriz(el, v) { var m = /^matrix\((.*)\)$/.exec(v == 'none' ? 'matrix(1, 0, 0, 1, 0, 0)' : matrizDe(el, v)); return m && m[1].split(',').map(Number); }
        function partes(m) {
            var a = m[0], b = m[1], c = m[2], d = m[3], det = a * d - b * c;
            if (!det) return null;
            var sx = Math.sqrt(a * a + b * b), sy = Math.sqrt(c * c + d * d);
            if (det < 0) { if (a < d) sx = -sx; else sy = -sy; }
            var ra = a / sx, rb = b / sx, rc = c / sy, rd = d / sy, g = Math.atan2(rb, ra), co = Math.cos(-g), se = Math.sin(-g);
            return {t: [m[4], m[5]], s: [sx, sy], g: g * 180 / Math.PI, m: [ra * co - rb * se, ra * se + rb * co, rc * co - rd * se, rc * se + rd * co]};
        }
        function recompon(A, B, x, y) {
            var p = partes(A), q = partes(B);
            if (!p || !q) return null;
            if (p.s[0] < 0 && q.s[1] < 0 || p.s[1] < 0 && q.s[0] < 0) { p.s = [-p.s[0], -p.s[1]]; p.g += p.g < 0 ? 180 : -180; }
            if (!p.g) p.g = 360; if (!q.g) q.g = 360;
            if (Math.abs(p.g - q.g) > 180) { if (p.g > q.g) p.g -= 360; else q.g -= 360; }
            function l(a, b) { return a * x + b * y; }
            var g = l(p.g, q.g) * Math.PI / 180, m = p.m.map(function (z, i) { return l(z, q.m[i]); }), co = Math.cos(g), se = Math.sin(g), sx = l(p.s[0], q.s[0]), sy = l(p.s[1], q.s[1]);
            return 'matrix(' + [(co * m[0] - se * m[1]) * sx, (se * m[0] + co * m[1]) * sx, (co * m[2] - se * m[3]) * sy, (se * m[2] + co * m[3]) * sy, l(p.t[0], q.t[0]), l(p.t[1], q.t[1])].map(num).join(', ') + ')';
        }
        function ampliar(k, v, otro) {
            if (v != 'none') return v;
            if (k == 'translate') return cssPartir(otro, ' ').map(function () { return '0px'; }).join(' ');
            if (k == 'scale') return cssPartir(otro, ' ').map(function () { return '1'; }).join(' ');
            return k == 'rotate' ? otro.replace(/[-\d.]+(?=(deg|rad|turn|grad)$)/, '0') : v;
        }
        // k entre a y b (x veces a mas y veces b), o null si no se puede
        function mezcla(k, el, a, b, x, y) {
            if (SUELTA.test(k) || k.slice(0, 2) == '--') return null;
            if (a === b && x + y == 1) return a;
            if (/shadow$/.test(k)) return sombras(k, a, b, x, y);
            if (k == 'transform' || /^(backdrop-)?filter$/.test(k)) return funciones(k == 'transform' ? k : 'filter', el, a, b, x, y);
            if (k == 'visibility') return a != 'visible' && b != 'visible' ? null : y <= 0 ? a : y >= 1 ? b : 'visible';
            if (/^(translate|scale|rotate)$/.test(k)) {
                if (a == 'none' && b == 'none') return a;
                a = ampliar(k, a, b); b = ampliar(k, b, a);
                var ta = cssPartir(a, ' '), tb = cssPartir(b, ' ');
                if (k != 'rotate') while (ta.length != tb.length) { var c = ta.length < tb.length ? ta : tb; c.push(k == 'translate' ? '0px' : c.length == 1 ? c[0] : '1'); }
                ta = lista(k, ta, tb, x, y);
                return ta && ta.join(' ');
            }
            if (k == 'aspect-ratio') return proporcion(a, b, y);
            if (/^grid-template-(columns|rows)$/.test(k)) {
                // (via a via: las que no casan cambian a la mitad)
                var ga = cssPartir(a, ' '), gb = cssPartir(b, ' ');
                if (a == 'none' || b == 'none' || ga.length != gb.length || /repeat\(auto|subgrid|masonry/.test(a + b)) return null;
                for (var j = 0; j < ga.length; j++) {
                    if ((ga[j][0] == '[') != (gb[j][0] == '[')) return null;
                    var g1 = une(k, ga[j], gb[j], x, y);
                    ga[j] = g1 !== null ? g1.replace(/^-[\d.]+/, '0') : y < 0.5 && x + y == 1 ? ga[j] : gb[j];
                }
                return ga.join(' ');
            }
            var u = cssPartir(a, ','), v = cssPartir(b, ','), n = u.length, r = [];
            if (n != v.length) {
                if (!REPITE.test(k) && k != 'stroke-dasharray') return null;
                var mcd = function (p, q) { return q ? mcd(q, p % q) : p; };
                n = u.length * v.length / mcd(u.length, v.length);
            }
            for (var i = 0; i < n; i++) { var t = espacios(k, u[i % u.length], v[i % v.length], x, y); if (t === null) return null; r.push(t); }
            return r.join(', ');
        }
        function proporcion(a, b, y) {
            function lee(s) { var m = /^(auto )?([\d.]+)(?: \/ ([\d.]+))?$/.exec(s), r = m && +m[2] / (m[3] === undefined ? 1 : +m[3]); return m && r > 0 && isFinite(r) ? [m[1] || '', Math.log(r)] : null; }
            var u = lee(a), v = lee(b);
            return !u || !v || u[0] != v[0] ? null : u[0] + cssNum(Math.exp(u[1] * (1 - y) + v[1] * y)) + ' / 1';
        }
        // debajo mas v (composite: add y accumulate)
        function suma(k, el, debajo, v, modo) {
            if (modo == 'add') {
                if (/shadow$|^(backdrop-)?filter$|^transform$/.test(k)) return debajo == 'none' ? v : v == 'none' ? debajo : /shadow$/.test(k) ? debajo + ', ' + v : debajo + ' ' + v;
                if (k == 'scale' && debajo != 'none' && v != 'none') { var a = cssPartir(debajo, ' '), b = cssPartir(v, ' '); return [0, 1, 2].slice(0, Math.max(a.length, b.length)).map(function (i) { return num((i < 2 ? +(a[i] || a[0]) : +(a[2] || 1)) * (i < 2 ? +(b[i] || b[0]) : +(b[2] || 1))); }).join(' '); }
            }
            if (k == 'visibility' || k == 'aspect-ratio' || k == 'font-weight' && modo == 'add') return v;
            var r = mezcla(k, el, debajo, v, 1, 1);
            return r === null ? v : r;
        }
        // --- los fotogramas: ks = [{o: sitio, e: curva, c: composite, d: {propiedad: valor}}]
        function dentro(d, k, el) {
            if (d[k] !== undefined) return d[k];
            for (var a in d) if (CSS_ABR[a] && CSS_ABR[a].l.indexOf(k) >= 0) { var x = cssAbrir(a, sinVar(el, d[a])); if (x && x[k] !== undefined) return x[k]; }
            return undefined;
        }
        function enPunto(el, k, ks, q, debajo, suaviza) {
            var l = [], v;
            ks.forEach(function (f) { if ((v = dentro(f.d, k, el)) !== undefined) l.push({o: f.o, e: f.e, c: f.c, v: v}); });
            if (!l.length) return debajo;
            if (l[0].o != 0) l.unshift({o: 0, e: ks.e || 'linear', c: 'nada'});
            if (l[l.length - 1].o != 1) l.push({o: 1, e: 'linear', c: 'nada'});
            var i = 0;
            while (i < l.length - 2 && l[i + 1].o <= q) i++;
            if (q < 0) i = 0;
            var a = l[i], b = l[i + 1];
            function pon(f) { if (f.c == 'nada') return debajo; var w = valor(el, k, f.v); return f.c == 'add' || f.c == 'accumulate' ? suma(k, el, debajo, w, f.c) : w; }
            var t = b.o == a.o ? (q < a.o ? 0 : 1) : (q - a.o) / (b.o - a.o);
            t = a.e == 'linear' ? t : suaviza(a.e, t);
            var va = pon(a), vb = pon(b), m = mezcla(k, el, va, vb, 1 - t, t);
            return m === null ? t < 0.5 ? va : vb : m;
        }
        // --- las animaciones de las hojas
        var hechos = {}, cuantos = 0;
        function fotogramas(el, nombre, curva, modo) {
            var s = __dashweb_calculado(el, '@cuadros ' + nombre), c = curva + '|' + modo + '|' + s;
            if (hechos[c]) return hechos[c];
            // (delante, el 29: existen, aunque esten vacios)
            var r = s.slice(1).split('\x1e').slice(0, -1).map(function (f) {
                f = f.split('\x1f');
                var q = {o: +f[0] / 1000, e: curva, c: modo, d: {}};
                for (var i = 1; i + 1 < f.length; i += 2) {
                    if (f[i] == 'animation-timing-function') q.e = f[i + 1];
                    else if (f[i] == 'animation-composition') q.c = q.cs = f[i + 1];
                    else if (!QUIETA.test(f[i])) q.d[f[i]] = f[i + 1];
                }
                return q;
            }).sort(function (a, b) { return a.o - b.o; });
            if (++cuantos > 40) { hechos = {}; cuantos = 1; }
            r.e = curva; r.hay = s !== '';
            return hechos[c] = r;
        }
        function partida(v) { return cssPartir(v || '', ','); }
        function ms(v) { var n = parseFloat(v) || 0; return /ms$/.test(v) ? n : n * 1000; }
        function guarda(el, n, v) { Object.defineProperty(el, n, {value: v, writable: true, configurable: true}); return v; }
        // las animaciones de las hojas de un elemento, en su orden: {n: nombre, t0: cuando empezo, t: tiempos, ks: fotogramas,
        // quieta, anim: su CSSAnimation, si un script la pidio}
        function suyas(el) {
            var ns = partida(resuelto(el, 'animation-name', 0)), antes = el.__animDesde || [], l = {}, r = [], ahora = hora(), quedan = antes.slice();
            function de(p) { return l[p] || (l[p] = partida(resuelto(el, 'animation-' + p, 0))); }
            if (ns.length == 1 && ns[0] == 'none' && !antes.length) return antes;
            var modos = partida(__dashweb_calculado(el, 'animation-composition', 0) || 'replace');
            if (!oculto(el)) ns.forEach(function (n, i) {
                function un(p) { var x = de(p); return x[i % x.length]; }
                n = n.replace(/^["']|["']$/g, '');
                if (n == 'none') return;
                var x = quedan.filter(function (y) { return y.n == n; })[0], ve = un('iteration-count');
                if (x) quedan.splice(quedan.indexOf(x), 1); else x = {n: n, t0: ahora, anim: null};
                x.curva = un('timing-function') || 'ease'; x.modo = modos[i % modos.length];
                x.ks = fotogramas(el, n, x.curva, x.modo);
                if (!x.ks.hay) return;
                x.t = {delay: ms(un('delay')), endDelay: 0, duration: ms(un('duration')), iterations: ve == 'infinite' ? Infinity : isNaN(+ve) ? 1 : +ve, iterationStart: 0, direction: un('direction') || 'normal', fill: un('fill-mode') || 'none', easing: 'linear'};
                x.quieta = un('play-state') == 'paused';
                r.push(x);
                if (x.anim) objetoCss.alDia(x);
            });
            quedan.forEach(function (x) { if (x.anim) objetoCss.suelta(x.anim); });
            return guarda(el, '__animDesde', r);
        }
        function deHojas(el, k, debajo) {
            var r = debajo;
            suyas(el).forEach(function (x) {
                // (una en pausa ya esta en el estilo, donde se quedo)
                var ks = x.ks, q;
                if (x.anim) {
                    if (!x.anim._ef || x.anim._ef._el !== el) return;
                    ks = x.anim._ef._mios ? ks : efectosWeb.cuadros(x.anim._ef);
                    q = x.anim._ef.getComputedTiming().progress;
                } else if (x.quieta) return;
                else q = avanceDe(x.t, hora() - x.t0);
                if (q === null && !x.anim || !ks.some(function (f) { return dentro(f.d, k, el) !== undefined; })) return;
                if (r === null) r = debajoDe(el, k, ks);
                if (q !== null) r = enPunto(el, k, ks, q, r, avanceDe.suaviza);
            });
            return r;
        }
        // (el estilo de Tachyon lleva ya puesto el final de la animacion; lo de debajo esta en "~propiedad")
        function debajoDe(el, k, ks) {
            var v = el.style.getPropertyValue(k) || __dashweb_calculado(el, '~' + k, 0);
            if (v) return valor(el, k, v);
            v = dentro(ks[ks.length - 1].d, k, el);
            var b = base(el, k);
            return v !== undefined && valor(el, k, v) === b ? valor(el, k, 'unset') : b;
        }
        // --- las transiciones: hay que haber leido el valor de antes en la misma tarea (si no, no se sabe cuando cambio y
        // vale el final). De cada propiedad leida se guarda lo que decia el estilo: {v: valor, u: tarea, va: transicion}
        var turno = 0, marcado = false, ahoraEs = 0, conTr = [], leidos = [];
        function pasa(el, k, solo) {
            var r = null, pr = partida(resuelto(el, 'transition-property', 0)), l = {};
            function un(p, i) { var x = l[p] || (l[p] = partida(resuelto(el, 'transition-' + p, 0))); return x[i % x.length]; }
            pr.forEach(function (p, i) {
                if (p != k && p != 'all' && !(CSS_ABR[p] && CSS_ABR[p].l.indexOf(k) >= 0)) return;
                if (solo) { r = {}; return; }
                var d = Math.max(0, ms(un('duration', i))), e = ms(un('delay', i));
                r = d + e > 0 ? {dura: d, espera: e, curva: un('timing-function', i) || 'ease', suelta: un('behavior', i) == 'allow-discrete'} : null;
            });
            return r;
        }
        // (la hora no se mueve mientras corre un script, como en un navegador)
        function hora() {
            if (!marcado) { marcado = true; ahoraEs = __dashweb_reloj(); setTimeout(function () { marcado = false; turno++; leidos = []; }, 0); }
            return ahoraEs;
        }
        // (sin caja no hay transicion: ni al esconderse ni al volver)
        function oculto(el) {
            for (; el && el.nodeType == 1; el = el.parentNode) if (__dashweb_calculado(el, 'display') == 'none') return true;
            return false;
        }
        // lo que vale ahora, o null si no esta cambiando
        function transicion(el, k) {
            var m = el.__transDe, x, t, v = crudoDe(el, k, 0);
            if (!marcado) hora();
            if (!m) m = guarda(el, '__transDe', {});
            if (!(x = m[k])) {
                x = m[k] = {v: v, u: turno, va: null, o: oculto(el)};
                sigue(el, k);
                // (leido en esta tarea cuando la pagina aun no tenia transiciones)
                for (var i = 0; i < leidos.length; i += 3) if (leidos[i] === el && leidos[i + 1] == k) x.v = leidos[i + 2];
                if (x.v === v) return null;
                x.o = false;
            }
            if (x.u != turno) sigue(el, k);
            else if (dentroDe && x.v === v && !x.va) return null;
            if (x.v !== v) {
                var antes = x.va ? corre(el, k, x) : valor(el, k, x.v), ya = valor(el, k, v);
                acabo(x, false); x.v = v;
                if (x.u == turno && !x.o && !oculto(el) && antes !== ya && !QUIETA.test(k) && (t = pasa(el, k)) && (t.suelta || mezcla(k, el, antes, ya, 0.5, 0.5) !== null)) { t.de = antes; t.a = ya; t.t0 = hora(); t.n = __dashweb_version(); x.va = t; conTr.push(el); if (avisaTr) avisaTr(el, k, t); }
            }
            x.u = turno; x.o = oculto(el);
            if (x.va && (x.o || !pasa(el, k, true))) acabo(x, false);
            return x.va ? corre(el, k, x) : null;
        }
        // (entera: llego al final; si no, se corto)
        function acabo(x, entera) {
            var a = x.va;
            x.va = null;
            if (!a) return;
            if (!entera) { a.corte = hora(); if (a.anim) objetoCss.suelta(a.anim); }
        }
        function corre(el, k, x) {
            var a = x.va, t = hora() - a.t0 - a.espera, q;
            if (a.anim) {
                q = a.anim._ef && a.anim._ef._el === el ? a.anim._ef.getComputedTiming().progress : null;
                if (a.anim.playState == 'idle') acabo(x, false);
                if (q === null) return a.a;
                t = q == 0 ? -1 : 0;
            } else {
                if (t >= a.dura) { acabo(x, true); return a.a; }
                q = t <= 0 ? 0 : avanceDe.suaviza(a.curva, t / a.dura);
            }
            var m = t < 0 ? a.de : mezcla(k, el, a.de, a.a, 1 - q, q);
            return m === null ? q < 0.5 ? a.de : a.a : m;
        }
        // Leer un estilo o una medida pone al dia el de toda la pagina: lo leido antes en esta tarea se vuelve a mirar, que
        // el valor de partida es el de ese momento (hasta 128 y 100 ms por tarea)
        var seguidos = [], deTurno = -1, dentroDe = false, puesto = false;
        function sigue(el, k) {
            if (deTurno != turno) { deTurno = turno; seguidos = []; gastado = 0; }
            if (seguidos.length < 256 && gastado <= 100) seguidos.push(el, k);
            if (puesto) return;
            puesto = true;
            ['offsetWidth', 'offsetHeight'].forEach(function (p) {
                var d = Object.getOwnPropertyDescriptor(N, p);
                if (!d || !d.get) return;
                Object.defineProperty(N, p, {get: function () { if (seguidos.length && !dentroDe) alDia(); return d.get.call(this); }, set: d.set, enumerable: d.enumerable, configurable: true});
            });
        }
        function alDia() {
            var v = __dashweb_version();
            if (dentroDe || deTurno != turno || v === miradoEn) return;
            miradoEn = v; dentroDe = true;
            var l = seguidos;
            // (la primera lectura recalcula lo que cambio: eso habia que hacerlo igual y no cuenta)
            __dashweb_calculado(l[0], 'display');
            var t0 = __dashweb_reloj();
            try { for (var i = 0; i < l.length; i += 2) if (l[i].isConnected) transicion(l[i], l[i + 1]); } finally { dentroDe = false; }
            if ((gastado += __dashweb_reloj() - t0) > 100) l.length = 0;
        }
        var miradoEn = -1, gastado = 0;
        // Para getAnimations: las transiciones de ahora ({el, k, va}) y las animaciones de las hojas ({el, x, i})
        cssVivas = function (d, este) {
            var r = [];
            if (este && este.nodeType == 1) conAn.push(este);
            // (lo leido antes de que la pagina tuviera transiciones)
            if (hayTr) leidos.slice().forEach(function (e, i, l) { if (i % 3 == 0 && e.isConnected) transicion(e, l[i + 1]); });
            alDia();
            conTr = conTr.filter(function (el, i, l) {
                var m = el.__transDe, van = false;
                if (l.indexOf(el) != i) return false;
                for (var k in m) if (m[k].va) {
                    if (el.isConnected) transicion(el, k); else acabo(m[k], false);
                    if (m[k].va) { van = true; r.push({el: el, k: k, va: m[k].va}); }
                }
                return van;
            });
            var l = [];
            // (con el estilo de ahora)
            if (d.documentElement) d.documentElement.offsetWidth;
            try { l = Array.prototype.slice.call(d.querySelectorAll(':-dashweb-animado')); } catch (e) {}
            conAn.forEach(function (e) { if (l.indexOf(e) < 0) l.push(e); });
            conAn = [];
            l.forEach(function (e) { suyas(e).forEach(function (x, i) { r.push({el: e, x: x, i: i}); }); if (e.__animDesde && e.__animDesde.length) conAn.push(e); });
            return r;
        };
        var conAn = [];
        // (con la pagina sin tocar no se vuelve a mirar si hay fotogramas o transiciones en las hojas, ni si este elemento
        // tiene una animacion)
        var vista = -1, hayCuadros = false, deQuien = null, tieneAnim = false;
        function lee(el, k, ps) {
            if (ps || alFinal || !el.isConnected) return resuelto(el, k, ps);
            var v = __dashweb_version();
            if (v !== vista) {
                vista = v; deQuien = null;
                v = __dashweb_calculado(el, '@hay');
                hayCuadros = v.indexOf('a') >= 0;
                if (v.indexOf('t') >= 0) hayTr = true;
            }
            var web = efectosWeb.hay() ? efectosWeb(el) : null;
            if (hayCuadros && deQuien !== el) { deQuien = el; tieneAnim = __dashweb_calculado(el, '@animado') != ''; }
            var anim = hayCuadros && tieneAnim;
            if (!hayTr && !web && !anim) {
                v = resuelto(el, k, 0);
                // (si el script pone ahora una transicion, su valor de partida es el de ahora, tal como lo dice el estilo)
                if (leidos.length < 192 && k in CSS_INI) { if (!marcado) hora(); leidos.push(el, k, crudoDe(el, k, 0)); }
                return v;
            }
            if (k in CSS_ABR && k != 'transition' && k != 'animation' && k != 'mask' && k != 'grid' && k != 'grid-template') return cssJuntar(k, function (p) { return lee(el, p, 0); });
            k = CSS_ALIAS[k] || k;
            if (CSS_LOGICA[k]) k = CSS_LOGICA[k][__dashweb_calculado(el, 'direction') == 'rtl' ? 1 : 0];
            if (QUIETA.test(k) || !(k in CSS_INI)) return resuelto(el, k, 0);
            if (hayTr && seguidos.length) alDia();
            var r = hayTr ? transicion(el, k) : null, c;
            if (anim && (c = deHojas(el, k, null)) !== null) r = c;
            if (web) { if (r === null) r = base(el, k); web.forEach(function (e) { r = enPunto(el, k, e.ks, e.q, r, avanceDe.suaviza); }); }
            if (r !== null) return final(el, k, r);
            if (!hayTr || SOBRE) return resuelto(el, k, 0);
            // (lo que dice el estilo, ya leido)
            SOBRE = {el: el, k: k, v: el.__transDe[k].v};
            try { return resuelto(el, k, 0); } finally { SOBRE = null; }
        }
        lee.valor = valor;
        lee.hora = hora;
        lee.debajo = debajoDe;
        return lee;
    })();
    var PSEUDOS_CALC = {before: 1, after: 2};
    g.getComputedStyle = function (el) {
        var pseudo = arguments[1];
        if (!arguments.length || !el || typeof el != 'object' || el.nodeType != 1) throw new TypeError("Failed to execute 'getComputedStyle' on 'Window': parameter 1 is not of type 'Element'.");
        var ps = 0, nada = false;
        if (pseudo !== undefined && pseudo !== null && String(pseudo)[0] == ':') {
            pseudo = String(pseudo).toLowerCase();
            var m = /^(?:::?(before|after)|:?:(first-line|first-letter|marker|selection|placeholder|backdrop|file-selector-button|-webkit-[\w-]+)|::(?:highlight|view-transition-[\w-]+|picker)\(\s*[-\w*]+\s*\)?)$/.exec(pseudo);
            if (!m || /^:(marker|selection|placeholder|backdrop|file-)/.test(pseudo)) nada = true;
            else if (m[1]) ps = PSEUDOS_CALC[m[1]];
        }
        // (de un elemento de un marco: con el tamaño que tiene ahora el marco)
        var suDoc = el.ownerDocument, marcoDe = suDoc && suDoc !== document && suDoc.defaultView && suDoc.defaultView.frameElement;
        function vale() { return !nada && el.isConnected; }
        var api = {
            getPropertyValue: function (k) {
                faltan(arguments.length, 1, 'getPropertyValue');
                k = String(k);
                if (k.slice(0, 2) != '--') k = k.toLowerCase();
                if (!nada && !el.isConnected && el.ownerDocument === document) return '';
                if (marcoDe) marcoVista(marcoDe, suDoc);
                return nada ? '' : animado(el, k, ps);
            },
            getPropertyPriority: function () { faltan(arguments.length, 1, 'getPropertyPriority'); return ''; },
            item: function (i) { faltan(arguments.length, 1, 'item'); return vale() ? CSS_ORDEN[i >>> 0] || '' : ''; }
        };
        api.setProperty = function () { faltan(arguments.length, 2, 'setProperty'); soloLeer(); };
        api.removeProperty = function () { faltan(arguments.length, 1, 'removeProperty'); soloLeer(); };
        function soloLeer() { g.__dashweb_lanzar('NoModificationAllowedError', 'These styles are computed, and therefore the property is read-only.'); }
        // (sus métodos, sueltos pero sin contar como propios: están en el prototipo)
        return new Proxy(Object.create(CSSStyleProperties.prototype), {
            get: function (t, k) {
                if (typeof k != 'string') return k === Symbol.iterator ? function () { return (vale() ? CSS_ORDEN.slice() : [])[Symbol.iterator](); } : t[k];
                if (api.hasOwnProperty(k)) return api[k];
                if (k == 'length') return vale() ? CSS_ORDEN.length : 0;
                if (k == 'cssText') return '';
                if (k == 'parentRule') return null;
                if (k != 'cssFloat' && k in t) return t[k];
                if (/^\d+$/.test(k)) return vale() ? CSS_ORDEN[+k] : undefined;
                var n = guion(k);
                return cssConocida(n) && k.slice(0, 2) != '--' ? api.getPropertyValue(n) : undefined;
            },
            set: function (t, k, v) {
                if (k == 'cssText' || typeof k == 'string' && k.slice(0, 2) != '--' && cssConocida(guion(k))) api.setProperty(k, v);
                return true;
            },
            has: function (t, k) { return k in t || k == 'length' || k == 'cssText' || k == 'parentRule' || typeof k == 'string' && k.slice(0, 2) != '--' && (cssConocida(guion(k)) || /^\d+$/.test(k) && +k < CSS_ORDEN.length); },
            ownKeys: function (t) { return (vale() ? CSS_ORDEN.map(function (x, i) { return String(i); }) : []).concat(camellos()); },
            getOwnPropertyDescriptor: function (t, k) {
                if (typeof k != 'string' || DEL_BLOQUE[k] || api.hasOwnProperty(k) || !this.has(t, k)) return undefined;
                return {value: this.get(t, k), writable: true, enumerable: true, configurable: true};
            }
        });
    };

    // === document === (propiedades propias con defineProperty: una asignación llamaría a los
    // setters de los elementos, como hidden u open, y le pondría atributos al documento)
    function pon(o, k, v) { Object.defineProperty(o, k, {value: v, writable: true, configurable: true, enumerable: true}); }
    pon(document, 'readyState', 'loading');
    pon(document, 'defaultView', g);
    // (el que tenía el foco y ya no está en la página, no lo tiene)
    Object.defineProperty(document, 'activeElement', {configurable: true, enumerable: true, get: function () {
        if (focoEn && focoEn !== document.body && !enPagina(focoEn)) focoEn = document.body;
        return haySombras && focoEn ? reapuntar(focoEn, document) : focoEn;
    }});
    pon(document, 'hasFocus', function () { return true; });
    pon(document, 'referrer', '');
    ['characterSet', 'charset', 'inputEncoding'].forEach(function (k) {
        // (el de la cabecera o el <meta>, que deja lib/documento.dash; al leerlo, que las tablas están más abajo)
        Object.defineProperty(document, k, {configurable: true, get: function () { return encDoc(g.__dashweb_juego || 'utf-8') || 'UTF-8'; }});
    });
    pon(document, 'compatMode', g.__dashweb_modo || 'CSS1Compat');
    pon(document, 'contentType', 'text/html');
    pon(document, 'visibilityState', 'visible');
    pon(document, 'hidden', false);
    // document.all (HTML, HTMLAllCollection): todos los elementos, por número o por id/name, y se puede llamar como
    // función. Marcado [[IsHTMLDDA]] (__dashweb_dda, de QuickJS): typeof da "undefined" y es falso, como en los
    // navegadores (los scripts viejos que miran if (document.all) no lo toman por Internet Explorer), pero no ===
    // undefined: polymer-resin de YouTube deja pasar los valores falsos con "!y && y !== document.all", y con
    // document.all undefined cambiaba hidden = undefined por "zClosurez" (los resultados de búsqueda no salían)
    function HTMLAllCollection() { throw new TypeError('Illegal constructor'); }
    HTMLAllCollection.prototype[Symbol.toStringTag] = 'HTMLAllCollection';
    g.HTMLAllCollection = HTMLAllCollection;
    var todosDoc = null;
    Object.defineProperty(document, 'all', {configurable: true, enumerable: true, get: function () {
        if (todosDoc) return todosDoc;
        var doc = this;
        function lista() { return doc.getElementsByTagName('*'); }
        function nombrado(n) {
            n = String(n);
            var l = lista();
            for (var i = 0; i < l.length; i++) if (l[i].id === n || (l[i].getAttribute('name') === n && /^(a|button|embed|form|frame|frameset|iframe|img|input|map|meta|object|select|textarea)$/.test(l[i].localName))) return l[i];
            return null;
        }
        function item(n) { return n === undefined ? null : /^\d+$/.test(String(n)) ? (lista()[+n] || null) : nombrado(n); }
        todosDoc = new Proxy(function () {}, {
            get: function (o, k) {
                if (k === 'length') return lista().length;
                if (k === 'item') return item;
                if (k === 'namedItem') return nombrado;
                if (k === Symbol.iterator) return function () { return Array.prototype.slice.call(lista())[Symbol.iterator](); };
                if (typeof k == 'string' && /^\d+$/.test(k)) return lista()[+k];
                if (typeof k == 'string' && !(k in HTMLAllCollection.prototype) && !(k in Object.prototype)) { var r = nombrado(k); if (r) return r; }
                return HTMLAllCollection.prototype[k];
            },
            has: function (o, k) { return k === 'length' || (typeof k == 'string' && (/^\d+$/.test(k) ? +k < lista().length : !!nombrado(k))); },
            apply: function (o, t, a) { return item(a[0]); },
            getPrototypeOf: function () { return HTMLAllCollection.prototype; }
        });
        if (typeof g.__dashweb_dda == 'function') g.__dashweb_dda(todosDoc);
        return todosDoc;
    }});
    // el doctype: un nodo de verdad (nodeType 10) con name, publicId y systemId (tarea 41c, Acid3 18, 71 y 98)
    Object.defineProperty(document, 'doctype', {configurable: true, get: function () {
        for (var c = this.firstChild; c; c = c.nextSibling) if (c.nodeType == 10) return c;
        return null;
    }});
    [['publicId', 'publicid'], ['systemId', 'systemid']].forEach(function (q) {
        def(q[0], function () { return this.nodeType == 10 ? this.getAttribute(q[1]) || '' : undefined; },
            function (v) { Object.defineProperty(this, q[0], {value: v, writable: true, configurable: true, enumerable: true}); });
    });
    def('name', function () { return this.nodeType == 10 ? this.nodeName : undefined; },
        function (v) { Object.defineProperty(this, 'name', {value: v, writable: true, configurable: true, enumerable: true}); });
    // las cookies de verdad (lib/cookies.dash): las mismas que van por HTTP, sin las HttpOnly
    Object.defineProperty(document, 'cookie', {
        get: function () { return __dashweb_galletas(String(location.href)); },
        set: function (v) { __dashweb_galleta(String(location.href), String(v)); }
    });
    // (también por name o id: document.forms.form; links lleva los <area> con href; Acid3 4 y 5)
    ['forms:form', 'images:img', 'links:a[href], area[href]', 'scripts:script', 'anchors:a[name]', 'embeds:embed', 'plugins:embed'].forEach(function (k) {
        var p = k.split(':');
        Object.defineProperty(document, p[0], {configurable: true, get: function () { return listaViva(this, 1, p[1]); }});
    });
    document.getElementsByName = function (n) {
        return [].filter.call(document.querySelectorAll('[name]'), function (e) { return e.getAttribute('name') === String(n); });
    };
    // (mientras carga la página, lo escrito va justo detrás del <script> que escribe, en orden, como en un navegador; Acid3
    // 0 y 29: el <map> que escribe quedaba al final del body. Si no, al final del body)
    pon(document, 'write', function () {
        var html = [].join.call(arguments, ''), s = document.readyState == 'loading' ? document.currentScript : null;
        if (s && s.parentNode) {
            if (!('__escrito' in s)) Object.defineProperty(s, '__escrito', {value: s.nextSibling, writable: true});
            var ref = s.__escrito && s.__escrito.parentNode === s.parentNode ? s.__escrito : null;
            var t = document.createElement(s.parentNode.nodeType == 1 ? s.parentNode.localName : 'body');
            t.innerHTML = html;
            var f = document.createDocumentFragment();
            while (t.firstChild) f.appendChild(t.firstChild);
            s.parentNode.insertBefore(f, ref);
            return;
        }
        var cuerpo = document.body || document.documentElement;
        if (cuerpo) cuerpo.insertAdjacentHTML('beforeend', html);
    });
    pon(document, 'writeln', document.write);
    pon(document, 'open', function () {});
    pon(document, 'close', function () {});
    document.createElementNS = function (ns, n) { return document.createElement(n); };
    // (un Attr suelto: nombre en minúsculas en un documento HTML, valor "", sin elemento; WPT dom/nodes)
    function Atributo() { throw new TypeError('Illegal constructor'); }
    Object.defineProperty(Atributo, 'name', {value: 'Attr'});
    g.Attr = Atributo;
    document.createAttribute = function (n) {
        n = String(n);
        if (!g.__dashweb_atributo_valido(n)) g.__dashweb_lanzar('InvalidCharacterError', "The localName provided ('" + n + "') contains an invalid character.");
        if (!this.contentType || this.contentType == 'text/html') n = n.toLowerCase();
        return atrSuelto(this, n, null, null, n);
    };
    // Los Attr (DOM): uno suelto guarda su valor; el de un elemento (__el, con su clave __k, el nombre con que Dash lo
    // guarda) lee y escribe el del elemento. El de cada atributo es siempre el mismo objeto mientras está puesto
    // (__nodosAtr del elemento); al quitarlo se queda con su último valor y sin elemento (WPT dom/nodes attributes)
    function atrSuelto(d, q, ns, prefijo, local) {
        var a = Object.create(Atributo.prototype);
        Object.defineProperties(a, {__el: {value: null, writable: true}, __k: {value: null, writable: true},
            __v: {value: '', writable: true}, __doc: {value: d, writable: true},
            name: {value: q, writable: true, enumerable: true, configurable: true},
            nodeName: {value: q, writable: true, enumerable: true, configurable: true},
            localName: {value: local, writable: true, enumerable: true, configurable: true},
            prefix: {value: prefijo, writable: true, enumerable: true, configurable: true},
            namespaceURI: {value: ns, writable: true, enumerable: true, configurable: true}});
        return a;
    }
    g.__dashweb_atr_suelto = atrSuelto;
    (function () {
        // (Attr hereda de Node, como en DOM: instanceof Node, y meterlo en el árbol da HierarchyRequestError)
        var P = Atributo.prototype = Object.create(N, {constructor: {value: Atributo, writable: true, configurable: true}});
        function valor() { var e = this.__el; return e ? e.getAttribute(this.__k) : this.__v; }
        function poner(x) { x = x === null ? '' : String(x); if (this.__el) this.__el.setAttribute(this.__k, x); else this.__v = x; }
        ['value', 'nodeValue', 'textContent'].forEach(function (k) {
            Object.defineProperty(P, k, {configurable: true, enumerable: true, get: valor, set: poner});
        });
        Object.defineProperty(P, 'ownerElement', {configurable: true, enumerable: true, get: function () { return this.__el || null; }});
        Object.defineProperty(P, 'ownerDocument', {configurable: true, enumerable: true, get: function () { return this.__el ? this.__el.ownerDocument : this.__doc || document; }});
        [['nodeType', 2], ['specified', true], ['parentNode', null], ['parentElement', null], ['firstChild', null], ['lastChild', null],
         ['previousSibling', null], ['nextSibling', null]].forEach(function (q) {
            Object.defineProperty(P, q[0], {value: q[1], configurable: true, enumerable: true});
        });
        Object.defineProperty(P, 'childNodes', {configurable: true, enumerable: true, get: function () { return []; }});
        P.hasChildNodes = function () { return false; };
        P.cloneNode = function () { var a = atrSuelto(this.ownerDocument, this.name, this.namespaceURI, this.prefix, this.localName); a.__v = this.value; return a; };
        P.isSameNode = function (o) { return this === o; };
        P.isEqualNode = function (o) { return !!o && o.nodeType == 2 && o.namespaceURI === this.namespaceURI && o.localName === this.localName && o.value === this.value; };
        P.ATTRIBUTE_NODE = 2;
    })();
    // Range (tarea 38: el código de YouTube mira Range.prototype y paraba en "Range is not defined"): los límites, el
    // contenido de un mismo contenedor (borrar, sacar, clonar), insertNode y HTML a nodos (createContextualFragment);
    // sus medidas, a cero
    // Range como dice DOM (tarea 41c, Acid3 8 a 13): puntos comparados en el orden del árbol, toString, extract, clone
    // y deleteContents, insertNode (parte el texto) y surroundContents; las vivas (WeakRef) se mueven al meter, quitar o
    // partir nodos. Antes solo valía dentro de un mismo contenedor.
    function lanzarR(n, m) { g.__dashweb_lanzar(n, m); }
    function esDatos(n) { return n.nodeType == 3 || n.nodeType == 4 || n.nodeType == 7 || n.nodeType == 8; }
    function indice(n) { var i = 0; while ((n = n.previousSibling)) i++; return i; }
    function largo(n) { return n.nodeType == 10 ? 0 : esDatos(n) ? n.data.length : n.childNodes.length; }
    function raizDe(n) { while (n.parentNode) n = n.parentNode; return n; }
    function dentroDe(a, n) { while (n && n !== a) n = n.parentNode; return !!n; }   // (a, ancestro de n o n)
    // -1, 0 o 1: el punto (a, oa) antes, en el mismo sitio o después de (b, ob)
    function posicion(a, oa, b, ob) {
        if (a === b) return oa == ob ? 0 : oa < ob ? -1 : 1;
        if (antesEnArbol(b, a)) return -posicion(b, ob, a, oa);
        if (dentroDe(a, b)) {
            var c = b;
            while (c.parentNode !== a) c = c.parentNode;
            if (indice(c) < oa) return 1;
        }
        return -1;
    }
    // (a va antes que b en el orden del árbol)
    function antesEnArbol(a, b) {
        if (a === b) return false;
        var la = [], lb = [];
        for (var x = a; x; x = x.parentNode) la.unshift(x);
        for (x = b; x; x = x.parentNode) lb.unshift(x);
        if (la[0] !== lb[0]) return false;
        var i = 0;
        while (i < la.length && i < lb.length && la[i] === lb[i]) i++;
        if (i == la.length) return true;
        if (i == lb.length) return false;
        return indice(la[i]) < indice(lb[i]);
    }
    var rangos = [];
    var vivasQuietas = 0;   // (dentro de cambiarDatos, que ya mueve las vivas: el data = de abajo no las toca)
    function Range() {
        this.startContainer = this.endContainer = document;
        this.startOffset = this.endOffset = 0;
        if (typeof WeakRef == 'function') {
            rangos = rangos.filter(function (r) { return r.deref(); });
            rangos.push(new WeakRef(this));
        }
    }
    function vivos(f) { rangos.forEach(function (w) { var r = w.deref(); if (r) f(r); }); }
    Object.defineProperty(Range.prototype, 'collapsed', {configurable: true, get: function () {
        return this.startContainer === this.endContainer && this.startOffset == this.endOffset;
    }});
    Object.defineProperty(Range.prototype, 'commonAncestorContainer', {configurable: true, get: function () {
        var c = this.startContainer;
        while (c && !dentroDe(c, this.endContainer)) c = c.parentNode;
        return c;
    }});
    function punto(n, o) {
        if (!n || n.nodeType === undefined) throw new TypeError("parameter 1 is not of type 'Node'.");
        if (n.nodeType == 10) lanzarR('InvalidNodeTypeError', 'The node provided is a doctype.');
        o = o >>> 0;
        if (o > largo(n)) lanzarR('IndexSizeError', 'There is no child at offset ' + o + '.');
        return o;
    }
    Range.prototype.setStart = function (n, o) {
        o = punto(n, o);
        if (raizDe(n) !== raizDe(this.startContainer) || posicion(n, o, this.endContainer, this.endOffset) > 0) { this.endContainer = n; this.endOffset = o; }
        this.startContainer = n; this.startOffset = o;
    };
    Range.prototype.setEnd = function (n, o) {
        o = punto(n, o);
        if (raizDe(n) !== raizDe(this.startContainer) || posicion(n, o, this.startContainer, this.startOffset) < 0) { this.startContainer = n; this.startOffset = o; }
        this.endContainer = n; this.endOffset = o;
    };
    function padreDe(n) {
        var p = n && n.parentNode;
        if (!p) lanzarR('InvalidNodeTypeError', 'the given Node has no parent.');
        return p;
    }
    Range.prototype.setStartBefore = function (n) { this.setStart(padreDe(n), indice(n)); };
    Range.prototype.setStartAfter = function (n) { this.setStart(padreDe(n), indice(n) + 1); };
    Range.prototype.setEndBefore = function (n) { this.setEnd(padreDe(n), indice(n)); };
    Range.prototype.setEndAfter = function (n) { this.setEnd(padreDe(n), indice(n) + 1); };
    Range.prototype.selectNode = function (n) {
        var p = padreDe(n), i = indice(n);
        this.startContainer = this.endContainer = p; this.startOffset = i; this.endOffset = i + 1;
    };
    Range.prototype.selectNodeContents = function (n) {
        if (n.nodeType == 10) lanzarR('InvalidNodeTypeError', 'The node provided is a doctype.');
        this.startContainer = this.endContainer = n; this.startOffset = 0; this.endOffset = largo(n);
    };
    Range.prototype.collapse = function (alInicio) {
        if (alInicio) { this.endContainer = this.startContainer; this.endOffset = this.startOffset; }
        else { this.startContainer = this.endContainer; this.startOffset = this.endOffset; }
    };
    Range.prototype.cloneRange = function () {
        var r = new Range();
        r.startContainer = this.startContainer; r.startOffset = this.startOffset;
        r.endContainer = this.endContainer; r.endOffset = this.endOffset;
        return r;
    };
    Range.prototype.detach = function () {};
    function contenido(r, n) {
        return raizDe(n) === raizDe(r.startContainer) && posicion(n, 0, r.startContainer, r.startOffset) > 0 &&
            posicion(n, largo(n), r.endContainer, r.endOffset) < 0;
    }
    // (cambiar el texto de un nodo de datos moviendo los puntos de las vivas que caen en lo cambiado)
    function cambiarDatos(n, o, cuenta, t) {
        var d = n.data;
        if (o + cuenta > d.length) cuenta = d.length - o;
        vivasQuietas++;
        try { n.data = d.substring(0, o) + t + d.substring(o + cuenta); } finally { vivasQuietas--; }
        vivos(function (r) {
            if (r.startContainer === n && r.startOffset > o) r.startOffset = r.startOffset <= o + cuenta ? o : r.startOffset + t.length - cuenta;
            if (r.endContainer === n && r.endOffset > o) r.endOffset = r.endOffset <= o + cuenta ? o : r.endOffset + t.length - cuenta;
        });
    }
    function partirTexto(n, o) {
        var l = n.data.length;
        if (o > l) lanzarR('IndexSizeError', 'The offset ' + o + ' is larger than the Text node\'s length.');
        var nuevo = (n.ownerDocument || document).createTextNode(n.data.substring(o)), p = n.parentNode;
        if (n.nodeType == 4) {
            Object.defineProperty(nuevo, 'nodeType', {value: 4, configurable: true});
            Object.defineProperty(nuevo, 'nodeName', {value: '#cdata-section', configurable: true});
        }
        if (p) {
            var i = indice(n);
            p.insertBefore(nuevo, n.nextSibling);
            vivos(function (r) {
                if (r.startContainer === n && r.startOffset > o) { r.startContainer = nuevo; r.startOffset -= o; }
                if (r.endContainer === n && r.endOffset > o) { r.endContainer = nuevo; r.endOffset -= o; }
                if (r.startContainer === p && r.startOffset == i + 1) r.startOffset++;
                if (r.endContainer === p && r.endOffset == i + 1) r.endOffset++;
            });
        }
        cambiarDatos(n, o, l - o, '');
        return nuevo;
    }
    function trozoRango(r, modo) {   // modo: 'sacar', 'clonar' o 'borrar'
        var doc = r.startContainer.ownerDocument || r.startContainer, f = doc.createDocumentFragment();
        if (r.collapsed) return f;
        var sc = r.startContainer, so = r.startOffset, ec = r.endContainer, eo = r.endOffset;
        if (sc === ec && esDatos(sc)) {
            if (modo != 'borrar') { var c0 = sc.cloneNode(false); c0.data = sc.data.substring(so, eo); f.appendChild(c0); }
            if (modo != 'clonar') cambiarDatos(sc, so, eo - so, '');
            return f;
        }
        var comun = r.commonAncestorContainer, primero = null, ultimo = null;
        if (!dentroDe(sc, ec)) for (var h = comun.firstChild; h; h = h.nextSibling) if (dentroDe(h, sc)) { primero = h; break; }
        if (!dentroDe(ec, sc)) for (h = comun.firstChild; h; h = h.nextSibling) if (dentroDe(h, ec)) { ultimo = h; break; }
        var dentro = [];
        for (h = comun.firstChild; h; h = h.nextSibling) if (contenido(r, h)) dentro.push(h);
        if (modo != 'clonar' && dentro.some(function (x) { return x.nodeType == 10; })) lanzarR('HierarchyRequestError', 'A doctype is contained.');
        var nn, no;
        if (dentroDe(sc, ec)) { nn = sc; no = so; }
        else {
            var ref = sc;
            while (!dentroDe(ref.parentNode, ec)) ref = ref.parentNode;
            nn = ref.parentNode; no = indice(ref) + 1;
        }
        var sub;
        if (primero && esDatos(primero)) {
            if (modo != 'borrar') { var c1 = sc.cloneNode(false); c1.data = sc.data.substring(so); f.appendChild(c1); }
            if (modo != 'clonar') cambiarDatos(sc, so, sc.data.length - so, '');
        } else if (primero) {
            sub = new Range(); sub.startContainer = sc; sub.startOffset = so; sub.endContainer = primero; sub.endOffset = largo(primero);
            if (modo == 'borrar') trozoRango(sub, 'borrar');
            else { var c2 = primero.cloneNode(false); f.appendChild(c2); c2.appendChild(trozoRango(sub, modo)); }
        }
        dentro.forEach(function (x) {
            if (modo == 'clonar') f.appendChild(x.cloneNode(true));
            else if (modo == 'sacar') f.appendChild(x);
            else x.parentNode.removeChild(x);
        });
        if (ultimo && esDatos(ultimo)) {
            if (modo != 'borrar') { var c3 = ec.cloneNode(false); c3.data = ec.data.substring(0, eo); f.appendChild(c3); }
            if (modo != 'clonar') cambiarDatos(ec, 0, eo, '');
        } else if (ultimo) {
            sub = new Range(); sub.startContainer = ultimo; sub.startOffset = 0; sub.endContainer = ec; sub.endOffset = eo;
            if (modo == 'borrar') trozoRango(sub, 'borrar');
            else { var c4 = ultimo.cloneNode(false); f.appendChild(c4); c4.appendChild(trozoRango(sub, modo)); }
        }
        if (modo != 'clonar') { r.startContainer = r.endContainer = nn; r.startOffset = r.endOffset = no; }
        return f;
    }
    Range.prototype.deleteContents = function () { trozoRango(this, 'borrar'); };
    Range.prototype.extractContents = function () { return trozoRango(this, 'sacar'); };
    Range.prototype.cloneContents = function () { return trozoRango(this, 'clonar'); };
    // (lo que comprueba insertBefore antes de tocar nada, "ensure pre-insertion validity": insertNode lo mira antes de
    // partir el texto o quitar el nodo de su sitio; WPT dom/ranges Range-insertNode)
    function validoMeter(n, p, c) {
        function hre() { lanzarR('HierarchyRequestError', 'The node cannot be inserted here.'); }
        var tp = p.nodeType, tn = n.nodeType;
        if (tp != 9 && tp != 11 && tp != 1) hre();
        for (var a = p; a; a = a.parentNode || (a.nodeType == 11 && a.host) || null) if (a === n) hre();
        if (c && c.parentNode !== p) lanzarR('NotFoundError', 'The node before which the new node is to be inserted is not a child of this node.');
        if ([11, 10, 1, 3, 4, 7, 8].indexOf(tn) < 0) hre();
        if (((tn == 3 || tn == 4) && tp == 9) || (tn == 10 && tp != 9)) hre();
        if (tp != 9) return;
        var hijos = Array.prototype.slice.call(p.childNodes), i = c ? hijos.indexOf(c) : hijos.length;
        function tipo(l, t) { return l.some(function (x) { return x.nodeType == t; }); }
        var tras = c ? tipo(hijos.slice(i), 10) : false;
        if (tn == 11) {
            var hn = Array.prototype.slice.call(n.childNodes), els = hn.filter(function (x) { return x.nodeType == 1; }).length;
            if (els > 1 || tipo(hn, 3) || tipo(hn, 4)) hre();
            if (els == 1 && (tipo(hijos, 1) || tras)) hre();
        } else if (tn == 1) {
            if (tipo(hijos, 1) || tras) hre();
        } else if (tn == 10) {
            if (tipo(hijos, 10) || (c ? tipo(hijos.slice(0, i), 1) : tipo(hijos, 1))) hre();
        }
    }
    Range.prototype.insertNode = function (n) {
        var sc = this.startContainer, so = this.startOffset;
        var texto = sc.nodeType == 3 || sc.nodeType == 4;
        if (sc.nodeType == 7 || sc.nodeType == 8 || (texto && !sc.parentNode) || sc === n)
            lanzarR('HierarchyRequestError', 'The node cannot be inserted here.');
        var ref = texto ? sc : sc.childNodes[so] || null;
        var p = ref ? ref.parentNode : sc;
        validoMeter(n, p, ref);
        if (texto) ref = partirTexto(sc, so);
        if (n === ref) ref = ref.nextSibling;
        if (n.parentNode) n.parentNode.removeChild(n);
        var no = (ref ? indice(ref) : largo(p)) + (n.nodeType == 11 ? n.childNodes.length : 1);
        var plegado = this.collapsed;
        p.insertBefore(n, ref);
        if (plegado) { this.endContainer = p; this.endOffset = no; }
    };
    Range.prototype.surroundContents = function (e) {
        var sc = this.startContainer, ec = this.endContainer, comun = this.commonAncestorContainer;
        for (var a = sc; a && a !== comun; a = a.parentNode) if (a.nodeType != 3 && a.nodeType != 4 && !dentroDe(a, ec)) lanzarR('InvalidStateError', 'The Range has partially selected a non-Text node.');
        for (a = ec; a && a !== comun; a = a.parentNode) if (a.nodeType != 3 && a.nodeType != 4 && !dentroDe(a, sc)) lanzarR('InvalidStateError', 'The Range has partially selected a non-Text node.');
        if (e.nodeType == 9 || e.nodeType == 10 || e.nodeType == 11) lanzarR('InvalidNodeTypeError', 'The node provided is of an invalid type.');
        var f = this.extractContents();
        while (e.firstChild) e.removeChild(e.firstChild);
        this.insertNode(e);
        e.appendChild(f);
        this.selectNode(e);
    };
    Range.prototype.createContextualFragment = function (h) {
        // (sin argumento, TypeError, como un argumento obligatorio de WebIDL; WPT domparsing createContextualFragment)
        if (!arguments.length) throw new TypeError("Failed to execute 'createContextualFragment' on 'Range': 1 argument required, but only 0 present.");
        var t = document.createElement('div'), f = document.createDocumentFragment();
        // (un DOMString normal: null es "null", no "" como en innerHTML; WPT domparsing createContextualFragment)
        t.innerHTML = String(h);
        while (t.firstChild) f.appendChild(t.firstChild);
        return f;
    };
    Range.prototype.getBoundingClientRect = function () { return {x: 0, y: 0, left: 0, top: 0, right: 0, bottom: 0, width: 0, height: 0}; };
    Range.prototype.getClientRects = function () { return []; };
    Range.prototype.toString = function () {
        var sc = this.startContainer, ec = this.endContainer, s = '';
        if (sc === ec && sc.nodeType == 3) return sc.data.substring(this.startOffset, this.endOffset);
        if (sc.nodeType == 3) s += sc.data.substring(this.startOffset);
        var raiz = this.commonAncestorContainer;
        for (var n = raiz.firstChild; n; ) {
            if (n.nodeType == 3 && contenido(this, n)) s += n.data;
            if (n.firstChild) { n = n.firstChild; continue; }
            while (n && n !== raiz && !n.nextSibling) n = n.parentNode;
            if (!n || n === raiz) break;
            n = n.nextSibling;
        }
        if (ec.nodeType == 3) s += ec.data.substring(0, this.endOffset);
        return s;
    };
    // (how es un unsigned short de WebIDL: NaN e Infinity 0, el resto módulo 65536; fuera de 0-3, NotSupportedError
    // antes de mirar si los dos están en el mismo árbol)
    Range.prototype.compareBoundaryPoints = function (como, otro) {
        como = +como;
        como = isFinite(como) ? Math.trunc(como) % 65536 : 0;
        if (como < 0) como += 65536;
        if (como > 3) lanzarR('NotSupportedError', 'The comparison method provided must be one of START_TO_START, START_TO_END, END_TO_END, or END_TO_START.');
        if (raizDe(this.startContainer) !== raizDe(otro.startContainer)) lanzarR('WrongDocumentError', 'The two Ranges are not in the same tree.');
        if (como == 0) return posicion(this.startContainer, this.startOffset, otro.startContainer, otro.startOffset);
        if (como == 1) return posicion(this.endContainer, this.endOffset, otro.startContainer, otro.startOffset);
        if (como == 2) return posicion(this.endContainer, this.endOffset, otro.endContainer, otro.endOffset);
        if (como == 3) return posicion(this.startContainer, this.startOffset, otro.endContainer, otro.endOffset);
        lanzarR('NotSupportedError', 'The comparison method provided must be one of START_TO_START, START_TO_END, END_TO_END, or END_TO_START.');
    };
    Range.prototype.comparePoint = function (n, o) {
        if (raizDe(n) !== raizDe(this.startContainer)) lanzarR('WrongDocumentError', 'The node provided and the Range are not in the same tree.');
        o = punto(n, o);
        if (posicion(n, o, this.startContainer, this.startOffset) < 0) return -1;
        if (posicion(n, o, this.endContainer, this.endOffset) > 0) return 1;
        return 0;
    };
    Range.prototype.isPointInRange = function (n, o) {
        if (raizDe(n) !== raizDe(this.startContainer)) return false;
        o = punto(n, o);
        return posicion(n, o, this.startContainer, this.startOffset) >= 0 && posicion(n, o, this.endContainer, this.endOffset) <= 0;
    };
    Range.prototype.intersectsNode = function (n) {
        // (sin argumento o con algo que no es un nodo, TypeError; WPT dom/ranges Range-intersectsNode-binding)
        if (!esNodo(n)) throw new TypeError("Failed to execute 'intersectsNode' on 'Range': parameter 1 is not of type 'Node'.");
        if (raizDe(n) !== raizDe(this.startContainer)) return false;
        var p = n.parentNode;
        if (!p) return true;
        var i = indice(n);
        return posicion(p, i, this.endContainer, this.endOffset) < 0 && posicion(p, i + 1, this.startContainer, this.startOffset) > 0;
    };
    Range.START_TO_START = 0; Range.START_TO_END = 1; Range.END_TO_END = 2; Range.END_TO_START = 3;
    ['START_TO_START', 'START_TO_END', 'END_TO_END', 'END_TO_START'].forEach(function (k) { Range.prototype[k] = Range[k]; });
    g.Range = Range;
    // StaticRange y AbstractRange (DOM): uno fijo, que no sigue al árbol ni comprueba los desplazamientos; WPT dom/ranges
    // StaticRange-constructor
    function AbstractRange() { throw new TypeError('Illegal constructor'); }
    Object.setPrototypeOf(Range.prototype, AbstractRange.prototype);
    function StaticRange(init) {
        if (!(this instanceof StaticRange)) throw new TypeError("Failed to construct 'StaticRange': Please use the 'new' operator.");
        if (init === null || typeof init != 'object') throw new TypeError("Failed to construct 'StaticRange': 1 argument required.");
        var yo = this;
        [['startContainer', 'startOffset'], ['endContainer', 'endOffset']].forEach(function (p) {
            var n = init[p[0]];
            if (n === undefined || init[p[1]] === undefined) throw new TypeError("Failed to construct 'StaticRange': required member " + (n === undefined ? p[0] : p[1]) + ' is undefined.');
            if (n === null || typeof n != 'object' || typeof n.nodeType != 'number') throw new TypeError("Failed to construct 'StaticRange': member " + p[0] + " is not of type 'Node'.");
            if (n.nodeType == 10 || n.nodeType == 2) lanzarR('InvalidNodeTypeError', 'The node provided is of an invalid type.');
            Object.defineProperty(yo, '_' + p[0], {value: n});
            Object.defineProperty(yo, '_' + p[1], {value: Number(init[p[1]]) >>> 0});
        });
    }
    StaticRange.prototype = Object.create(AbstractRange.prototype, {constructor: {value: StaticRange, writable: true, configurable: true}});
    ['startContainer', 'startOffset', 'endContainer', 'endOffset'].forEach(function (k) {
        Object.defineProperty(StaticRange.prototype, k, {configurable: true, enumerable: true, get: function () { return this['_' + k]; }});
    });
    Object.defineProperty(StaticRange.prototype, 'collapsed', {configurable: true, enumerable: true, get: function () {
        return this._startContainer === this._endContainer && this._startOffset == this._endOffset;
    }});
    StaticRange.prototype[Symbol.toStringTag] = 'StaticRange';
    g.AbstractRange = AbstractRange;
    g.StaticRange = StaticRange;
    // (el de otro documento empieza en ese documento; WPT dom/ranges Range-cloneRange)
    document.createRange = function () {
        var r = new Range();
        if (this && this !== document && this.nodeType == 9) r.startContainer = r.endContainer = this;
        return r;
    };
    // Text.splitText (con las vivas)
    N.splitText = function (o) {
        if (this.nodeType != 3 && this.nodeType != 4) throw new TypeError('splitText is not a function');
        return partirTexto(this, o >>> 0);
    };
    // (las vivas, al meter y al quitar nodos)
    function rangosQuitar(n) {
        var p = n.parentNode;
        if (!p) return;
        var i = indice(n);
        vivos(function (r) {
            if (dentroDe(n, r.startContainer)) { r.startContainer = p; r.startOffset = i; }
            if (dentroDe(n, r.endContainer)) { r.endContainer = p; r.endOffset = i; }
            if (r.startContainer === p && r.startOffset > i) r.startOffset--;
            if (r.endContainer === p && r.endOffset > i) r.endOffset--;
        });
    }
    function rangosMeter(p, n, ref) {
        var i = ref ? indice(ref) : p.childNodes.length, c = n.nodeType == 11 ? n.childNodes.length : 1;
        vivos(function (r) {
            if (r.startContainer === p && r.startOffset > i) r.startOffset += c;
            if (r.endContainer === p && r.endOffset > i) r.endOffset += c;
        });
    }
    (function () {
        var quitar = N.removeChild, meter = N.appendChild, antes = N.insertBefore, cambiar = N.replaceChild;
        function hay() { return rangos.length > 0; }
        // (con un argumento, call y no apply: QuickJS no crea arguments; tarea 76)
        N.removeChild = function (n) { if (rangos.length && n && n.parentNode === this) rangosQuitar(n); return quitar.call(this, n); };
        N.appendChild = function (n) {
            if (rangos.length && n && n.nodeType !== undefined) { if (n.parentNode) rangosQuitar(n); rangosMeter(this, n, null); }
            return meter.call(this, n);
        };
        N.insertBefore = function (n, ref) {
            if (hay() && n && n.nodeType !== undefined) {
                if (n.parentNode) rangosQuitar(n);
                rangosMeter(this, n, ref && ref.parentNode === this ? ref : null);
            }
            return antes.call(this, n, ref);
        };
        N.replaceChild = function (n, viejo) {
            if (hay() && n && viejo && viejo.parentNode === this) {
                if (n.parentNode) rangosQuitar(n);
                var sig = viejo.nextSibling;
                rangosQuitar(viejo);
                cambiar.apply(this, arguments);
                rangosMeter(this, n, sig);
                return viejo;
            }
            return cambiar.apply(this, arguments);
        };
    })();
    document.getSelection = g.getSelection = function () {
        return {rangeCount: 0, removeAllRanges: function () {}, addRange: function () {}, toString: function () { return ''; }};
    };
    // Los elementos que hay en un punto de la ventana: el de encima lo sabe lo pintado; los demás, por su caja
    // (vistos desde raiz, un documento o una sombra: lo de dentro de otra sombra es su anfitrión)
    function puntoVale(x, y, n, f) {
        if (n < 2) throw new TypeError("Failed to execute '" + f + "' on 'Document': 2 arguments required, but only " + n + " present.");
        if (!isFinite(+x) || !isFinite(+y)) throw new TypeError("Failed to execute '" + f + "' on 'Document': The provided double value is non-finite.");
        return !(+x < 0 || +y < 0 || +x >= g.innerWidth || +y >= g.innerHeight);
    }
    function elementoDe(e) {
        while (e && e.nodeType != 1) e = e.nodeType == 11 && e.host || e.parentNode;
        return e;
    }
    function enPunto(raiz, x, y, n) {
        if (!puntoVale(x, y, n, 'elementFromPoint')) return null;
        var e = elementoDe(__dashweb_en_punto(+x, +y));
        while (e && g.getComputedStyle(e).pointerEvents == 'none') e = elementoDe(e.parentNode);
        if (e) e = sinInertes(e);
        return e ? reapuntar(e, raiz) : enPuntoTodos(raiz, x, y, n)[0] || (raiz.nodeType == 9 ? raiz.documentElement : null);
    }
    function enPuntoTodos(raiz, x, y, n) {
        if (!puntoVale(x, y, n, 'elementsFromPoint')) return [];
        x = +x; y = +y;
        var l = [], todos = haySombras && document.body ? ce_todos(document.body) : document.querySelectorAll('body, body *'), e = elementoDe(__dashweb_en_punto(x, y));
        for (var i = todos.length - 1; i >= 0; i--) {
            var r = todos[i].getBoundingClientRect();
            if (r.width && r.height && x >= r.left && x < r.right && y >= r.top && y < r.bottom && __dashweb_calculado(todos[i], 'visibility') != 'hidden' && __dashweb_calculado(todos[i], 'pointer-events') != 'none') l.push(todos[i]);
        }
        i = l.indexOf(e);
        // (entre dos líneas de un texto en línea de dentro, él va delante)
        if (i > 0 && !(e.contains(l[0]) && __dashweb_calculado(l[0], 'display') == 'inline')) { l.splice(i, 1); l.unshift(e); }
        if (haySombras) l = l.map(function (h) { return reapuntar(h, raiz); }).filter(function (h, k, a) { return a.indexOf(h) == k; });
        l.push(document.documentElement);
        return l;
    }
    document.elementFromPoint = function elementFromPoint(x, y) { return enPunto(document, x, y, arguments.length); };
    document.elementsFromPoint = function elementsFromPoint(x, y) { return enPuntoTodos(document, x, y, arguments.length); };
    document.implementation = {
        hasFeature: function () { return true; },
        createHTMLDocument: function (t) {
            var d = docAparte(__dashweb_documento_nuevo(t === undefined ? '' : t)), ti;
            // (sin título, sin <title>; DOM)
            if (t === undefined && (ti = d.getElementsByTagName('title')[0])) ti.parentNode.removeChild(ti);
            return d;
        }
    };
    // (lo de un documento, del prototipo del documento; antes de tenerlo, se copiaba de document)
    function docAparte(d) {
        var P = Object.getPrototypeOf(document);
        if (P !== N) Object.setPrototypeOf(d, P);
        else Object.getOwnPropertyNames(document).forEach(function (k) {
            if (!(k in Object.getPrototypeOf(d)) || ['body', 'head', 'documentElement'].indexOf(k) >= 0) {
                try { Object.defineProperty(d, k, Object.getOwnPropertyDescriptor(document, k)); } catch (e) {}
            }
        });
        d.readyState = 'complete';
        // (su implementation, siempre la misma: la de la página, con lo que crea de este documento; WPT dom/nodes
        // DOMImplementation-createDocumentType)
        var im = {};
        ['hasFeature', 'createHTMLDocument', 'createDocument'].forEach(function (k) {
            im[k] = function () { return document.implementation[k].apply(document.implementation, arguments); };
        });
        im.createDocumentType = function () {
            var n = document.implementation.createDocumentType.apply(document.implementation, arguments);
            try { Object.defineProperty(n, '__doc', {value: d, writable: true, configurable: true}); } catch (e) {}
            return n;
        };
        Object.defineProperty(d, 'implementation', {value: im, configurable: true});
        // (un documento aparte: about:blank, sin location, UTF-8; WPT dom/nodes)
        [['URL', 'about:blank'], ['documentURI', 'about:blank'], ['location', null], ['defaultView', null], ['characterSet', 'UTF-8'],
         ['charset', 'UTF-8'], ['inputEncoding', 'UTF-8'], ['compatMode', 'CSS1Compat'], ['contentType', 'text/html']].forEach(function (q) {
            Object.defineProperty(d, q[0], {value: q[1], writable: true, configurable: true});
        });
        // open, write y close (Acid3 71): open vacía el documento, write junta el texto y close lo lee con el analizador
        // de HTML5 (con su doctype)
        // (lo escrito se ve en cuanto se escribe: se lee todo otra vez y se junta con lo que ya hay, sin rehacer los nodos;
        // con más de 64 KB, al cerrar. Mientras se está leyendo, un elemento propio no puede escribir ni abrir; HTML)
        function analizando(d) { if (d.__analiza) g.__dashweb_lanzar('InvalidStateError', 'Custom Element constructor should not use open(), write(), writeln() or close().'); }
        function fundir(a, b) {
            var x = a.firstChild, y = b.firstChild, z;
            for (; y; y = z) {
                z = y.nextSibling;
                if (x && x.nodeType == y.nodeType && x.nodeName == y.nodeName) {
                    if (x.nodeType == 1) fundir(x, y); else if (x.nodeType != 10 && x.data !== y.data) x.data = y.data;
                    x = x.nextSibling;
                } else if (x && x.nodeType != 1) { a.replaceChild(y, x); x = y.nextSibling; }
                else a.insertBefore(y, x || null);
            }
        }
        function leer(d) {
            ce_poner(d, '__analiza', true);
            try { fundir(d, __dashweb_documento_html(d.__escrito)); } finally { d.__analiza = false; }
            // (lo que la página escribe en un marco suyo se ve)
            var w = d.defaultView, fe = w && w !== g && w.frameElement;
            if (fe && fe.__marco === d && enPagina(fe)) marcoPintar(fe, d, String(document.baseURI || location.href));
        }
        pon(d, 'open', function () {
            analizando(this);
            while (this.firstChild) this.removeChild(this.firstChild);
            Object.defineProperty(this, '__escrito', {value: '', writable: true, configurable: true});
            return this;
        });
        pon(d, 'write', function () {
            analizando(this);
            if (typeof this.__escrito != 'string') this.open();
            this.__escrito += [].join.call(arguments, '');
            if (this.__escrito.length < 65536) leer(this);
        });
        pon(d, 'writeln', function () { this.write([].join.call(arguments, '') + '\n'); });
        pon(d, 'close', function () {
            analizando(this);
            if (typeof this.__escrito != 'string') return;
            if (this.__escrito.length >= 65536 || !this.firstChild) leer(this);
            this.__escrito = null;
        });
        return d;
    }

    // DOMParser (tarea 55: la cinta de amigatronics.com lee su RSS con parseFromString(texto, "application/xml") y,
    // sin DOMParser, daba "No se pudo cargar el feed"). text/html, con el analizador de HTML; lo demás (XML, RSS, Atom,
    // SVG), con uno de XML sencillo: <link> con su texto, CDATA, entidades, prefijos (atom:link) y, si está mal
    // formado, un <parsererror> como en Firefox y Chrome.
    function DOMParser() {}
    var XML_ENT = {amp: '&', lt: '<', gt: '>', quot: '"', apos: "'"};
    // (un & que no es una referencia, mal formado: los navegadores no lo leen; WPT xhr)
    function xmlTexto(t) {
        if (t.indexOf('&') < 0) return t;
        if (/&(?!#x[0-9a-fA-F]+;|#[0-9]+;|[A-Za-z_:][\w.:-]*;)/.test(t)) throw new Error('& suelto');
        return t.replace(/&(#x[0-9a-fA-F]+|#[0-9]+|[a-zA-Z]+);/g, function (m, e) {
            if (e[0] == '#') return String.fromCodePoint(e[1] == 'x' || e[1] == 'X' ? parseInt(e.slice(2), 16) : +e.slice(1));
            // (una entidad sin definir, como &times; de HTML, está mal formada: el documento de error; WPT domparsing
            // xml-character-entities)
            if (!XML_ENT.hasOwnProperty(e)) throw new Error('entidad sin definir: &' + e + ';');
            return XML_ENT[e];
        });
    }
    var XMLNS_URI = 'http://www.w3.org/2000/xmlns/', XML_URI = 'http://www.w3.org/XML/1998/namespace';
    var XML_AMBITO = Object.create(null);
    XML_AMBITO.xml = XML_URI;
    XML_AMBITO[''] = null;
    function xmlAnalizar(d, t) {
        var raiz = null, pila = [], ambitos = [], i = 0, n = t.length, f = d.createDocumentFragment();
        function dentro() { return pila.length ? pila[pila.length - 1] : f; }
        while (i < n) {
            var lt = t.indexOf('<', i);
            if (lt < 0) lt = n;
            if (lt > i) {
                var txt = t.slice(i, lt);
                if (pila.length) dentro().appendChild(d.createTextNode(xmlTexto(txt)));
                else if (/\S/.test(txt)) throw new Error('texto fuera del elemento ra\u00edz');
                i = lt;
                continue;
            }
            if (t.startsWith('<!--', i)) {
                var c = t.indexOf('-->', i + 4);
                if (c < 0) throw new Error('comentario sin cerrar');
                dentro().appendChild(d.createComment(t.slice(i + 4, c)));
                i = c + 3;
            } else if (t.startsWith('<![CDATA[', i)) {
                var cd = t.indexOf(']]>', i + 9);
                if (cd < 0 || !pila.length) throw new Error('CDATA mal puesto');
                // (un nodo CDATASection, nodeType 4 y #cdata-section, no un texto; WPT domparsing xml-CDATA)
                var cdn = d.createTextNode(t.slice(i + 9, cd));
                Object.defineProperty(cdn, 'nodeType', {value: 4, configurable: true});
                Object.defineProperty(cdn, 'nodeName', {value: '#cdata-section', configurable: true});
                dentro().appendChild(cdn);
                i = cd + 3;
            } else if (t.startsWith('<?', i) || t.startsWith('<!', i)) {
                // (otro <!...> que no sea el DOCTYPE de antes del elemento raíz, mal formado)
                if (t[i + 1] == '!' && (raiz || !/^<!DOCTYPE\s/i.test(t.slice(i, i + 10)))) throw new Error('<! mal puesto');
                var q = t.indexOf('>', i);
                if (q < 0) throw new Error('declaraci\u00f3n sin cerrar');
                i = q + 1;
            } else if (t[i + 1] == '/') {
                // (el nombre pegado a "</": "</ span>" está mal formado; WPT domparsing xml-parsererror)
                var cierra = t.indexOf('>', i), nombre = t.slice(i + 2, cierra).replace(/\s+$/, '');
                var abierto = pila.pop();
                ambitos.pop();
                if (cierra < 0 || !abierto || abierto.__xml != nombre) throw new Error('</' + nombre + '> no cierra lo abierto');
                i = cierra + 1;
            } else {
                var m = /^<([^\s\/>]+)((?:\s+[^\s=\/>]+\s*=\s*(?:"[^"]*"|'[^']*'))*)\s*(\/?)>/.exec(t.slice(i, i + 65536));
                if (!m) throw new Error('etiqueta mal formada');
                if (!pila.length && raiz) throw new Error('m\u00e1s de un elemento ra\u00edz');
                // (con sus espacios de nombres: los xmlns de este y de los de fuera; un prefijo sin declarar, como
                // antes, sin espacio de nombres, que los RSS de verdad a veces vienen así; DOM Parsing, WPT domparsing)
                // (lo de siempre, sin espacio de nombres ni prefijo, por el camino corto: un RSS son cientos de ellos)
                var re = /([^\s=]+)\s*=\s*("([^"]*)"|'([^']*)')/g, at, atrs = [];
                var amb = ambitos.length ? ambitos[ambitos.length - 1] : XML_AMBITO, propio = false;
                while ((at = re.exec(m[2]))) {
                    var nv = xmlTexto(at[3] !== undefined ? at[3] : at[4]), an = at[1], dpa = an.indexOf(':');
                    // (un nombre con prefijo, "p:local" con los dos; xmlns:xmlns no se declara; WPT domparsing xml-parsererror)
                    if (dpa >= 0 && (dpa == 0 || dpa == an.length - 1 || an.indexOf(':', dpa + 1) >= 0 || an == 'xmlns:xmlns'))
                        throw new Error('atributo mal formado: ' + an);
                    atrs.push(an, nv);
                    if (an == 'xmlns' || an.slice(0, 6) == 'xmlns:') {
                        if (!propio) { amb = Object.create(amb); propio = true; }
                        amb[an == 'xmlns' ? '' : an.slice(6)] = nv || null;
                    }
                }
                // (el nombre, con la regla Name de XML, más estricta que la de createElement desde 2025: "8:test" está mal
                // formado; WPT domparsing xml-parsererror)
                if (!/^[A-Za-z_\u00C0-\uFFFD][\w.\-\u00B7-\uFFFD]*(:[A-Za-z_\u00C0-\uFFFD][\w.\-\u00B7-\uFFFD]*)?$/.test(m[1]))
                    throw new Error('nombre mal formado: ' + m[1]);
                var dp = m[1].indexOf(':'), ens = dp > 0 ? amb[m[1].slice(0, dp)] : amb[''], el;
                if (!ens && dp < 0 && m[1] === m[1].toLowerCase()) el = d.createElement(m[1]);
                else {
                    try { el = ens || dp < 0 ? d.createElementNS(ens || null, m[1]) : d.createElement(m[1]); }
                    catch (e) { el = d.createElement(m[1]); }
                }
                Object.defineProperty(el, '__xml', {value: m[1], configurable: true});
                // (con __xml, namespaceURI daría null: el de XHTML, propio; WPT domparsing xml-scripting-support-disabled)
                if (ens == 'http://www.w3.org/1999/xhtml') Object.defineProperty(el, 'namespaceURI', {value: ens, configurable: true});
                for (var ai = 0; ai < atrs.length; ai += 2) {
                    var anm = atrs[ai], dos = anm.indexOf(':'), ans = null;
                    if (dos < 0 && anm != 'xmlns' && anm === anm.toLowerCase()) { el.setAttribute(anm, atrs[ai + 1]); continue; }
                    if (anm == 'xmlns' || anm.slice(0, 6) == 'xmlns:') ans = XMLNS_URI;
                    else if (dos > 0) ans = amb[anm.slice(0, dos)] || null;
                    try { if (ans || dos < 0) el.setAttributeNS(ans, anm, atrs[ai + 1]); else el.setAttribute(anm, atrs[ai + 1]); }
                    catch (e) { el.setAttribute(anm, atrs[ai + 1]); }
                }
                dentro().appendChild(el);
                if (!pila.length) raiz = el;
                if (!m[3]) { pila.push(el); ambitos.push(amb); }
                i += m[0].length;
            }
        }
        if (pila.length || !raiz) throw new Error(raiz ? '<' + pila[pila.length - 1].__xml + '> sin cerrar' : 'sin elemento ra\u00edz');
        return raiz;
    }
    // (un documento nuevo con su dirección; uno de HTML ya con su texto; DOMParser y responseXML)
    function docNuevo(dir) {
        var d = document.implementation.createHTMLDocument('');
        ['URL', 'documentURI'].forEach(function (k) { Object.defineProperty(d, k, {value: String(dir), writable: true, configurable: true}); });
        // (sin ventana: defaultView null y cookie vacía, que no se guarda; domain, el de su dirección; HTML)
        var dom = '';
        try { dom = new URL(String(dir)).hostname; } catch (e) {}
        Object.defineProperty(d, 'domain', {value: dom, writable: true, configurable: true});
        Object.defineProperty(d, 'defaultView', {value: null, writable: true, configurable: true});
        Object.defineProperty(d, 'cookie', {get: function () { return ''; }, set: function () {}, configurable: true});
        return d;
    }
    // baseURI de un nodo: la del documento de la ventana (su propiedad, más abajo) o, en otro documento (de DOMParser,
    // createHTMLDocument...), la de su primer <base href> resuelta contra su URL, o su URL; antes era la de la ventana
    // y DOMParser.parseFromString daba la del <base> de la página (WPT domparsing url-base, 0/45)
    function baseDe(d) {
        var u = String(d.URL || 'about:blank'), b = d.querySelector ? d.querySelector('base[href]') : null;
        if (b) { try { return new URL(b.getAttribute('href'), u).href; } catch (e) {} }
        return u;
    }
    Object.defineProperty(N, 'baseURI', {configurable: true, enumerable: true, get: function () {
        var d = this.nodeType == 9 ? this : this.ownerDocument;
        if (!d || d === document) return document.baseURI;
        return baseDe(d);
    }});
    // (con el analizador de HTML5 del documento entero, como close(): <head> y <body> aunque no vengan; con el innerHTML
    // del <html>, "<div>..." quedaba sin <body> y d.body era null; WPT domparsing xml-scripting-support-disabled)
    function docHtml(d, texto) {
        var n = __dashweb_documento_html(texto);
        while (d.firstChild) d.removeChild(d.firstChild);
        while (n.firstChild) d.appendChild(n.firstChild);
        return d;
    }
    // (el documento lleva el atributo "xml": tagName de lo de dentro tal cual, no en mayúsculas, src_c/tachyon.c;
    // ponerlo en el getter de JavaScript de todos los elementos, o en cada uno, costaba un 80 % en tagName o un 15 %
    // al leer XML)
    function docXml(d, raiz, tipo) {
        while (d.firstChild) d.removeChild(d.firstChild);
        d.appendChild(raiz);
        Object.defineProperty(d, 'documentElement', {value: raiz, configurable: true});
        Object.defineProperty(d, 'contentType', {value: tipo, configurable: true});
        // (uno de DOMParser es un Document, no un XMLDocument: eso solo lo da createDocument)
        Object.defineProperty(d, '__dp', {value: true, configurable: true});
        return d;
    }
    DOMParser.prototype.parseFromString = function (texto, tipo) {
        texto = String(texto);
        // (los cinco tipos del estándar; otro, TypeError, como los navegadores. Sin tipo, text/html, como hasta ahora)
        tipo = String(tipo || 'text/html').toLowerCase();
        if (!/^(text\/html|text\/xml|application\/xml|application\/xhtml\+xml|image\/svg\+xml)$/.test(tipo))
            throw new TypeError("Failed to execute 'parseFromString' on 'DOMParser': The provided value '" + tipo + "' is not a valid enum value of type SupportedType.");
        // (su dirección, la del documento de la ventana del DOMParser (la de un marco, si se creó con el suyo), no
        // about:blank; DOM Parsing, WPT domparsing)
        var d = docNuevo(this && this.__w && this.__w.document ? this.__w.document.URL : document.URL);
        if (tipo == 'text/html') {
            // (sin doctype, en modo de compatibilidad: compatMode; WPT DOMParser-parseFromString-html)
            if (!/^(?:\s|<!--[\s\S]*?-->)*<!doctype\s+html/i.test(texto)) Object.defineProperty(d, 'compatMode', {value: 'BackCompat', writable: true, configurable: true});
            return inertes(docHtml(d, texto));
        }
        N.setAttribute.call(d, 'xml', '1');
        var raiz;
        try { raiz = xmlAnalizar(d, texto); }
        catch (e) {
            // (el documento de error: <parsererror> del espacio de nombres de Mozilla, como los navegadores; WPT domparsing)
            raiz = d.createElementNS('http://www.mozilla.org/newlayout/xml/parsererror.xml', 'parsererror');
            raiz.textContent = 'XML Parsing Error: ' + e.message;
        }
        return inertes(docXml(d, raiz, tipo));
    };
    // (sus <script>, ya empezados: DOMParser analiza sin ejecutar y, pasados a la página, no corren; HTML, "XML
    // scripting support disabled"; WPT domparsing xml-scripting-support-disabled)
    function inertes(d) {
        var l = d.getElementsByTagName('script');
        for (var i = 0; i < l.length; i++) {
            if (!l[i].__dashweb_hecho) { Object.defineProperty(l[i], '__dashweb_hecho', {value: true}); scriptsInertes++; }
        }
        return d;
    }
    g.DOMParser = DOMParser;

    // <iframe>, <object> y <frame>: su documento (contentDocument, contentWindow, getSVGDocument; tarea 41c, Acid3).
    // Uno aparte, de createHTMLDocument, que se llena con lo que hay en src (data en <object>) al entrar en el
    // documento o cambiar la dirección: HTML, XML y SVG con los analizadores de arriba, texto en un <pre>; al acabar,
    // load en el elemento. Su getComputedStyle calcula con sus propios <style> (lib/jsdom.dash, "aparte"). No se pinta.
    var MARCOS = {iframe: true, object: true, frame: true};
    // (con srcdoc, su HTML manda sobre src: "about:srcdoc" y el texto, para ver si cambió; tarea 76b)
    var SRCDOC = 'about:srcdoc\n';
    function marcoDir(el) {
        if (el.localName == 'iframe' && el.hasAttribute('srcdoc')) return SRCDOC + el.getAttribute('srcdoc');
        var v = el.getAttribute(el.localName == 'object' ? 'data' : 'src');
        return v ? String(v).trim() : '';
    }
    // (location del marco: href con lo que se le pone, que se analiza contra la base de quien lo pone, la de la página;
    // no contra la suya, que al empezar es el src tal cual, quizá relativo; en w, accesor como en la página)
    function marcoLugar(dir, el) {
        var l = {}, h = dir;
        function ir(v) {
            var u = dirValida(v), antes = h;
            h = u;
            // (con el marco en la página, va allí; a otro punto de la misma, no se carga nada)
            if (el && el.isConnected && /^(https?|about|file):/i.test(u) && !(u.indexOf('#') >= 0 && u.split('#')[0] == antes.split('#')[0])) marcoIr(el, u);
        }
        Object.defineProperty(l, '__pon', {value: function (v) { h = v; }});
        Object.defineProperty(l, 'href', {get: function () { return h; }, set: ir, enumerable: true, configurable: true});
        ['protocol', 'host', 'hostname', 'port', 'pathname', 'search', 'hash', 'origin'].forEach(function (k) {
            Object.defineProperty(l, k, {get: function () { try { return new URL(h, String(document.baseURI || location.href))[k]; } catch (e) { return ''; } }, enumerable: true, configurable: true});
        });
        l.assign = l.replace = ir;
        l.reload = function () { if (el && el.isConnected) marcoIr(el, h); };
        l.toString = function () { return h; };
        return l;
    }
    // (window['nombre'] y frames['nombre']: la ventana del marco con ese name, si nada más se llama así; HTML, "named
    // access on the Window object". Con un var o una asignación de la página, lo de ella)
    function marcoNombre(n) {
        if (!n || n in g) return;
        Object.defineProperty(g, n, {configurable: true, enumerable: false, get: function () {
            var l = document.querySelectorAll('iframe, frame');
            for (var i = 0; i < l.length; i++) if (l[i].getAttribute('name') === n) return l[i].contentWindow;
        }, set: function (v) { Object.defineProperty(g, n, {value: v, writable: true, configurable: true, enumerable: true}); }});
    }
    // (el origen de la ventana de un marco: el de su dirección; sin ella o con about:, el de la página)
    function marcoOrigen(w) {
        var h = String(w.location.href);
        if (!h || /^about:/.test(h)) return String(location.origin);
        try { return new URL(h, String(document.baseURI || location.href)).origin; } catch (e) { return 'null'; }
    }
    // (parent y top de un marco que ejecuta sus scripts: la ventana de la página, pero lo que le manda con postMessage
    // dice de qué marco viene, en source y origin; sus métodos se llaman sobre la de verdad)
    function marcoPadre(w) {
        var hechos = {};
        return new Proxy(g, {
            get: function (t, k) {
                if (k === 'postMessage') return hechos.postMessage || (hechos.postMessage = function (m, destino, transferir) {
                    mensajeA(g, m, destino, transferir, w, marcoOrigen(w), String(location.origin));
                });
                if (k === 'window' || k === 'self' || k === 'parent' || k === 'top') return w.parent;
                if (k === 'addEventListener' || k === 'removeEventListener' || k === 'dispatchEvent') return hechos[k] || (hechos[k] = g[k].bind(g));
                return g[k];
            },
            set: function (t, k, v) { g[k] = v; return true; }
        });
    }
    function marcoNuevo(el, dir, html) {
        var d = html === undefined ? document.implementation.createHTMLDocument('') : docAparte(__dashweb_documento_html(html));
        // (la ventana del marco hereda de la de la página lo que no es suyo: DOMException, Node, los constructores...;
        // WPT usa doc.defaultView.DOMException)
        var w = Object.create(g);
        var propio = {document: d, parent: g, top: g, frameElement: el, closed: false, name: el.getAttribute('name') || '',
            location: marcoLugar(dir || 'about:blank', el),
            getComputedStyle: function (e, p) { marcoVista(el, w.document); return g.getComputedStyle(e, p); },
            customElements: ce_deMarco(d),
            postMessage: function (m, destino, transferir) {
                if (arguments.length < 1) throw new TypeError("Failed to execute 'postMessage' on 'Window': 1 argument required, but only 0 present.");
                mensajeA(w, m, destino, transferir, w.parent, String(location.origin), marcoOrigen(w));
            },
            // (su DOMParser: los documentos que hace llevan la dirección del marco; WPT domparsing url)
            DOMParser: (function () {
                function DOMParser() { Object.defineProperty(this, '__w', {value: w}); }
                DOMParser.prototype = g.DOMParser.prototype;
                return DOMParser;
            })(),
            // (sus oyentes, propios: los de la página no se heredan; reciben los storage que mandan los demás)
            addEventListener: function (t, f, o) { escuchar(w, t, f, o); },
            removeEventListener: function (t, f, o) { olvidar(w, t, f, o); },
            // (con el marco fuera del documento, su documento ya no está activo y sus oyentes no se llaman; DOM, WPT
            // dom/events event-listener-not-fully-active-target)
            dispatchEvent: function (ev) {
                if (!enPagina(el)) { if (!(ev instanceof g.Event)) throw new TypeError("Failed to execute 'dispatchEvent': parameter 1 is not of type 'Event'."); return !ev.defaultPrevented; }
                return N.dispatchEvent.call(w, ev);
            }};
        Object.defineProperty(w, '__ev', {value: {}, writable: true});
        Object.defineProperty(w, '__on', {value: {}, configurable: true});
        Object.keys(propio).forEach(function (k) {
            Object.defineProperty(w, k, {value: propio[k], writable: true, configurable: true, enumerable: true});
        });
        var lugarW = w.location;
        Object.defineProperty(w, 'location', {get: function () { return lugarW; }, set: function (v) { lugarW.href = v; },
            enumerable: true, configurable: true});
        Object.defineProperty(w, 'window', {value: w, writable: true, configurable: true});
        almacenesDeMarco(w);
        Object.defineProperty(w, 'self', {value: w, writable: true, configurable: true});
        Object.defineProperty(d, 'defaultView', {value: w, writable: true, configurable: true});
        Object.defineProperty(d, 'URL', {value: w.location.href, configurable: true});
        Object.defineProperty(d, 'documentURI', {value: w.location.href, configurable: true});
        Object.defineProperty(d, 'location', {value: w.location, writable: true, configurable: true});
        Object.defineProperty(el, '__marco', {value: d, writable: true, configurable: true});
        marcoNombre(propio.name);
        return d;
    }
    // (la ventana del documento de un marco es la caja del marco: su ancho y alto van al atributo "vista" del documento,
    // que lib/jsdom.dash usa para @media, vw y vh; Acid3 46 cambia el tamaño del iframe y mira las media queries)
    function marcoVista(el, d) {
        var cs = g.getComputedStyle(el), w = parseFloat(cs.width), h = parseFloat(cs.height);
        if (isNaN(w)) w = 300;
        if (isNaN(h)) h = 150;
        var v = Math.round(w) + ' ' + Math.round(h);
        if (d.__vista !== v) {
            Object.defineProperty(d, '__vista', {value: v, writable: true, configurable: true});
            N.setAttribute.call(d, 'vista', v);
        }
    }
    // (un XHTML bien formado ejecuta sus <script> del espacio de nombres de XHTML, con window, document, parent y self
    // de su marco; uno mal formado, o con otro espacio de nombres, no; Acid3 80. Los de un marco HTML no se ejecutan)
    function marcoScriptsXhtml(d, raiz) {
        var XHTML = 'http://www.w3.org/1999/xhtml';
        if (raiz.localName == 'parsererror') return;
        function ns(e) {
            for (; e && e.nodeType == 1; e = e.parentNode) {
                var v = e.getAttribute('xmlns');
                if (v !== null) return v;
            }
            return null;
        }
        var w = d.defaultView;
        // (un iframe con sandbox sin allow-scripts no ejecuta nada; los de un marco HTML ya no se ejecutan nunca)
        var fe = w.frameElement;
        if (fe && fe.localName == 'iframe' && fe.hasAttribute('sandbox') && !fe.sandbox.contains('allow-scripts')) return;
        Array.prototype.forEach.call(raiz.getElementsByTagName('script'), function (s) {
            if (ns(s) !== XHTML) return;
            var t = (s.getAttribute('type') || '').toLowerCase();
            if (t && t != 'text/javascript' && t != 'application/javascript') return;
            try { new Function('window', 'document', 'parent', 'self', 'top', s.textContent).call(w, w, d, g, w, g); }
            catch (e) { console.log('JS (script de un marco): ' + e); }
        });
    }
    // (un marco HTML del mismo origen ejecuta sus <script>, en orden, los de src con una petición síncrona; luego el
    // onload de su <body>. Sus globales son de su ventana: el código va en un with sobre un Proxy que contesta a todo
    // nombre, así var y lo que se asigna sin declarar van a w, y lo demás se lee de w, que hereda de la página; las
    // function de arriba se copian a w al empezar. Los let y const de arriba quedan en su script. WPT dom/ranges:
    // Range-test-iframe.html con common.js. Uno de otro origen, no: anuncios y vídeos de fuera, y tendrían la página)
    function marcoScriptsHtml(d, url) {
        var w = d.defaultView, fe = w.frameElement;
        try { if (new URL(url).origin !== location.origin) return; } catch (e) { return; }
        marcoPintar(fe, d, url);
        // (los marcos de dentro de su página)
        Array.prototype.forEach.call(d.querySelectorAll('iframe, object, frame'), marcoCargar1);
        // (con sandbox sin allow-scripts se ve, pero no ejecuta nada)
        if (fe && fe.localName == 'iframe' && fe.hasAttribute('sandbox') && !fe.sandbox.contains('allow-scripts')) return;
        w.parent = w.top = marcoPadre(w);
        // (dentro de otro marco, su padre es la ventana de ese)
        if (fe && fe.ownerDocument !== document && fe.ownerDocument.defaultView) w.parent = fe.ownerDocument.defaultView;
        var caja = new Proxy(w, {
            has: function (t, k) { return k !== '__w' && typeof k == 'string'; },
            get: function (t, k) { return k === Symbol.unscopables ? undefined : w[k]; },
            set: function (t, k, v) { w[k] = v; return true; }
        });
        function correr(codigo, donde) {
            var nombres = [], re = /^(?:async[ \t]+)?function[ \t]*\*?[ \t]*([A-Za-z_$][\w$]*)/gm, m;
            while ((m = re.exec(codigo))) nombres.push(m[1]);
            var copia = nombres.map(function (n) { return '__w.' + n + '=' + n + ';'; }).join('');
            try { new Function('__w', 'with (__w) {' + copia + codigo + '\n}').call(w, caja); }
            catch (e) { console.log('JS (script de un marco, ' + donde + '): ' + e); }
        }
        Array.prototype.forEach.call(d.getElementsByTagName('script'), function (s) {
            var t = (s.getAttribute('type') || '').toLowerCase();
            if (t && t != 'text/javascript' && t != 'application/javascript') return;
            var src = s.getAttribute('src');
            if (src === null) { correr(s.textContent, url); return; }
            var u;
            try { u = new URL(src, url).href; } catch (e) { return; }
            var x = new g.XMLHttpRequest();
            try { x.open('GET', u, false); x.send(); } catch (e) { return; }
            if (x.status >= 200 && x.status < 300) correr(x.responseText, u);
        });
        var b = d.body, h = b && b.getAttribute('onload');
        if (h) correr(h, url + ' (onload)');
    }
    // Que se vea: su documento d, con sus direcciones desde url
    function marcoPintar(el, d, url) {
        if (!el || !/^i?frame$/.test(el.localName) || !d.defaultView) return;
        marcosPintados = true;
        __dashweb_marco(el, d, String(url));
        marcoVentana(d.defaultView, el);
    }
    // Un <frame> de otro origen no se trae (la página podría leerlo): en su sitio, su enlace, para abrirlo entero
    function marcoAjeno(el, url) {
        if (el.localName != 'frame') return;
        var d = marcoNuevo(el, url, '<!DOCTYPE html><body></body>'), a = d.createElement('a');
        a.href = url; a.target = '_top'; a.textContent = url;
        d.body.appendChild(a);
        marcoPintar(el, d, url);
    }
    function marcoCargar1(el) { if (el.__marco_dir !== marcoDir(el)) marcoCargar(el); }
    // Desplazarse dentro de un marco que se pinta: scrollTo, scrollBy y scrollY de su ventana
    function marcoVentana(w, fe) {
        function ir(y) { if (isFinite(y)) __dashweb_marco_desde(fe, Math.max(0, Math.round(y))); }
        function poner(k, v) { Object.defineProperty(w, k, {value: v, writable: true, configurable: true}); }
        poner('scrollTo', function (a, b) { ir(a && typeof a == 'object' ? (a.top === undefined ? NaN : +a.top) : +b); });
        poner('scroll', w.scrollTo);
        poner('scrollBy', function (a, b) { ir(__dashweb_marco_desde(fe) + (a && typeof a == 'object' ? +a.top || 0 : +b || 0)); });
        ['scrollY', 'pageYOffset'].forEach(function (k) {
            Object.defineProperty(w, k, {get: function () { return __dashweb_marco_desde(fe); }, configurable: true});
        });
    }
    // Al sitio de su página que dice la dirección (#nombre)
    function marcoAncla(el, url) {
        var d = el.__marco, h = String(url).split('#')[1], n = null;
        if (!d || h === undefined) return;
        try { h = decodeURIComponent(h); } catch (e) {}
        if (h) {
            n = d.getElementById(h);
            if (!n) Array.prototype.some.call(d.getElementsByTagName('a'), function (a) { return a.getAttribute('name') === h && (n = a); });
            if (!n) return;
        }
        __dashweb_marco_desde(el, n ? Math.max(0, Math.round(n.getBoundingClientRect().top + __dashweb_marco_desde(el))) : 0);
    }
    function marcoLlenar(d, tipo, texto) {
        if (/[\/+]xml$/.test(tipo)) {
            var raiz;
            try { raiz = xmlAnalizar(d, texto); }
            catch (e) { raiz = d.createElement('parsererror'); raiz.textContent = 'XML Parsing Error: ' + e.message; }
            while (d.firstChild) d.removeChild(d.firstChild);
            d.appendChild(raiz);
            Object.defineProperty(d, 'documentElement', {value: raiz, configurable: true});
            Object.defineProperty(d, 'contentType', {value: tipo, configurable: true});
            marcoScriptsXhtml(d, raiz);
        } else if (/^text\//.test(tipo)) {
            var pre = d.createElement('pre');
            pre.textContent = String(texto).replace(/\r\n?/g, '\n');
            d.body.appendChild(pre);
        }
    }
    // El marco al que va un enlace o un formulario según su target: el suyo si está dentro de uno, el que se llama así, o
    // null si es la página
    function marcoDestino(el, tg) {
        var d = el.ownerDocument, w = d !== document && d.defaultView, propio = (w && w !== g && w.frameElement) || null, b;
        if (tg === null && (b = d.querySelector('base[target]'))) tg = b.getAttribute('target');
        tg = String(tg || '');
        var m = tg.toLowerCase();
        if (m === '' || m === '_self') return propio;
        if (m === '_parent') { w = propio && propio.ownerDocument.defaultView; return (w && w !== g && w.frameElement) || null; }
        if (m.charAt(0) == '_') return null;
        var docs = d === document ? [document] : [d, document];
        for (var i = 0; i < docs.length; i++) {
            var l = docs[i].querySelectorAll('iframe, frame');
            for (var k = 0; k < l.length; k++) if (l[k].getAttribute('name') === tg) return l[k];
        }
        return null;
    }
    // Lleva un marco a una dirección (envio: además metodo, cuerpo y tipo, los de un formulario). En una tarea, y solo la
    // última que se pida
    var MARCO_IDA = new WeakMap();
    function marcoIr(el, url, envio) {
        // (a otro sitio de la misma página: no se carga otra vez)
        var ahora = el.__marco && el.__marco.URL;
        if (!envio && ahora && String(url).indexOf('#') >= 0 && ahora.split('#')[0] === String(url).split('#')[0]) { marcoAncla(el, url); return 0; }
        // (uno de la página que aún no se había mirado: su load de about:blank ya habría pasado antes de este script)
        if (el.__marco_dir === undefined && !marcoDir(el) && !el.hasAttribute('onload')) {
            marcoNuevo(el, '');
            Object.defineProperty(el, '__marco_dir', {value: '', writable: true, configurable: true});
        } else marcoPuesto(el);
        clearTimeout(MARCO_IDA.get(el));
        var id = setTimeout(function () { MARCO_IDA.delete(el); if (el.isConnected) marcoCargar(el, mas({url: url, metodo: 'GET'}, envio || {})); }, 0);
        MARCO_IDA.set(el, id);
        return id;
    }
    function marcoCargar(el, envio) {
        var dir = marcoDir(el), d;
        if (envio) { Object.defineProperty(el, '__marco_dir', {value: dir, writable: true, configurable: true}); dir = envio.url; }
        if (dir.indexOf(SRCDOC) == 0) {
            d = marcoNuevo(el, 'about:srcdoc', dir.slice(SRCDOC.length));
            Object.defineProperty(el, '__marco_dir', {value: dir, writable: true, configurable: true});
            g.setTimeout(function () {
                if (el.__marco !== d) return;
                marcoScriptsHtml(d, String(document.baseURI || location.href));
                despachar(el, new Ev('load'));
            }, 0);
            return;
        }
        d = marcoNuevo(el, dir);
        if (!envio) Object.defineProperty(el, '__marco_dir', {value: dir, writable: true, configurable: true});
        if (!dir || /^about:blank($|[?#])/i.test(dir)) { despachar(el, new Ev('load')); return; }   // (al ponerlo, como en los navegadores; HTML, "process the iframe attributes")
        var url;
        try { url = new URL(dir, String(document.baseURI || location.href)).href; } catch (e) { return; }
        d.defaultView.location.__pon(url);
        if (el.localName == 'frame' && corsDe(url)) { marcoAjeno(el, url); despachar(el, new Ev('load')); return; }
        var x = new g.XMLHttpRequest();
        x._pagina = true;
        x.open(envio ? envio.metodo : 'GET', url);
        if (envio && envio.tipo) x.setRequestHeader('Content-Type', envio.tipo);
        x.onload = function () {
            if (el.__marco !== d) return;
            var tipo = (x.getResponseHeader('content-type') || '').split(';')[0].trim().toLowerCase();
            if (x.status >= 200 && x.status < 300) {
                // (HTML: un documento nuevo con el analizador de HTML5, como el de una página; el de antes se deja)
                if (tipo == 'text/html' || tipo == '') {
                    var w = d.defaultView;
                    // (tras una redirección, la dirección a la que llegó; WPT dom/nodes Document-URL)
                    if (x.responseURL) url = x.responseURL;
                    d = marcoNuevo(el, url, x.responseText);
                    // (la ventana nueva que hizo marcoNuevo no se usa: sigue la de antes, y los eventos storage no van a
                    // la que sobra)
                    var sobra = d.defaultView;
                    almacenVentanas = almacenVentanas.filter(function (r) { return r.deref() !== sobra; });
                    w.document = d;
                    Object.defineProperty(d, 'defaultView', {value: w, writable: true, configurable: true});
                    // (su characterSet: el charset del Content-Type o, si no, el de su <meta>; WPT dom/nodes)
                    var cs = /;\s*charset\s*=\s*"?([^";]+)/i.exec(x.getResponseHeader('content-type') || ''), mc;
                    if (!cs) {
                        mc = d.querySelector('meta[charset]');
                        if (mc) cs = [0, mc.getAttribute('charset')];
                        else if ((mc = d.querySelector('meta[http-equiv="content-type" i]')))
                            cs = /charset\s*=\s*["']?([^"';\s]+)/i.exec(mc.getAttribute('content') || '');
                    }
                    if (!cs && x._encUsado) cs = [0, x._encUsado];
                    var nc = cs && encDoc(cs[1]);
                    if (nc) ['characterSet', 'charset', 'inputEncoding'].forEach(function (k) {
                        Object.defineProperty(d, k, {value: nc, writable: true, configurable: true});
                    });
                    marcoScriptsHtml(d, url);
                    if (dir.indexOf('#') >= 0) setTimeout(function () { if (el.__marco === d) marcoAncla(el, dir); }, 0);
                } else {
                    marcoLlenar(d, tipo, x.responseText);
                    // (texto, imagen...: el charset de su Content-Type; WPT encoding/single-byte-decoder-iframe)
                    var cs2 = /;\s*charset\s*=\s*"?([^";]+)/i.exec(x.getResponseHeader('content-type') || ''),
                        nc2 = cs2 && encDoc(cs2[1]);
                    if (nc2) ['characterSet', 'charset', 'inputEncoding'].forEach(function (k) {
                        Object.defineProperty(d, k, {value: nc2, writable: true, configurable: true});
                    });
                }
            }
            despachar(el, new Ev('load'));
        };
        x.onerror = function () { if (el.__marco === d) { marcoAjeno(el, url); despachar(el, new Ev('load')); } };
        x.send(envio && envio.metodo != 'GET' ? aBytes(envio.cuerpo) : undefined);
    }
    function marcosDe(n) {
        if (!n || n.nodeType != 1) return [];
        if (MARCOS[n.localName] === true) return [n];
        // (sin elementos dentro, nada que buscar: cada appendChild de un <div> leía el selector; tarea 76a)
        if (!n.firstElementChild) return [];
        return Array.prototype.slice.call(n.querySelectorAll('iframe, object, frame'));
    }
    function marcoPuesto(el) {
        if (enPagina(el) && el.__marco_dir !== marcoDir(el)) marcoCargar(el);
    }
    function marcoDoc(el) {
        marcoPuesto(el);
        return el.__marco || marcoNuevo(el, '');
    }
    defEn('iframe', 'srcdoc', function () { return this.getAttribute('srcdoc') || ''; }, function (v) { this.setAttribute('srcdoc', v); });
    // (sandbox: las restricciones que pide ya las cumple el marco de Tachyon, que no se pinta, no envía formularios ni
    // abre ventanas; de lo que ejecuta, solo un XHTML y sin allow-scripts nada: marcoScriptsXhtml)
    defEn('iframe', 'sandbox', function () { return listaDe(this, 'sandbox', '__sandbox'); },
        function (v) { this.setAttribute('sandbox', String(v)); });
    defEn('iframe object frame', 'contentDocument', function () { return marcoDoc(this); });
    defEn('iframe object frame', 'contentWindow', function () { return marcoDoc(this).defaultView; });
    defEn('object', 'data', function () {
        var v = this.getAttribute('data');
        if (v === null) return '';
        try { return new URL(v, String(document.baseURI || location.href)).href; } catch (e) { return v; }
    }, function (v) { this.setAttribute('data', v); });
    ['iframe', 'object', 'embed', 'frame'].forEach(function (t) {
        Object.defineProperty(proto(t), 'getSVGDocument', {value: function () { return this.localName == 'embed' ? null : this.contentDocument; },
            writable: true, configurable: true});
    });
    (function () {
        ['appendChild', 'insertBefore', 'replaceChild'].forEach(function (k) {
            var orig = N[k];
            N[k] = function (nuevo, b) {
                // (un texto, o un elemento que no es un marco y no tiene elementos dentro: nada que mirar; tarea 76a)
                var t = nuevo && nuevo.nodeType;
                if (t != 1 && t != 11) return orig.call(this, nuevo, b);
                var marcos = [];
                if (t == 11) Array.prototype.forEach.call(nuevo.childNodes, function (n) { marcos = marcos.concat(marcosDe(n)); });
                else marcos = marcosDe(nuevo);
                var r = orig.call(this, nuevo, b);
                if (marcos.length && enPagina(this)) marcos.forEach(marcoPuesto);
                return r;
            };
        });
        var poner = N.setAttribute;
        N.setAttribute = function (nombre, v) {
            var r = poner.call(this, nombre, v);
            if (this.__tipopop && String(nombre).toLowerCase() == 'popover') cambiaPopover(this);
            // (en un <iframe> o un <frame>, poner src carga otra vez aunque sea la misma dirección; HTML)
            if (MARCOS[this.localName] === true && /^(src|data|srcdoc)$/i.test(String(nombre))) {
                if (enPagina(this) && this.localName != 'object' && /^src$/i.test(String(nombre))) marcoCargar(this);
                else marcoPuesto(this);
            }
            return r;
        };
    })();
    // (un nombre con prefijo, como atom:link, no es un selector: ":" sería una pseudoclase; se compara a mano)
    (function () {
        var porSelector = N.getElementsByTagName;
        N.getElementsByTagName = function (t) {
            t = String(t);
            if (!/[^\w\-*]/.test(t)) return porSelector.call(this, t);
            var b = t.toLowerCase();
            return __dashweb_coleccion(this, function (e) { return e.nodeName.toLowerCase() == b; });
        };
    })();
    // XMLSerializer: la serialización XML de DOM Parsing, con su mapa de prefijos (espacio de nombres -> prefijos), los
    // xmlns que hagan falta, los prefijos ns1, ns2... que se generan y <a/> sin hijos (en HTML, solo los vacíos de
    // HTML). Los xmlns y xmlns:p de un elemento sin apunte de espacio de nombres (los del HTML) cuentan como los de
    // XMLNS (WPT domparsing)
    var XHTML_URI = 'http://www.w3.org/1999/xhtml';
    var VACIOS_HTML = /^(area|base|basefont|bgsound|br|col|embed|frame|hr|img|input|keygen|link|menuitem|meta|param|source|track|wbr)$/;
    function xsAtrs(el) {
        var a = el.attributes, r = [];
        for (var i = 0; i < a.length; i++) {
            var x = a[i], o = {name: x.name, localName: x.localName, prefix: x.prefix, ns: x.namespaceURI, value: x.value};
            if (o.ns === null && o.prefix === null && (o.name == 'xmlns' || o.name.slice(0, 6) == 'xmlns:')) {
                o.ns = XMLNS_URI;
                if (o.name != 'xmlns') { o.prefix = 'xmlns'; o.localName = o.name.slice(6); }
            }
            r.push(o);
        }
        return r;
    }
    function xsValor(v) {
        return String(v).replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
            .replace(/\t/g, '&#x9;').replace(/\n/g, '&#xA;').replace(/\r/g, '&#xD;');
    }
    function xsTexto(v) { return String(v).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;'); }
    function xsCopia(m) { var c = new Map(); m.forEach(function (v, k) { c.set(k, v.slice()); }); return c; }
    function xsPreferido(m, ns, pref) {
        var l = m.get(ns), r = null;
        if (!l) return null;
        for (var i = 0; i < l.length; i++) { r = l[i]; if (r === pref) return r; }
        return r;
    }
    function xsAnadir(m, ns, p) { var l = m.get(ns); if (l) l.push(p); else m.set(ns, [p]); }
    function xsGenerar(m, ns, ix) { var p = 'ns' + ix.v++; xsAnadir(m, ns, p); return p; }
    function xsNodo(n, ns, m, ix) {
        switch (n.nodeType) {
        case 1: return xsElemento(n, ns, m, ix);
        case 9: case 11: {
            var r = '', c = n.nodeType == 11 && n.__plantilla ? n : n;
            for (var h = c.firstChild; h; h = h.nextSibling) r += xsNodo(h, ns, m, ix);
            return r;
        }
        case 3: return xsTexto(n.data);
        case 4: return '<![CDATA[' + n.data + ']]>';
        case 8: return '<!--' + n.data + '-->';
        case 7: return '<?' + n.target + ' ' + n.data + '?>';
        case 10: {
            var pu = n.publicId || '', si = n.systemId || '';
            return '<!DOCTYPE ' + n.name + (pu ? ' PUBLIC "' + pu + '"' : '') + (si && !pu ? ' SYSTEM' : '') + (si ? ' "' + si + '"' : '') + '>';
        }
        }
        return '';
    }
    function xsElemento(el, heredado, mapa, ix) {
        // (el mapa de prefijos se copia solo si este elemento lo cambia; copiarlo en cada uno costaba más que todo)
        var m = mapa, locales = Object.create(null), defecto = null, atrs = el.hasAttributes() ? xsAtrs(el) : [], ignorar = false;
        function mio() { if (m === mapa) m = xsCopia(mapa); return m; }
        atrs.forEach(function (a) {
            if (a.ns !== XMLNS_URI) return;
            if (a.prefix === null) { defecto = a.value; return; }
            var def = a.value === '' ? null : a.value;
            if (a.value === XML_URI) return;
            var l = m.get(def);
            if (l && l.indexOf(a.localName) >= 0) return;
            xsAnadir(mio(), def, a.localName);
            locales[a.localName] = def;
        });
        var ns = el.namespaceURI === undefined ? null : el.namespaceURI, local = el.localName, q, r = '<', dentroNs = heredado;
        if (heredado === ns) {
            if (defecto !== null) ignorar = true;
            q = ns === XML_URI ? 'xml:' + local : local;
            r += q;
        } else {
            var pref = el.prefix === undefined ? null : el.prefix, cand = xsPreferido(m, ns, pref);
            if (pref === 'xmlns') cand = pref;
            if (cand !== null) {
                q = cand + ':' + local;
                if (defecto !== null && defecto !== XML_URI) dentroNs = defecto === '' ? null : defecto;
                r += q;
            } else if (pref !== null) {
                if (pref in locales) pref = xsGenerar(mio(), ns, ix); else xsAnadir(mio(), ns, pref);
                q = pref + ':' + local;
                r += q + ' xmlns:' + pref + '="' + xsValor(ns === null ? '' : ns) + '"';
                if (defecto !== null) dentroNs = defecto === '' ? null : defecto;
            } else if (defecto === null || defecto !== ns) {
                ignorar = true;
                q = local;
                dentroNs = ns;
                r += q + ' xmlns="' + xsValor(ns === null ? '' : ns) + '"';
            } else {
                q = local;
                dentroNs = ns;
                r += q;
            }
        }
        atrs.forEach(function (a) {
            var cand = null;
            if (a.ns !== null) {
                cand = xsPreferido(m, a.ns, a.prefix);
                if (a.ns === XMLNS_URI) {
                    if (a.value === XML_URI || (a.prefix === null && ignorar) ||
                        (a.prefix !== null && (!(a.localName in locales) || locales[a.localName] !== (a.value === '' ? null : a.value)) &&
                         (m.get(a.value === '' ? null : a.value) || []).indexOf(a.localName) >= 0)) return;
                    if (a.prefix === 'xmlns') cand = 'xmlns';
                } else if (cand === null) {
                    // (siempre generado, aunque el suyo esté libre: p:name sale ns1:name, DOM-Parsing#29; WPT espera
                    // también xl:type tal cual con XLink, y las dos no caben a la vez)
                    cand = xsGenerar(mio(), a.ns, ix);
                    r += ' xmlns:' + cand + '="' + xsValor(a.ns) + '"';
                }
            }
            r += ' ' + (cand !== null ? cand + ':' : '') + a.localName + '="' + xsValor(a.value) + '"';
        });
        var hijos = el.localName == 'template' && ns === XHTML_URI ? el.content : el;
        if (!hijos.firstChild) {
            if (ns === XHTML_URI) { if (VACIOS_HTML.test(local)) return r + ' />'; }
            else return r + '/>';
        }
        r += '>';
        for (var h = hijos.firstChild; h; h = h.nextSibling) r += xsNodo(h, dentroNs, m, ix);
        return r + '</' + q + '>';
    }
    function XMLSerializer() {}
    XMLSerializer.prototype.serializeToString = function (n) {
        // (un Attr, la cadena vacía: en la serialización XML no tiene forma propia)
        if (n && typeof g.Attr == 'function' && n instanceof g.Attr) return '';
        if (!n || !esNodo(n)) throw new TypeError("Failed to execute 'serializeToString' on 'XMLSerializer': parameter 1 is not of type 'Node'.");
        var m = new Map();
        m.set(XML_URI, ['xml']);
        return xsNodo(n, null, m, {v: 1});
    };
    g.XMLSerializer = XMLSerializer;

    // === window ===
    g.self = g.top = g.parent = g.frames = g;
    g.frameElement = null;
    g.closed = false;
    g.name = '';
    // window[0], window[1]... y length: las ventanas de sus <iframe> y <frame>, en el orden del documento (WPT
    // domparsing, frames[0].DOMParser); en la de un marco, las de su documento
    (function () {
        function marcos(w) {
            var d = w && w.document;
            return d && d.querySelectorAll ? d.querySelectorAll('iframe, frame') : [];
        }
        Object.defineProperty(g, 'length', {configurable: true, enumerable: true, get: function () { return marcos(this).length; },
            set: function (v) { Object.defineProperty(this, 'length', {value: v, writable: true, configurable: true, enumerable: true}); }});
        for (var i = 0; i < 32; i++) (function (i) {
            Object.defineProperty(g, String(i), {configurable: true, enumerable: false, get: function () {
                var f = marcos(this)[i];
                return f ? f.contentWindow : undefined;
            }});
        })(i);
    })();
    ['innerWidth', 'outerWidth'].forEach(function (k) {
        Object.defineProperty(g, k, {get: function () { return vista().ancho; }, set: function () {}, configurable: true});
    });
    ['innerHeight', 'outerHeight'].forEach(function (k) {
        Object.defineProperty(g, k, {get: function () { return vista().alto; }, set: function () {}, configurable: true});
    });
    g.devicePixelRatio = 1;
    // la pantalla: la de verdad y, si no se sabe, al menos lo que mide la ventana (con 640 fijos, las páginas que la
    // miran daban la versión de móvil)
    var pantalla = g.__dashweb_pantalla || [0, 0, 0];
    g.screen = {orientation: {type: 'landscape-primary', angle: 0}};
    ['width', 'availWidth'].forEach(function (k) {
        Object.defineProperty(g.screen, k, {get: function () { return Math.max(pantalla[0], vista().ancho); }, enumerable: true, configurable: true});
    });
    ['height', 'availHeight'].forEach(function (k) {
        Object.defineProperty(g.screen, k, {get: function () { return Math.max(pantalla[1], vista().alto); }, enumerable: true, configurable: true});
    });
    g.screen.colorDepth = g.screen.pixelDepth = pantalla[2] > 8 ? 24 : 8;
    g.scrollX = g.pageXOffset = g.screenX = g.screenY = 0;
    ['scrollY', 'pageYOffset'].forEach(function (k) {
        Object.defineProperty(g, k, {get: function () { return vista().desde; }, set: function () {}, configurable: true});
    });
    g.scrollTo = g.scroll = function (x, y) { var t = arriba(x, y); if (t !== undefined) desplazarA(t); };
    g.scrollBy = function (x, y) { var t = arriba(x, y); if (t) desplazarA(vista().desde + t); };
    g.focus = g.blur = g.print = g.stop = function () {};
    g.alert = function (m) { console.log('alert: ' + m); };
    g.confirm = function (m) { console.log('confirm: ' + m); return false; };
    g.prompt = function (m) { console.log('prompt: ' + m); return null; };
    // (HTML: una dirección que no se analiza da SyntaxError en window.open, location y XHR.open; WPT url/failure)
    function dirValida(u, base) {
        try { return new URL(String(u), base === undefined ? String(document.baseURI || location.href) : base).href; }
        catch (e) { g.__dashweb_lanzar('SyntaxError', "Invalid URL '" + u + "'"); }
    }
    g.open = function (u) { if (u !== undefined && u !== '') dirValida(u); return null; };
    g.close = function () {};
    // window.postMessage (HTML): el mensaje clonado (structuredClone; si no se puede, DataCloneError ya), y en otra
    // vuelta un MessageEvent "message" en la ventana con su origen y source; con un targetOrigin que no es el de la
    // página ("*" vale todo; "/" o sin él, el propio), no se entrega. Antes no hacía nada: los polyfills de
    // setImmediate y las pruebas que se hablan por mensajes (WPT xhr/xmlhttprequest-timeout-*) se quedaban sin él
    // (transferir: los MessagePort que van con él llegan en ports, los mismos: la página y sus marcos comparten motor.
    // Lo que manda un marco lleva su ventana en source: marcoPadre; así se hablan una página y la casilla de reCAPTCHA)
    function mensajeA(w, m, destino, transferir, de, origenDe, origenA) {
        var op = destino && typeof destino == 'object' ? destino : null, o = op ? op.targetOrigin : destino;
        if (op) transferir = op.transfer;
        o = o === undefined ? '/' : String(o);
        if (o == '/') { if (origenDe != origenA) return; }
        else if (o != '*') {
            var u;
            try { u = new URL(o).origin; } catch (e) { g.__dashweb_lanzar('SyntaxError', "Failed to execute 'postMessage' on 'Window': Invalid target origin '" + o + "'."); }
            if (u != origenA) return;
        }
        var puertos = [];
        if (transferir) Array.prototype.forEach.call(transferir, function (x) { if (x instanceof MessagePort) puertos.push(x); });
        var d = g.structuredClone(m);
        mensaje(function () {
            var fe = w.frameElement;
            if (fe && !(enPagina(fe) && fe.__marco && fe.__marco.defaultView === w)) return;
            w.dispatchEvent(new g.MessageEvent('message', {data: d, origin: origenDe, source: de, ports: puertos}));
        });
    }
    g.postMessage = function (m, destino, transferir) {
        if (arguments.length < 1) throw new TypeError("Failed to execute 'postMessage' on 'Window': 1 argument required, but only 0 present.");
        var propio = String(location.origin);
        mensajeA(g, m, destino, transferir, g, propio, propio);
    };
    // MessageChannel (tarea 38: el código de YouTube lo usa para repartir el trabajo y paraba en "MessageChannel is
    // not defined"): cada puerto entrega al otro en un temporizador a 0, como hace un navegador en otra vuelta
    function MessagePort() { this.onmessage = null; this.onmessageerror = null; this._otro = null; this._oyentes = []; this._cerrado = false; }
    MessagePort.prototype.postMessage = function (d, transferir) {
        var o = this._otro, puertos = [];
        if (!o || this._cerrado) return;
        if (transferir && !Array.isArray(transferir)) transferir = transferir.transfer;
        if (transferir) transferir.forEach(function (x) { if (x instanceof MessagePort) puertos.push(x); });
        mensaje(function () {
            if (o._cerrado) return;
            var e = new Ev('message');
            e.data = d; e.ports = puertos; e.origin = ''; e.source = null;
            Object.defineProperty(e, 'target', {value: o, configurable: true});
            Object.defineProperty(e, 'currentTarget', {value: o, configurable: true});
            if (typeof o.onmessage == 'function') o.onmessage.call(o, e);
            o._oyentes.slice().forEach(function (f) { if (typeof f == 'function') f.call(o, e); else if (f && f.handleEvent) f.handleEvent(e); });
        });
    };
    MessagePort.prototype.addEventListener = function (t, f) { if (t == 'message' && this._oyentes.indexOf(f) < 0) this._oyentes.push(f); };
    MessagePort.prototype.removeEventListener = function (t, f) { var i = this._oyentes.indexOf(f); if (t == 'message' && i >= 0) this._oyentes.splice(i, 1); };
    MessagePort.prototype.start = function () {};
    MessagePort.prototype.close = function () { this._cerrado = true; };
    MessagePort.prototype.dispatchEvent = function () { return true; };
    function MessageChannel() { this.port1 = new MessagePort(); this.port2 = new MessagePort(); this.port1._otro = this.port2; this.port2._otro = this.port1; }
    g.MessageChannel = MessageChannel;
    g.MessagePort = MessagePort;
    var idioma = g.__dashweb_idioma || 'en-US', idiomas = [idioma];
    if (idioma.indexOf('-') > 0) idiomas.push(idioma.split('-')[0]);
    if (idiomas.indexOf('en') < 0) idiomas.push('en');
    // el nombre de la cabecera (lib/agente.dash): "Tachyon/0.13.15 (Linux; x86_64)"; platform, como la dan los navegadores
    var agente = g.__dashweb_agente || 'Tachyon (AmigaOS)', sistema = (/\((.*)\)/.exec(agente) || ['', 'AmigaOS'])[1];
    var plataforma = sistema.split(/[ ;]/)[0];
    if (plataforma == 'Windows') plataforma = 'Win32'; else if (plataforma == 'Linux') plataforma = sistema.replace(';', '');
    g.navigator = {
        userAgent: agente, appName: 'Netscape', appVersion: '5.0 (' + sistema + ')',
        appCodeName: 'Mozilla', product: 'Gecko', productSub: '20030107', vendor: '', vendorSub: '',
        platform: plataforma, language: idioma, languages: idiomas, cookieEnabled: true,
        onLine: true, doNotTrack: '1', hardwareConcurrency: 1, maxTouchPoints: 0, pdfViewerEnabled: false,
        webdriver: false, plugins: [], mimeTypes: [],
        javaEnabled: function () { return false; },
        sendBeacon: function (u) { new URL(String(u), String(document.baseURI || location.href)); return false; },
        userAgentData: undefined
    };
    g.clientInformation = g.navigator;
    // localStorage y sessionStorage como dice HTML (tarea 41d, WPT webstorage): objetos Storage con propiedades con
    // nombre (localStorage.x = 1 lo guarda como "1"; 'x' in, delete, Object.keys...), los métodos de Storage.prototype
    // por delante de una clave del mismo nombre al leer, y un cupo (QuotaExceededError). localStorage dura: lo de su
    // origen (http y https) se trae de lib/almacen.dash la primera vez que se usa, y lo que cambia un script se le
    // da al acabar (una vez, aunque ponga mil claves; solo los cambios, en JSON y ASCII); sessionStorage, solo la
    // página.
    var ALMACEN_CUPO = 1000000;   // (caracteres, claves y valores: 2 MB; un Amiga no tiene para los 5 MB de Chrome)
    var almacenes = new WeakMap();
    function Storage() { throw new TypeError('Illegal constructor'); }
    // (lo que da lib/almacen.dash: los cambios en orden, ["k","v"] pone, ["k"] quita, [] borra; si sobran muchos, se
    // le da todo junto en su lugar)
    function almacenListo(d) {
        if (d.origen !== undefined) return d;
        d.origen = null;
        var o = g.location && g.location.origin;
        if (typeof o != 'string' || !/^https?:\/\//.test(o)) return d;
        d.origen = o;
        var t = __dashweb_almacen(o), l;
        try { l = t ? JSON.parse('[' + t + ']') : []; } catch (e) { l = []; }
        for (var i = 0; i < l.length; i++) {
            var p = l[i];
            if (!Array.isArray(p)) continue;
            if (!p.length) { d.m.clear(); d.usado = 0; }
            else if (typeof p[0] != 'string') continue;
            else if (p.length == 1) { if (d.m.has(p[0])) { d.usado -= p[0].length + d.m.get(p[0]).length; d.m.delete(p[0]); } }
            else if (typeof p[1] == 'string') {
                if (d.m.has(p[0])) d.usado -= p[0].length + d.m.get(p[0]).length;
                d.m.set(p[0], p[1]);
                d.usado += p[0].length + p[1].length;
            }
        }
        if (l.length > d.m.size + 16) {
            var r = [];
            d.m.forEach(function (v, k) { r.push(JSON.stringify([k, v])); });
            __dashweb_almacen_poner(o, almacenAscii(r.join(',')), true);
        }
        return d;
    }
    function almacenAscii(t) {
        return t.replace(/[\u007f-\uffff]/g, function (c) { return '\\u' + ('000' + c.charCodeAt(0).toString(16)).slice(-4); });
    }
    // (de cada clave, lo último que le hizo el script: v, o null si la quitó; clear: lo de antes ya no hace falta y
    // lo de después va en su lugar. El texto, al acabar el script, una vez)
    function almacenCambio(d, k, v) {
        if (!d.origen) return;
        var primero = !d.cambios.size && !d.todo;
        if (k === null) { d.cambios.clear(); d.todo = true; }
        else d.cambios.set(k, v);
        if (!primero) return;
        Promise.resolve().then(function () {
            var r = [], todo = d.todo;
            d.cambios.forEach(function (v, k) { r.push(JSON.stringify(v === null ? [k] : [k, v])); });
            d.cambios.clear();
            d.todo = false;
            __dashweb_almacen_poner(d.origen, almacenAscii(r.join(',')), todo);
        });
    }
    function datosDe(o) {
        var d = almacenes.get(o);
        if (!d) throw new TypeError('Illegal invocation');
        return almacenListo(d);
    }
    function pide(n, a, f) { if (a.length < n) throw new TypeError("Failed to execute '" + f + "' on 'Storage': " + n + ' argument' + (n > 1 ? 's' : '') + ' required, but only ' + a.length + ' present.'); }
    // (lo que cambia un marco llega a la página como evento storage, con su storageArea y la dirección del marco;
    // HTML, WPT webstorage event_*; los marcos no reciben, que su addEventListener no guarda)
    var almacenDuenos = new WeakMap();
    var almacenVentanas = [];   // (WeakRef de las ventanas de los marcos que han pedido su Storage)
    function almacenAvisar(o, k, viejo, nuevo) {
        var w = almacenDuenos.get(o);
        if (!w) return;
        var clase = almacenes.get(o) === almacenes.get(g.localStorage) ? 'localStorage' : 'sessionStorage';
        var url = String((w.document && w.document.URL) || w.location.href);
        var otras = [g];
        almacenVentanas = almacenVentanas.filter(function (r) { var x = r.deref(); if (x) otras.push(x); return !!x; });
        otras.forEach(function (x) {
            if (x === w) return;
            // (la ventana de un marco que ya cargó otra cosa, no: ya no es la suya)
            var fe = x !== g && x.frameElement;
            if (fe && !(fe.__marco && fe.__marco.defaultView === x)) return;
            g.setTimeout(function () {
                x.dispatchEvent(new g.StorageEvent('storage', {key: k, oldValue: viejo, newValue: nuevo, url: url, storageArea: x[clase]}));
            }, 0);
        });
    }
    function almacenPoner(d, k, v, o) {
        var viejo = d.m.has(k) ? d.m.get(k) : null, crece = v.length - (viejo === null ? -k.length : viejo.length);
        if (viejo === v) return;
        if (d.usado + crece > ALMACEN_CUPO) g.__dashweb_lanzar('QuotaExceededError', "Failed to execute 'setItem' on 'Storage': Setting the value of '" + k + "' exceeded the quota.");
        d.m.set(k, v);
        d.usado += crece;
        almacenCambio(d, k, v);
        if (o) almacenAvisar(o, k, viejo, v);
    }
    function almacenQuitar(d, k, o) {
        if (!d.m.has(k)) return;
        var viejo = d.m.get(k);
        d.usado -= k.length + viejo.length;
        d.m.delete(k);
        almacenCambio(d, k, null);
        if (o) almacenAvisar(o, k, viejo, null);
    }
    var SP = Storage.prototype;
    SP.key = function (i) {
        pide(1, arguments, 'key');
        var d = datosDe(this), n = Number(i);
        n = isFinite(n) ? Math.trunc(n) % 4294967296 : 0;
        if (n < 0) n += 4294967296;
        if (n >= d.m.size) return null;
        var j = 0;
        for (var k of d.m.keys()) if (j++ === n) return k;
        return null;
    };
    SP.getItem = function (k) { pide(1, arguments, 'getItem'); var d = datosDe(this); k = String(k); return d.m.has(k) ? d.m.get(k) : null; };
    SP.setItem = function (k, v) { pide(2, arguments, 'setItem'); almacenPoner(datosDe(this), String(k), String(v), this); };
    SP.removeItem = function (k) { pide(1, arguments, 'removeItem'); almacenQuitar(datosDe(this), String(k), this); };
    SP.clear = function () {
        var d = datosDe(this);
        if (!d.m.size) return;
        d.m.clear(); d.usado = 0; almacenCambio(d, null);
        almacenAvisar(this, null, null, null);
    };
    Object.defineProperty(SP, 'length', {get: function () { return datosDe(this).m.size; }, configurable: true, enumerable: true});
    Object.defineProperty(SP, Symbol.toStringTag, {value: 'Storage', configurable: true});
    ['key', 'getItem', 'setItem', 'removeItem', 'clear'].forEach(function (k) {
        Object.defineProperty(SP, k, {enumerable: true});
    });
    Object.defineProperty(SP, 'constructor', {value: Storage, writable: true, configurable: true});
    g.Storage = Storage;
    function Almacen(dura) {
        return almacenVista({m: new Map(), usado: 0, origen: dura ? undefined : null, cambios: new Map(), todo: false}, g);
    }
    // (otro objeto Storage con los mismos datos, el de la ventana w: los marcos)
    function almacenVista(d, w) {
        var blanco = Object.create(SP);
        // (una clave se ve si no hay una propiedad con ese nombre en el objeto ni en su prototipo)
        function visible(t, p) { return typeof p == 'string' && almacenListo(d).m.has(p) && !(p in t); }
        var o = new Proxy(blanco, {
            get: function (t, p, r) { return visible(t, p) ? d.m.get(p) : Reflect.get(t, p, r); },
            set: function (t, p, v, r) {
                if (typeof p != 'string' || r !== o) return Reflect.set(t, p, v, r);
                almacenPoner(almacenListo(d), p, String(v), o);
                return true;
            },
            has: function (t, p) { return (typeof p == 'string' && almacenListo(d).m.has(p)) || Reflect.has(t, p); },
            deleteProperty: function (t, p) {
                if (visible(t, p)) { almacenQuitar(d, p, o); return true; }
                return Reflect.deleteProperty(t, p);
            },
            ownKeys: function (t) {
                var r = Array.from(almacenListo(d).m.keys());
                Reflect.ownKeys(t).forEach(function (k) { if (r.indexOf(k) < 0) r.push(k); });
                return r;
            },
            getOwnPropertyDescriptor: function (t, p) {
                if (visible(t, p)) return {value: d.m.get(p), writable: true, enumerable: true, configurable: true};
                return Reflect.getOwnPropertyDescriptor(t, p);
            },
            defineProperty: function (t, p, desc) {
                if (typeof p != 'string') return Reflect.defineProperty(t, p, desc);
                if ('get' in desc || 'set' in desc) return false;
                almacenPoner(almacenListo(d), p, String(desc.value), o);
                return true;
            }
        });
        almacenes.set(o, d);
        almacenDuenos.set(o, w);
        return o;
    }
    // (el localStorage y el sessionStorage de un marco: los de la página con el marco de dueño, al pedirlos)
    function almacenesDeMarco(w) {
        almacenVentanas.push(new WeakRef(w));
        ['localStorage', 'sessionStorage'].forEach(function (k) {
            var v = null;
            Object.defineProperty(w, k, {configurable: true, enumerable: true, get: function () {
                return v || (v = almacenVista(almacenes.get(g[k]), w));
            }});
        });
    }
    g.localStorage = Almacen(true);
    g.sessionStorage = Almacen(false);
    // history (HTML): las entradas de esta página (pushState/replaceState cambian location sin cargarla; back, forward
    // y go se mueven entre ellas y lanzan popstate). Cada cambio se le cuenta a Tachyon (__dashweb_historia: "push U",
    // "replace U", "go N", o "fuera N" si se sale de las de la página), que lo pone en la barra y en su historial,
    // y sus botones de atrás y adelante pasan por aquí. YouTube navega así de los resultados a un vídeo (tarea 64d);
    // antes eran funciones vacías y location no cambiaba
    // Un enlace que cambia un marco también es un paso: atrás lo devuelve a la página que tenía
    var marcoApuntar;
    (function () {
        var entradas = [{u: null, s: null}], pos = 0, estado = null;
        marcoApuntar = function (el, url) {
            if (!el.__marco) return;
            primera();
            entradas.splice(pos + 1);
            entradas.push({u: String(location.href), s: estado, m: {el: el, antes: el.__marco_en || el.__marco.URL, ahora: url}});
            pos++;
            marcoEn(el, url);
            avisar('push ' + location.href);
        };
        function marcoEn(el, url) { Object.defineProperty(el, '__marco_en', {value: url, writable: true, configurable: true}); }
        // (de la entrada a a la b: los marcos que cambiaron entre ellas; true si fue solo eso)
        function marcosPasar(a, b) {
            var solo = true, k, m;
            for (k = a; k > b; k--) if ((m = entradas[k].m)) { marcoEn(m.el, m.antes); marcoIr(m.el, m.antes); } else solo = false;
            for (k = a + 1; k <= b; k++) if ((m = entradas[k].m)) { marcoEn(m.el, m.ahora); marcoIr(m.el, m.ahora); } else solo = false;
            return solo;
        }
        function avisar(t) { if (typeof g.__dashweb_historia == 'function') g.__dashweb_historia(t); }
        function primera() { if (entradas[0].u === null) entradas[0].u = String(location.href); }
        function dir(u) {
            if (u === undefined || u === null) return String(location.href);
            var r;
            try { r = new URL(String(u), String(document.baseURI || location.href)).href; }
            catch (e) { g.__dashweb_lanzar('SecurityError', "Failed to execute 'pushState' on 'History': A history state object with URL '" + u + "' cannot be created."); }
            if (new URL(r).origin !== new URL(String(location.href)).origin)
                g.__dashweb_lanzar('SecurityError', "Failed to execute 'pushState' on 'History': A history state object with URL '" + r + "' cannot be created in a document with origin '" + location.origin + "'.");
            return r;
        }
        function copia(v) { return v === undefined ? null : g.structuredClone(v); }
        var H = {
            get length() { return entradas.length; },
            get state() { return estado; },
            scrollRestoration: 'auto',
            pushState: function (s, t, u) {
                if (arguments.length < 2) throw new TypeError("Failed to execute 'pushState' on 'History': 2 arguments required.");
                primera();
                var r = dir(u);
                s = copia(s);
                entradas.splice(pos + 1);
                entradas.push({u: r, s: s});
                pos++;
                estado = s;
                g.__dashweb_lugar(r);
                avisar('push ' + r);
            },
            replaceState: function (s, t, u) {
                if (arguments.length < 2) throw new TypeError("Failed to execute 'replaceState' on 'History': 2 arguments required.");
                primera();
                var r = dir(u);
                s = copia(s);
                entradas[pos] = {u: r, s: s};
                estado = s;
                g.__dashweb_lugar(r);
                avisar('replace ' + r);
            },
            go: function (n) {
                n = Math.trunc(+n) || 0;
                if (!n) { location.reload(); return; }
                primera();
                var p = pos + n;
                if (p < 0 || p >= entradas.length) { avisar('fuera ' + n); return; }
                setTimeout(function () {
                    var viejo = String(location.href), e = entradas[p], solo = marcosPasar(pos, p);
                    pos = p;
                    if (solo) { avisar('go ' + n); return; }
                    estado = e.s;
                    g.__dashweb_lugar(e.u);
                    avisar('go ' + n);
                    g.dispatchEvent(new g.PopStateEvent('popstate', {state: e.s}));
                    var sin = function (x) { return x.replace(/#.*$/, ''); };
                    if (sin(viejo) == sin(e.u) && viejo != e.u)
                        g.dispatchEvent(new g.HashChangeEvent('hashchange', {oldURL: viejo, newURL: e.u}));
                }, 0);
            },
            back: function () { this.go(-1); },
            forward: function () { this.go(1); }
        };
        function History() { throw new TypeError('Illegal constructor'); }
        Object.setPrototypeOf(H, History.prototype);
        g.History = History;
        g.history = H;
    })();
    g.matchMedia = function (q) {
        return {matches: __dashweb_media(String(q)), media: String(q), onchange: null,
                addListener: function () {}, removeListener: function () {},
                addEventListener: function () {}, removeEventListener: function () {}};
    };
    // performance, con timing y la entrada de navegación (tarea 38a: la portada de YouTube lee
    // performance.timing.responseStart y se paraba ahí): todo en el instante en que empezó la página
    var origen = Date.now() - __dashweb_reloj();
    var tiempos = {};
    ['navigationStart', 'unloadEventStart', 'unloadEventEnd', 'redirectStart', 'redirectEnd', 'fetchStart',
     'domainLookupStart', 'domainLookupEnd', 'connectStart', 'connectEnd', 'secureConnectionStart', 'requestStart',
     'responseStart', 'responseEnd', 'domLoading', 'domInteractive', 'domContentLoadedEventStart',
     'domContentLoadedEventEnd', 'domComplete', 'loadEventStart', 'loadEventEnd'].forEach(function (k) {
        tiempos[k] = /^(unload|redirect|secure)/.test(k) ? 0 : origen;
    });
    tiempos.toJSON = function () { return this; };
    function navegacion() {
        var e = {name: String(g.location && g.location.href), entryType: 'navigation', startTime: 0, duration: 0,
                 type: 'navigate', redirectCount: 0, transferSize: 0, encodedBodySize: 0, decodedBodySize: 0};
        for (var k in tiempos) if (typeof tiempos[k] == 'number') e[k] = tiempos[k] ? tiempos[k] - origen : 0;
        e.toJSON = function () { return this; };
        return e;
    }
    // (un EventTarget, como en los navegadores: con sus oyentes de verdad; WPT dom/events)
    g.performance = Object.assign(Object.create(g.EventTarget.prototype), {now: function () { return __dashweb_reloj(); }, timeOrigin: origen, timing: tiempos,
                     navigation: {type: 0, redirectCount: 0, TYPE_NAVIGATE: 0, TYPE_RELOAD: 1, TYPE_BACK_FORWARD: 2},
                     mark: function () {}, measure: function () {}, clearMarks: function () {}, clearMeasures: function () {},
                     getEntries: function () { return [navegacion()]; },
                     getEntriesByType: function (t) { return t == 'navigation' ? [navegacion()] : []; },
                     getEntriesByName: function () { return []; }});
    g.CSS = {supports: function (p, v) {
                 if (!arguments.length) throw new TypeError("Failed to execute 'supports' on 'CSS': 1 argument required, but only 0 present.");
                 if (arguments.length == 1) { p = String(p).trim(); return __dashweb_soporta(p) || (/^[\w-]+\s*:/.test(p) && __dashweb_soporta('(' + p + ')')); }
                 p = String(p); v = String(v);
                 if (/^[\w-]+$/.test(p) && p.slice(0, 2) != '--' && cssConocida(p.toLowerCase()) && cssCanon(p.toLowerCase(), v.trim()) === null) return false;
                 return /^[\w-]+$/.test(p) && !/!\s*important\s*$/i.test(v) && __dashweb_soporta('(' + (p.slice(0, 2) == '--' ? p : p.toLowerCase()) + ': ' + v + ')');
             },
             escape: function (s) {
                 if (!arguments.length) throw new TypeError("Failed to execute 'escape' on 'CSS': 1 argument required, but only 0 present.");
                 return cssEscapar(s);
             }};
    Object.defineProperty(g, 'CSS', {enumerable: false});
    Object.defineProperty(g.CSS, Symbol.toStringTag, {value: 'CSS', configurable: true});
    function Observador() { this.observe = this.unobserve = this.disconnect = function () {}; this.takeRecords = function () { return []; }; }
    g.PerformanceObserver = Observador;
    Observador.supportedEntryTypes = [];
    // Intl básico, en inglés (QuickJS no lo trae; github.com formatea fechas y números con él)
    if (typeof g.Intl == 'undefined') (function () {
        var MESES = ['January','February','March','April','May','June','July','August','September','October','November','December'];
        var DIAS = ['Sunday','Monday','Tuesday','Wednesday','Thursday','Friday','Saturday'];
        function loc(l) { return (Array.isArray(l) ? l[0] : l) || 'en-US'; }
        function dos(n) { return (n < 10 ? '0' : '') + n; }
        function miles(s) { return s.replace(/\B(?=(\d{3})+(?!\d))/g, ','); }
        function DateTimeFormat(l, o) {
            if (!(this instanceof DateTimeFormat)) return new DateTimeFormat(l, o);
            o = o || {};
            if (!o.year && !o.month && !o.day && !o.weekday && !o.hour && !o.minute && !o.second && !o.dateStyle && !o.timeStyle)
                o = {year: 'numeric', month: 'numeric', day: 'numeric'};
            this.o = o; this.l = loc(l);
        }
        DateTimeFormat.prototype.formatToParts = function (d) {
            d = d === undefined ? new Date() : new Date(d);
            var o = this.o, utc = o.timeZone == 'UTC', p = [];
            var Y = utc ? d.getUTCFullYear() : d.getFullYear(), M = utc ? d.getUTCMonth() : d.getMonth(),
                D = utc ? d.getUTCDate() : d.getDate(), W = utc ? d.getUTCDay() : d.getDay(),
                h = utc ? d.getUTCHours() : d.getHours(), m = utc ? d.getUTCMinutes() : d.getMinutes(),
                s = utc ? d.getUTCSeconds() : d.getSeconds();
            var fs = o.dateStyle, ts = o.timeStyle;
            if (fs == 'full' || fs == 'long') { o = Object.assign({}, o, {year: 'numeric', month: 'long', day: 'numeric'}); if (fs == 'full') o.weekday = 'long'; }
            else if (fs == 'medium') o = Object.assign({}, o, {year: 'numeric', month: 'short', day: 'numeric'});
            else if (fs == 'short') o = Object.assign({}, o, {year: '2-digit', month: 'numeric', day: 'numeric'});
            if (ts) o = Object.assign({}, o, {hour: 'numeric', minute: '2-digit'}, ts == 'short' ? {} : {second: '2-digit'});
            var lit = function (v) { p.push({type: 'literal', value: v}); };
            if (o.weekday) { p.push({type: 'weekday', value: o.weekday == 'long' ? DIAS[W] : DIAS[W].slice(0, o.weekday == 'narrow' ? 1 : 3)}); if (o.month || o.day || o.year) lit(', '); }
            var mes = o.month == 'long' ? MESES[M] : o.month == 'short' ? MESES[M].slice(0, 3) : o.month == 'narrow' ? MESES[M][0] :
                      o.month == '2-digit' ? dos(M + 1) : String(M + 1);
            var dia = o.day == '2-digit' ? dos(D) : String(D), anyo = o.year == '2-digit' ? dos(Y % 100) : String(Y);
            if (o.month && /^(long|short|narrow)$/.test(o.month)) {
                p.push({type: 'month', value: mes});
                if (o.day) { lit(' '); p.push({type: 'day', value: dia}); }
                if (o.year) { lit(o.day ? ', ' : ' '); p.push({type: 'year', value: anyo}); }
            } else if (o.month || o.day || o.year) {
                var trozos = [];
                if (o.month) trozos.push({type: 'month', value: mes});
                if (o.day) trozos.push({type: 'day', value: dia});
                if (o.year) trozos.push({type: 'year', value: anyo});
                trozos.forEach(function (t, i) { if (i) lit('/'); p.push(t); });
            }
            if (o.hour || o.minute) {
                if (p.length) lit(', ');
                var h12 = o.hour12 !== false && o.hourCycle != 'h23' && o.hourCycle != 'h24';
                var hh = h12 ? (h % 12 || 12) : h;
                if (o.hour) p.push({type: 'hour', value: o.hour == '2-digit' || !h12 ? dos(hh) : String(hh)});
                if (o.minute) { if (o.hour) lit(':'); p.push({type: 'minute', value: dos(m)}); }
                if (o.second) { lit(':'); p.push({type: 'second', value: dos(s)}); }
                if (o.hour && h12) { lit(' '); p.push({type: 'dayPeriod', value: h < 12 ? 'AM' : 'PM'}); }
            }
            if (o.timeZoneName) { lit(' '); p.push({type: 'timeZoneName', value: utc ? 'UTC' : 'GMT'}); }
            return p;
        };
        DateTimeFormat.prototype.format = function (d) { return this.formatToParts(d).map(function (x) { return x.value; }).join(''); };
        DateTimeFormat.prototype.formatRange = function (a, b) { return this.format(a) + ' \u2013 ' + this.format(b); };
        DateTimeFormat.prototype.resolvedOptions = function () {
            return Object.assign({locale: this.l, calendar: 'gregory', numberingSystem: 'latn', timeZone: this.o.timeZone || 'UTC'}, this.o);
        };
        DateTimeFormat.supportedLocalesOf = function (l) { return [].concat(l || []); };
        function NumberFormat(l, o) {
            if (!(this instanceof NumberFormat)) return new NumberFormat(l, o);
            this.o = o || {}; this.l = loc(l);
        }
        NumberFormat.prototype.format = function (n) {
            var o = this.o; n = Number(n);
            if (!isFinite(n)) return isNaN(n) ? 'NaN' : (n < 0 ? '-\u221e' : '\u221e');
            if (o.style == 'percent') n *= 100;
            var suf = '';
            if (o.notation == 'compact') {
                var a = Math.abs(n), un = [[1e12, 'T'], [1e9, 'B'], [1e6, 'M'], [1e3, 'K']];
                for (var i = 0; i < un.length; i++) if (a >= un[i][0]) { n /= un[i][0]; suf = un[i][1]; break; }
                if (o.maximumFractionDigits === undefined) n = Math.abs(n) < 100 ? Math.round(n * 10) / 10 : Math.round(n);
            }
            var max = o.maximumFractionDigits !== undefined ? o.maximumFractionDigits : (o.style == 'currency' ? 2 : o.style == 'percent' || suf ? (suf ? 1 : 0) : 3);
            var min = o.minimumFractionDigits !== undefined ? o.minimumFractionDigits : (o.style == 'currency' ? 2 : 0);
            if (max < min) max = min;
            var t = Math.abs(n).toFixed(max);
            if (t.indexOf('.') >= 0) { t = t.replace(/0+$/, ''); var dec = t.split('.')[1] || ''; while (dec.length < min) dec += '0'; t = t.split('.')[0] + (dec ? '.' + dec : ''); }
            var ent = t.split('.')[0], resto = t.slice(ent.length);
            if (o.minimumIntegerDigits) while (ent.length < o.minimumIntegerDigits) ent = '0' + ent;
            if (o.useGrouping !== false) ent = miles(ent);
            var r = ent + resto + suf;
            if (o.style == 'percent') r += '%';
            if (o.style == 'currency') r = ({USD: '$', EUR: '\u20ac', GBP: '\u00a3', JPY: '\u00a5'}[o.currency] || (o.currency + ' ')) + r;
            if (o.style == 'unit' && o.unit) r += ' ' + o.unit;
            return (n < 0 && Number(r.replace(/[^\d.]/g, '')) ? '-' : (o.signDisplay == 'always' || o.signDisplay == 'exceptZero' && n ? '+' : '')) + r;
        };
        NumberFormat.prototype.formatToParts = function (n) { return [{type: 'integer', value: this.format(n)}]; };
        NumberFormat.prototype.resolvedOptions = function () { return Object.assign({locale: this.l, numberingSystem: 'latn', style: 'decimal'}, this.o); };
        NumberFormat.supportedLocalesOf = DateTimeFormat.supportedLocalesOf;
        function RelativeTimeFormat(l, o) {
            if (!(this instanceof RelativeTimeFormat)) return new RelativeTimeFormat(l, o);
            this.o = o || {}; this.l = loc(l);
        }
        RelativeTimeFormat.prototype.format = function (v, u) {
            v = Number(v); u = String(u).replace(/s$/, '');
            var cortos = {second: 'sec.', minute: 'min.', hour: 'hr.', day: 'day', week: 'wk.', month: 'mo.', quarter: 'qtr.', year: 'yr.'};
            if (this.o.numeric == 'auto') {
                var esp = {day: {'-1': 'yesterday', '0': 'today', '1': 'tomorrow'}, second: {'0': 'now'}};
                if (esp[u] && esp[u][v]) return esp[u][v];
                if (v == -1 || v == 0 || v == 1) return (v == -1 ? 'last ' : v == 0 ? 'this ' : 'next ') + u;
            }
            var a = Math.abs(v), nombre = this.o.style == 'short' || this.o.style == 'narrow' ? cortos[u] || u : u + (a == 1 ? '' : 's');
            var texto = miles(String(a)) + ' ' + nombre;
            return v < 0 || Object.is(v, -0) ? texto + ' ago' : 'in ' + texto;
        };
        RelativeTimeFormat.prototype.formatToParts = function (v, u) { return [{type: 'literal', value: this.format(v, u)}]; };
        RelativeTimeFormat.prototype.resolvedOptions = function () { return Object.assign({locale: this.l, style: 'long', numeric: 'always', numberingSystem: 'latn'}, this.o); };
        RelativeTimeFormat.supportedLocalesOf = DateTimeFormat.supportedLocalesOf;
        function PluralRules(l, o) { if (!(this instanceof PluralRules)) return new PluralRules(l, o); this.o = o || {}; this.l = loc(l); }
        PluralRules.prototype.select = function (n) {
            n = Number(n);
            if (this.o.type == 'ordinal') { var d = n % 10, c = n % 100; return d == 1 && c != 11 ? 'one' : d == 2 && c != 12 ? 'two' : d == 3 && c != 13 ? 'few' : 'other'; }
            return n == 1 ? 'one' : 'other';
        };
        PluralRules.prototype.resolvedOptions = function () { return {locale: this.l, type: this.o.type || 'cardinal', pluralCategories: ['one', 'other']}; };
        PluralRules.supportedLocalesOf = DateTimeFormat.supportedLocalesOf;
        function ListFormat(l, o) { if (!(this instanceof ListFormat)) return new ListFormat(l, o); this.o = o || {}; this.l = loc(l); }
        ListFormat.prototype.format = function (lista) {
            var a = Array.from(lista, String), y = this.o.type == 'disjunction' ? 'or' : 'and';
            if (this.o.type == 'unit') return a.join(', ');
            if (a.length < 2) return a.join('');
            if (a.length == 2) return a[0] + ' ' + y + ' ' + a[1];
            return a.slice(0, -1).join(', ') + ', ' + y + ' ' + a[a.length - 1];
        };
        ListFormat.prototype.formatToParts = function (lista) { return [{type: 'literal', value: this.format(lista)}]; };
        function Collator(l, o) { if (!(this instanceof Collator)) return new Collator(l, o); this.o = o || {}; this.l = loc(l); var yo = this; this.compare = function (a, b) { return yo._cmp(a, b); }; }
        Collator.prototype._cmp = function (a, b) {
            a = String(a); b = String(b);
            if (this.o.sensitivity == 'base' || this.o.sensitivity == 'accent') { a = a.toLowerCase(); b = b.toLowerCase(); }
            if (this.o.numeric) { var na = parseFloat(a), nb = parseFloat(b); if (!isNaN(na) && !isNaN(nb) && na != nb) return na < nb ? -1 : 1; }
            return a < b ? -1 : a > b ? 1 : 0;
        };
        Collator.prototype.resolvedOptions = function () { return Object.assign({locale: this.l, usage: 'sort', sensitivity: 'variant'}, this.o); };
        Collator.supportedLocalesOf = DateTimeFormat.supportedLocalesOf;
        function Locale(tag) {
            if (!(this instanceof Locale)) throw new TypeError("Constructor Intl.Locale requires 'new'");
            var t = String(tag).split(/[-_]/);
            this.baseName = String(tag); this.language = t[0].toLowerCase(); this.region = t[1] ? t[1].toUpperCase() : undefined;
        }
        Locale.prototype.toString = function () { return this.baseName; };
        Locale.prototype.maximize = Locale.prototype.minimize = function () { return this; };
        function Segmenter(l, o) { if (!(this instanceof Segmenter)) return new Segmenter(l, o); this.o = o || {}; }
        Segmenter.prototype.segment = function (s) {
            s = String(s); var g2 = this.o.granularity, trozos = [], re = g2 == 'word' ? /\w+|\W/g : g2 == 'sentence' ? /[^.!?]+[.!?]*\s*/g : /[\s\S]/gu, m2;
            while ((m2 = re.exec(s))) trozos.push({segment: m2[0], index: m2.index, input: s, isWordLike: g2 == 'word' ? /\w/.test(m2[0]) : undefined});
            return trozos;
        };
        function DisplayNames(l, o) { if (!(this instanceof DisplayNames)) return new DisplayNames(l, o); this.o = o || {}; }
        DisplayNames.prototype.of = function (c) { return String(c); };
        g.Intl = {DateTimeFormat: DateTimeFormat, NumberFormat: NumberFormat, RelativeTimeFormat: RelativeTimeFormat, PluralRules: PluralRules,
                  ListFormat: ListFormat, Collator: Collator, Locale: Locale, Segmenter: Segmenter, DisplayNames: DisplayNames,
                  getCanonicalLocales: function (l) { return [].concat(l || []); },
                  supportedValuesOf: function () { return []; }};
        Number.prototype.toLocaleString = function (l, o) { return new NumberFormat(l, o).format(this); };
        Date.prototype.toLocaleDateString = function (l, o) { return new DateTimeFormat(l, o).format(this); };
        Date.prototype.toLocaleTimeString = function (l, o) { return new DateTimeFormat(l, o || {hour: 'numeric', minute: '2-digit', second: '2-digit'}).format(this); };
        Date.prototype.toLocaleString = function (l, o) { return new DateTimeFormat(l, o || {year: 'numeric', month: 'numeric', day: 'numeric', hour: 'numeric', minute: '2-digit', second: '2-digit'}).format(this); };
        String.prototype.localeCompare = String.prototype.localeCompare || function (b) { return new Collator()._cmp(this, b); };
    })();
    // NodeFilter, TreeWalker y NodeIterator (tarea 38a: el polyfill de componentes web de YouTube recorre el árbol
    // con ellos y paraba en "NodeFilter is not defined")
    var NF = {FILTER_ACCEPT: 1, FILTER_REJECT: 2, FILTER_SKIP: 3, SHOW_ALL: 0xFFFFFFFF, SHOW_ELEMENT: 1,
              SHOW_ATTRIBUTE: 2, SHOW_TEXT: 4, SHOW_CDATA_SECTION: 8, SHOW_ENTITY_REFERENCE: 0x10, SHOW_ENTITY: 0x20,
              SHOW_PROCESSING_INSTRUCTION: 0x40, SHOW_COMMENT: 0x80, SHOW_DOCUMENT: 0x100, SHOW_DOCUMENT_TYPE: 0x200,
              SHOW_DOCUMENT_FRAGMENT: 0x400, SHOW_NOTATION: 0x800};
    g.NodeFilter = NF;
    function filtrar(w, n) {
        if (!((w.whatToShow >>> 0) & (1 << (n.nodeType - 1)))) return 3;
        var f = w.filter;
        if (!f) return 1;
        return typeof f == 'function' ? f.call(null, n) : f.acceptNode(n);
    }
    function TreeWalker(raiz, ver, filtro) { recorridoBase(this, raiz, ver, filtro); this._actual = raiz; }
    // (root, whatToShow y filter, de solo lectura; whatToShow, entero sin signo: null es 0; la raíz, un nodo: WPT
    // dom/traversal)
    function recorridoBase(r, raiz, ver, filtro) {
        if (!__dashweb_es_nodo(raiz)) throw new TypeError("Failed to execute: parameter 1 is not of type 'Node'.");
        r._raiz = raiz; r._ver = ver === undefined ? 0xFFFFFFFF : ver >>> 0; r._filtro = filtro || null;
    }
    function soloLectura(C, nombre) {
        ['root', 'whatToShow', 'filter'].forEach(function (k, i) {
            Object.defineProperty(C.prototype, k, {get: function () { return [this._raiz, this._ver, this._filtro][i]; }, configurable: true, enumerable: true});
        });
        C.prototype[Symbol.toStringTag] = nombre;
    }
    soloLectura(TreeWalker, 'TreeWalker');
    Object.defineProperty(TreeWalker.prototype, 'currentNode', {get: function () { return this._actual; }, set: function (n) {
        if (!__dashweb_es_nodo(n)) throw new TypeError("Failed to set the 'currentNode' property on 'TreeWalker': The provided value is not of type 'Node'.");
        this._actual = n;
    }, configurable: true, enumerable: true});
    TreeWalker.prototype.parentNode = function () {
        for (var n = this.currentNode; n && n !== this.root; ) { n = n.parentNode; if (n && filtrar(this, n) == 1) return this.currentNode = n; }
        return null;
    };
    function hijo(w, primero) {
        var n = primero ? w.currentNode.firstChild : w.currentNode.lastChild;
        while (n) {
            var r = filtrar(w, n);
            if (r == 1) return w.currentNode = n;
            if (r == 3) { var h = primero ? n.firstChild : n.lastChild; if (h) { n = h; continue; } }
            while (n) {
                var s = primero ? n.nextSibling : n.previousSibling;
                if (s) { n = s; break; }
                var p = n.parentNode;
                if (!p || p === w.root || p === w.currentNode) return null;
                n = p;
            }
        }
        return null;
    }
    function hermano(w, siguiente) {
        var n = w.currentNode;
        if (n === w.root) return null;
        for (;;) {
            var s = siguiente ? n.nextSibling : n.previousSibling;
            while (s) {
                n = s;
                var r = filtrar(w, n);
                if (r == 1) return w.currentNode = n;
                s = siguiente ? n.firstChild : n.lastChild;
                if (r == 2 || !s) s = siguiente ? n.nextSibling : n.previousSibling;
            }
            n = n.parentNode;
            if (!n || n === w.root) return null;
            if (filtrar(w, n) == 1) return null;
        }
    }
    TreeWalker.prototype.firstChild = function () { return hijo(this, true); };
    TreeWalker.prototype.lastChild = function () { return hijo(this, false); };
    TreeWalker.prototype.nextSibling = function () { return hermano(this, true); };
    TreeWalker.prototype.previousSibling = function () { return hermano(this, false); };
    TreeWalker.prototype.nextNode = function () {
        var n = this.currentNode, r = 1;
        for (;;) {
            while (r != 2 && n.firstChild) { n = n.firstChild; r = filtrar(this, n); if (r == 1) return this.currentNode = n; }
            var s = null;
            for (var t = n; t && t !== this.root; t = t.parentNode) { s = t.nextSibling; if (s) break; }
            if (!s) return null;
            n = s; r = filtrar(this, n);
            if (r == 1) return this.currentNode = n;
        }
    };
    TreeWalker.prototype.previousNode = function () {
        var n = this.currentNode;
        while (n !== this.root) {
            var s = n.previousSibling;
            while (s) {
                n = s;
                var r = filtrar(this, n);
                while (r != 2 && n.lastChild) { n = n.lastChild; r = filtrar(this, n); }
                if (r == 1) return this.currentNode = n;
                s = n.previousSibling;
            }
            if (n === this.root || !n.parentNode) return null;
            n = n.parentNode;
            if (filtrar(this, n) == 1) return this.currentNode = n;
        }
        return null;
    };
    g.TreeWalker = TreeWalker;
    document.createTreeWalker = function (raiz, ver, filtro) { return new TreeWalker(raiz, ver, filtro); };
    // NodeIterator como dice DOM (tarea 41c, Acid3 1 a 3): el filtro se llama antes de mover la referencia (si lanza,
    // el iterador se queda donde estaba) y, al quitar un nodo que tiene dentro la referencia, ésta pasa al de al lado
    // ("pre-removing steps"; los iteradores vivos se apuntan con WeakRef)
    function siguienteEn(raiz, n) {
        if (n.firstChild) return n.firstChild;
        for (var t = n; t && t !== raiz; t = t.parentNode) if (t.nextSibling) return t.nextSibling;
        return null;
    }
    function anteriorEn(raiz, n) {
        if (n === raiz) return null;
        var s = n.previousSibling;
        if (s) { while (s.lastChild) s = s.lastChild; return s; }
        return n.parentNode;
    }
    var iteradores = [];
    function NodeIterator(raiz, ver, filtro) {
        recorridoBase(this, raiz, ver, filtro);
        this.referenceNode = raiz; this.pointerBeforeReferenceNode = true;
        if (typeof WeakRef == 'function') {
            iteradores = iteradores.filter(function (r) { return r.deref(); });
            iteradores.push(new WeakRef(this));
        }
    }
    // (el candidato del recorrido va en it.__cand: si el filtro quita un nodo, se mueve como la referencia, como en
    // Chrome; Acid3 2)
    function recorrer(it, siguiente) {
        var c = {ref: it.referenceNode, antes: it.pointerBeforeReferenceNode}, previo = it.__cand, nodo;
        it.__cand = c;
        try {
            for (;;) {
                if (siguiente) {
                    if (!c.antes) { c.ref = siguienteEn(it.root, c.ref); if (!c.ref) return null; }
                    else c.antes = false;
                } else {
                    if (c.antes) { c.ref = anteriorEn(it.root, c.ref); if (!c.ref) return null; }
                    else c.antes = true;
                }
                nodo = c.ref;
                if (filtrar(it, nodo) == 1) break;
            }
        } finally { it.__cand = previo; }
        // (se devuelve el que aceptó el filtro aunque él lo quitara; la referencia es el candidato ya movido)
        it.referenceNode = c.ref;
        it.pointerBeforeReferenceNode = c.antes;
        return nodo;
    }
    NodeIterator.prototype.nextNode = function () { return recorrer(this, true); };
    NodeIterator.prototype.previousNode = function () { return recorrer(this, false); };
    NodeIterator.prototype.detach = function () {};
    soloLectura(NodeIterator, 'NodeIterator');
    g.NodeIterator = NodeIterator;
    document.createNodeIterator = function (raiz, ver, filtro) { return new NodeIterator(raiz, ver, filtro); };
    // (antes de quitar n de su padre)
    function iteradoresQuitar(n) {
        iteradores.forEach(function (r) {
            var it = r.deref();
            if (!it || n === it.root) return;
            var p = {ref: it.referenceNode, antes: it.pointerBeforeReferenceNode};
            ajustarPunto(it, p, n);
            it.referenceNode = p.ref; it.pointerBeforeReferenceNode = p.antes;
            if (it.__cand) ajustarPunto(it, it.__cand, n);
        });
    }
    function ajustarPunto(it, p, n) {
        var a = p.ref;
        while (a && a !== n) a = a.parentNode;
        if (!a) return;
        if (p.antes) {
            var sig = null;
            for (var t = n; t && t !== it.root; t = t.parentNode) if (t.nextSibling) { sig = t.nextSibling; break; }
            if (sig) { p.ref = sig; return; }
            p.antes = false;
        }
        var s = n.previousSibling;
        if (s) { while (s.lastChild) s = s.lastChild; p.ref = s; }
        else p.ref = n.parentNode;
    }
    (function () {
        var quitar = N.removeChild, meter = N.appendChild, antes = N.insertBefore, cambiar = N.replaceChild;
        function mueve(n) { if (iteradores.length && n && n.parentNode) iteradoresQuitar(n); }
        N.removeChild = function (n) { if (iteradores.length && n && n.parentNode === this) iteradoresQuitar(n); return quitar.call(this, n); };
        N.appendChild = function (n) { if (iteradores.length) mueve(n); return meter.call(this, n); };
        N.insertBefore = function (n, ref) { if (iteradores.length) mueve(n); return antes.call(this, n, ref); };
        N.replaceChild = function (n, viejo) { mueve(n); if (iteradores.length && viejo && viejo.parentNode === this) iteradoresQuitar(viejo); return cambiar.call(this, n, viejo); };
    })();
    // MutationObserver de verdad (tarea 38b; antes no avisaba nunca: el polyfill de componentes web de YouTube lo
    // necesita para mejorar los elementos que entran después, y muchas webs miran así sus cambios). Se envuelven los
    // métodos de C que cambian el árbol; sin nadie observando, solo cuesta mirar un contador.
    var mo_vivos = 0, mo_pendientes = [], mo_programado = false;
    function MutationRecord(tipo, objetivo) {
        this.type = tipo; this.target = objetivo; this.addedNodes = []; this.removedNodes = [];
        this.previousSibling = null; this.nextSibling = null; this.attributeName = null;
        this.attributeNamespace = null; this.oldValue = null;
    }
    // Avisar (DOM, "notify mutation observers"): en el orden en que se crearon, y antes se dejan de mirar los
    // subárboles quitados (los registros de paso de mo_sacado); lo que cambie un callback, en otra microtarea
    var mo_num = 0, mo_paso = [], mo_ns = null, mo_callado = null;
    function mo_programar() { if (!mo_programado) { mo_programado = true; Promise.resolve().then(mo_entregar); } }
    function mo_entregar() {
        mo_programado = false;
        var lista = mo_pendientes, sl = sl_pedido ? sl_tomar() : null;
        mo_pendientes = [];
        if (mo_paso.length) mo_soltar(function () { return true; });
        if (lista.length > 1) lista.sort(function (a, b) { return a._num - b._num; });
        for (var i = 0; i < lista.length; i++) {
            var o = lista[i], r = o._registros;
            o._en_cola = false;
            if (!r.length) continue;
            o._registros = [];
            try { o._cb.call(o, r, o); } catch (e) { reportar(e); }
        }
        if (sl) sl_mandar(sl);
    }
    // Un nodo que sale de donde lo miraban con subtree se sigue mirando hasta el próximo aviso ("transient registered
    // observers"): c, el que sale; p, su padre. mo_paso: los registros de paso que hay
    function mo_sacado(c, p) {
        for (var n = p; n; n = n.parentNode) {
            var regs = n.__mo;
            for (var i = 0; regs && i < regs.length; i++) {
                if (!regs[i].op.subtree) continue;
                var de = regs[i], suyos = c.__mo;
                if (!suyos) Object.defineProperty(c, '__mo', {value: suyos = [], configurable: true});
                if (suyos.some(function (x) { return x.de === de; })) continue;
                var paso = {obs: de.obs, op: de.op, de: de, en: c};
                suyos.push(paso); mo_paso.push(paso);
                mo_programar();
            }
        }
    }
    // quitar los registros de paso que cumplen cual
    function mo_soltar(cual) {
        mo_paso = mo_paso.filter(function (x) {
            if (!cual(x)) return true;
            var l = x.en.__mo, k = l ? l.indexOf(x) : -1;
            if (k >= 0) l.splice(k, 1);
            if (l && !l.length) delete x.en.__mo;
            return false;
        });
    }
    // Un cambio en objetivo: a cada observador que lo mire (él o un antepasado con subtree), un registro; con el valor
    // de antes si lo pide alguno de sus observe() que casan
    function mo_apuntar(objetivo, tipo, rellenar, nombre, viejo) {
        var vistos = null, valores, ns = null, k;
        if (mo_callado && tipo == 'childList' && objetivo === mo_callado) return;
        if (tipo == 'attributes') {
            var a = mo_ns || (objetivo.__ans && objetivo.__ans[nombre]);
            if (a) { ns = a.ns; nombre = a.local; }
        }
        for (var n = objetivo; n; n = n.parentNode) {
            var regs = n.__mo;
            if (!regs) continue;
            for (var i = 0; i < regs.length; i++) {
                var g1 = regs[i], op = g1.op;
                if (n !== objetivo && !op.subtree) continue;
                if (tipo == 'attributes' && (!op.attributes || (op.attributeFilter && (ns !== null || op.attributeFilter.indexOf(nombre) < 0)))) continue;
                if (tipo == 'characterData' && !op.characterData) continue;
                if (tipo == 'childList' && !op.childList) continue;
                if (!vistos) { vistos = []; valores = []; }
                k = vistos.indexOf(g1.obs);
                if (k < 0) { k = vistos.length; vistos.push(g1.obs); valores.push(null); }
                if (tipo == 'attributes' ? op.attributeOldValue : tipo == 'characterData' && op.characterDataOldValue) valores[k] = viejo;
            }
        }
        if (!vistos) return;
        for (k = 0; k < vistos.length; k++) {
            var o = vistos[k], r = new MutationRecord(tipo, objetivo);
            rellenar(r);
            if (tipo == 'attributes') { r.attributeName = nombre; r.attributeNamespace = ns; }
            r.oldValue = valores[k];
            o._registros.push(r);
            if (!o._en_cola) { o._en_cola = true; mo_pendientes.push(o); }
        }
        mo_programar();
    }
    function MutationObserver(cb) {
        if (typeof cb != 'function') throw new TypeError('MutationObserver: callback is not a function');
        this._cb = cb; this._registros = []; this._objetivos = []; this._en_cola = false; this._num = ++mo_num;
    }
    // los registros de paso que vienen de reg, directamente o por otro de paso
    function mo_deQuitar(reg) {
        if (mo_paso.length) mo_soltar(function (x) { for (x = x.de; x; x = x.de) if (x === reg) return true; return false; });
    }
    MutationObserver.prototype.observe = function (objetivo, op) {
        op = op || {};
        // (como DOM: attributeOldValue o attributeFilter presentes sin attributes lo encienden, aunque sean false, y
        // characterDataOldValue igual con characterData; si attributes o characterData están en false, TypeError;
        // WPT dom/nodes MutationObserver-sanity)
        var at = op.attributes, cd = op.characterData, hayF = op.attributeFilter !== undefined;
        if (at === undefined && (op.attributeOldValue !== undefined || hayF)) at = true;
        if (cd === undefined && op.characterDataOldValue !== undefined) cd = true;
        var o = {childList: !!op.childList, subtree: !!op.subtree, attributes: !!at,
                 attributeOldValue: !!op.attributeOldValue, attributeFilter: hayF ? Array.prototype.slice.call(op.attributeFilter).map(String) : null,
                 characterData: !!cd, characterDataOldValue: !!op.characterDataOldValue};
        if (!o.childList && !o.attributes && !o.characterData) throw new TypeError("MutationObserver: nothing to observe");
        if (o.attributeOldValue && !o.attributes) throw new TypeError("MutationObserver: attributeOldValue without attributes");
        if (hayF && !o.attributes) throw new TypeError("MutationObserver: attributeFilter without attributes");
        if (o.characterDataOldValue && !o.characterData) throw new TypeError("MutationObserver: characterDataOldValue without characterData");
        var regs = objetivo.__mo;
        if (!regs) { regs = []; Object.defineProperty(objetivo, '__mo', {value: regs, configurable: true}); }
        // (otra vez el mismo nodo: las opciones nuevas, y se deja de mirar lo que se quitó de él)
        for (var i = 0; i < regs.length; i++) if (regs[i].obs === this && !regs[i].de) {
            var suyo = regs[i];
            mo_deQuitar(suyo);
            suyo.op = o;
            return;
        }
        regs.push({obs: this, op: o});
        this._objetivos.push(objetivo);
        mo_vivos++;
    };
    MutationObserver.prototype.disconnect = function () {
        var yo = this;
        if (mo_paso.length) mo_soltar(function (x) { return x.obs === yo; });
        for (var k = 0; k < this._objetivos.length; k++) {
            var regs = this._objetivos[k].__mo;
            for (var i = regs ? regs.length - 1 : -1; i >= 0; i--) if (regs[i].obs === this) { regs.splice(i, 1); mo_vivos--; }
        }
        this._objetivos = []; this._registros = [];
    };
    MutationObserver.prototype.takeRecords = function () { var r = this._registros; this._registros = []; return r; };
    g.MutationObserver = g.WebKitMutationObserver = MutationObserver;
    g.MutationRecord = MutationRecord;
    // === customElements de serie (tarea 38c9b) ===
    // Con él, YouTube no carga el polyfill de customElements: ese, junto a ShadyDOM, recorría dos veces lo que hay
    // dentro de una sombra (por los hijos del anfitrión y por la sombra) y su buscador recibía dos desconexiones y
    // dos conexiones (se pintaba dos veces). Aquí las reacciones salen de los appendChild, insertBefore, removeChild,
    // innerHTML... de abajo, sobre el árbol de verdad: cada elemento, una vez.
    // (__ce en cada elemento: 1 hecho, 2 fallido; sin él, aún sin mejorar)
    // (con is=: customElements.define('x-y', C, {extends: 'button'}); la definición se guarda igual, con amplia: la
    // etiqueta. __is, el is con que se creó, si no viene del atributo)
    var ce = {n: 0, amplias: 0, defs: Object.create(null), clases: new Map(), esperas: Object.create(null), definiendo: false, doc: document};
    // (cada ventana tiene su registro: ce es el de la página; el de un marco, en su documento)
    function ce_registro(doc) { return doc === document ? ce : doc && doc.__registro || null; }
    function errorDom(m, n) { if (typeof g.DOMException == "function") return new g.DOMException(m, n); var e = new Error(m); e.name = n; return e; }
    function ce_llamar(f, el, args) { try { f.apply(el, args); } catch (e) { reportar(e); } }
    function ce_poner(el, k, v) { Object.defineProperty(el, k, {value: v, writable: true, configurable: true}); }
    function ce_def(el) {
        if (el.__cedef) return el.__cedef;
        var n = el.localName, propio = n.indexOf('-') > 0, reg, d;
        if (!propio && !ce.amplias) return null;
        reg = ce_registro(el.ownerDocument);
        if (!reg || el.namespaceURI != 'http://www.w3.org/1999/xhtml') return null;
        d = reg.defs[n];
        if (d) return d.amplia ? null : d;
        if (!ce.amplias) return null;
        var is = el.__is !== undefined ? el.__is : el.getAttribute('is');
        d = is ? reg.defs[is] : null;
        return d && d.amplia === n ? d : null;
    }
    // n y los elementos de dentro, en el orden del árbol con las sombras (cada anfitrión, lo de su sombra y luego sus
    // hijos, como dice el DOM); lo de dentro de un <template> no cuenta (es inerte). (Sin lo de las sombras, lo de
    // dentro de una no se enteraba de que su anfitrión entraba o salía: YouTube pintaba la cabecera de un canal tres
    // veces, sin quitar la de antes)
    function ce_todos(n) {
        var t = n.nodeType;
        if (t != 1 && t != 11 && t != 9) return [];
        if (t == 1 && n.parentElement && n.parentElement.closest('template')) return [];
        var l = n.querySelectorAll('*'), hay = l.length && n.querySelector('template'), r = [];
        function con(e) {
            r.push(e);
            if (haySombras && e.__sombra) { var s = ce_todos(e.__sombra); for (var k = 0; k < s.length; k++) r.push(s[k]); }
        }
        if (t == 1) con(n);
        for (var i = 0; i < l.length; i++) if (!hay || !l[i].closest('template')) con(l[i]);
        return r;
    }
    // Mejorar un elemento (HTML, "upgrade an element"): a su cola, los atributos que ya tiene y la conexión; luego, su
    // constructor (super() da el que está arriba en la pila de su definición); si falla, se queda como estaba
    function ce_mejorar(el) {
        var d = el.__ce === undefined && ce_def(el);
        if (!d) return;
        ce_poner(el, '__ce', 0);
        ce_poner(el, '__cedef', d);
        var q = [], i;
        if (d.atributos) for (i = 0; i < el.attributes.length; i++) {
            var a = el.attributes[i];
            if (d.atributos.indexOf(a.localName) >= 0) q.push([d.cambio, [a.localName, null, a.value, a.namespaceURI || null]]);
        }
        if (d.con && el.isConnected) q.push([d.con, []]);
        d.pila.push(el);
        try {
            if (d.sinSombra && el.__sombra) throw errorDom('The element already has a shadow root though it is disabled', 'NotSupportedError');
            if (new d.clase() !== el) throw new TypeError('The custom element constructor did not produce the element being upgraded');
        } catch (e) { d.pila.pop(); el.__ce = 2; if (el.__cola) el.__cola.length = 0; reportar(e); return; }
        d.pila.pop();
        el.__ce = 1;
        if (el.__cola) q = q.concat(el.__cola.splice(0));
        if (q.length) { if (!el.__cola) ce_poner(el, '__cola', q); else el.__cola.push.apply(el.__cola, q); ce_vaciar([el]); }
    }
    // Las reacciones van a la cola de cada elemento, todas a la vez, y luego se vacían en orden, como dice el DOM. Si
    // la de uno mueve a otro que aún esperaba la suya (el connectedCallback de un contenedor que reordena sus hijos),
    // el movido recibe lo que le toca en su orden y la reacción de antes no se repite. Antes se llamaban según se
    // recorría una lista hecha de antemano: en YouTube, tp-yt-app-header-layout movía la cabecera de un canal dos
    // veces en su connectedCallback y luego la lista le daba otro connectedCallback seguido: la pintaba tres veces.
    function ce_encolar(e, f, args, lista) {
        if (!e.__cola) ce_poner(e, '__cola', []);
        e.__cola.push([f, args]);
        lista.push(e);
    }
    function ce_vaciar(lista) {
        for (var i = 0; i < lista.length; i++) {
            var e = lista[i], q = e.__cola;
            while (q.length) { var r = q.shift(); ce_llamar(r[0], e, r[1]); }
        }
    }
    function ce_mejorar_reaccion() { ce_mejorar(this); }
    // metido en el árbol (con: en un documento) o recién hecho por el analizador (frescos: innerHTML, cloneNode). Solo se
    // mejoran los de un documento que se ve (los de createHTMLDocument o un <template>, no)
    function ce_puestos(n, con, frescos, lista) {
        var mia = lista || [];
        ce_todos(n).forEach(function (e) {
            if (e.__ce === undefined) { if ((con || frescos) && ce_def(e)) ce_encolar(e, ce_mejorar_reaccion, [], mia); }
            else if (con && e.__ce === 1) { var d = ce_def(e); if (d && d.con) ce_encolar(e, d.con, [], mia); }
        });
        if (!lista) ce_vaciar(mia);
    }
    // sacado del documento
    function ce_quitados(n, lista) {
        var mia = lista || [];
        ce_todos(n).forEach(function (e) {
            if (e.__ce !== 1) return;
            var d = ce_def(e);
            if (d && d.des) ce_encolar(e, d.des, [], mia);
        });
        if (!lista) ce_vaciar(mia);
    }
    // pasado de un documento a otro
    function ce_adoptados(n, viejo, nuevo, lista) {
        ce_todos(n).forEach(function (e) {
            if (e.__ce !== 1) return;
            var d = ce_def(e);
            if (d && d.adop) ce_encolar(e, d.adop, [viejo, nuevo], lista);
        });
    }
    function ce_atributo(el, a, viejo, ns, nuevo) {
        if (el.__ce !== 1) return;
        var d = ce_def(el);
        if (!d || !d.atributos || d.atributos.indexOf(a) < 0) return;
        var l = [];
        ce_encolar(el, d.cambio, [a, viejo, nuevo !== undefined ? nuevo : el.getAttribute(a), ns || null], l);
        ce_vaciar(l);
    }
    // Las clases de HTML como base de una clase: super() da el elemento que se está mejorando, o uno nuevo con su
    // etiqueta. La base tiene que ser la suya: HTMLElement, o la de la etiqueta ampliada
    var crearElemento = document.createElement;
    // (la de verdad: el adaptador de YouTube y el de GitHub ponen otra HTMLElement que llama a esta)
    var HTML_BASE = g.HTMLElement;
    ce_construir = function (nt, F) {
        var d = ce.clases.get(nt), el, p = d && d.pila;
        if (!d || (d.amplia ? F === HTML_BASE && SIN_CLASE.indexOf(' ' + d.amplia + ' ') < 0 : F !== HTML_BASE)) throw new TypeError('Illegal constructor');
        var proto = nt.prototype;
        if (proto === null || typeof proto != 'object' && typeof proto != 'function') proto = N;
        if (p.length) {
            el = p[p.length - 1];
            if (el === null) throw new TypeError('This instance is already constructed');
            Object.setPrototypeOf(el, proto);
            p[p.length - 1] = null;
            return el;
        }
        el = crearElemento.call(document, d.amplia || d.nombre);
        if (d.reg.doc !== document) ce_poner(el, '__doc', d.reg.doc);
        if (d.amplia) { if (!(el instanceof F)) throw new TypeError('Illegal constructor'); ce_poner(el, '__is', d.nombre); }
        Object.setPrototypeOf(el, proto);
        ce_poner(el, '__ce', 1);
        ce_poner(el, '__cedef', d);
        return el;
    };
    document.createElement = function (n, op) {
        var is = op && typeof op == 'object' && op.is !== undefined ? String(op.is) : undefined, el, d;
        if (is !== undefined) {
            el = crearElemento.call(this, n);
            ce_poner(el, '__is', is);
            if (this !== document) ce_poner(el, '__doc', this);
            ce_mejorar(el);
            return el;
        }
        d = ce.n ? ce_registro(this) : null;
        d = d && d.defs[String(n).toLowerCase()];
        if (!d || d.amplia) return crearElemento.call(this, n);
        try {
            el = new d.clase();
            if (!__dashweb_es_nodo(el) || el.nodeType != 1) throw new TypeError('The result must implement HTMLElement');
            var mal = el.attributes.length ? 'The result must not have attributes' : el.firstChild ? 'The result must not have children' :
                el.parentNode ? 'The result must not have a parent' : el.ownerDocument !== this ? 'The result must be in the same document' :
                el.localName != d.nombre ? 'The result must have the same localName' : '';
            if (mal) throw errorDom(mal, 'NotSupportedError');
            return el;
        } catch (e) {
            reportar(e);
            el = crearElemento.call(this, n);
            ce_poner(el, '__ce', 2);
            ce_poner(el, '__desconocido', true);
            return el;
        }
    };
    function CustomElementRegistry() { throw new TypeError('Illegal constructor'); }
    var ce_deReg = new WeakMap();
    function ce_nuevoRegistro(reg) { var o = Object.create(CustomElementRegistry.prototype); ce_deReg.set(o, reg); return o; }
    function ce_deMarco(d) {
        ce_poner(d, '__registro', {defs: Object.create(null), esperas: Object.create(null), definiendo: false, doc: d});
        return ce_nuevoRegistro(d.__registro);
    }
    function ce_este(o) { var reg = ce_deReg.get(o); if (!reg) throw new TypeError('Illegal invocation'); return reg; }
    var CE_NO = / (annotation-xml|color-profile|font-face|font-face-src|font-face-uri|font-face-format|font-face-name|missing-glyph) /;
    function ce_nombre(n) { return /^[a-z][^A-Z\t\n\f\r \0\/>]*$/.test(n) && n.indexOf('-') > 0 && !CE_NO.test(' ' + n + ' '); }
    function ce_constructor(f) {
        if (typeof f != 'function') return false;
        try { new (new Proxy(f, {construct: function () { return {}; }}))(); return true; } catch (e) { return false; }
    }
    CustomElementRegistry.prototype.define = function define(nombre, clase, op) {
        if (arguments.length < 2) throw new TypeError("Failed to execute 'define' on 'CustomElementRegistry': 2 arguments required");
        var reg = ce_este(this);
        nombre = String(nombre);
        if (!ce_constructor(clase)) throw new TypeError("Failed to execute 'define' on 'CustomElementRegistry': parameter 2 is not a constructor");
        if (!ce_nombre(nombre)) throw errorDom('"' + nombre + '" is not a valid custom element name', 'SyntaxError');
        if (reg.defs[nombre]) throw errorDom('the name "' + nombre + '" has already been used with this registry', 'NotSupportedError');
        if (ce.clases.has(clase)) throw errorDom('this constructor has already been used with this registry', 'NotSupportedError');
        var ext = op && op.extends !== undefined ? String(op.extends) : null;
        if (ext !== null) {
            if (ce_nombre(ext)) throw errorDom('"' + ext + '" is a valid custom element name', 'NotSupportedError');
            if (crearElemento.call(document, ext) instanceof g.HTMLUnknownElement) throw errorDom('"' + ext + '" is an HTMLUnknownElement', 'NotSupportedError');
        }
        if (reg.definiendo) throw errorDom('A custom element is already being defined', 'NotSupportedError');
        reg.definiendo = true;
        try {
            var p = clase.prototype;
            if (p === null || typeof p != 'object' && typeof p != 'function') throw new TypeError("Failed to execute 'define' on 'CustomElementRegistry': the prototype is not an object");
            var f = function (k) {
                var v = p[k];
                if (v === undefined) return null;
                if (typeof v != 'function') throw new TypeError("Failed to execute 'define' on 'CustomElementRegistry': " + k + " is not a function");
                return v;
            };
            var lista = function (k) {
                var v = clase[k];
                if (v === undefined) return [];
                if (v === null || typeof v != 'object' && typeof v != 'function' || typeof v[Symbol.iterator] != 'function') throw new TypeError("Failed to execute 'define' on 'CustomElementRegistry': " + k + " is not a sequence");
                return Array.from(v, String);
            };
            var d = {reg: reg, nombre: nombre, clase: clase, amplia: ext, pila: [], con: f('connectedCallback'), des: f('disconnectedCallback'),
                     adop: f('adoptedCallback'), cambio: f('attributeChangedCallback'), atributos: null};
            if (d.cambio) d.atributos = lista('observedAttributes');
            var no = lista('disabledFeatures');
            d.sinSombra = no.indexOf('shadow') >= 0; d.sinInternos = no.indexOf('internals') >= 0;
            d.formulario = !!clase.formAssociated;
            if (d.formulario) { d.fAsociado = f('formAssociatedCallback'); d.fReiniciar = f('formResetCallback'); d.fInactivo = f('formDisabledCallback'); f('formStateRestoreCallback'); }
        } finally { reg.definiendo = false; }
        reg.defs[nombre] = d; ce.clases.set(clase, d); ce.n++;
        if (ext) ce.amplias++;
        g.__dashweb_definido(nombre);
        var l = [];
        ce_todos(reg.doc).forEach(function (e) { if (e.__ce === undefined && ce_def(e) === d) ce_encolar(e, ce_mejorar_reaccion, [], l); });
        ce_vaciar(l);
        var w = reg.esperas[nombre];
        if (w) { delete reg.esperas[nombre]; w.listo(clase); }
    };
    CustomElementRegistry.prototype.get = function get(nombre) { var d = ce_este(this).defs[String(nombre)]; return d ? d.clase : undefined; };
    CustomElementRegistry.prototype.getName = function getName(clase) {
        if (!ce_constructor(clase)) throw new TypeError("Failed to execute 'getName' on 'CustomElementRegistry': parameter 1 is not a constructor");
        var d = ce.clases.get(clase); return d && d.reg === ce_este(this) ? d.nombre : null;
    };
    CustomElementRegistry.prototype.whenDefined = function whenDefined(nombre) {
        var reg = ce_este(this);
        nombre = String(nombre);
        if (!ce_nombre(nombre)) return Promise.reject(errorDom('"' + nombre + '" is not a valid custom element name', 'SyntaxError'));
        if (reg.defs[nombre]) return Promise.resolve(reg.defs[nombre].clase);
        var w = reg.esperas[nombre];
        if (!w) { w = reg.esperas[nombre] = {}; w.promesa = new Promise(function (r) { w.listo = r; }); }
        return w.promesa;
    };
    CustomElementRegistry.prototype.upgrade = function upgrade(n) { if (ce.n) ce_puestos(n, false, true); };
    Object.defineProperty(CustomElementRegistry.prototype, Symbol.toStringTag, {value: 'CustomElementRegistry', configurable: true});
    g.CustomElementRegistry = CustomElementRegistry;
    Object.defineProperty(g, 'customElements', {value: ce_nuevoRegistro(ce), configurable: true, enumerable: true, writable: true});
    // === ElementInternals (HTML, 4.13.7): lo que un elemento propio dice de sí mismo sin tocar sus atributos ===
    (function () {
        var secreto = {};
        function ElementInternals(s, el, d) {
            if (s !== secreto) throw new TypeError('Illegal constructor');
            Object.defineProperty(this, '_', {value: {el: el, d: d, aria: Object.create(null), valor: null, val: {}, msj: '', estados: null}});
        }
        var P = ElementInternals.prototype;
        Object.defineProperty(P, Symbol.toStringTag, {value: 'ElementInternals', configurable: true});
        ('role ariaAtomic ariaAutoComplete ariaBrailleLabel ariaBrailleRoleDescription ariaBusy ariaChecked ariaColCount ariaColIndex ' +
         'ariaColIndexText ariaColSpan ariaCurrent ariaDescription ariaDisabled ariaExpanded ariaHasPopup ariaHidden ariaInvalid ' +
         'ariaKeyShortcuts ariaLabel ariaLevel ariaLive ariaModal ariaMultiLine ariaMultiSelectable ariaOrientation ariaPlaceholder ' +
         'ariaPosInSet ariaPressed ariaReadOnly ariaRelevant ariaRequired ariaRoleDescription ariaRowCount ariaRowIndex ariaRowIndexText ' +
         'ariaRowSpan ariaSelected ariaSetSize ariaSort ariaValueMax ariaValueMin ariaValueNow ariaValueText ' +
         'ariaActiveDescendantElement ariaControlsElements ariaDescribedByElements ariaDetailsElements ariaErrorMessageElements ' +
         'ariaFlowToElements ariaLabelledByElements ariaOwnsElements').split(' ').forEach(function (k) {
            var uno = /Element$/.test(k), varios = /Elements$/.test(k);
            Object.defineProperty(P, k, {configurable: true, enumerable: true,
                get: function () { var v = this._.aria[k]; return v === undefined ? null : v; },
                set: function (v) {
                    if (v === null || v === undefined) v = null;
                    else if (uno) { if (!(v instanceof g.Element)) throw new TypeError("Failed to set the '" + k + "' property: not an Element"); }
                    else if (varios) v = Object.freeze(Array.from(v, function (e) { if (!(e instanceof g.Element)) throw new TypeError("Failed to set the '" + k + "' property: not an Element"); return e; }));
                    else v = String(v);
                    this._.aria[k] = v;
                }});
        });
        function leer(k, f) { Object.defineProperty(P, k, {configurable: true, enumerable: true, get: f}); }
        function campo(i) { if (!i._.d.formulario) throw errorDom('The target element is not a form-associated custom element.', 'NotSupportedError'); return i._; }
        leer('shadowRoot', function () { return this._.el.__sombra || null; });
        leer('form', function () { return campo(this).el.closest('form'); });
        leer('labels', function () {
            var el = campo(this).el;
            return Array.from(el.getRootNode().querySelectorAll('label')).filter(function (l) { return l.htmlFor ? l.htmlFor == el.id : l.contains(el); });
        });
        leer('willValidate', function () { var el = campo(this).el; return !el.hasAttribute('disabled') && !el.hasAttribute('readonly') && !el.closest('datalist, fieldset[disabled]'); });
        leer('validationMessage', function () { return campo(this).msj; });
        var MAL = ['valueMissing', 'typeMismatch', 'patternMismatch', 'tooLong', 'tooShort', 'rangeUnderflow', 'rangeOverflow', 'stepMismatch', 'badInput', 'customError'];
        leer('validity', function () {
            var v = campo(this).val, r = Object.create(g.ValidityState ? g.ValidityState.prototype : Object.prototype), bien = true;
            MAL.forEach(function (k) { if (v[k]) bien = false; Object.defineProperty(r, k, {value: !!v[k], enumerable: true}); });
            Object.defineProperty(r, 'valid', {value: bien, enumerable: true});
            return r;
        });
        P.setValidity = function setValidity(v, m, ancla) {
            var s = campo(this), hay = v && MAL.some(function (k) { return v[k]; });
            if (hay && !m) throw new TypeError("Failed to execute 'setValidity' on 'ElementInternals': The second argument should not be empty if one or more flags in the first argument are true.");
            if (ancla !== undefined) {
                if (!(ancla instanceof g.HTMLElement)) throw new TypeError("Failed to execute 'setValidity' on 'ElementInternals': parameter 3 is not of type 'HTMLElement'.");
                if (ancla === s.el || !s.el.contains(ancla) && ancla.getRootNode({composed: true}) !== s.el.getRootNode({composed: true})) throw errorDom('The anchor is not a descendant.', 'NotFoundError');
            }
            s.val = hay ? Object.assign({}, v) : {}; s.msj = hay ? String(m) : '';
        };
        P.checkValidity = P.reportValidity = function () {
            var s = campo(this);
            if (!this.willValidate || this.validity.valid) return true;
            despachar(s.el, new g.Event('invalid', {cancelable: true}));
            return false;
        };
        P.setFormValue = function setFormValue(v) { if (!arguments.length) throw new TypeError("1 argument required"); campo(this).valor = v; };
        // (los estados propios, para :state(); un conjunto de textos)
        class CustomStateSet extends Set {
            constructor(s) { if (s !== secreto) throw new TypeError('Illegal constructor'); super(); }
            add(v) { return super.add(String(v)); }
        }
        Object.defineProperty(CustomStateSet.prototype, Symbol.toStringTag, {value: 'CustomStateSet', configurable: true});
        leer('states', function () { return this._.estados || (this._.estados = new CustomStateSet(secreto)); });
        g.ElementInternals = ElementInternals; g.CustomStateSet = CustomStateSet;
        N.attachInternals = function attachInternals() {
            var d = this.nodeType == 1 && this.__is === undefined && ce_def(this);
            if (!d || d.amplia) throw errorDom("Unable to attach ElementInternals to non-custom elements.", 'NotSupportedError');
            if (d.sinInternos) throw errorDom("ElementInternals is disabled by disabledFeature static field.", 'NotSupportedError');
            if (this.__internos) throw errorDom("ElementInternals for the specified element was already attached.", 'NotSupportedError');
            if (this.__ce !== 0 && this.__ce !== 1) throw errorDom("The attachInternals() function cannot be called prior to the execution of the custom element constructor.", 'NotSupportedError');
            var i = new ElementInternals(secreto, this, d);
            ce_poner(this, '__internos', i);
            return i;
        };
    })();
    // === Los <slot> de una sombra (DOM, 4.2.2.3) ===
    // El que le toca a un hijo de un anfitrión: el primero de su sombra con su nombre (o el que dijo assign, si es a mano)
    function slotDe(n, abierto) {
        var p = n.parentNode, r = p && p.__sombra;
        if (!r || n.nodeType != 1 && n.nodeType != 3 || abierto && r.mode != 'open') return null;
        if (r.slotAssignment == 'manual') { var m = n.__slot; return m && m.getRootNode() === r ? m : null; }
        return slotConNombre(r, n.nodeType == 1 && n.getAttribute('slot') || '');
    }
    function slotConNombre(r, q) {
        var l = r.querySelectorAll('slot');
        for (var i = 0; i < l.length; i++) if ((l[i].getAttribute('name') || '') == q) return l[i];
        return null;
    }
    function asignados(s) {
        var r = s.getRootNode();
        if (!esSombra(r)) return [];
        if (r.slotAssignment == 'manual') return (s.__manual || []).filter(function (n) { return n.parentNode === r.host && n.__slot === s; });
        var q = s.getAttribute('name') || '';
        if (slotConNombre(r, q) !== s) return [];
        return hijos(r.host).filter(function (h) { return h.nodeType == 3 ? q == '' : h.nodeType == 1 && (h.getAttribute('slot') || '') == q; });
    }
    function aplanados(s) {
        var r = s.getRootNode(), l, t = [];
        if (!esSombra(r)) return [];
        l = asignados(s);
        if (!l.length) l = hijos(s).filter(function (h) { return h.nodeType == 1 || h.nodeType == 3; });
        l.forEach(function (h) {
            var hr = h.localName == 'slot' && h.getRootNode();
            if (hr && esSombra(hr)) t = t.concat(aplanados(h)); else t.push(h);
        });
        return t;
    }
    N.assignedNodes = function assignedNodes(o) { return this.localName != 'slot' ? [] : o && o.flatten ? aplanados(this) : asignados(this); };
    N.assignedElements = function assignedElements(o) { return this.assignedNodes(o).filter(function (n) { return n.nodeType == 1; }); };
    N.assign = function assign() {
        var s = this, l = Array.prototype.slice.call(arguments), r = s.getRootNode();
        l.forEach(function (n) { if (!esNodo(n) || n.nodeType != 1 && n.nodeType != 3) throw new TypeError("Failed to execute 'assign' on 'HTMLSlotElement': parameter 1 is not of type '(Element or Text)'"); });
        (s.__manual || []).forEach(function (n) { if (n.__slot === s) n.__slot = null; });
        l = l.filter(function (n, i) { return l.indexOf(n) == i; });
        l.forEach(function (n) {
            var o = n.__slot;
            if (o && o !== s && o.__manual) { o.__manual = o.__manual.filter(function (x) { return x !== n; }); if (o.getRootNode() !== r) sl_avisa(o); }
            ce_poner(n, '__slot', s);
        });
        ce_poner(s, '__manual', l);
        if (esSombra(r)) sl_raiz(r);
    };
    Object.defineProperty(N, 'assignedSlot', {configurable: true, enumerable: true, get: function () {
        return haySombras && (this.nodeType == 1 || this.nodeType == 3) ? slotDe(this, true) : this.nodeType == 1 || this.nodeType == 3 ? null : undefined;
    }});
    // slotchange (DOM, "signal a slot change"): en cuanto cambia lo que le toca a un slot, se apunta, y avisa en una
    // microtarea. Mientras nadie escuche slotchange en la página, las sombras tocadas solo se apuntan y se miran en esa
    // microtarea (quien empiece a escuchar en la misma tarea en que hizo su sombra también recibe el aviso)
    var sl_sucias = [], sl_avisan = [], sl_pedido = false, sl_oyen = false;
    function sl_pedir() { sl_pedido = true; mo_programar(); }
    function sl_raiz(r) {
        if (sl_oyen) sl_reparte(r);
        else if (sl_sucias.indexOf(r) < 0) { sl_sucias.push(r); sl_pedir(); }
    }
    function sl_avisa(x) { if (sl_avisan.indexOf(x) < 0) { sl_avisan.push(x); sl_pedir(); } }
    function sl_oyente() { if (sl_oyen) return; sl_oyen = true; var l = sl_sucias; sl_sucias = []; l.forEach(sl_reparte); }
    // (los hijos de n han cambiado: nodos, los que entran o salen)
    function sl_toca(n, nodos) {
        if (n.__sombra) sl_raiz(n.__sombra);
        var p = n;
        while (p.parentNode) p = p.parentNode;
        if (!esSombra(p)) return;
        // (lo de dentro de un slot al que no le toca nada es lo que enseña: también es un cambio)
        if (n.localName == 'slot' && !asignados(n).length) sl_avisa(n);
        if (nodos.some(function (x) { return x.nodeType == 1 && (x.localName == 'slot' || x.firstChild && x.querySelector('slot')); })) sl_raiz(p);
    }
    function sl_iguales(a, b) { if (a.length != b.length) return false; for (var i = 0; i < a.length; i++) if (a[i] !== b[i]) return false; return true; }
    function sl_reparte(r) {
        var ahora = Array.from(r.querySelectorAll('slot')), antes = r.__slots || [];
        ahora.concat(antes.filter(function (x) { return ahora.indexOf(x) < 0; })).forEach(function (x) {
            var a = asignados(x), v = x.__asignados || [];
            if (sl_iguales(a, v)) return;
            ce_poner(x, '__asignados', a);
            sl_avisa(x);
        });
        ce_poner(r, '__slots', ahora);
    }
    // (los que avisan, al empezar a entregar los cambios; y sus eventos, tras los MutationObserver)
    function sl_tomar() {
        var l = sl_sucias, s;
        sl_sucias = [];
        l.forEach(sl_reparte);
        s = sl_avisan;
        sl_pedido = false; sl_avisan = [];
        return sl_oyen ? s : [];
    }
    function sl_mandar(s) { s.forEach(function (x) { var e = new Ev('slotchange', {bubbles: true}); confiar(e); despachar(x, e); }); }
    // (slot="" de un hijo del anfitrión, o el name de un slot)
    function sl_atributo(n, k) {
        if (k == 'slot') { if (n.parentNode && n.parentNode.__sombra) sl_raiz(n.parentNode.__sombra); return; }
        var r = n.localName == 'slot' && n.getRootNode();
        if (r && esSombra(r)) sl_raiz(r);
    }
    function hijos(n) { return Array.prototype.slice.call(n.childNodes); }
    (function () {
        var appendChild = N.appendChild, insertBefore = N.insertBefore, removeChild = N.removeChild,
            replaceChild = N.replaceChild, setAttribute = N.setAttribute, removeAttribute = N.removeAttribute;
        function r0(el, k) { return el.getAttribute(k); }
        // quitarlo de donde estaba antes de meterlo en otro sitio
        function sacar(c) {
            var p = c.parentNode;
            if (p) { var a = c.previousSibling, s = c.nextSibling;
                     mo_apuntar(p, 'childList', function (r) { r.removedNodes = [c]; r.previousSibling = a; r.nextSibling = s; });
                     mo_sacado(c, p); }
        }
        // (un fragmento que se mete en otro sitio se queda sin sus hijos: un registro con todos)
        function vaciado(f, nodos) {
            if (!nodos.length) return;
            mo_apuntar(f, 'childList', function (r) { r.removedNodes = nodos; });
            nodos.forEach(function (n) { mo_sacado(n, f); });
        }
        // (con customElements: el que se mueve desde el documento se desconecta y, si llega a él, se conecta)
        function meter(padre, c, antes, f) {
            var nuevos = c && c.nodeType == 11 ? hijos(c) : [c], a = antes ? antes.previousSibling : padre.lastChild;
            var estaba = ce.n && c && (c.nodeType != 11 || esSombra(c)) && c.isConnected, dv = ce.n && c ? c.ownerDocument : null, dep = haySombras && c ? c.parentNode : null;
            if (mo_vivos && c) { if (c.nodeType != 11) { if (antes === c) antes = c.nextSibling; if (a === c) a = c.previousSibling; sacar(c); } else vaciado(c, nuevos); }
            var r = f();
            if (mo_vivos && nuevos.length) mo_apuntar(padre, 'childList', function (x) { x.addedNodes = nuevos; x.previousSibling = a; x.nextSibling = antes || null; });
            if (dep) sl_toca(dep, nuevos);
            if (haySombras) sl_toca(padre, nuevos);
            if (ce.n) {
                var l = [], dn = padre.nodeType == 9 ? padre : padre.ownerDocument;
                if (estaba) nuevos.forEach(function (n) { ce_quitados(n, l); });
                if (dv && dv !== dn) nuevos.forEach(function (n) { ce_adoptados(n, dv, dn, l); });
                if (padre.isConnected) nuevos.forEach(function (n) { ce_puestos(n, true, false, l); });
                ce_vaciar(l);
            }
            return r;
        }
        N.appendChild = function (c) {
            if (!mo_vivos && !ce.n && !haySombras) return appendChild.call(this, c);
            var p = this; return meter(p, c, null, function () { return appendChild.call(p, c); });
        };
        N.insertBefore = function (c, antes) {
            if (!mo_vivos && !ce.n && !haySombras) return insertBefore.call(this, c, antes);
            var p = this; return meter(p, c, antes, function () { return insertBefore.call(p, c, antes); });
        };
        N.removeChild = function (c) {
            if (!mo_vivos && !ce.n && !haySombras) return removeChild.call(this, c);
            var a = c.previousSibling, s = c.nextSibling, estaba = ce.n && c.isConnected, r = removeChild.call(this, c);
            if (mo_vivos) { mo_apuntar(this, 'childList', function (x) { x.removedNodes = [c]; x.previousSibling = a; x.nextSibling = s; }); mo_sacado(c, this); }
            if (haySombras) sl_toca(this, [c]);
            if (estaba) ce_quitados(c);
            return r;
        };
        N.replaceChild = function (n, viejo) {
            if (!mo_vivos && !ce.n && !haySombras) return replaceChild.call(this, n, viejo);
            var a = viejo.previousSibling, s = viejo.nextSibling, nuevos = n.nodeType == 11 ? hijos(n) : [n], dv = ce.n ? n.ownerDocument : null, dep = haySombras ? n.parentNode : null;
            var estaban = ce.n ? [viejo, n].filter(function (x) { return x.nodeType != 11 && x.isConnected; }) : [];
            if (mo_vivos && n.nodeType == 11) vaciado(n, nuevos);
            else if (mo_vivos) { if (s === n) s = n.nextSibling; if (a === n) a = n.previousSibling; sacar(n); }
            var r = replaceChild.call(this, n, viejo);
            if (mo_vivos && n !== viejo) mo_sacado(viejo, this);
            if (mo_vivos) mo_apuntar(this, 'childList', function (x) { x.addedNodes = nuevos; x.removedNodes = n === viejo ? [] : [viejo]; x.previousSibling = a; x.nextSibling = s; });
            if (haySombras) { if (dep) sl_toca(dep, nuevos); sl_toca(this, nuevos.concat(viejo)); }
            if (ce.n) {
                var l = [], con = this.isConnected, dn = this.nodeType == 9 ? this : this.ownerDocument;
                estaban.forEach(function (x) { ce_quitados(x, l); });
                if (dv !== dn) nuevos.forEach(function (x) { ce_adoptados(x, dv, dn, l); });
                if (con) nuevos.forEach(function (x) { ce_puestos(x, true, false, l); });
                ce_vaciar(l);
            }
            return r;
        };
        N.setAttribute = function (nombre, v) {
            if (!mo_vivos && !ce.n && !haySombras) return setAttribute.call(this, nombre, v);
            nombre = String(nombre).toLowerCase();
            var viejo = this.getAttribute(nombre), r = setAttribute.call(this, nombre, v);
            if (mo_vivos) mo_apuntar(this, 'attributes', function () {}, nombre, viejo);
            if (haySombras && (nombre == 'slot' || nombre == 'name')) sl_atributo(this, nombre);
            if (ce.n) { var an = mo_ns || this.__ans && this.__ans[nombre]; ce_atributo(this, an ? an.local : nombre, viejo, an && an.ns, r0(this, nombre)); }
            return r;
        };
        N.removeAttribute = function (nombre) {
            if (!mo_vivos && !ce.n && !haySombras || !this.hasAttribute(nombre)) return removeAttribute.call(this, nombre);
            nombre = String(nombre).toLowerCase();
            var viejo = this.getAttribute(nombre), r = removeAttribute.call(this, nombre);
            if (mo_vivos) mo_apuntar(this, 'attributes', function () {}, nombre, viejo);
            if (haySombras && (nombre == 'slot' || nombre == 'name')) sl_atributo(this, nombre);
            if (ce.n) { var an = mo_ns || this.__ans && this.__ans[nombre]; ce_atributo(this, an ? an.local : nombre, viejo, an && an.ns, r0(this, nombre)); }
            return r;
        };
        // las propiedades de C que cambian el árbol, el texto o un atributo
        // (una sola capa por propiedad, que la pila no da para muchas: aquí también lo del prototipo de una clase y que
        // innerHTML en un <template> sustituye su contenido)
        function envolver(prop, hacer, en) {
            en = en || N;
            if (en === N && !Object.getOwnPropertyDescriptor(N, prop)) {
                // (lo que está en los prototipos del texto y los comentarios: data)
                envolver(prop, hacer, proto('#text'));
                envolver(prop, hacer, proto('#comment'));
                return;
            }
            var d = Object.getOwnPropertyDescriptor(en, prop);
            if (!d || !d.set) return;
            var poner = function (v) {
                if (!__dashweb_es_nodo(this)) { Object.defineProperty(this, prop, {value: v, writable: true, enumerable: true, configurable: true}); return; }
                if (prop == 'innerHTML' && this.__contenido && this.localName == 'template') while (this.__contenido.firstChild) this.__contenido.removeChild(this.__contenido.firstChild);
                if (!mo_vivos && !ce.n && !haySombras && !rangos.length) return d.set.call(this, v);
                hacer(this, v, d);
            };
            poner.__seguro = true;
            Object.defineProperty(en, prop, {get: d.get, configurable: true, enumerable: d.enumerable, set: poner});
        }
        // (las vivas: con el texto nuevo, las de dentro del nodo van a su principio, como "replace data" y "replace
        // all"; WPT dom/ranges Range-mutations-dataChange)
        function rangosAlPrincipio(n, todo) {
            if (rangos.length && !vivasQuietas) vivos(function (r) {
                if (r.startContainer === n || (todo && dentroDe(n, r.startContainer))) { r.startContainer = n; r.startOffset = 0; }
                if (r.endContainer === n || (todo && dentroDe(n, r.endContainer))) { r.endContainer = n; r.endOffset = 0; }
            });
        }
        function contenido(n, v, d) {
            if (n.nodeType == 3 || n.nodeType == 4 || n.nodeType == 8) { texto(n, v, d); return; }
            var quitados = hijos(n), estaba = ce.n && n.isConnected;
            if (n.nodeType == 1 || n.nodeType == 11) rangosAlPrincipio(n, true);
            d.set.call(n, v);
            var puestos = hijos(n);
            if (mo_vivos && (quitados.length || puestos.length))
                { mo_apuntar(n, 'childList', function (x) { x.removedNodes = quitados; x.addedNodes = puestos; });
                  quitados.forEach(function (h) { mo_sacado(h, n); }); }
            // (lo que hace el analizador se mejora aunque no esté en el documento)
            if (haySombras) sl_toca(n, quitados.concat(puestos));
            if (ce.n) {
                var l = [];
                if (estaba) quitados.forEach(function (h) { ce_quitados(h, l); });
                puestos.forEach(function (x) { ce_puestos(x, estaba, true, l); });
                ce_vaciar(l);
            }
        }
        function texto(n, v, d) {
            var viejo = n.data;
            d.set.call(n, v);
            rangosAlPrincipio(n, false);
            if (mo_vivos) mo_apuntar(n, 'characterData', function () {}, null, viejo);
        }
        envolver('innerHTML', contenido);
        envolver('textContent', contenido);
        envolver('data', texto);
        envolver('nodeValue', texto);
        [['id', 'id'], ['className', 'class']].forEach(function (p) {
            envolver(p[0], function (n, v, d) {
                var viejo = n.getAttribute(p[1]);
                d.set.call(n, v);
                if (mo_vivos) mo_apuntar(n, 'attributes', function () {}, p[1], viejo);
                if (ce.n) ce_atributo(n, p[1], viejo);
            });
        });
    })();
    // (los que avisan al MutationObserver, para append, before, remove...)
    prim.ins = N.insertBefore; prim.rem = N.removeChild; prim.rep = N.replaceChild;
    // textContent de un documento o un doctype: null, y ponerlo no hace nada; null o undefined, "" (DOMString?);
    // nodeValue de un texto o un comentario, igual; parentElement, solo si el padre es un elemento (no un documento ni
    // un fragmento). WPT Node-textContent, Node-nodeValue, Node-parentElement
    (function () {
        var tc = Object.getOwnPropertyDescriptor(N, 'textContent');
        if (tc && tc.get && tc.set) Object.defineProperty(N, 'textContent', {configurable: true, enumerable: tc.enumerable,
            get: function () { var t = this.nodeType; return t == 9 || t == 10 ? null : tc.get.call(this); },
            set: function (v) { var t = this.nodeType; if (t == 9 || t == 10) return; tc.set.call(this, v == null ? '' : v); }});
        [N, proto('#text'), proto('#comment')].forEach(function (pr) {
            var d = Object.getOwnPropertyDescriptor(pr, 'nodeValue') || Object.getOwnPropertyDescriptor(N, 'nodeValue');
            if (d && d.get && d.set) Object.defineProperty(pr, 'nodeValue', {configurable: true, enumerable: d.enumerable,
                get: d.get, set: function (v) { d.set.call(this, v == null ? '' : v); }});
        });
        var pa = Object.getOwnPropertyDescriptor(N, 'parentNode');
        Object.defineProperty(N, 'parentElement', {configurable: true, enumerable: true, get: function () {
            var p = pa.get.call(this);
            return p && p.nodeType == 1 ? p : null;
        }});
    })();

    // IntersectionObserver de verdad (tarea 37e), con la geometría de la última maqueta: dashweb llama a
    // __dashweb_intersecciones tras maquetar, al desplazar y tras los temporizadores (si hay algo por mirar)
    var vigias = [], vigiaPendiente = false;
    function margen(m, ancho, alto) {
        var p = String(m || '0px').trim().split(/\s+/).map(function (v, i) {
            var n = parseFloat(v) || 0;
            return /%$/.test(v) ? n * (i % 2 ? ancho : alto) / 100 : n;
        });
        if (p.length == 1) p = [p[0], p[0], p[0], p[0]];
        else if (p.length == 2) p = [p[0], p[1], p[0], p[1]];
        else if (p.length == 3) p = [p[0], p[1], p[2], p[1]];
        return p;
    }
    function IntersectionObserver(f, o) {
        if (typeof f != 'function') throw new TypeError("IntersectionObserver: callback is not a function");
        o = o || {};
        this._f = f;
        this.root = o.root || null;
        this.rootMargin = o.rootMargin || '0px 0px 0px 0px';
        var t = o.threshold === undefined ? [0] : [].concat(o.threshold);
        this.thresholds = t.map(Number).sort(function (a, b) { return a - b; });
        this._lista = [];
        this._estado = [];
        this._cola = [];
        vigias.push(this);
    }
    IntersectionObserver.prototype.observe = function (el) {
        if (!el || this._lista.indexOf(el) >= 0) return;
        this._lista.push(el);
        this._estado.push(-2);      // (sin mirar: la primera vez se avisa siempre, como los navegadores)
        vigiaPendiente = true;
    };
    IntersectionObserver.prototype.unobserve = function (el) {
        var i = this._lista.indexOf(el);
        if (i >= 0) { this._lista.splice(i, 1); this._estado.splice(i, 1); }
    };
    IntersectionObserver.prototype.disconnect = function () { this._lista = []; this._estado = []; };
    IntersectionObserver.prototype.takeRecords = function () { var c = this._cola; this._cola = []; return c; };
    IntersectionObserver.prototype._mirar = function (ahora) {
        var v = vista(), raiz = {left: 0, top: 0, right: v.ancho, bottom: v.alto};
        if (this.root && this.root.getBoundingClientRect) {
            var rr = this.root.getBoundingClientRect();
            raiz = {left: rr.left, top: rr.top, right: rr.right, bottom: rr.bottom};
        }
        var m = margen(this.rootMargin, raiz.right - raiz.left, raiz.bottom - raiz.top);
        raiz = {left: raiz.left - m[3], top: raiz.top - m[0], right: raiz.right + m[1], bottom: raiz.bottom + m[2]};
        var entradas = [];
        for (var i = 0; i < this._lista.length; i++) {
            var el = this._lista[i], r = el.getBoundingClientRect(), visto = el.isConnected && __dashweb_caja(el) !== null;
            var x0 = Math.max(r.left, raiz.left), y0 = Math.max(r.top, raiz.top),
                x1 = Math.min(r.right, raiz.right), y1 = Math.min(r.bottom, raiz.bottom);
            var cruza = visto && x0 <= x1 && y0 <= y1, area = r.width * r.height, inter = cruza ? (x1 - x0) * (y1 - y0) : 0;
            var razon = !cruza ? 0 : area > 0 ? inter / area : 1;
            // el umbral que se ha pasado (-1: ninguno; con threshold 0, basta con cruzar)
            var nivel = -1;
            for (var k = 0; k < this.thresholds.length; k++)
                if (cruza && (razon >= this.thresholds[k] || (this.thresholds[k] == 0 && cruza))) nivel = k;
            if (nivel != this._estado[i]) {
                this._estado[i] = nivel;
                entradas.push(new IntersectionObserverEntry({target: el, time: ahora, isIntersecting: cruza, intersectionRatio: razon,
                               boundingClientRect: r, rootBounds: rect(raiz.left, raiz.top, raiz.right - raiz.left, raiz.bottom - raiz.top),
                               intersectionRect: cruza ? rect(x0, y0, x1 - x0, y1 - y0) : rect(0, 0, 0, 0)}));
            }
        }
        if (entradas.length) {
            this._cola = this._cola.concat(entradas);
            var todas = this.takeRecords();
            try { this._f.call(this, todas, this); } catch (e) { console.error(e); }
        }
    };
    g.IntersectionObserver = IntersectionObserver;
    // (con sus campos en el prototipo: el polyfill de IntersectionObserver de YouTube y otros mira
    // "intersectionRatio" in IntersectionObserverEntry.prototype, y si no, se pone encima del de verdad)
    function IntersectionObserverEntry(o) {
        o = o || {};
        for (var k in o) this[k] = o[k];
    }
    ['time', 'rootBounds', 'boundingClientRect', 'intersectionRect', 'isIntersecting', 'intersectionRatio', 'target'].forEach(function (k) {
        IntersectionObserverEntry.prototype[k] = k == 'isIntersecting' ? false : k == 'intersectionRatio' || k == 'time' ? 0 : null;
    });
    g.IntersectionObserverEntry = IntersectionObserverEntry;
    // ResizeObserver (tarea 48a): tras cada maqueta, el tamaño de lo observado; si cambió (la primera vez, siempre),
    // la llamada con sus entradas (las estrellas de tachyon.freemem.space miden su <canvas> así: antes de la maqueta
    // su tamaño no vale)
    var medidores = [];
    function ResizeObserver(f) {
        if (typeof f != 'function') throw new TypeError("ResizeObserver: callback is not a function");
        this._f = f;
        this._lista = [];
        this._tam = [];
        medidores.push(this);
    }
    ResizeObserver.prototype.observe = function (el) {
        if (!el || this._lista.indexOf(el) >= 0) return;
        this._lista.push(el);
        this._tam.push(null);
        vigiaPendiente = true;
    };
    ResizeObserver.prototype.unobserve = function (el) {
        var i = this._lista.indexOf(el);
        if (i >= 0) { this._lista.splice(i, 1); this._tam.splice(i, 1); }
    };
    ResizeObserver.prototype.disconnect = function () { this._lista = []; this._tam = []; };
    ResizeObserver.prototype._mirar = function () {
        var entradas = [];
        for (var i = 0; i < this._lista.length; i++) {
            var el = this._lista[i];
            if (!el.isConnected || __dashweb_caja(el) === null) continue;
            var r = el.getBoundingClientRect(), t = this._tam[i];
            if (t && t[0] == r.width && t[1] == r.height) continue;
            this._tam[i] = [r.width, r.height];
            var caja = [{inlineSize: r.width, blockSize: r.height}];
            entradas.push({target: el, contentRect: rect(0, 0, r.width, r.height), borderBoxSize: caja,
                           contentBoxSize: caja, devicePixelContentBoxSize: caja});
        }
        if (entradas.length) { try { this._f.call(this, entradas, this); } catch (e) { console.error(e); } }
    };
    g.ResizeObserver = ResizeObserver;
    // todo = true: mirarlos todos (tras maquetar o desplazar); si no, solo si alguien llamó a observe
    g.__dashweb_intersecciones = function (todo) {
        if ((!vigias.length && !medidores.length) || (!todo && !vigiaPendiente) || __dashweb_caja(document.documentElement) === null) return;
        vigiaPendiente = false;
        var ahora = __dashweb_reloj();
        medidores.slice().forEach(function (o) { if (o._lista.length) o._mirar(); });
        vigias.slice().forEach(function (o) { if (o._lista.length) o._mirar(ahora); });
    };
    g.Image = function (w, h) { var i = document.createElement('img'); if (w) i.width = w; if (h) i.height = h; return i; };
    g.Option = function (t, v, d, s) {
        var o = document.createElement('option');
        if (t !== undefined && String(t) !== '') o.textContent = t;
        if (v !== undefined) o.setAttribute('value', v);
        if (d) o.setAttribute('selected', '');
        if (!s != !d) o.selected = !!s;
        return o;
    };
    g.Option.prototype = proto('option');
    var B64 = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/';
    g.btoa = function (s) {
        s = String(s);
        var r = '';
        for (var i = 0; i < s.length; i += 3) {
            var a = s.charCodeAt(i), b = s.charCodeAt(i + 1), c = s.charCodeAt(i + 2);
            r += B64[a >> 2] + B64[(a & 3) << 4 | (b >> 4 || 0)] +
                 (i + 1 < s.length ? B64[(b & 15) << 2 | (c >> 6 || 0)] : '=') + (i + 2 < s.length ? B64[c & 63] : '=');
        }
        return r;
    };
    g.atob = function (s) {
        s = String(s).replace(/[^A-Za-z0-9+/]/g, '');
        var r = '', bits = 0, n = 0;
        for (var i = 0; i < s.length; i++) {
            bits = bits << 6 | B64.indexOf(s[i]);
            n += 6;
            if (n >= 8) { n -= 8; r += String.fromCharCode(bits >> n & 255); }
        }
        return r;
    };
    // TextEncoder y TextDecoder (UTF-8; TextDecoder también UTF-16LE y Latin-1): las webs de hoy los usan al
    // empezar (el webpack de Next.js, p. ej.)
    function utf8(s, destino) {
        // UTF-8 de s en un Uint8Array: en destino (encodeInto: solo los caracteres enteros que caben) o en uno nuevo
        // del tamaño justo. Dos pasadas, sin listas intermedias (los datos de una página pueden medir megas).
        var n = s.length, limite = destino ? destino.length : Infinity, total = 0, i, c, d;
        for (i = 0; i < n; i++) {
            c = s.charCodeAt(i);
            var k = c < 0x80 ? 1 : c < 0x800 ? 2 : 3, u = 1;
            if (c >= 0xD800 && c < 0xDC00 && i + 1 < n && (d = s.charCodeAt(i + 1)) >= 0xDC00 && d < 0xE000) { k = 4; u = 2; }
            if (total + k > limite) break;
            total += k;
            i += u - 1;
        }
        var leidos = i, b = destino || new Uint8Array(total), p = 0;
        for (i = 0; i < leidos; i++) {
            c = s.charCodeAt(i);
            if (c < 0x80) { b[p++] = c; continue; }
            if (c < 0x800) { b[p++] = 0xC0 | c >> 6; b[p++] = 0x80 | c & 63; continue; }
            if (c >= 0xD800 && c < 0xE000) {
                if (c < 0xDC00 && i + 1 < n && (d = s.charCodeAt(i + 1)) >= 0xDC00 && d < 0xE000) {
                    c = 0x10000 + ((c - 0xD800) << 10) + (d - 0xDC00);
                    i++;
                    b[p++] = 0xF0 | c >> 18; b[p++] = 0x80 | c >> 12 & 63; b[p++] = 0x80 | c >> 6 & 63; b[p++] = 0x80 | c & 63;
                    continue;
                }
                c = 0xFFFD;
            }
            b[p++] = 0xE0 | c >> 12; b[p++] = 0x80 | c >> 6 & 63; b[p++] = 0x80 | c & 63;
        }
        return {b: b, leidos: leidos, escritos: total};
    }
    function TextEncoder() {}
    TextEncoder.prototype.encoding = 'utf-8';
    TextEncoder.prototype.encode = function (s) {
        s = s === undefined ? '' : String(s);
        return new Uint8Array(__dashweb_utf8(s));
    };
    TextEncoder.prototype.encodeInto = function (s, destino) {
        if (!(destino instanceof Uint8Array)) throw new TypeError("Failed to execute 'encodeInto' on 'TextEncoder': parameter 2 is not of type 'Uint8Array'.");
        var r = utf8(String(s), destino);
        return {read: r.leidos, written: r.escritos};
    };
    // (WHATWG Encoding: las etiquetas de lo que se sabe leer, de encodings.json)
    var ENC_ETIQUETAS = {"866":"ibm866","unicode-1-1-utf-8":"utf-8","unicode11utf8":"utf-8","unicode20utf8":"utf-8","utf-8":"utf-8","utf8":"utf-8","x-unicode20utf8":"utf-8","cp866":"ibm866","csibm866":"ibm866","ibm866":"ibm866","csisolatin2":"iso-8859-2","iso-8859-2":"iso-8859-2","iso-ir-101":"iso-8859-2","iso8859-2":"iso-8859-2","iso88592":"iso-8859-2","iso_8859-2":"iso-8859-2","iso_8859-2:1987":"iso-8859-2","l2":"iso-8859-2","latin2":"iso-8859-2","csisolatin3":"iso-8859-3","iso-8859-3":"iso-8859-3","iso-ir-109":"iso-8859-3","iso8859-3":"iso-8859-3","iso88593":"iso-8859-3","iso_8859-3":"iso-8859-3","iso_8859-3:1988":"iso-8859-3","l3":"iso-8859-3","latin3":"iso-8859-3","csisolatin4":"iso-8859-4","iso-8859-4":"iso-8859-4","iso-ir-110":"iso-8859-4","iso8859-4":"iso-8859-4","iso88594":"iso-8859-4","iso_8859-4":"iso-8859-4","iso_8859-4:1988":"iso-8859-4","l4":"iso-8859-4","latin4":"iso-8859-4","csisolatincyrillic":"iso-8859-5","cyrillic":"iso-8859-5","iso-8859-5":"iso-8859-5","iso-ir-144":"iso-8859-5","iso8859-5":"iso-8859-5","iso88595":"iso-8859-5","iso_8859-5":"iso-8859-5","iso_8859-5:1988":"iso-8859-5","arabic":"iso-8859-6","asmo-708":"iso-8859-6","csiso88596e":"iso-8859-6","csiso88596i":"iso-8859-6","csisolatinarabic":"iso-8859-6","ecma-114":"iso-8859-6","iso-8859-6":"iso-8859-6","iso-8859-6-e":"iso-8859-6","iso-8859-6-i":"iso-8859-6","iso-ir-127":"iso-8859-6","iso8859-6":"iso-8859-6","iso88596":"iso-8859-6","iso_8859-6":"iso-8859-6","iso_8859-6:1987":"iso-8859-6","csisolatingreek":"iso-8859-7","ecma-118":"iso-8859-7","elot_928":"iso-8859-7","greek":"iso-8859-7","greek8":"iso-8859-7","iso-8859-7":"iso-8859-7","iso-ir-126":"iso-8859-7","iso8859-7":"iso-8859-7","iso88597":"iso-8859-7","iso_8859-7":"iso-8859-7","iso_8859-7:1987":"iso-8859-7","sun_eu_greek":"iso-8859-7","csiso88598e":"iso-8859-8","csisolatinhebrew":"iso-8859-8","hebrew":"iso-8859-8","iso-8859-8":"iso-8859-8","iso-8859-8-e":"iso-8859-8","iso-ir-138":"iso-8859-8","iso8859-8":"iso-8859-8","iso88598":"iso-8859-8","iso_8859-8":"iso-8859-8","iso_8859-8:1988":"iso-8859-8","visual":"iso-8859-8","csiso88598i":"iso-8859-8-i","iso-8859-8-i":"iso-8859-8-i","logical":"iso-8859-8-i","csisolatin6":"iso-8859-10","iso-8859-10":"iso-8859-10","iso-ir-157":"iso-8859-10","iso8859-10":"iso-8859-10","iso885910":"iso-8859-10","l6":"iso-8859-10","latin6":"iso-8859-10","iso-8859-13":"iso-8859-13","iso8859-13":"iso-8859-13","iso885913":"iso-8859-13","iso-8859-14":"iso-8859-14","iso8859-14":"iso-8859-14","iso885914":"iso-8859-14","csisolatin9":"iso-8859-15","iso-8859-15":"iso-8859-15","iso8859-15":"iso-8859-15","iso885915":"iso-8859-15","iso_8859-15":"iso-8859-15","l9":"iso-8859-15","iso-8859-16":"iso-8859-16","cskoi8r":"koi8-r","koi":"koi8-r","koi8":"koi8-r","koi8-r":"koi8-r","koi8_r":"koi8-r","koi8-ru":"koi8-u","koi8-u":"koi8-u","csmacintosh":"macintosh","mac":"macintosh","macintosh":"macintosh","x-mac-roman":"macintosh","dos-874":"windows-874","iso-8859-11":"windows-874","iso8859-11":"windows-874","iso885911":"windows-874","tis-620":"windows-874","windows-874":"windows-874","cp1250":"windows-1250","windows-1250":"windows-1250","x-cp1250":"windows-1250","cp1251":"windows-1251","windows-1251":"windows-1251","x-cp1251":"windows-1251","ansi_x3.4-1968":"windows-1252","ascii":"windows-1252","cp1252":"windows-1252","cp819":"windows-1252","csisolatin1":"windows-1252","ibm819":"windows-1252","iso-8859-1":"windows-1252","iso-ir-100":"windows-1252","iso8859-1":"windows-1252","iso88591":"windows-1252","iso_8859-1":"windows-1252","iso_8859-1:1987":"windows-1252","l1":"windows-1252","latin1":"windows-1252","us-ascii":"windows-1252","windows-1252":"windows-1252","x-cp1252":"windows-1252","cp1253":"windows-1253","windows-1253":"windows-1253","x-cp1253":"windows-1253","cp1254":"windows-1254","csisolatin5":"windows-1254","iso-8859-9":"windows-1254","iso-ir-148":"windows-1254","iso8859-9":"windows-1254","iso88599":"windows-1254","iso_8859-9":"windows-1254","iso_8859-9:1989":"windows-1254","l5":"windows-1254","latin5":"windows-1254","windows-1254":"windows-1254","x-cp1254":"windows-1254","cp1255":"windows-1255","windows-1255":"windows-1255","x-cp1255":"windows-1255","cp1256":"windows-1256","windows-1256":"windows-1256","x-cp1256":"windows-1256","cp1257":"windows-1257","windows-1257":"windows-1257","x-cp1257":"windows-1257","cp1258":"windows-1258","windows-1258":"windows-1258","x-cp1258":"windows-1258","x-mac-cyrillic":"x-mac-cyrillic","x-mac-ukrainian":"x-mac-cyrillic","unicodefffe":"utf-16be","utf-16be":"utf-16be","csunicode":"utf-16le","iso-10646-ucs-2":"utf-16le","ucs-2":"utf-16le","unicode":"utf-16le","unicodefeff":"utf-16le","utf-16":"utf-16le","utf-16le":"utf-16le","x-user-defined":"x-user-defined"};
    // (las etiquetas de lo que no se sabe leer, para characterSet: nombre:etiquetas;...; se abren al usarlas)
    var ENC_MAS = 'GBK:chinese,csgb2312,csiso58gb231280,gb2312,gb_2312,gb_2312-80,gbk,iso-ir-58,x-gbk;gb18030:gb18030;Big5:big5,big5-hkscs,cn-big5,csbig5,x-x-big5;EUC-JP:cseucpkdfmtjapanese,euc-jp,x-euc-jp;ISO-2022-JP:csiso2022jp,iso-2022-jp;Shift_JIS:csshiftjis,ms932,ms_kanji,shift-jis,shift_jis,sjis,windows-31j,x-sjis;EUC-KR:cseuckr,csksc56011987,euc-kr,iso-ir-149,korean,ks_c_5601-1987,ks_c_5601-1989,ksc5601,ksc_5601,windows-949;replacement:csiso2022kr,hz-gb-2312,iso-2022-cn,iso-2022-cn-ext,iso-2022-kr,replacement', encMas = null;
    // El characterSet de un documento por la etiqueta de su Content-Type o de su <meta charset> (Encoding, "get an
    // encoding"; HTML: UTF-16 da UTF-8 y x-user-defined windows-1252); null si no es ninguna
    function encDoc(et) {
        var t = String(et).replace(/^[\t\n\f\r ]+|[\t\n\f\r ]+$/g, '').toLowerCase(), n = null;
        if (Object.prototype.hasOwnProperty.call(ENC_ETIQUETAS, t)) {
            n = ENC_ETIQUETAS[t];
            if (/^(utf|ibm|iso|koi)/.test(n)) n = n.toUpperCase();
        } else {
            if (!encMas) {
                encMas = Object.create(null);
                ENC_MAS.split(';').forEach(function (q) { var p = q.split(':'); p[1].split(',').forEach(function (l) { encMas[l] = p[0]; }); });
            }
            n = encMas[t] || null;
        }
        if (n == 'UTF-16BE' || n == 'UTF-16LE') n = 'UTF-8';
        if (n == 'x-user-defined') n = 'windows-1252';
        return n;
    }
    // (las tablas de un byte, de indexes.json, comprimidas: cada código en base 36, "+k" los k siguientes de uno en uno,
    // "-" sin carácter; se abren la primera vez que se usan: de 26 a 6 KB de preludio, tarea 61)
    var ENC_UN_BYTE = {
        "ibm866": 'sw,+1b,7f5,+2,7b6,7c4,7dt,7du,7di,7dh,7dv,7dd,7dj,7dp,7do,7dn,7bk,7bo,7ck,7cc,7bw,7b4,7cs,7dq,7dr,7dm,7dg,7e1,7dy,7ds,7dc,7e4,7dz,7e0,7dw,7dx,7dl,7dk,7de,7df,7e3,7e2,7bs,7bg,7ew,7es,7f0,7f4,7eo,u8,+f,sh,up,sk,us,sn,uv,su,v2,4w,6qh,53,6qi,6ja,4k,7fk,4g',
        "iso-8859-2": '3k,+w,78,k8,8x,4k,8t,9m,4n,4o,9s,9q,9w,ah,4t,al,aj,4w,79,kb,8y,50,8u,9n,jr,54,9t,9r,9x,ai,kd,am,ak,9g,5d,5e,76,5g,8p,7a,5j,7g,5l,7s,5n,7u,5p,5q,7i,7k,8z,93,5v,5w,9c,5y,5z,9k,a6,62,a8,64,65,9u,67,9h,69,6a,77,6c,8q,7b,6f,7h,6h,7t,6j,7v,6l,6m,7j,7l,90,94,6r,6s,9d,6u,6v,9l,a7,6y,a9,70,71,9v,k9',
        "iso-8859-3": '3k,+w,86,k8,4j,4k,-,84,4n,4o,8g,9q,7y,8k,4t,-,aj,4w,87,4y,+3,85,53,54,8h,9r,7z,8l,59,-,ak,5c,+2,-,5g,7e,7c,5j,+8,-,5t,+3,80,5y,5z,7w,61,+3,a4,9o,67,+3,-,6c,7f,7d,6f,+8,-,6p,+3,81,6u,6v,7x,6x,+3,a5,9p,k9',
        "iso-8859-4": '3k,+w,78,8o,9i,4k,88,8r,4n,4o,9s,7m,82,9y,4t,al,4v,4w,79,kb,9j,50,89,8s,jr,54,9t,7n,83,9z,96,am,97,74,5d,+5,8e,7g,5l,7s,5n,7q,5p,5q,8a,7k,91,98,8m,5w,+4,aa,62,+2,a0,a2,67,75,69,+5,8f,7h,6h,7t,6j,7r,6l,6m,8b,7l,92,99,8n,6s,+4,ab,6y,+2,a1,a3,k9',
        "iso-8859-5": '3k,+w,sh,+b,4t,su,+1t,6ja,up,+b,4n,v2,v3',
        "iso-8859-6": '3k,+w,-,-,-,4k,-,-,-,-,-,-,-,170,4t,-,-,-,-,-,-,-,-,-,-,-,-,-,17f,-,-,-,17j,-,17l,+p,-,-,-,-,-,18g,+i,-,-,-,-,-,-,-,-,-,-,-,-,-',
        "iso-8859-7": '3k,+w,6c8,6c9,4j,6gc,6gf,4m,+3,oq,4r,+2,-,6c5,4w,+3,p0,+2,53,p4,+2,57,p8,59,pa,+j,-,pv,+17,-',
        "iso-8859-8": '3k,+w,-,4i,+7,5z,4r,+e,6v,57,+3,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,-,6c7,15c,+q,-,-,6by,6bz,-',
        "iso-8859-10": '3k,+w,78,7m,82,8a,88,8m,4n,8r,7k,9s,9y,al,4t,a2,96,4w,79,7n,83,8b,89,8n,53,8s,7l,9t,9z,am,6c5,a3,97,74,5d,+5,8e,7g,5l,7s,5n,7q,5p,+3,91,98,5v,+3,a0,60,aa,62,+5,75,69,+5,8f,7h,6h,7t,6j,7r,6l,+3,92,99,6r,+3,a1,6w,ab,6y,+4,8o',
        "iso-8859-13": '3k,+w,6cd,4i,+2,6ce,4m,4n,60,4p,9i,4r,+3,5i,4w,+3,6cc,51,+2,6w,55,9j,57,+3,6e,78,8e,74,7a,5g,5h,7s,7m,7g,5l,ah,7q,82,8m,8a,8r,9s,8z,91,5v,98,5x,+2,aa,8x,9m,a2,64,aj,al,67,79,8f,75,7b,6c,6d,7t,7n,7h,6h,ai,7r,83,8n,8b,8s,9t,90,92,6r,99,6t,+2,ab,8y,9n,a3,70,ak,am,6c9',
        "iso-8859-14": '3k,+w,5xe,5xf,4j,7e,7f,5xm,4n,60w,4p,60y,5xn,642,4t,4u,ag,5y6,5y7,80,81,5z4,5z5,52,5zq,60x,5zr,60z,600,643,610,611,601,5c,+f,ac,5t,+5,60a,60,+5,ae,67,+g,ad,6p,+5,60b,6w,+5,af,73',
        "iso-8859-15": '3k,+z,6gc,4l,9s,4n,9t,4p,+a,al,51,+2,am,55,+2,9e,9f,ag,5b,+1s',
        "iso-8859-16": '3k,+w,78,79,8x,6gc,6ce,9s,4n,9t,4p,ew,4r,ah,4t,ai,aj,4w,4x,7g,8y,al,6cd,52,53,am,7h,ex,57,9e,9f,ag,ak,5c,+2,76,5g,7a,5i,+9,7k,8z,5u,+2,9c,5y,9m,a8,61,+3,7s,ey,67,+3,77,6c,7b,6e,+9,7l,90,6q,+2,9d,6u,9n,a9,6x,+3,7t,ez,73',
        "koi8-r": '7b4,7b6,7bg,7bk,7bo,7bs,7bw,7c4,7cc,7ck,7cs,7eo,7es,7ew,7f0,7f4,+3,6xs,7fk,6qh,6qi,6rs,6sk,6sl,4g,6xt,4w,4y,53,6v,7dc,+2,up,7df,+e,sh,7du,+a,4p,um,ts,tt,ue,tw,tx,uc,tv,ud,u0,+7,un,u8,+3,ty,tu,uk,uj,tz,ug,ul,uh,uf,ui,tq,sw,sx,ti,t0,t1,tg,sz,th,t4,+7,tr,tc,+3,t2,sy,to,tn,t3,tk,tp,tl,tj,tm',
        "koi8-u": '7b4,7b6,7bg,7bk,7bo,7bs,7bw,7c4,7cc,7ck,7cs,7eo,7es,7ew,7f0,7f4,+3,6xs,7fk,6qh,6qi,6rs,6sk,6sl,4g,6xt,4w,4y,53,6v,7dc,+2,up,us,7dg,uu,uv,7dj,+4,wh,v2,7dq,+3,sh,sk,7dv,sm,sn,7dy,+4,wg,su,4p,um,ts,tt,ue,tw,tx,uc,tv,ud,u0,+7,un,u8,+3,ty,tu,uk,uj,tz,ug,ul,uh,uf,ui,tq,sw,sx,ti,t0,t1,tg,sz,th,t4,+7,tr,tc,+3,t2,sy,to,tn,t3,tk,tp,tl,tj,tm',
        "macintosh": '5g,5h,5j,5l,5t,5y,64,69,68,6a,6c,6b,6d,6f,6h,6g,6i,6j,6l,6k,6m,6n,6p,6r,6q,6s,6u,6t,6y,6x,6z,70,6cg,4w,4i,4j,4n,6ci,52,67,4u,4p,6jm,50,4o,6sg,5i,60,6qm,4x,6sk,6sl,4l,51,6pu,6q9,6q7,qo,6qz,4q,56,q1,6e,6w,5b,4h,4s,6qi,b6,6rs,6py,4r,57,6cm,4g,5c,5f,5x,9e,9f,6c3,6c4,6cc,6cd,6c8,6c9,6v,7gq,73,ag,6dg,6gc,6d5,6d6,1dkx,1dky,6ch,53,6ca,6ce,6cw,5e,5m,5d,5n,5k,5p,+2,5o,5v,5w,1d6n,5u,62,63,61,8h,jq,kc,4v,k8,+2,54,kd,kb,jr',
        "windows-874": '6gc,3l,+3,6cm,3q,+a,6c8,6c9,6cc,6cd,6ci,6c3,6c4,48,+8,2rl,+1l,-,-,-,-,2tb,+s,-,-,-,-',
        "windows-1250": '6gc,3l,6ca,3n,6ce,6cm,6cg,6ch,3s,6cw,9s,6d5,9m,9w,al,ah,40,6c8,6c9,6cc,6cd,6ci,6c3,6c4,48,6jm,9t,6d6,9n,9x,am,ai,4g,jr,k8,8x,4k,78,4m,+3,9q,4r,+3,aj,4w,4x,kb,8y,50,+4,79,9r,57,8t,kd,8u,ak,9g,5d,5e,76,5g,8p,7a,5j,7g,5l,7s,5n,7u,5p,5q,7i,7k,8z,93,5v,5w,9c,5y,5z,9k,a6,62,a8,64,65,9u,67,9h,69,6a,77,6c,8q,7b,6f,7h,6h,7t,6j,7v,6l,6m,7j,7l,90,94,6r,6s,9d,6u,6v,9l,a7,6y,a9,70,71,9v,k9',
        "windows-1251": 'si,sj,6ca,ur,6ce,6cm,6cg,6ch,6gc,6cw,sp,6d5,sq,ss,sr,sv,uq,6c8,6c9,6cc,6cd,6ci,6c3,6c4,48,6jm,ux,6d6,uy,v0,uz,v3,4g,su,v2,so,4k,wg,4m,4n,sh,4p,sk,4r,+3,sn,4w,4x,sm,uu,wh,51,+2,up,6ja,us,57,uw,sl,ut,uv,sw,+1r',
        "windows-1252": '6gc,3l,6ca,b6,6ce,6cm,6cg,6ch,jq,6cw,9s,6d5,9e,3x,al,3z,40,6c8,6c9,6cc,6cd,6ci,6c3,6c4,kc,6jm,9t,6d6,9f,4d,am,ag,4g,+2n',
        "windows-1253": '6gc,3l,6ca,b6,6ce,6cm,6cg,6ch,3s,6cw,3u,6d5,3w,+4,6c8,6c9,6cc,6cd,6ci,6c3,6c4,48,6jm,4a,6d6,4c,+4,p1,p2,4j,+6,-,4r,+3,6c5,4w,+3,p0,51,+2,p4,+2,57,p8,59,pa,+j,-,pv,+17,-',
        "windows-1254": '6gc,3l,6ca,b6,6ce,6cm,6cg,6ch,jq,6cw,9s,6d5,9e,3x,+3,6c8,6c9,6cc,6cd,6ci,6c3,6c4,kc,6jm,9t,6d6,9f,4d,4e,ag,4g,+1b,7y,5t,+b,8g,9q,67,+g,7z,6p,+b,8h,9r,73',
        "windows-1255": '6gc,3l,6ca,b6,6ce,6cm,6cg,6ch,jq,6cw,3u,6d5,3w,+4,6c8,6c9,6cc,6cd,6ci,6c3,6c4,kc,6jm,4a,6d6,4c,+7,6ga,4l,+4,5z,4r,+e,6v,57,+4,14g,+j,168,+4,-,-,-,-,-,-,-,15c,+q,-,-,6by,6bz,-',
        "windows-1256": '6gc,1a6,6ca,b6,6ce,6cm,6cg,6ch,jq,6cw,1a1,6d5,9e,1ae,1aw,1ag,1bj,6c8,6c9,6cc,6cd,6ci,6c3,6c4,1bd,6jm,1ap,6d6,9f,6bw,6bx,1bu,4g,170,4i,+7,1by,4r,+e,17f,57,+3,17j,1c1,17l,+l,5z,187,+3,18g,+3,68,18k,6a,18l,+3,6f,+4,18p,18q,6m,6n,18r,+3,6s,18v,18w,6v,18x,6x,18y,6z,70,6by,6bz,1ci',
        "windows-1257": '6gc,3l,6ca,3n,6ce,6cm,6cg,6ch,3s,6cw,3u,6d5,3w,4o,jr,54,40,6c8,6c9,6cc,6cd,6ci,6c3,6c4,48,6jm,4a,6d6,4c,4v,kb,4f,4g,-,4i,+2,-,4m,4n,60,4p,9i,4r,+3,5i,4w,+7,6w,55,9j,57,+3,6e,78,8e,74,7a,5g,5h,7s,7m,7g,5l,ah,7q,82,8m,8a,8r,9s,8z,91,5v,98,5x,+2,aa,8x,9m,a2,64,aj,al,67,79,8f,75,7b,6c,6d,7t,7n,7h,6h,ai,7r,83,8n,8b,8s,9t,90,92,6r,99,6t,+2,ab,8y,9n,a3,70,ak,am,k9',
        "windows-1258": '6gc,3l,6ca,b6,6ce,6cm,6cg,6ch,jq,6cw,3u,6d5,9e,3x,+3,6c8,6c9,6cc,6cd,6ci,6c3,6c4,kc,6jm,4a,6d6,9f,4d,4e,ag,4g,+y,76,5g,+7,lc,5p,+2,7k,5t,ll,5v,5w,bk,5y,+6,bz,lf,67,+3,77,6c,+7,ld,6l,+2,7l,6p,mb,6r,6s,bl,6u,+6,c0,6gb,73',
        "x-mac-cyrillic": 'sw,+v,6cg,4w,wg,4j,4n,6ci,52,sm,4u,4p,6jm,si,uq,6sg,sj,ur,6qm,4x,6sk,6sl,uu,51,wh,so,sk,us,sn,uv,sp,ux,sq,uy,uw,sl,4s,6qi,b6,6rs,6py,4r,57,6cm,4g,sr,uz,ss,v0,ut,6c3,6c4,6cc,6cd,6c8,6c9,6v,6ce,su,v2,sv,v3,6ja,sh,up,un,ts,+u,6gc'
    };
    var encTablas = {};
    function encTabla(nombre) {
        // (ISO-8859-8-I es ISO-8859-8 con otro nombre: el mismo índice; Encoding)
        if (nombre == 'iso-8859-8-i') nombre = 'iso-8859-8';
        if (encTablas[nombre] !== undefined) return encTablas[nombre];
        var c = ENC_UN_BYTE[nombre];
        if (c === undefined) return (encTablas[nombre] = null);
        var r = [], f = c.split(',');
        for (var i = 0; i < f.length; i++) {
            var x = f[i];
            if (x === '-') r.push(0xFFFF);
            else if (x.charAt(0) === '+') { var k = parseInt(x.slice(1), 36), u = r[r.length - 1]; for (var q = 1; q <= k; q++) r.push(u + q); }
            else r.push(parseInt(x, 36));
        }
        return (encTablas[nombre] = String.fromCharCode.apply(null, r));
    }
    // (las de varios bytes de Asia, la "replacement" y las que no son, RangeError: no se saben leer)
    function TextDecoder(etiqueta, o) {
        var t = String(etiqueta === undefined ? 'utf-8' : etiqueta).replace(/^[\t\n\f\r ]+|[\t\n\f\r ]+$/g, '').toLowerCase();
        var e = Object.prototype.hasOwnProperty.call(ENC_ETIQUETAS, t) ? ENC_ETIQUETAS[t] : null;
        if (!e) throw new RangeError("Failed to construct 'TextDecoder': The encoding label provided ('" + etiqueta + "') is invalid.");
        this.encoding = e;
        this.fatal = !!(o && o.fatal);
        this.ignoreBOM = !!(o && o.ignoreBOM);
        this._resto = new Uint8Array(0);
        this._empezado = false;
    }
    TextDecoder.prototype.decode = function (v, o) {
        // sobre los bytes tal cual (sin copiarlos a una lista: los datos de una página pueden medir megas); el
        // texto se junta por trozos
        var seguir = !!(o && o.stream), b = this._resto;
        if (v !== undefined && v !== null) {
            var u = v instanceof ArrayBuffer ? new Uint8Array(v) : new Uint8Array(v.buffer, v.byteOffset, v.byteLength);
            if (b.length) { var m = new Uint8Array(b.length + u.length); m.set(b); m.set(u, b.length); b = m; } else b = u;
        }
        this._resto = new Uint8Array(0);
        var partes = [], cods = [], i = 0, n = b.length, mal = this.fatal;
        function poner(c) {
            cods.push(c);
            if (cods.length >= 4096) { partes.push(String.fromCharCode.apply(null, cods)); cods = []; }
        }
        function malo() {
            if (mal) throw new TypeError('The encoded data was not valid for encoding utf-8');
            poner(0xFFFD);
        }
        var tabla = encTabla(this.encoding);
        if (tabla) {
            // (las de un byte: lo de 0x80 a 0xFF, de su tabla; donde no hay nada, U+FFFD o error con fatal)
            for (; i < n; i++) {
                var x = b[i];
                if (x < 0x80) poner(x);
                else { var y = tabla.charCodeAt(x - 0x80); if (y === 0xFFFF) malo(); else poner(y); }
            }
        } else if (this.encoding === 'x-user-defined') {
            for (; i < n; i++) poner(b[i] < 0x80 ? b[i] : 0xF780 + b[i] - 0x80);
        } else if (this.encoding === 'utf-16le' || this.encoding === 'utf-16be') {
            var be = this.encoding === 'utf-16be', alto = -1;
            if (!this.ignoreBOM && !this._empezado && n >= 2 && b[0] === (be ? 0xFE : 0xFF) && b[1] === (be ? 0xFF : 0xFE)) i = 2;
            for (; i + 1 < n; i += 2) {
                var u16 = be ? b[i] << 8 | b[i + 1] : b[i] | b[i + 1] << 8;
                // (los suplentes, por pares; uno suelto es un error)
                if (alto >= 0) {
                    if (u16 >= 0xDC00 && u16 <= 0xDFFF) { poner(alto); poner(u16); alto = -1; continue; }
                    alto = -1; malo();
                }
                if (u16 >= 0xD800 && u16 <= 0xDBFF) alto = u16;
                else if (u16 >= 0xDC00 && u16 <= 0xDFFF) malo();
                else poner(u16);
            }
            // (lo que queda a medias: para el trozo siguiente con stream; si no, un solo error, como el estándar)
            if (alto >= 0 || i < n) {
                if (seguir) this._resto = b.slice(alto >= 0 ? i - 2 : i);
                else malo();
            }
        } else {
            if (!this.ignoreBOM && !this._empezado && n >= 3 && b[0] === 0xEF && b[1] === 0xBB && b[2] === 0xBF) i = 3;
            // (entero y bien escrito, en C; si no, aquí, que sabe dónde falla)
            var entero = __dashweb_de_utf8(b, i);
            if (entero !== undefined) {
                this._empezado = seguir && (this._empezado || n > 0);
                return entero;
            }
            while (i < n) {
                var c = b[i], k = c < 0x80 ? 0 : c >= 0xC2 && c < 0xE0 ? 1 : c >= 0xE0 && c < 0xF0 ? 2 : c >= 0xF0 && c < 0xF5 ? 3 : -1;
                if (k < 0) { malo(); i++; continue; }
                if (k === 0) { poner(c); i++; continue; }
                // (el segundo byte tiene sus límites: ni secuencias largas de más, ni suplentes, ni > 10FFFF)
                var cp = c & (k === 1 ? 0x1F : k === 2 ? 0x0F : 0x07), j = 1;
                var bajo = c === 0xE0 ? 0xA0 : c === 0xF0 ? 0x90 : 0x80, alto = c === 0xED ? 0x9F : c === 0xF4 ? 0x8F : 0xBF;
                if (seguir && i + k >= n) {
                    // la secuencia sigue en el trozo siguiente (si lo que hay de ella está bien, con esos límites)
                    var bien = true;
                    for (var q = i + 1; q < n; q++) if (b[q] < (q === i + 1 ? bajo : 0x80) || b[q] > (q === i + 1 ? alto : 0xBF)) bien = false;
                    if (bien) { this._resto = b.slice(i); break; }
                }
                for (; j <= k; j++) {
                    if (i + j >= n || b[i + j] < (j === 1 ? bajo : 0x80) || b[i + j] > (j === 1 ? alto : 0xBF)) break;
                    cp = cp << 6 | b[i + j] & 63;
                }
                if (j <= k) {
                    // un U+FFFD por lo que iba bien; el byte malo se vuelve a mirar
                    malo();
                    i += j;
                    continue;
                }
                if (cp >= 0x10000) { cp -= 0x10000; poner(0xD800 + (cp >> 10)); poner(0xDC00 + (cp & 0x3FF)); }
                else poner(cp);
                i += k + 1;
            }
        }
        // (el BOM puede venir partido en dos trozos: no ha empezado hasta que se lee algo)
        this._empezado = seguir && (this._empezado || n > this._resto.length);
        partes.push(String.fromCharCode.apply(null, cods));
        return partes.join('');
    };
    // ReadableStream sencilla (una cola y lectores con promesas): Next.js mete en una los datos de la página
    // (self.__next_f) y React los lee con getReader().read()
    function ReadableStream(fuente) {
        var cola = [], cerrado = false, fallo = null, esperando = [], tirando = false;
        fuente = fuente || {};
        var control = {
            enqueue: function (x) {
                if (cerrado) throw new TypeError('Invalid state: the stream is closed');
                if (esperando.length) esperando.shift().ok({value: x, done: false}); else cola.push(x);
            },
            close: function () {
                cerrado = true;
                while (esperando.length && !cola.length) esperando.shift().ok({value: undefined, done: true});
            },
            error: function (e) {
                fallo = e === undefined ? new TypeError('stream error') : e;
                cola = [];
                while (esperando.length) esperando.shift().mal(fallo);
            },
            get desiredSize() { return cerrado ? 0 : 1 - cola.length; }
        };
        function tirar() {
            // pull: cuando alguien espera y no hay nada
            if (!fuente.pull || tirando || cerrado || fallo) return;
            tirando = true;
            Promise.resolve().then(function () { return fuente.pull(control); }).then(function () {
                tirando = false;
                if (esperando.length && !cola.length) tirar();
            }, function (e) { tirando = false; control.error(e); });
        }
        this.locked = false;
        this._leer = function () {
            return new Promise(function (ok, mal) {
                if (cola.length) ok({value: cola.shift(), done: false});
                else if (fallo) mal(fallo);
                else if (cerrado) ok({value: undefined, done: true});
                else { esperando.push({ok: ok, mal: mal}); tirar(); }
            });
        };
        this._cancelar = function (r) {
            cerrado = true;
            cola = [];
            while (esperando.length) esperando.shift().ok({value: undefined, done: true});
            return Promise.resolve(fuente.cancel ? fuente.cancel(r) : undefined).then(function () {});
        };
        if (fuente.start) {
            try { fuente.start(control); } catch (e) { control.error(e); }
        }
    }
    ReadableStream.prototype.getReader = function () {
        if (this.locked) throw new TypeError('ReadableStream is locked');
        var s = this;
        s.locked = true;
        return {
            read: function () { return s._leer(); },
            releaseLock: function () { s.locked = false; },
            cancel: function (r) { return s._cancelar(r); },
            closed: new Promise(function () {})
        };
    };
    ReadableStream.prototype.cancel = function (r) { return this._cancelar(r); };
    ReadableStream.prototype[Symbol.asyncIterator] = function () {
        var s = this;
        return {next: function () { return s._leer(); }, return: function () { return s._cancelar().then(function () { return {done: true}; }); },
                [Symbol.asyncIterator]: function () { return this; }};
    };
    // (antes sin poner: con ella, Next.js en commodoremalacca.club dejaba el Amiga sin memoria, tarea 28j; ahora
    // QuickJS tiene su tope, JS_MEMORIA, y pre.opentimetrack.com la necesita al empezar)
    g.__dashweb_ReadableStream = ReadableStream;
    if (!g.ReadableStream) g.ReadableStream = ReadableStream;
    if (!g.TextEncoder) g.TextEncoder = TextEncoder;
    if (!g.TextDecoder) g.TextDecoder = TextDecoder;
    console.debug = console.trace = console.log;
    if (!console.group) console.group = console.groupCollapsed = console.groupEnd = console.table = console.dir = console.time = console.timeEnd = function () {};

    // URL y URLSearchParams (WHATWG URL, lo que usan las webs; tarea 37a2: el runtime de Turbopack los necesita).
    // Desde la 41d, la máquina de estados del estándar (WPT urltestdata 896/896 y setters 278/278 en node)
    // === URL de WHATWG (tarea 41d): la máquina de estados del estándar (url.spec.whatwg.org, "basic URL parser") ===
    // Un registro: {scheme, username, password, host (null o el texto ya serializado), port (null o número), path
    // (lista, o texto si es opaco), query (null o texto), fragment (null o texto)}
    var URL_ESPECIALES = {'ftp:': 21, 'file:': null, 'http:': 80, 'https:': 443, 'ws:': 80, 'wss:': 443};
    function urlEspecial(esquema) { return Object.prototype.hasOwnProperty.call(URL_ESPECIALES, esquema + ':'); }
    function urlPuertoDe(esquema) { var p = URL_ESPECIALES[esquema + ':']; return p === undefined ? null : p; }
    // los conjuntos de percent-encode, como funciones de un código
    function pcC0(c) { return c < 0x20 || c > 0x7e; }
    function pcFragmento(c) { return pcC0(c) || c == 0x20 || c == 0x22 || c == 0x3c || c == 0x3e || c == 0x60; }
    function pcConsulta(c) { return pcC0(c) || c == 0x20 || c == 0x22 || c == 0x23 || c == 0x3c || c == 0x3e; }
    function pcConsultaEsp(c) { return pcConsulta(c) || c == 0x27; }
    function pcRuta(c) { return pcConsulta(c) || c == 0x3f || c == 0x5e || c == 0x60 || c == 0x7b || c == 0x7d; }
    function pcUsuario(c) {
        return pcRuta(c) || c == 0x2f || c == 0x3a || c == 0x3b || c == 0x3d || c == 0x40 || (c >= 0x5b && c <= 0x5d) || c == 0x7c;
    }
    function pcComponente(c) { return pcUsuario(c) || (c >= 0x24 && c <= 0x26) || c == 0x2b || c == 0x2c; }
    function pcFormulario(c) { return pcComponente(c) || c == 0x21 || (c >= 0x27 && c <= 0x29) || c == 0x7e; }
    var HEX = '0123456789ABCDEF';
    function urlBytes(cp) {
        if (cp < 0x80) return [cp];
        if (cp < 0x800) return [0xc0 | cp >> 6, 0x80 | cp & 63];
        if (cp < 0x10000) return [0xe0 | cp >> 12, 0x80 | cp >> 6 & 63, 0x80 | cp & 63];
        return [0xf0 | cp >> 18, 0x80 | cp >> 12 & 63, 0x80 | cp >> 6 & 63, 0x80 | cp & 63];
    }
    // un código (los sustitutos sueltos, como U+FFFD) con percent-encode si está en el conjunto
    function urlPc(cp, en) {
        if (cp >= 0xd800 && cp <= 0xdfff) cp = 0xfffd;
        if (!en(cp)) return String.fromCodePoint(cp);
        var b = urlBytes(cp), r = '';
        for (var i = 0; i < b.length; i++) r += '%' + HEX[b[i] >> 4] + HEX[b[i] & 15];
        return r;
    }
    function urlPcTexto(s, en) {
        var r = '';
        for (var i = 0; i < s.length; i++) {
            var c = s.codePointAt(i);
            if (c > 0xffff) i++;
            r += c < 0x80 && !en(c) ? s[i] : urlPc(c, en);
        }
        return r;
    }
    function esHex(c) { return (c >= 48 && c <= 57) || (c >= 65 && c <= 70) || (c >= 97 && c <= 102); }
    // percent-decode a bytes y de vuelta a texto en UTF-8 (lo que no es UTF-8 válido, U+FFFD)
    function urlDecodificar(s) {
        var b = [];
        for (var i = 0; i < s.length; i++) {
            var c = s.charCodeAt(i);
            if (c == 37 && i + 2 < s.length && esHex(s.charCodeAt(i + 1)) && esHex(s.charCodeAt(i + 2))) {
                b.push(parseInt(s.substr(i + 1, 2), 16));
                i += 2;
            } else {
                var cp = s.codePointAt(i);
                if (cp > 0xffff) i++;
                b.push.apply(b, urlBytes(cp >= 0xd800 && cp <= 0xdfff ? 0xfffd : cp));
            }
        }
        return urlUtf8(b);
    }
    function urlUtf8(b) {
        var r = '', i = 0;
        while (i < b.length) {
            var x = b[i], n = x < 0x80 ? 0 : x >= 0xc2 && x <= 0xdf ? 1 : x >= 0xe0 && x <= 0xef ? 2 : x >= 0xf0 && x <= 0xf4 ? 3 : -1;
            if (n < 0) { r += '\ufffd'; i++; continue; }
            var cp = n ? x & (0x3f >> n) : x, ok = true, j;
            for (j = 1; j <= n; j++) {
                var y = b[i + j];
                var lo = 0x80, hi = 0xbf;
                if (j == 1) {
                    if (x == 0xe0) lo = 0xa0; else if (x == 0xed) hi = 0x9f; else if (x == 0xf0) lo = 0x90; else if (x == 0xf4) hi = 0x8f;
                }
                if (y === undefined || y < lo || y > hi) { ok = false; break; }
                cp = cp << 6 | y & 0x3f;
            }
            if (!ok) { r += '\ufffd'; i += j; continue; }
            r += String.fromCodePoint(cp);
            i += n + 1;
        }
        return r;
    }
    // Punycode (RFC 3492) de una etiqueta: "тест" -> "e1aybc"
    function urlPunycode(etiqueta) {
        var cps = Array.from(etiqueta).map(function (c) { return c.codePointAt(0); }), sale = [], n = 128, delta = 0,
            sesgo = 72, h, b;
        cps.forEach(function (c) { if (c < 128) sale.push(String.fromCharCode(c)); });
        h = b = sale.length;
        if (b) sale.push('-');
        function adaptar(d, num, primero) {
            d = primero ? Math.floor(d / 700) : d >> 1;
            d += Math.floor(d / num);
            var k = 0;
            while (d > 455) { d = Math.floor(d / 35); k += 36; }
            return k + Math.floor(36 * d / (d + 38));
        }
        function cifra(d) { return String.fromCharCode(d + 22 + (d < 26 ? 75 : 0)); }
        while (h < cps.length) {
            var m = Infinity;
            cps.forEach(function (c) { if (c >= n && c < m) m = c; });
            delta += (m - n) * (h + 1);
            n = m;
            cps.forEach(function (c) {
                if (c < n) delta++;
                if (c == n) {
                    var q = delta;
                    for (var k = 36; ; k += 36) {
                        var t = k <= sesgo ? 1 : k >= sesgo + 26 ? 26 : k - sesgo;
                        if (q < t) break;
                        sale.push(cifra(t + (q - t) % (36 - t)));
                        q = Math.floor((q - t) / (36 - t));
                    }
                    sale.push(cifra(q));
                    sesgo = adaptar(delta, h + 1, h == b);
                    delta = 0;
                    h++;
                }
            });
            delta++;
            n++;
        }
        return sale.join('');
    }
    // De Punycode a texto (para comprobar las etiquetas "xn--"); null si no vale
    function urlDePunycode(s) {
        var n = 128, i = 0, sesgo = 72, sale = [], d = s.lastIndexOf('-'), k, j;
        if (d > 0) { for (j = 0; j < d; j++) { if (s.charCodeAt(j) >= 128) return null; sale.push(s.charCodeAt(j)); } }
        function adaptar(x, num, primero) {
            x = primero ? Math.floor(x / 700) : x >> 1;
            x += Math.floor(x / num);
            var kk = 0;
            while (x > 455) { x = Math.floor(x / 35); kk += 36; }
            return kk + Math.floor(36 * x / (x + 38));
        }
        for (j = d > 0 ? d + 1 : 0; j < s.length; ) {
            var viejo = i, w = 1;
            for (k = 36; ; k += 36) {
                if (j >= s.length) return null;
                var c = s.charCodeAt(j++), dig = c - 48 < 10 ? c - 22 : c - 65 < 26 ? c - 65 : c - 97 < 26 ? c - 97 : 36;
                if (dig >= 36) return null;
                i += dig * w;
                var t = k <= sesgo ? 1 : k >= sesgo + 26 ? 26 : k - sesgo;
                if (dig < t) break;
                w *= 36 - t;
            }
            sesgo = adaptar(i - viejo, sale.length + 1, viejo == 0);
            n += Math.floor(i / (sale.length + 1));
            i %= sale.length + 1;
            if (n > 0x10ffff) return null;
            sale.splice(i++, 0, n);
        }
        return String.fromCodePoint.apply(null, sale);
    }
    var URL_PROHIBIDO_HOST = /[\u0000\t\n\r #\/:<>?@\[\\\]^|]/;
    var URL_PROHIBIDO_DOMINIO = /[\u0000-\u001f #%\/:<>?@\[\\\]^|\u007f]/;
    // (lo que UTS 46 quita: guion blando, selectores de variante, espacios de ancho cero...)
    var URL_IGNORADOS = /[\u00ad\u034f\u180b-\u180f\u200b\u2060\ufe00-\ufe0f\ufeff]/g;
    // (lo que UTS 46 no deja: U+FFFD y los no-caracteres)
    var URL_NO_DEJA = /[\ufdd0-\ufdef\ufffd-\uffff]|[\ud83f\ud87f\ud8bf\ud8ff\ud93f\ud97f\ud9bf\ud9ff\uda3f\uda7f\udabf\udaff\udb3f\udb7f\udbbf\udbff][\udffe\udfff]/;
    // domainToASCII aproximado (UTS 46 sin sus tablas: NFKC y minúsculas; las etiquetas con algo de fuera de ASCII,
    // en Punycode); null si no vale
    // Las reglas de validez de UTS 46 que pide URL (sin sus tablas): V6, una etiqueta no empieza por una marca
    // combinante; C1 y C2 (CheckJoiners), ZWJ solo tras un virama y ZWNJ tras un virama o entre letras de las
    // escrituras que se unen (árabe, siríaca, n'ko, mongol...: aproximado); V7, sin lo no asignado, lo de uso privado,
    // los de control ni los de formato (aproximado: sin la tabla de UTS 46). Solo en lo escrito en Unicode: una
    // etiqueta que llega ya en Punycode (xn--) se deja como viene (WPT url/IdnaTestV2)
    var URL_VIRAMAS = '\u094d\u09cd\u0a4d\u0acd\u0b4d\u0bcd\u0c4d\u0ccd\u0d3b\u0d3c\u0d4d\u0dca\u0e3a\u0eba\u0f84\u1039\u103a\u1714\u1715\u1734\u17d2\u1a60\u1b44\u1baa\u1bab\u1bf2\u1bf3\u2d7f\ua806\ua82c\ua8c4\ua953\ua9c0\uaaf6\uabed';
    var URL_UNEN = /[\p{Script=Arabic}\p{Script=Syriac}\p{Script=Nko}\p{Script=Mongolian}\p{Script=Mandaic}\p{Script=Manichaean}\p{Script=Psalter_Pahlavi}\p{Script=Adlam}\p{Script=Hanifi_Rohingya}\p{Script=Sogdian}\p{Script=Old_Uyghur}\p{Script=Chorasmian}]/u;
    var URL_V7 = /[\p{Cn}\p{Co}\p{Cs}\p{Cc}]|(?![\u200c\u200d])\p{Cf}/u;
    function urlEtiquetaVale(e) {
        if (/^\p{M}/u.test(e) || URL_V7.test(e)) return false;
        var c = Array.from(e);
        for (var i = 0; i < c.length; i++) {
            if (c[i] != '\u200c' && c[i] != '\u200d') continue;
            if (i > 0 && URL_VIRAMAS.indexOf(c[i - 1]) >= 0) continue;
            if (c[i] == '\u200d') return false;
            var a = i - 1, d = i + 1;
            while (a >= 0 && /^\p{Mn}$/u.test(c[a])) a--;
            while (d < c.length && /^\p{Mn}$/u.test(c[d])) d++;
            if (a < 0 || d >= c.length || !URL_UNEN.test(c[a]) || !URL_UNEN.test(c[d])) return false;
        }
        return true;
    }
    function urlAscii(dominio, estricto) {
        var s = dominio.replace(URL_IGNORADOS, '');
        if (/[^\u0000-\u007f]/.test(s)) {
            try { s = s.normalize('NFKC'); } catch (e) {}
            s = s.replace(/[\u3002\uff0e\uff61]/g, '.');
        }
        s = s.toLowerCase();
        if (URL_NO_DEJA.test(s)) return null;
        var etiquetas = s.split('.');
        for (var i = 0; i < etiquetas.length; i++) {
            var e = etiquetas[i];
            if (/[^\u0000-\u007f]/.test(e)) {
                if (!urlEtiquetaVale(e)) return null;
                e = 'xn--' + urlPunycode(e);
            } else if (e.slice(0, 4) == 'xn--') {
                var d = urlDePunycode(e.slice(4));
                if (d === null || (d !== '' && !/[^\u0000-\u007f]/.test(d)) || /[\u0080-\u009f]/.test(d) || URL_NO_DEJA.test(d)) return null;
            }
            if (e.length > 63 && estricto) return null;
            etiquetas[i] = e;
        }
        return etiquetas.join('.');
    }
    function urlNumeroV4(p) {
        if (p === '') return NaN;
        var base = 10;
        if (p.length >= 2 && (p.slice(0, 2) == '0x' || p.slice(0, 2) == '0X')) { p = p.slice(2); base = 16; }
        else if (p.length >= 2 && p.charAt(0) == '0') { p = p.slice(1); base = 8; }
        if (p === '') return 0;
        var re = base == 16 ? /^[0-9a-fA-F]+$/ : base == 8 ? /^[0-7]+$/ : /^[0-9]+$/;
        if (!re.test(p)) return NaN;
        return parseInt(p, base);
    }
    function urlTerminaEnNumero(s) {
        var p = s.split('.');
        if (p[p.length - 1] === '') { if (p.length == 1) return false; p.pop(); }
        var u = p[p.length - 1];
        if (u !== '' && /^[0-9]+$/.test(u)) return true;
        return !isNaN(urlNumeroV4(u)) && /^0[xX]/.test(u);
    }
    // IPv4: el número de 32 bits; null si no vale
    function urlIPv4(s) {
        var p = s.split('.');
        if (p[p.length - 1] === '' && p.length > 1) p.pop();
        if (p.length > 4) return null;
        var n = [];
        for (var i = 0; i < p.length; i++) {
            var x = urlNumeroV4(p[i]);
            if (isNaN(x)) return null;
            n.push(x);
        }
        for (i = 0; i < n.length - 1; i++) if (n[i] > 255) return null;
        if (n[n.length - 1] >= Math.pow(256, 5 - n.length)) return null;
        var v = n[n.length - 1];
        for (i = 0; i < n.length - 1; i++) v += n[i] * Math.pow(256, 3 - i);
        return v;
    }
    function urlIPv4Texto(v) {
        var r = [];
        for (var i = 0; i < 4; i++) { r.unshift(String(v % 256)); v = Math.floor(v / 256); }
        return r.join('.');
    }
    // IPv6: sus 8 números; null si no vale
    function urlIPv6(s) {
        var a = [0, 0, 0, 0, 0, 0, 0, 0], pieza = 0, comprimir = null, i = 0, c = function () { return s.charCodeAt(i); };
        if (c() == 58) {
            if (s.charCodeAt(1) != 58) return null;
            i += 2;
            comprimir = ++pieza;
        }
        while (i < s.length) {
            if (pieza == 8) return null;
            if (c() == 58) {
                if (comprimir !== null) return null;
                i++;
                comprimir = ++pieza;
                continue;
            }
            var v = 0, largo = 0;
            while (largo < 4 && i < s.length && esHex(c())) { v = v * 16 + parseInt(s[i], 16); i++; largo++; }
            if (i < s.length && c() == 46) {
                if (largo == 0) return null;
                i -= largo;
                if (pieza > 6) return null;
                var vistos = 0;
                while (i < s.length) {
                    var v4 = null;
                    if (vistos > 0) {
                        if (c() == 46 && vistos < 4) i++;
                        else return null;
                    }
                    if (i >= s.length || c() < 48 || c() > 57) return null;
                    while (i < s.length && c() >= 48 && c() <= 57) {
                        var d = c() - 48;
                        if (v4 === null) v4 = d;
                        else if (v4 === 0) return null;
                        else v4 = v4 * 10 + d;
                        if (v4 > 255) return null;
                        i++;
                    }
                    a[pieza] = a[pieza] * 256 + v4;
                    vistos++;
                    if (vistos == 2 || vistos == 4) pieza++;
                }
                if (vistos != 4) return null;
                break;
            } else if (i < s.length && c() == 58) {
                i++;
                if (i >= s.length) return null;
            } else if (i < s.length) return null;
            a[pieza] = v;
            pieza++;
        }
        if (comprimir !== null) {
            var cambio = pieza - comprimir;
            pieza = 7;
            while (pieza != 0 && cambio > 0) {
                var t = a[comprimir + cambio - 1];
                a[comprimir + cambio - 1] = a[pieza];
                a[pieza] = t;
                pieza--; cambio--;
            }
        } else if (pieza != 8) return null;
        return a;
    }
    function urlIPv6Texto(a) {
        var mejor = -1, largo = 1, i;
        for (i = 0; i < 8; i++) {
            if (a[i] !== 0) continue;
            var j = i;
            while (j < 8 && a[j] === 0) j++;
            if (j - i > largo) { mejor = i; largo = j - i; }
            i = j;
        }
        var r = '', ignorar = false;
        for (i = 0; i < 8; i++) {
            if (ignorar && a[i] === 0) continue;
            ignorar = false;
            if (mejor === i) { r += i === 0 ? '::' : ':'; ignorar = true; continue; }
            r += a[i].toString(16);
            if (i != 7) r += ':';
        }
        return '[' + r + ']';
    }
    // host parser: el host serializado; null si no vale
    function urlHost(s, noEspecial) {
        if (s.charAt(0) == '[') {
            if (s.charAt(s.length - 1) != ']') return null;
            var v6 = urlIPv6(s.slice(1, -1));
            return v6 ? urlIPv6Texto(v6) : null;
        }
        if (noEspecial) {
            if (URL_PROHIBIDO_HOST.test(s)) return null;
            return urlPcTexto(s, pcC0);
        }
        // (lo de siempre, un nombre en ASCII sin %: sin decodificar ni mirar etiqueta a etiqueta)
        var ascii = !/[^\x21-\x7e]|%|xn--/i.test(s) ? s.toLowerCase() : urlAscii(urlDecodificar(s), false);
        if (ascii === null || ascii === '' || URL_PROHIBIDO_DOMINIO.test(ascii)) return null;
        // (solo puede ser IPv4 si acaba en cifra o su última parte empieza por 0x)
        var ult = ascii.charCodeAt(ascii.length - 1);
        if (((ult >= 48 && ult <= 57) || ult == 46 || /(^|\.)0x[^.]*\.?$/i.test(ascii)) && urlTerminaEnNumero(ascii)) {
            var v4 = urlIPv4(ascii);
            return v4 === null ? null : urlIPv4Texto(v4);
        }
        return ascii;
    }
    function urlLetra(c) { return (c >= 65 && c <= 90) || (c >= 97 && c <= 122); }
    // ¿empieza por una letra de unidad de Windows ("C:", "C|", seguida de nada, /, \, ? o #)?
    function urlEmpiezaUnidad(cps, i) {
        if (cps.length - i < 2 || !urlLetra(cps[i]) || (cps[i + 1] != 58 && cps[i + 1] != 124)) return false;
        if (cps.length - i == 2) return true;
        var c = cps[i + 2];
        return c == 47 || c == 92 || c == 63 || c == 35;
    }
    function urlUnidadNormal(s) { return s.length == 2 && urlLetra(s.charCodeAt(0)) && s.charAt(1) == ':'; }
    function urlUnidad(s) { return s.length == 2 && urlLetra(s.charCodeAt(0)) && (s.charAt(1) == ':' || s.charAt(1) == '|'); }
    function urlAcortar(u) {
        if (u.scheme == 'file' && u.path.length == 1 && urlUnidadNormal(u.path[0])) return;
        u.path.pop();
    }
    function urlEsPunto(s) { s = s.toLowerCase(); return s == '.' || s == '%2e'; }
    function urlEsDosPuntos(s) { s = s.toLowerCase(); return s == '..' || s == '.%2e' || s == '%2e.' || s == '%2e%2e'; }
    function urlCopiaReg(b) {
        return {scheme: b.scheme, username: b.username, password: b.password, host: b.host, port: b.port,
                path: typeof b.path == 'string' ? b.path : b.path.slice(), query: b.query, fragment: b.fragment};
    }
    // Los estados
    var E_ESQ0 = 1, E_ESQ = 2, E_SIN_ESQ = 3, E_ESP_REL_AUT = 4, E_RUTA_AUT = 5, E_REL = 6, E_REL_BARRA = 7,
        E_ESP_AUT_BARRAS = 8, E_ESP_AUT_IGNORAR = 9, E_AUT = 10, E_HOST = 11, E_HOSTNAME = 12, E_PUERTO = 13,
        E_FILE = 14, E_FILE_BARRA = 15, E_FILE_HOST = 16, E_RUTA0 = 17, E_RUTA = 18, E_OPACA = 19, E_CONSULTA = 20,
        E_ANCLA = 21;
    // (qué hay que codificar en cada conjunto: si el trozo no tiene nada de eso, va tal cual; rápido en el 68k)
    var RE_C0 = /[^\x20-\x7e]/, RE_FRAG = /[^\x21\x23-\x3b\x3d\x3f-\x5f\x61-\x7e]/, RE_CONS = /[^\x21\x24-\x3b\x3d\x3f-\x7e]/,
        RE_CONS_ESP = /[^\x21\x24-\x26\x28-\x3b\x3d\x3f-\x7e]/, RE_RUTA = /[^\x21\x24-\x3b\x3d\x40-\x5d\x5f\x61-\x7a\x7c\x7e]/;
    var RE_ESQ = /^([a-zA-Z][a-zA-Z0-9+.\-]*):/;
    function urlCodificar(s, re, en) { return re.test(s) ? urlPcTexto(s, en) : s; }
    // basic URL parser: el registro (o url cambiado, con estado forzado); null si no vale. Con estado forzado
    // devuelve url, o null si no valía. Va sobre el texto con charCodeAt (los delimitadores son ASCII) y salta de
    // golpe los trozos de ruta, consulta, ancla, autoridad y host (tarea 41d: la versión carácter a carácter era
    // 3-4 veces más lenta que la de antes)
    // (la vía rápida: http, https, ws, wss o ftp absoluta, con un nombre de servidor normal y nada que codificar ni
    // normalizar; da lo mismo que la máquina de estados, que se queda para todo lo demás)
    var RE_RAPIDA = /^(https?|wss?|ftp):\/\/([A-Za-z0-9-]+(?:\.[A-Za-z0-9-]+)*)(?::([0-9]{1,5}))?(\/[A-Za-z0-9\-._~!$&()*+,;=:@\/]*)?(\?[A-Za-z0-9\-._~!$&()*+,;=:@\/?%]*)?(#[A-Za-z0-9\-._~!$&'()*+,;=:@\/?%]*)?$/;
    function urlRapida(s) {
        var m = RE_RAPIDA.exec(s);
        if (!m) return null;
        var host = m[2].toLowerCase(), ult = host.charCodeAt(host.length - 1);
        if ((ult >= 48 && ult <= 57) || /(^|\.)xn--/.test(host) || /(^|\.)0x[^.]*$/.test(host)) return null;
        var ruta = m[4] || '/';
        if (/\/\.\.?(\/|$)/.test(ruta)) return null;
        var esquema = m[1].toLowerCase(), puerto = null;
        if (m[3] !== undefined) {
            puerto = parseInt(m[3], 10);
            if (puerto > 65535) return null;
            if (puerto === URL_ESPECIALES[esquema + ':']) puerto = null;
        }
        return {scheme: esquema, username: '', password: '', host: host, port: puerto, path: ruta.slice(1).split('/'),
                query: m[5] !== undefined ? m[5].slice(1) : null, fragment: m[6] !== undefined ? m[6].slice(1) : null};
    }
    function urlBasico(entrada, base, url, forzado) {
        var s = String(entrada);
        if (!url) {
            var r = urlRapida(s);
            if (r) return r;
            url = {scheme: '', username: '', password: '', host: null, port: null, path: [], query: null, fragment: null};
            if (/^[\u0000- ]|[\u0000- ]$/.test(s)) s = s.replace(/^[\u0000- ]+|[\u0000- ]+$/g, '');
        }
        if (/[\t\n\r]/.test(s)) s = s.replace(/[\t\n\r]/g, '');
        var n = s.length, esp = urlEspecial(url.scheme);
        var estado = forzado || E_ESQ0, buf = '', arroba = false, corchetes = false, clavePasada = false, p = 0, c, q, k;
        var FIN = -1;
        for (; p <= n; p++) {
            c = p < n ? s.charCodeAt(p) : FIN;
            switch (estado) {
            case E_ESQ0:
                // (el esquema de una vez; sin él, directamente a lo relativo)
                if (!forzado) {
                    var me = RE_ESQ.exec(s);
                    if (me) { buf = me[1].toLowerCase(); p = me[1].length - 1; estado = E_ESQ; }
                    else { estado = E_SIN_ESQ; p--; }
                    break;
                }
                if (c != FIN && urlLetra(c)) { buf += String.fromCharCode(c).toLowerCase(); estado = E_ESQ; }
                else if (!forzado) { estado = E_SIN_ESQ; p--; }
                else return null;
                break;
            case E_ESQ:
                if (c != FIN && (urlLetra(c) || (c >= 48 && c <= 57) || c == 43 || c == 45 || c == 46)) buf += String.fromCharCode(c).toLowerCase();
                else if (c == 58) {
                    if (forzado) {
                        if (urlEspecial(url.scheme) != urlEspecial(buf)) return null;
                        if ((url.username !== '' || url.password !== '' || url.port !== null) && buf == 'file') return null;
                        if (url.scheme == 'file' && url.host === '') return null;
                    }
                    url.scheme = buf;
                    esp = urlEspecial(buf);
                    if (forzado) {
                        if (url.port === urlPuertoDe(url.scheme)) url.port = null;
                        return url;
                    }
                    buf = '';
                    if (url.scheme == 'file') estado = E_FILE;
                    else if (esp && base && base.scheme == url.scheme) estado = E_ESP_REL_AUT;
                    else if (esp) estado = E_ESP_AUT_BARRAS;
                    else if (s.charCodeAt(p + 1) == 47) { estado = E_RUTA_AUT; p++; }
                    else { url.path = ''; estado = E_OPACA; }
                } else if (!forzado) { buf = ''; estado = E_SIN_ESQ; p = -1; }
                else return null;
                break;
            case E_SIN_ESQ:
                if (!base || (typeof base.path == 'string' && c != 35)) return null;
                if (typeof base.path == 'string' && c == 35) {
                    url.scheme = base.scheme; esp = urlEspecial(url.scheme);
                    url.path = base.path; url.query = base.query; url.fragment = ''; estado = E_ANCLA;
                } else if (base.scheme != 'file') { estado = E_REL; p--; }
                else { estado = E_FILE; p--; }
                break;
            case E_ESP_REL_AUT:
                if (c == 47 && s.charCodeAt(p + 1) == 47) { estado = E_ESP_AUT_IGNORAR; p++; }
                else { estado = E_REL; p--; }
                break;
            case E_RUTA_AUT:
                if (c == 47) estado = E_AUT;
                else { estado = E_RUTA; p--; }
                break;
            case E_REL:
                url.scheme = base.scheme;
                esp = urlEspecial(url.scheme);
                if (c == 47 || (esp && c == 92)) estado = E_REL_BARRA;
                else {
                    url.username = base.username; url.password = base.password; url.host = base.host; url.port = base.port;
                    url.path = base.path.slice(); url.query = base.query;
                    if (c == 63) { url.query = ''; estado = E_CONSULTA; }
                    else if (c == 35) { url.fragment = ''; estado = E_ANCLA; }
                    else if (c != FIN) { url.query = null; urlAcortar(url); estado = E_RUTA; p--; }
                }
                break;
            case E_REL_BARRA:
                if (esp && (c == 47 || c == 92)) estado = E_ESP_AUT_IGNORAR;
                else if (c == 47) estado = E_AUT;
                else {
                    url.username = base.username; url.password = base.password; url.host = base.host; url.port = base.port;
                    estado = E_RUTA; p--;
                }
                break;
            case E_ESP_AUT_BARRAS:
                if (c == 47 && s.charCodeAt(p + 1) == 47) { estado = E_ESP_AUT_IGNORAR; p++; }
                else { estado = E_ESP_AUT_IGNORAR; p--; }
                break;
            case E_ESP_AUT_IGNORAR:
                if (c != 47 && c != 92) { estado = E_AUT; p--; }
                break;
            case E_AUT:
                if (c == 64) {
                    if (arroba) buf = '%40' + buf;
                    arroba = true;
                    for (k = 0; k < buf.length; k++) {
                        var cc = buf.codePointAt(k);
                        if (cc > 0xffff) k++;
                        if (cc == 58 && !clavePasada) { clavePasada = true; continue; }
                        var enc = urlPc(cc, pcUsuario);
                        if (clavePasada) url.password += enc; else url.username += enc;
                    }
                    buf = '';
                } else if (c == FIN || c == 47 || c == 63 || c == 35 || (esp && c == 92)) {
                    if (arroba && buf === '') return null;
                    p -= buf.length + 1;
                    buf = '';
                    estado = E_HOST;
                } else {
                    // (de golpe hasta el siguiente @, /, ?, # o \)
                    for (q = p + 1; q < n; q++) {
                        k = s.charCodeAt(q);
                        if (k == 64 || k == 47 || k == 63 || k == 35 || (esp && k == 92)) break;
                    }
                    buf += s.slice(p, q);
                    p = q - 1;
                }
                break;
            case E_HOST:
            case E_HOSTNAME:
                if (forzado && url.scheme == 'file') { p--; estado = E_FILE_HOST; }
                else if (c == 58 && !corchetes) {
                    if (buf === '') return null;
                    if (forzado == E_HOSTNAME) return null;
                    var h = urlHost(buf, !esp);
                    if (h === null) return null;
                    url.host = h; buf = ''; estado = E_PUERTO;
                } else if (c == FIN || c == 47 || c == 63 || c == 35 || (esp && c == 92)) {
                    p--;
                    if (esp && buf === '') return null;
                    if (forzado && buf === '' && (url.username !== '' || url.password !== '' || url.port !== null)) return null;
                    var h2 = urlHost(buf, !esp);
                    if (h2 === null) return null;
                    url.host = h2; buf = ''; estado = E_RUTA0;
                    if (forzado) return url;
                } else {
                    if (c == 91) corchetes = true;
                    if (c == 93) corchetes = false;
                    // (de golpe hasta el siguiente delimitador o corchete)
                    for (q = p + 1; q < n; q++) {
                        k = s.charCodeAt(q);
                        if (k == 58 || k == 47 || k == 63 || k == 35 || k == 91 || k == 93 || (esp && k == 92)) break;
                    }
                    buf += s.slice(p, q);
                    p = q - 1;
                }
                break;
            case E_PUERTO:
                if (c >= 48 && c <= 57) buf += String.fromCharCode(c);
                else if (c == FIN || c == 47 || c == 63 || c == 35 || (esp && c == 92) || forzado) {
                    if (buf !== '') {
                        var puerto = parseInt(buf, 10);
                        // (con estado forzado, lo cambiado antes se queda: el host de un setter host con mal puerto)
                        if (puerto > 65535) return forzado ? url : null;
                        url.port = puerto === urlPuertoDe(url.scheme) ? null : puerto;
                        buf = '';
                    }
                    if (forzado) return url;
                    estado = E_RUTA0; p--;
                } else return null;
                break;
            case E_FILE:
                url.scheme = 'file';
                esp = true;
                url.host = '';
                if (c == 47 || c == 92) estado = E_FILE_BARRA;
                else if (base && base.scheme == 'file') {
                    url.host = base.host; url.path = base.path.slice(); url.query = base.query;
                    if (c == 63) { url.query = ''; estado = E_CONSULTA; }
                    else if (c == 35) { url.fragment = ''; estado = E_ANCLA; }
                    else if (c != FIN) {
                        url.query = null;
                        if (!urlEmpiezaUnidadS(s, p)) urlAcortar(url);
                        else url.path = [];
                        estado = E_RUTA; p--;
                    }
                } else { estado = E_RUTA; p--; }
                break;
            case E_FILE_BARRA:
                if (c == 47 || c == 92) estado = E_FILE_HOST;
                else {
                    if (base && base.scheme == 'file') {
                        url.host = base.host;
                        if (!urlEmpiezaUnidadS(s, p) && base.path.length > 0 && urlUnidadNormal(base.path[0])) url.path.push(base.path[0]);
                    }
                    estado = E_RUTA; p--;
                }
                break;
            case E_FILE_HOST:
                if (c == FIN || c == 47 || c == 92 || c == 63 || c == 35) {
                    p--;
                    if (!forzado && urlUnidad(buf)) estado = E_RUTA;
                    else if (buf === '') {
                        url.host = '';
                        if (forzado) return url;
                        estado = E_RUTA0;
                    } else {
                        var hf = urlHost(buf, false);
                        if (hf === null) return null;
                        if (hf == 'localhost') hf = '';
                        url.host = hf;
                        if (forzado) return url;
                        buf = ''; estado = E_RUTA0;
                    }
                } else buf += s.charAt(p);
                break;
            case E_RUTA0:
                if (esp) { estado = E_RUTA; if (c != 47 && c != 92) p--; }
                else if (!forzado && c == 63) { url.query = ''; estado = E_CONSULTA; }
                else if (!forzado && c == 35) { url.fragment = ''; estado = E_ANCLA; }
                else if (c != FIN) { estado = E_RUTA; if (c != 47) p--; }
                else if (forzado && url.host === null) url.path.push('');
                break;
            case E_RUTA:
                if (c == FIN || c == 47 || (esp && c == 92) || (!forzado && (c == 63 || c == 35))) {
                    var barra = c == 47 || (esp && c == 92);
                    if (urlEsDosPuntos(buf)) {
                        urlAcortar(url);
                        if (!barra) url.path.push('');
                    } else if (urlEsPunto(buf) && !barra) url.path.push('');
                    else if (!urlEsPunto(buf)) {
                        if (url.scheme == 'file' && url.path.length == 0 && urlUnidad(buf)) buf = buf.charAt(0) + ':';
                        url.path.push(buf);
                    }
                    buf = '';
                    if (c == 63) { url.query = ''; estado = E_CONSULTA; }
                    if (c == 35) { url.fragment = ''; estado = E_ANCLA; }
                } else {
                    // (el trozo entero hasta el siguiente /, \, ? o #, codificado de una vez)
                    for (q = p + 1; q < n; q++) {
                        k = s.charCodeAt(q);
                        if (k == 47 || (esp && k == 92) || (!forzado && (k == 63 || k == 35))) break;
                    }
                    buf += urlCodificar(s.slice(p, q), RE_RUTA, pcRuta);
                    p = q - 1;
                }
                break;
            case E_OPACA:
                if (c == 63) { url.query = ''; estado = E_CONSULTA; }
                else if (c == 35) { url.fragment = ''; estado = E_ANCLA; }
                else if (c == 32) {
                    var sig = s.charCodeAt(p + 1);
                    url.path += sig == 63 || sig == 35 ? '%20' : ' ';
                } else if (c != FIN) {
                    for (q = p + 1; q < n; q++) { k = s.charCodeAt(q); if (k == 63 || k == 35 || k == 32) break; }
                    url.path += urlCodificar(s.slice(p, q), RE_C0, pcC0);
                    p = q - 1;
                }
                break;
            case E_CONSULTA:
                if (c == FIN || (!forzado && c == 35)) {
                    url.query += esp ? urlCodificar(buf, RE_CONS_ESP, pcConsultaEsp) : urlCodificar(buf, RE_CONS, pcConsulta);
                    buf = '';
                    if (c == 35) { url.fragment = ''; estado = E_ANCLA; }
                } else {
                    q = forzado ? n : s.indexOf('#', p);
                    if (q < 0) q = n;
                    buf += s.slice(p, q);
                    p = q - 1;
                }
                break;
            case E_ANCLA:
                if (c != FIN) {
                    url.fragment += urlCodificar(s.slice(p), RE_FRAG, pcFragmento);
                    p = n - 1;
                }
                break;
            }
        }
        return url;
    }
    // urlEmpiezaUnidad sobre el texto
    function urlEmpiezaUnidadS(s, i) {
        if (s.length - i < 2 || !urlLetra(s.charCodeAt(i))) return false;
        var d = s.charCodeAt(i + 1);
        if (d != 58 && d != 124) return false;
        if (s.length - i == 2) return true;
        var c = s.charCodeAt(i + 2);
        return c == 47 || c == 92 || c == 63 || c == 35;
    }
    function urlRutaTexto(u) {
        if (typeof u.path == 'string') return u.path;
        var r = '';
        for (var i = 0; i < u.path.length; i++) r += '/' + u.path[i];
        return r;
    }
    function urlSerializar(u, sinAncla) {
        var r = u.scheme + ':';
        if (u.host !== null) {
            r += '//';
            if (u.username !== '' || u.password !== '') r += u.username + (u.password !== '' ? ':' + u.password : '') + '@';
            r += u.host;
            if (u.port !== null) r += ':' + u.port;
        } else if (typeof u.path != 'string' && u.path.length > 1 && u.path[0] === '') r += '/.';
        r += urlRutaTexto(u);
        if (u.query !== null) r += '?' + u.query;
        if (!sinAncla && u.fragment !== null) r += '#' + u.fragment;
        return r;
    }
    function urlOrigen(u) {
        if (u.scheme == 'blob') {
            var dentro = urlBasico(urlRutaTexto(u), null);
            return dentro && (dentro.scheme == 'http' || dentro.scheme == 'https') ? urlOrigen(dentro) : 'null';
        }
        if (/^(ftp|http|https|ws|wss)$/.test(u.scheme)) return u.scheme + '://' + u.host + (u.port !== null ? ':' + u.port : '');
        return 'null';
    }
    // (un camino opaco sin consulta ni ancla pierde los espacios del final)
    function urlQuitarEspacios(u) {
        if (typeof u.path == 'string' && u.fragment === null && u.query === null) u.path = u.path.replace(/ +$/, '');
    }
    // un setter: el análisis con estado forzado sobre una copia; si vale, se queda
    function urlForzar(url, entrada, estado) {
        var u = urlBasico(entrada, null, urlCopiaReg(url._u), estado);
        if (u) url._u = u;
        return !!u;
    }
    function urlSinCredenciales(u) { return u.host === null || u.host === '' || u.scheme == 'file'; }
    function URL(url, base) {
        if (!(this instanceof URL)) throw new TypeError("Failed to construct 'URL': Please use the 'new' operator.");
        var b = null;
        if (base !== undefined) {
            b = urlBasico(String(base), null);
            if (!b) throw new TypeError("Failed to construct 'URL': Invalid base URL");
        }
        var u = urlBasico(String(url), b);
        if (!u) throw new TypeError("Failed to construct 'URL': Invalid URL");
        this._u = u;
        this._params = null;
    }
    URL.canParse = function (url, base) {
        var b = null;
        if (base !== undefined) { b = urlBasico(String(base), null); if (!b) return false; }
        return !!urlBasico(String(url), b);
    };
    URL.parse = function (url, base) { try { return new URL(url, base); } catch (e) { return null; } };
    // (las direcciones blob: y lo suyo, hasta revokeObjectURL; las leen XMLHttpRequest y fetch: datosDeBlobUrl)
    var blobs = 0, blobsUrl = new Map();
    URL.createObjectURL = function (o) {
        var u = 'blob:' + (g.location ? g.location.origin : 'null') + '/' + (++blobs);
        blobsUrl.set(u, o);
        return u;
    };
    URL.revokeObjectURL = function (u) { blobsUrl.delete(String(u)); };
    function urlProp(nombre, leer, escribir) {
        Object.defineProperty(URL.prototype, nombre, {get: leer, set: escribir, configurable: true, enumerable: true});
    }
    function urlParamsAlDia(url) { if (url._params) url._params._leer(url._u.query === null ? '' : url._u.query); }
    urlProp('href', function () { return urlSerializar(this._u); }, function (v) {
        var u = urlBasico(String(v), null);
        if (!u) throw new TypeError("Failed to set the 'href' property on 'URL': Invalid URL");
        this._u = u;
        urlParamsAlDia(this);
    });
    urlProp('origin', function () { return urlOrigen(this._u); });
    urlProp('protocol', function () { return this._u.scheme + ':'; }, function (v) { urlForzar(this, String(v) + ':', E_ESQ0); });
    urlProp('username', function () { return this._u.username; }, function (v) {
        if (!urlSinCredenciales(this._u)) this._u.username = urlPcTexto(String(v), pcUsuario);
    });
    urlProp('password', function () { return this._u.password; }, function (v) {
        if (!urlSinCredenciales(this._u)) this._u.password = urlPcTexto(String(v), pcUsuario);
    });
    urlProp('host', function () {
        var u = this._u;
        return u.host === null ? '' : u.port === null ? u.host : u.host + ':' + u.port;
    }, function (v) { if (typeof this._u.path != 'string') urlForzar(this, String(v), E_HOST); });
    urlProp('hostname', function () { return this._u.host === null ? '' : this._u.host; },
        function (v) { if (typeof this._u.path != 'string') urlForzar(this, String(v), E_HOSTNAME); });
    urlProp('port', function () { return this._u.port === null ? '' : String(this._u.port); }, function (v) {
        if (urlSinCredenciales(this._u)) return;
        v = String(v);
        if (v === '') this._u.port = null;
        else urlForzar(this, v, E_PUERTO);
    });
    urlProp('pathname', function () { return urlRutaTexto(this._u); }, function (v) {
        if (typeof this._u.path == 'string') return;
        var u = urlCopiaReg(this._u);
        u.path = [];
        u = urlBasico(String(v), null, u, E_RUTA0);
        if (u) this._u = u;
    });
    urlProp('search', function () { var q = this._u.query; return q === null || q === '' ? '' : '?' + q; }, function (v) {
        v = String(v);
        if (v === '') { this._u.query = null; urlQuitarEspacios(this._u); urlParamsAlDia(this); return; }
        var u = urlCopiaReg(this._u);
        u.query = '';
        u = urlBasico(v.charAt(0) == '?' ? v.slice(1) : v, null, u, E_CONSULTA);
        if (u) this._u = u;
        urlParamsAlDia(this);
    });
    urlProp('hash', function () { var f = this._u.fragment; return f === null || f === '' ? '' : '#' + f; }, function (v) {
        v = String(v);
        if (v === '') { this._u.fragment = null; urlQuitarEspacios(this._u); return; }
        var u = urlCopiaReg(this._u);
        u.fragment = '';
        u = urlBasico(v.charAt(0) == '#' ? v.slice(1) : v, null, u, E_ANCLA);
        if (u) this._u = u;
    });
    urlProp('searchParams', function () {
        // (la query tal cual, sin quitarle un "?" del principio como hace el constructor: "??a=b" da "?a" de nombre)
        if (!this._params) { this._params = new URLSearchParams(); this._params._leer(this._u.query === null ? '' : this._u.query); this._params._url = this; }
        return this._params;
    });
    URL.prototype.toString = URL.prototype.toJSON = function () { return urlSerializar(this._u); };
    URL.prototype[Symbol.toStringTag] = 'URL';

    // application/x-www-form-urlencoded (el de URLSearchParams)
    // (lo de siempre, sin % ni + ni nada que codificar: tal cual)
    function urlFormDes(s) { return /[%+]/.test(s) ? urlDecodificar(s.replace(/\+/g, ' ')) : s; }
    function urlFormCod(s) {
        s = String(s);
        if (!/[^A-Za-z0-9*\-._ ]/.test(s)) return s.indexOf(' ') < 0 ? s : s.replace(/ /g, '+');
        return urlPcTexto(s, pcFormulario).replace(/%20/g, '+');
    }
    function urlTextoUSV(s) { s = String(s); return !/[\ud800-\udfff]/.test(s) ? s : s.replace(/[\ud800-\udbff](?![\udc00-\udfff])|(^|[^\ud800-\udbff])[\udc00-\udfff]/g, function (x) { return x.length == 2 ? x.charAt(0) + '\ufffd' : '\ufffd'; }); }
    function URLSearchParams(init) {
        this._lista = [];
        this._url = null;
        if (init === undefined || init === null) return;
        if (typeof init == 'object' || typeof init == 'function') {
            if (typeof init[Symbol.iterator] == 'function') {
                for (var par of init) {
                    if (typeof par !== 'object' || par === null || typeof par[Symbol.iterator] != 'function') throw new TypeError("Failed to construct 'URLSearchParams': The provided value cannot be converted to a sequence.");
                    var p = Array.from(par);
                    if (p.length != 2) throw new TypeError("Failed to construct 'URLSearchParams': Sequence initializer must only contain pair elements");
                    this._lista.push([urlTextoUSV(p[0]), urlTextoUSV(p[1])]);
                }
            } else {
                // (record<USVString, USVString>: dos claves que quedan iguales al cambiar sus sustitutos sueltos por
                // U+FFFD son una, en el sitio de la primera y con el valor de la última)
                var sitio = new Map();
                for (var k of Reflect.ownKeys(init)) {
                    var d = Object.getOwnPropertyDescriptor(init, k);
                    if (typeof k != 'string' || !d || !d.enumerable) continue;
                    var ku = urlTextoUSV(k), vu = urlTextoUSV(init[k]);
                    if (sitio.has(ku)) this._lista[sitio.get(ku)][1] = vu;
                    else { sitio.set(ku, this._lista.length); this._lista.push([ku, vu]); }
                }
            }
        } else {
            var t = String(init);
            this._leer(t.charAt(0) == '?' ? t.slice(1) : t);
        }
    }
    var USP = URLSearchParams.prototype;
    USP._leer = function (s) {
        this._lista = [];
        String(s).split('&').forEach(function (t) {
            if (t === '') return;
            var i = t.indexOf('=');
            this._lista.push(i >= 0 ? [urlFormDes(t.slice(0, i)), urlFormDes(t.slice(i + 1))] : [urlFormDes(t), '']);
        }, this);
    };
    USP._cambio = function () {
        if (!this._url) return;
        var t = this.toString();
        this._url._u.query = t === '' ? null : t;
        if (t === '') urlQuitarEspacios(this._url._u);
    };
    USP.append = function (k, v) { this._lista.push([urlTextoUSV(k), urlTextoUSV(v)]); this._cambio(); };
    USP['delete'] = function (k, v) {
        k = urlTextoUSV(k);
        if (v !== undefined) v = urlTextoUSV(v);
        this._lista = this._lista.filter(function (p) { return !(p[0] === k && (v === undefined || p[1] === v)); });
        this._cambio();
    };
    USP.get = function (k) { k = urlTextoUSV(k); for (var i = 0; i < this._lista.length; i++) if (this._lista[i][0] === k) return this._lista[i][1]; return null; };
    USP.getAll = function (k) { k = urlTextoUSV(k); return this._lista.filter(function (p) { return p[0] === k; }).map(function (p) { return p[1]; }); };
    USP.has = function (k, v) {
        k = urlTextoUSV(k);
        if (v !== undefined) v = urlTextoUSV(v);
        return this._lista.some(function (p) { return p[0] === k && (v === undefined || p[1] === v); });
    };
    USP.set = function (k, v) {
        k = urlTextoUSV(k); v = urlTextoUSV(v);
        var hecho = false, r = [];
        for (var i = 0; i < this._lista.length; i++) {
            var p = this._lista[i];
            if (p[0] !== k) r.push(p);
            else if (!hecho) { r.push([k, v]); hecho = true; }
        }
        if (!hecho) r.push([k, v]);
        this._lista = r;
        this._cambio();
    };
    // (por unidades de UTF-16, estable)
    USP.sort = function () {
        this._lista = this._lista.map(function (p, i) { return [p, i]; })
            .sort(function (a, b) { return a[0][0] < b[0][0] ? -1 : a[0][0] > b[0][0] ? 1 : a[1] - b[1]; })
            .map(function (x) { return x[0]; });
        this._cambio();
    };
    USP.toString = function () { return this._lista.map(function (p) { return urlFormCod(p[0]) + '=' + urlFormCod(p[1]); }).join('&'); };
    // sobre la lista viva (si f borra, lo borrado ya no sale: core-js lo comprueba)
    USP.forEach = function (f, esto) {
        if (typeof f != 'function') throw new TypeError("Failed to execute 'forEach' on 'URLSearchParams': parameter 1 is not of type 'Function'.");
        for (var i = 0; i < this._lista.length; i++) f.call(esto, this._lista[i][1], this._lista[i][0], this);
    };
    // los iteradores, vivos como los de los navegadores (los que se borran mientras tanto ya no salen)
    function uspIter(usp, que) {
        var i = 0;
        var it = {next: function () {
            if (i >= usp._lista.length) return {value: undefined, done: true};
            var p = usp._lista[i++];
            return {value: que == 0 ? [p[0], p[1]] : que == 1 ? p[0] : p[1], done: false};
        }};
        it[Symbol.iterator] = function () { return this; };
        return it;
    }
    USP.entries = USP[Symbol.iterator] = function () { return uspIter(this, 0); };
    USP.keys = function () { return uspIter(this, 1); };
    USP.values = function () { return uspIter(this, 2); };
    Object.defineProperty(USP, 'size', {get: function () { return this._lista.length; }, configurable: true});
    USP[Symbol.toStringTag] = 'URLSearchParams';
    g.URL = g.webkitURL = URL;
    // Los import de los módulos (lo llama el C, _js_mod_normalizar): la dirección entera de n desde el módulo base, con
    // el import map de la página (<script type="importmap">: github.com pone ahí "react" y los suyos); '' si no hay
    var mapa = null;
    function mapaDe(tabla, base) {
        var r = {};
        if (tabla && typeof tabla == 'object')
            for (var k in tabla) {
                try { r[k] = new URL(String(tabla[k]), base).href; } catch (e) {}
            }
        return r;
    }
    function mapaLeer() {
        mapa = {imports: {}, scopes: []};
        var base = String(location.href);
        [].forEach.call(document.querySelectorAll('script[type=importmap]'), function (s) {
            var j;
            try { j = JSON.parse(s.textContent); } catch (e) { console.log('JS: importmap: ' + e); return; }
            var im = mapaDe(j.imports, base);
            for (var k in im) if (!(k in mapa.imports)) mapa.imports[k] = im[k];
            if (j.scopes && typeof j.scopes == 'object')
                for (var e in j.scopes) {
                    try { mapa.scopes.push([new URL(e, base).href, mapaDe(j.scopes[e], base)]); } catch (x) {}
                }
        });
        mapa.scopes.sort(function (a, b) { return b[0].length - a[0].length; });
    }
    function mapaBuscar(tabla, n) {
        if (Object.prototype.hasOwnProperty.call(tabla, n)) return tabla[n];
        var mejor = '';
        for (var k in tabla)
            if (k.charAt(k.length - 1) == '/' && n.indexOf(k) == 0 && k.length > mejor.length) mejor = k;
        return mejor ? tabla[mejor] + n.slice(mejor.length) : null;
    }
    g.__dashweb_modulo_url = function (base, n) {
        if (!mapa) mapaLeer();
        n = String(n);
        var clave = n;
        if (/^(\.\.?\/|\/)/.test(n)) {
            try { clave = new URL(n, base).href; } catch (e) { return ''; }
        }
        for (var i = 0; i < mapa.scopes.length; i++)
            if (String(base).indexOf(mapa.scopes[i][0]) == 0) {
                var r = mapaBuscar(mapa.scopes[i][1], clave);
                if (r) return r;
            }
        var r2 = mapaBuscar(mapa.imports, clave);
        if (r2) return r2;
        if (clave !== n || /^[a-z][a-z0-9+.-]*:/i.test(n)) return clave;
        return '';
    };
    g.URLSearchParams = URLSearchParams;

    // === XMLHttpRequest, fetch, Headers, Request, Response, AbortController, Blob, FormData (tarea 37e2) ===
    // Las peticiones van a dashweb (__dashweb_pedir) y vuelven en __dashweb_respuesta: el texto (sus bytes como
    // UTF-8) y los bytes (ArrayBuffer)
    function Headers(init) {
        this._m = {};
        if (init instanceof Headers) init.forEach(function (v, k) { this.append(k, v); }, this);
        else if (Array.isArray(init)) init.forEach(function (p) { this.append(p[0], p[1]); }, this);
        else if (init && typeof init == 'object') Object.keys(init).forEach(function (k) { this.append(k, init[k]); }, this);
    }
    Headers.prototype.append = function (k, v) {
        k = String(k).toLowerCase(); v = String(v);
        this._m[k] = k in this._m ? this._m[k] + ', ' + v : v;
    };
    Headers.prototype.set = function (k, v) { this._m[String(k).toLowerCase()] = String(v); };
    Headers.prototype.get = function (k) { k = String(k).toLowerCase(); return k in this._m ? this._m[k] : null; };
    Headers.prototype.has = function (k) { return String(k).toLowerCase() in this._m; };
    Headers.prototype['delete'] = function (k) { delete this._m[String(k).toLowerCase()]; };
    Headers.prototype.forEach = function (f, t) { Object.keys(this._m).sort().forEach(function (k) { f.call(t, this._m[k], k, this); }, this); };
    Headers.prototype.entries = Headers.prototype[Symbol.iterator] = function () {
        var m = this._m; return Object.keys(m).sort().map(function (k) { return [k, m[k]]; })[Symbol.iterator]();
    };
    Headers.prototype.keys = function () { return Object.keys(this._m).sort()[Symbol.iterator](); };
    Headers.prototype.values = function () { var m = this._m; return Object.keys(m).sort().map(function (k) { return m[k]; })[Symbol.iterator](); };

    // AbortSignal y AbortController como dice DOM (tarea 41d, WPT dom/abort): el motivo por omisión es una DOMException
    // (AbortError, TimeoutError); AbortSignal.any da una señal dependiente de las de verdad (no de otras dependientes);
    // al abortar, primero se marcan la señal y sus dependientes y después llegan los eventos abort (de confianza), en orden
    function AbortSignal() { this.aborted = false; this.reason = undefined; this.onabort = null; this._deps = []; this._fuentes = null; this._algos = []; }
    AbortSignal.prototype.addEventListener = function (t, f, o) { escuchar(this, t, f, o); };
    AbortSignal.prototype.removeEventListener = function (t, f, o) { olvidar(this, t, f, o); };
    AbortSignal.prototype.dispatchEvent = function (e) { return despachar(this, e); };
    AbortSignal.prototype.throwIfAborted = function () { if (this.aborted) throw this.reason; };
    AbortSignal.prototype[Symbol.toStringTag] = 'AbortSignal';
    function errorAbortar(r, nombre, m) {
        if (r !== undefined) return r;
        return new g.DOMException(m || 'signal is aborted without reason', nombre || 'AbortError');
    }
    function senalAbortar(s, r) {
        if (s.aborted) return;
        s.aborted = true;
        s.reason = r;
        var marcadas = [];
        s._deps.forEach(function (d) { if (!d.aborted) { d.aborted = true; d.reason = r; marcadas.push(d); } });
        [s].concat(marcadas).forEach(function (x) {
            // (antes del evento, lo que esperaba a la señal: los oyentes con signal se quitan)
            var a = x._algos; x._algos = [];
            a.forEach(function (f) { f(); });
            var ev = new Ev('abort');
            confiar(ev);
            despachar(x, ev);
        });
    }
    AbortSignal.abort = function (r) { var s = new AbortSignal(); s.aborted = true; s.reason = errorAbortar(r); return s; };
    AbortSignal.timeout = function (ms) {
        var s = new AbortSignal();
        g.setTimeout(function () { senalAbortar(s, errorAbortar(undefined, 'TimeoutError', 'signal timed out')); }, ms);
        return s;
    };
    AbortSignal.any = function (lista) {
        var r = new AbortSignal(), fuentes = [];
        lista = Array.from(lista);
        for (var i = 0; i < lista.length; i++) {
            if (lista[i].aborted) { r.aborted = true; r.reason = lista[i].reason; return r; }
        }
        lista.forEach(function (s) {
            (s._fuentes || [s]).forEach(function (f) { if (fuentes.indexOf(f) < 0) { fuentes.push(f); f._deps.push(r); } });
        });
        r._fuentes = fuentes;
        return r;
    };
    function AbortController() { this.signal = new AbortSignal(); }
    AbortController.prototype.abort = function (r) { senalAbortar(this.signal, errorAbortar(r)); };
    AbortController.prototype[Symbol.toStringTag] = 'AbortController';

    function Blob(partes, o) {
        var trozos = [];
        (partes || []).forEach(function (p) {
            if (p instanceof Blob) trozos.push(p._b);
            else if (p instanceof ArrayBuffer) trozos.push(new Uint8Array(p));
            else if (ArrayBuffer.isView(p)) trozos.push(new Uint8Array(p.buffer, p.byteOffset, p.byteLength));
            else trozos.push(new TextEncoder().encode(String(p)));
        });
        var n = trozos.reduce(function (s, t) { return s + t.length; }, 0), b = new Uint8Array(n), i = 0;
        trozos.forEach(function (t) { b.set(t, i); i += t.length; });
        this._b = b;
        this.size = n;
        // (con algo fuera de U+0020-U+007E, sin tipo; File API)
        this.type = o && o.type ? String(o.type).toLowerCase() : '';
        if (/[^\x20-\x7e]/.test(this.type)) this.type = '';
    }
    Blob.prototype.arrayBuffer = function () { return Promise.resolve(this._b.slice().buffer); };
    Blob.prototype.bytes = function () { return Promise.resolve(this._b.slice()); };
    Blob.prototype.text = function () { return Promise.resolve(new TextDecoder().decode(this._b)); };
    Blob.prototype.slice = function (a, z, t) { var r = new Blob([], {type: t}); r._b = this._b.slice(a, z); r.size = r._b.length; return r; };
    function File(partes, nombre, o) { Blob.call(this, partes, o); this.name = String(nombre); this.lastModified = o && o.lastModified !== undefined ? +o.lastModified : Date.now(); }
    File.prototype = Object.create(Blob.prototype);
    // FileReader (tarea 76): lee un Blob o un File como texto, ArrayBuffer, data: o cadena binaria; como en los
    // navegadores, después (loadstart, progress, load y loadend), y abort lo corta (abort y loadend)
    function FileReader() { this.readyState = 0; this.result = null; this.error = null; }
    FileReader.prototype = Object.create(Destino.prototype);
    FileReader.prototype.constructor = FileReader;
    ['EMPTY', 'LOADING', 'DONE'].forEach(function (k, i) { FileReader[k] = i; FileReader.prototype[k] = i; });
    ['loadstart', 'progress', 'load', 'abort', 'error', 'loadend'].forEach(function (k) { FileReader.prototype['on' + k] = null; });
    function frAviso(fr, t, n) {
        despachar(fr, new g.ProgressEvent(t, {lengthComputable: n !== undefined, loaded: n || 0, total: n || 0}));
    }
    function frBinario(b) {
        var r = '', i;
        for (i = 0; i < b.length; i += 8192) r += String.fromCharCode.apply(null, b.subarray(i, i + 8192));
        return r;
    }
    function frLeer(fr, blob, como, cod) {
        if (fr.readyState == 1) g.__dashweb_lanzar('InvalidStateError', 'The object is already busy reading Blobs.');
        if (!(blob instanceof Blob)) throw new TypeError("Failed to execute 'read' on 'FileReader': parameter 1 is not of type 'Blob'.");
        fr.readyState = 1; fr.result = null; fr.error = null;
        var vuelta = fr.__vuelta = (fr.__vuelta || 0) + 1, b = blob._b;
        setTimeout(function () {
            if (fr.__vuelta !== vuelta) return;
            frAviso(fr, 'loadstart', b.length);
            if (fr.__vuelta !== vuelta) return;
            var r;
            if (como == 'texto') { try { r = new TextDecoder(cod || 'utf-8').decode(b); } catch (e) { r = new TextDecoder().decode(b); } }
            else if (como == 'buffer') r = b.slice().buffer;
            else if (como == 'binario') r = frBinario(b);
            else r = 'data:' + (blob.type || 'application/octet-stream') + ';base64,' + g.btoa(frBinario(b));
            fr.result = r;
            fr.readyState = 2;
            frAviso(fr, 'progress', b.length);
            frAviso(fr, 'load', b.length);
            if (fr.readyState == 2) frAviso(fr, 'loadend', b.length);
        }, 0);
    }
    FileReader.prototype.readAsText = function (b, cod) { frLeer(this, b, 'texto', cod); };
    FileReader.prototype.readAsArrayBuffer = function (b) { frLeer(this, b, 'buffer'); };
    FileReader.prototype.readAsDataURL = function (b) { frLeer(this, b, 'url'); };
    FileReader.prototype.readAsBinaryString = function (b) { frLeer(this, b, 'binario'); };
    FileReader.prototype.abort = function () {
        if (this.readyState != 1) { this.readyState = this.readyState == 2 ? 2 : 0; return; }
        this.__vuelta = (this.__vuelta || 0) + 1;
        this.readyState = 2;
        this.result = null;
        frAviso(this, 'abort');
        frAviso(this, 'loadend');
    };
    FileReader.prototype[Symbol.toStringTag] = 'FileReader';

    function FileList() { throw new TypeError('Illegal constructor'); }
    FileList.prototype.item = function (i) { return this[i] || null; };
    Object.defineProperty(FileList.prototype, 'length', {get: function () { return this.__n || 0; }, configurable: true});
    FileList.prototype[Symbol.iterator] = Array.prototype.values;
    FileList.prototype[Symbol.toStringTag] = 'FileList';
    g.FileList = FileList;
    function listaFicheros(l) {
        var r = Object.create(FileList.prototype);
        Object.defineProperty(r, '__n', {value: 0, writable: true});
        l.forEach(function (f) { r[r.__n++] = f; });
        return r;
    }
    // DataTransfer: textos por tipo y ficheros (sin arrastrar nada: para las páginas que lo hacen y rellenan input.files)
    function DataTransfer() {
        var datos = [], fich = listaFicheros([]), yo = this;
        function clave(t) { t = String(t).toLowerCase(); return t == 'text' ? 'text/plain' : t == 'url' ? 'text/uri-list' : t; }
        function rehacer() {
            for (var i = 0; i < fich.__n; i++) delete fich[i];
            fich.__n = 0;
            datos.forEach(function (d) { if (d.f) fich[fich.__n++] = d.f; });
            for (i = 0; items[i]; i++) delete items[i];
            datos.forEach(function (d, i) {
                items[i] = {kind: d.f ? 'file' : 'string', type: d.t, getAsFile: function () { return d.f || null; },
                    getAsString: function (cb) { if (cb && !d.f) setTimeout(function () { cb(d.v); }, 0); }};
            });
        }
        var items = {};
        Object.defineProperty(items, 'length', {get: function () { return datos.length; }});
        Object.defineProperty(items, 'add', {value: function (v, t) {
            if (v instanceof File) datos.push({f: v, t: v.type});
            else {
                if (t === undefined) throw new TypeError("Failed to execute 'add' on 'DataTransferItemList': parameter 1 is not of type 'File'.");
                t = String(t).toLowerCase();
                if (datos.some(function (d) { return !d.f && d.t == t; })) g.__dashweb_lanzar('NotSupportedError', "An item already exists for type '" + t + "'.");
                datos.push({v: String(v), t: t});
            }
            rehacer();
            return items[datos.length - 1];
        }});
        Object.defineProperty(items, 'remove', {value: function (i) { datos.splice(i, 1); rehacer(); }});
        Object.defineProperty(items, 'clear', {value: function () { datos = []; rehacer(); }});
        Object.defineProperty(items, Symbol.iterator, {value: Array.prototype.values});
        this.dropEffect = 'none';
        this.effectAllowed = 'none';
        Object.defineProperty(this, 'items', {value: items, enumerable: true});
        Object.defineProperty(this, 'files', {value: fich, enumerable: true});
        Object.defineProperty(this, 'types', {enumerable: true, get: function () {
            var l = datos.filter(function (d) { return !d.f; }).map(function (d) { return d.t; });
            if (fich.length) l.push('Files');
            return Object.freeze(l);
        }});
        this.getData = function (t) { t = clave(t); var d = datos.filter(function (d) { return !d.f && d.t == t; })[0]; return d ? d.v : ''; };
        this.setData = function (t, v) { t = clave(t); datos = datos.filter(function (d) { return d.f || d.t != t; }); datos.push({v: String(v), t: t}); rehacer(); };
        this.clearData = function (t) { datos = datos.filter(function (d) { return d.f || (t !== undefined && d.t != clave(t)); }); rehacer(); };
        this.setDragImage = function () {};
    }
    DataTransfer.prototype[Symbol.toStringTag] = 'DataTransfer';
    g.DataTransfer = DataTransfer;

    function esEnviar(e) {
        return (e.localName == 'button' && (e.getAttribute('type') || 'submit').toLowerCase() != 'button' && (e.getAttribute('type') || '').toLowerCase() != 'reset') ||
            (e.localName == 'input' && /^(submit|image)$/.test(tipoDe(e)));
    }
    // (los que cuentan para enviar: los de form.elements y los botones con imagen, en el orden del documento)
    function camposDe(f, boton) {
        var l = [].slice.call(__dashweb_lista(f));
        if (boton && l.indexOf(boton) < 0) {
            for (var i = 0; i < l.length && l[i].compareDocumentPosition(boton) & 4; i++);
            l.splice(i, 0, boton);
        }
        return l;
    }
    function botonDe(f) {
        var b = [].filter.call(__dashweb_lista(f), esEnviar)[0] || null;
        var i = [].filter.call(f.querySelectorAll('input[type=image i]'), function (x) { return x.form === f; })[0];
        return i && (!b || b.compareDocumentPosition(i) & 2) ? i : b;
    }
    function direccionTexto(e) {
        var v = e.getAttribute('dir');
        for (var p = e; p && p.nodeType == 1; p = p.parentNode) {
            v = (p.getAttribute('dir') || '').toLowerCase();
            if (v == 'ltr' || v == 'rtl') return v;
            if (v == 'auto') {
                var m = /[A-Za-z\u00aa-\u02b8\u0370-\u058f]|[\u0590-\u08ff\ufb1d-\ufdfd\ufe70-\ufefc]/.exec(p === e ? e.value : p.textContent);
                return m && /[\u0590-\u08ff\ufb1d-\ufdfd\ufe70-\ufefc]/.test(m[0]) ? 'rtl' : 'ltr';
            }
        }
        return 'ltr';
    }
    // Lo que manda un formulario (HTML, "constructing the entry list"), con el evento formdata, que puede cambiarlo; null
    // si ya se está haciendo
    var enLista = new WeakSet();
    function entradasDe(f, boton, cod) {
        if (enLista.has(f)) return null;
        enLista.add(f);
        try {
            var fd = new FormData(), l = fd._l;
            camposDe(f, boton).forEach(function (e) {
                var n = e.getAttribute('name') || '', el = e.localName, t = el == 'input' ? tipoDe(e) : el == 'button' ? 'submit' : '';
                if (apagado(e) || e.closest('datalist') || /^(fieldset|object|output)$/.test(el)) return;
                if (el == 'button' ? e !== boton : /^(submit|image|reset|button)$/.test(t) && e !== boton) return;
                if (t == 'image') { n = n ? n + '.' : ''; l.push([n + 'x', '0'], [n + 'y', '0']); return; }
                if (!n) return;
                if (t == 'checkbox' || t == 'radio') { if (e.checked) l.push([n, e.hasAttribute('value') ? e.getAttribute('value') : 'on']); }
                else if (el == 'select') [].forEach.call(e.selectedOptions, function (o) { if (!o.disabled && !(o.parentNode.localName == 'optgroup' && o.parentNode.hasAttribute('disabled'))) l.push([n, o.value]); });
                else if (t == 'file') {
                    if (e.files.length) [].forEach.call(e.files, function (x) { l.push([n, x]); });
                    else l.push([n, new File([], '', {type: 'application/octet-stream'})]);
                } else if (t == 'hidden' && n.toLowerCase() == '_charset_') l.push([n, cod || 'UTF-8']);
                else l.push([n, String(e.value)]);
                var dn = e.getAttribute('dirname');
                if (dn && (el == 'textarea' || /^(hidden|text|search|tel|url|email|password|submit)$/.test(t))) l.push([dn, direccionTexto(e)]);
            });
            l.forEach(function (p) { p[0] = p[0].toWellFormed(); if (typeof p[1] == 'string') p[1] = p[1].toWellFormed(); });
            despachar(f, confiar(new g.FormDataEvent('formdata', {bubbles: true, formData: fd})));
            return fd._l;
        } finally { enLista.delete(f); }
    }
    // Un texto en los bytes de un juego de caracteres, un carácter por byte; lo que no tiene va como &#N; (HTML)
    var AL_REVES = {};
    function enBytes(t, cod) {
        t = String(t).toWellFormed();
        if (!/[^\x00-\x7f]/.test(t)) return t;
        var tabla = cod && cod != 'UTF-8' ? encTabla(cod.toLowerCase()) : null;
        if (!tabla) return deBytes(new g.TextEncoder().encode(t));
        var m = AL_REVES[cod];
        if (!m) { m = AL_REVES[cod] = {}; for (var i = tabla.length - 1; i >= 0; i--) if (tabla.charCodeAt(i) != 0xFFFF) m[tabla.charAt(i)] = String.fromCharCode(128 + i); }
        return t.replace(/[\ud800-\udbff][\udc00-\udfff]|[^\x00-\x7f]/g, function (c) { return m[c] || '&#' + c.codePointAt(0) + ';'; });
    }
    function deBytes(u) {
        var r = [];
        for (var i = 0; i < u.length; i += 4096) r.push(String.fromCharCode.apply(null, u.subarray(i, i + 4096)));
        return r.join('');
    }
    function aBytes(b) {
        var u = new Uint8Array(b.length);
        for (var i = 0; i < b.length; i++) u[i] = b.charCodeAt(i);
        return u;
    }
    function saltos(t) { return String(t).replace(/\r\n?|\n/g, '\r\n'); }
    function porCiento(b) {
        return b.replace(/[^*\-._0-9A-Za-z ]/g, function (c) { c = c.charCodeAt(0); return (c < 16 ? '%0' : '%') + c.toString(16).toUpperCase(); }).replace(/ /g, '+');
    }
    function codUrl(l, cod) {
        return l.map(function (p) { return porCiento(enBytes(saltos(p[0]), cod)) + '=' + porCiento(enBytes(saltos(p[1] instanceof Blob ? p[1].name : p[1]), cod)); }).join('&');
    }
    function codPartes(l, cod) {
        var lim = '----TachyonFormBoundary' + Math.random().toString(36).slice(2, 12), t = '';
        function esc(x) { return enBytes(x, cod).replace(/\n/g, '%0A').replace(/\r/g, '%0D').replace(/"/g, '%22'); }
        l.forEach(function (p) {
            var v = p[1];
            t += '--' + lim + '\r\nContent-Disposition: form-data; name="' + esc(saltos(p[0])) + '"';
            if (v instanceof Blob) t += '; filename="' + esc(v.name !== undefined ? v.name : 'blob') + '"\r\nContent-Type: ' + (v.type || 'application/octet-stream') + '\r\n\r\n' + deBytes(v._b) + '\r\n';
            else t += '\r\n\r\n' + enBytes(saltos(v), cod) + '\r\n';
        });
        return {bytes: t + '--' + lim + '--\r\n', tipo: 'multipart/form-data; boundary=' + lim};
    }
    // El envío (HTML, "form submission algorithm"): con el action, method, enctype y target del botón si los trae. A un
    // marco, se carga aquí; a la página, queda pedido en __dashweb_envio y lo hace Tachyon (src/dashweb.dash)
    var malEscrito = '', PEDIDO = [], idaClic = 0;
    Object.defineProperty(g, '__dashweb_envio_dato', {value: function (i) { return i == 4 ? malEscrito : PEDIDO[i] || ''; }});
    function enviarForm(f, boton) {
        var d = f.ownerDocument;
        function se() { return f.isConnected && !!d.defaultView; }
        function dato(a) { var v = boton && boton.getAttribute('form' + a); return v === null || v === undefined || v === false ? f.getAttribute(a) : v; }
        if (!se() || enLista.has(f)) return;
        var metodo = (dato('method') || '').toLowerCase(), tipo = (dato('enctype') || '').toLowerCase(), cod = null;
        if (metodo == 'dialog') {
            var g1 = f.closest('dialog');
            if (g1 && g1.hasAttribute('open') && g1.close) { if (boton && boton.hasAttribute('value')) g1.close(boton.getAttribute('value')); else g1.close(); }
            return;
        }
        (f.getAttribute('accept-charset') || '').split(/[ \t\n\f\r]+/).forEach(function (x) { if (!cod && x) cod = encDoc(x); });
        cod = cod || encDoc(d.characterSet || 'utf-8') || 'UTF-8';
        if (cod != 'UTF-8' && !encTabla(cod.toLowerCase())) cod = 'UTF-8';
        var l = entradasDe(f, boton, cod);
        if (!l || !se()) return;
        var accion = String(dato('action') || '').trim(), u, cuerpo = '', ct = '';
        try { u = new URL(accion || (d === document ? location.href : d.URL), accion ? String(d.baseURI || location.href) : location.href).href; } catch (e) { return; }
        var esq = u.slice(0, u.indexOf(':')).toLowerCase(), destino = marcoDestino(f, dato('target'));
        if (esq == 'javascript') {
            var c = u.slice(11);
            try { c = decodeURIComponent(c); } catch (e) {}
            setTimeout(function () { try { (0, eval)(c); } catch (e) { console.log('JS: ' + e); } }, 0);
            return;
        }
        if (metodo == 'post' && /^https?$/.test(esq)) {
            if (tipo == 'multipart/form-data') { var m = codPartes(l, cod); cuerpo = m.bytes; ct = m.tipo; }
            else if (tipo == 'text/plain') {
                ct = tipo;
                cuerpo = enBytes(l.map(function (p) { return saltos(p[0]) + '=' + saltos(p[1] instanceof Blob ? p[1].name : p[1]) + '\r\n'; }).join(''), cod);
            } else { ct = 'application/x-www-form-urlencoded'; cuerpo = codUrl(l, cod); }
        } else {
            metodo = 'get';
            if (/^(https?|file|ftp|data|tachyon)$/.test(esq)) {
                var h = u.indexOf('#'), cola = h >= 0 ? u.slice(h) : '';
                if (h >= 0) u = u.slice(0, h);
                u = u.split('?')[0] + '?' + codUrl(l, cod) + cola;
            } else if (esq == 'mailto') u = u.split('?')[0] + '?' + codUrl(l, cod).replace(/\+/g, '%20');
        }
        metodo = metodo.toUpperCase();
        // (si su onclick ya lo había enviado, vale este, el del botón)
        if (boton) clearTimeout(idaClic);
        if (destino && metodo == 'GET') marcoApuntar(destino, u);
        if (destino) { idaClic = marcoIr(destino, u, {metodo: metodo, cuerpo: cuerpo, tipo: ct}); return; }
        PEDIDO = [metodo, u, ct, cuerpo.replace(/[\x00\x01]/g, function (c) { return c == '\x00' ? '\x01\x02' : '\x01\x01'; })];
        g.__dashweb_envio = f;
    }

    function FormData(form, boton) {
        this._l = [];
        if (form === undefined) return;
        if (!form || form.localName != 'form') throw new TypeError("Failed to construct 'FormData': parameter 1 is not of type 'HTMLFormElement'.");
        if (boton !== undefined && boton !== null) {
            if (!(boton instanceof HTMLElement) || !esEnviar(boton)) throw new TypeError("Failed to construct 'FormData': The specified element is not a submit button.");
            if (boton.form !== form) g.__dashweb_lanzar('NotFoundError', "Failed to construct 'FormData': The specified element is not owned by this form element.");
        }
        var l = entradasDe(form, boton || null);
        if (!l) g.__dashweb_lanzar('InvalidStateError', "Failed to construct 'FormData': The form is constructing entry list.");
        this._l = l.slice();
    }
    // (un Blob va como File: con el nombre que le dan, o "blob" si no es ya un File; XHR)
    function entradaFD(k, v, nombre, n) {
        if (!(v instanceof Blob)) return [String(k), String(v)];
        if (n > 2 || !(v instanceof File)) v = new File([v], n > 2 ? nombre : v instanceof File ? v.name : 'blob', {type: v.type, lastModified: v.lastModified});
        return [String(k), v];
    }
    FormData.prototype.append = function (k, v, nombre) { this._l.push(entradaFD(k, v, nombre, arguments.length)); };
    FormData.prototype.set = function (k, v, nombre) {
        var e = entradaFD(k, v, nombre, arguments.length), i = -1;
        for (var j = 0; j < this._l.length; j++) if (this._l[j][0] == e[0]) { i = j; break; }
        if (i < 0) { this._l.push(e); return; }
        this._l[i] = e;
        var resto = this._l.slice(i + 1).filter(function (p) { return p[0] != e[0]; });
        this._l = this._l.slice(0, i + 1).concat(resto);
    };
    FormData.prototype.get = function (k) { for (var p of this._l) if (p[0] == k) return p[1]; return null; };
    FormData.prototype.getAll = function (k) { return this._l.filter(function (p) { return p[0] == k; }).map(function (p) { return p[1]; }); };
    FormData.prototype.has = function (k) { return this._l.some(function (p) { return p[0] == k; }); };
    FormData.prototype['delete'] = function (k) { this._l = this._l.filter(function (p) { return p[0] != k; }); };
    FormData.prototype.forEach = function (f, t) { this._l.forEach(function (p) { f.call(t, p[1], p[0], this); }, this); };
    FormData.prototype.entries = FormData.prototype[Symbol.iterator] = function () { return this._l.map(function (p) { return [p[0], p[1]]; })[Symbol.iterator](); };
    FormData.prototype.keys = function () { return this._l.map(function (p) { return p[0]; })[Symbol.iterator](); };
    FormData.prototype.values = function () { return this._l.map(function (p) { return p[1]; })[Symbol.iterator](); };

    // El cuerpo de una petición como texto, y su Content-Type si lo pide (URLSearchParams, FormData, Blob)
    function cuerpoDe(b) {
        if (b === undefined || b === null) return {texto: '', tipo: ''};
        // (un texto es un USVString: los sustitutos sueltos pasan a U+FFFD antes de ir en UTF-8; WPT
        // send-data-string-invalid-unicode)
        if (typeof b == 'string') return textoCuerpo(b.toWellFormed(), 'text/plain;charset=UTF-8');
        if (b instanceof URLSearchParams) return {texto: b.toString(), tipo: 'application/x-www-form-urlencoded;charset=UTF-8'};
        // (FormData en partes, multipart/form-data, como lo esperan los servidores)
        if (b instanceof FormData) {
            var m = codPartes(b._l, 'UTF-8');
            return {texto: m.bytes, tipo: m.tipo, bin: /[^\x02-\x7f]/.test(m.bytes) ? binario(aBytes(m.bytes)) : undefined};
        }
        if (b instanceof Blob) return {texto: new TextDecoder().decode(b._b), tipo: b.type, bin: binario(b._b)};
        // (un documento, serializado: XML o HTML; XMLHttpRequest)
        if (b && b.nodeType === 9 && b.documentElement !== undefined) {
            var html = !b.contentType || b.contentType == 'text/html';
            if (html) return {texto: (b.doctype ? '<!DOCTYPE ' + b.doctype.name + '>' : '') + (b.documentElement ? b.documentElement.outerHTML : ''), tipo: 'text/html;charset=UTF-8', doc: true};
            return {texto: new g.XMLSerializer().serializeToString(b), tipo: 'application/xml;charset=UTF-8', doc: true};
        }
        if (b instanceof ArrayBuffer || ArrayBuffer.isView(b)) {
            var u = b instanceof ArrayBuffer ? new Uint8Array(b) : new Uint8Array(b.buffer, b.byteOffset, b.byteLength);
            return {texto: new TextDecoder().decode(u), tipo: '', bin: binario(u)};
        }
        return textoCuerpo(String(b).toWellFormed(), 'text/plain;charset=UTF-8');
    }
    // Un texto como cuerpo: tal cual si es ASCII; si no, sus bytes UTF-8 (a C el texto llega en Latin-1 y lo de más
    // allá se perdía: WPT send-data-string-invalid-unicode)
    function textoCuerpo(t, tipo) {
        if (!/[^\x00-\x7f]/.test(t)) return {texto: t, tipo: tipo};
        return {texto: t, tipo: tipo, bin: binario(new g.TextEncoder().encode(t))};
    }
    // Los bytes de un cuerpo binario como texto escapado para C y Dash, que no llevan el byte 0: el 0 va como 1 2 y el
    // 1 como 1 1 (lib/http.dash los desescapa al mandarlos). YouTube manda sus peticiones a youtubei comprimidas con
    // gzip en un Uint8Array, y salían decodificadas como UTF-8: 400 (tarea 64d)
    function binario(u) {
        var trozos = [], i, k, c, t;
        for (i = 0; i < u.length; i += 2048) {
            t = '';
            for (k = i; k < u.length && k < i + 2048; k++) {
                c = u[k];
                t += c == 0 ? '\x01\x02' : c == 1 ? '\x01\x01' : String.fromCharCode(c);
            }
            trozos.push(t);
        }
        return trozos.join('');
    }

    var peticiones = {}, sigPeticion = 1, sello = {};
    // xhr.upload: un EventTarget con sus on... (aún sin eventos de subida: el cuerpo va entero a la vez)
    function XMLHttpRequestUpload(s) { if (s !== sello) throw new TypeError('Illegal constructor'); }
    var XUP = XMLHttpRequestUpload.prototype;
    XUP.addEventListener = function (t, f, o) { escuchar(this, t, f, o); };
    XUP.removeEventListener = function (t, f, o) { olvidar(this, t, f, o); };
    XUP.dispatchEvent = function (e) { return despachar(this, e); };
    XUP[Symbol.toStringTag] = 'XMLHttpRequestUpload';
    g.XMLHttpRequestUpload = XMLHttpRequestUpload;
    function XMLHttpRequest() {
        this.readyState = 0; this.status = 0; this.statusText = ''; this._tx = ''; this.response = '';
        this.responseURL = ''; this._to = 0; this._cred = false;
        this._cab = []; this._resp = {}; this._id = 0; this._rt = ''; this._sinc = false; this._enviado = false;
        this.upload = new XMLHttpRequestUpload(sello);
    }
    ['UNSENT', 'OPENED', 'HEADERS_RECEIVED', 'LOADING', 'DONE'].forEach(function (k, i) { XMLHttpRequest[k] = XMLHttpRequest.prototype[k] = i; });
    var XP = XMLHttpRequest.prototype;
    XP[Symbol.toStringTag] = 'XMLHttpRequest';
    XP.addEventListener = function (t, f, o) { escuchar(this, t, f, o); };
    XP.removeEventListener = function (t, f, o) { olvidar(this, t, f, o); };
    XP.dispatchEvent = function (e) { return despachar(this, e); };
    // (n, los bytes que han llegado; de, los que dice Content-Length, si se sabe: lengthComputable)
    XP._ev = function (t, n, de) { despachar(this, n || de ? new g.ProgressEvent(t, {lengthComputable: de > 0, loaded: n || 0, total: de || 0}) : new g.ProgressEvent(t)); };
    // (los on... en el prototipo, null: 'onload' in xhr; WPT xmlhttprequest-basic)
    ['readystatechange', 'loadstart', 'progress', 'abort', 'error', 'load', 'timeout', 'loadend'].forEach(function (k) {
        XP['on' + k] = null;
        if (k != 'readystatechange') XUP['on' + k] = null;
    });
    // La subida (XMLHttpRequest, "upload listener flag"): con cuerpo y alguien escuchando en xhr.upload al enviar,
    // loadstart al empezar y progress, load y loadend al acabar de mandarlo (antes de las cabeceras de la respuesta); si
    // algo falla antes, el evento del fallo y loadend
    function subidaEscuchada(u) {
        if (u.__ev) for (var k in u.__ev) if (u.__ev[k] && u.__ev[k].length) return true;
        return ['loadstart', 'progress', 'abort', 'error', 'load', 'timeout', 'loadend'].some(function (k) { return u['on' + k] != null; });
    }
    function subidaEv(x, t, n) {
        despachar(x.upload, new g.ProgressEvent(t, {lengthComputable: n > 0, loaded: t == 'loadstart' ? 0 : n, total: n}));
    }
    function subidaFin(x, fallo) {
        var n = x._subida;
        if (n == null) return;
        x._subida = null;
        if (fallo) { subidaEv(x, fallo, 0); subidaEv(x, 'loadend', 0); return; }
        subidaEv(x, 'progress', n); subidaEv(x, 'load', n); subidaEv(x, 'loadend', n);
    }
    // responseType: solo los que hay ('' y los cinco); otro se ignora. Con LOADING o DONE, InvalidStateError; en uno
    // síncrono, InvalidAccessError (XMLHttpRequest; WPT xhr)
    Object.defineProperty(XP, 'responseType', {configurable: true, enumerable: true, get: function () { return this._rt; },
        set: function (v) {
            // (uno que no es de la lista se ignora antes que nada: así es un enum de WebIDL)
            if (['', 'arraybuffer', 'blob', 'document', 'json', 'text'].indexOf(String(v)) < 0) return;
            if (this.readyState == 3 || this.readyState == 4) g.__dashweb_lanzar('InvalidStateError', "Failed to set the 'responseType' property: the response is already loading or done.");
            if (this._sinc) g.__dashweb_lanzar('InvalidAccessError', "Failed to set the 'responseType' property: not for synchronous requests.");
            v = String(v);
            if (['', 'arraybuffer', 'blob', 'document', 'json', 'text'].indexOf(v) >= 0) this._rt = v;
        }});
    // (el método: un token de HTTP, o SyntaxError; CONNECT, TRACE y TRACK, SecurityError; solo DELETE, GET, HEAD,
    // OPTIONS, POST y PUT van en mayúsculas, los demás tal cual; XMLHttpRequest)
    XP.open = function (m, u, asinc, usuario, clave) {
        m = String(m);
        if (!/^[!#$%&'*+\-.^_`|~0-9A-Za-z]+$/.test(m)) g.__dashweb_lanzar('SyntaxError', "'" + m + "' is not a valid HTTP method.");
        if (/^(connect|trace|track)$/i.test(m)) g.__dashweb_lanzar('SecurityError', "'" + m + "' HTTP method is unsupported.");
        this._m = /^(delete|get|head|options|post|put)$/i.test(m) ? m.toUpperCase() : m;
        this._u = dirValida(u);
        // (usuario y contraseña: a la dirección, como dice XMLHttpRequest; send() los manda en Authorization)
        if ((usuario != null || clave != null) && /^https?:/i.test(this._u)) {
            try {
                var du = new g.URL(this._u);
                if (usuario != null) du.username = String(usuario);
                if (clave != null) du.password = String(clave);
                this._u = du.href;
            } catch (x) {}
        }
        this._cab = [];
        // (síncrono: open(m, u, false); con un responseType puesto, InvalidAccessError)
        this._sinc = arguments.length > 2 && !asinc;
        if (this._sinc && this._rt !== '') { this._sinc = false; g.__dashweb_lanzar('InvalidAccessError', 'Synchronous requests cannot have a responseType.'); }
        if (this._sinc && this._to) { this._sinc = false; g.__dashweb_lanzar('InvalidAccessError', 'Synchronous requests cannot have a timeout.'); }
        this._enviado = false; this._doc = null; this._vez = (this._vez || 0) + 1;
        // (readystatechange solo si no estaba ya en OPENED: open() dos veces seguidas avisa una; WPT xhr open-open-send)
        if (this.readyState != 1) { this.readyState = 1; this._ev('readystatechange'); }
    };
    // (un nombre que es un token de HTTP y un valor sin NUL ni saltos de línea, o SyntaxError; solo con OPENED)
    XP.setRequestHeader = function (k, v) {
        if (arguments.length < 2) throw new TypeError("Failed to execute 'setRequestHeader' on 'XMLHttpRequest': 2 arguments required.");
        if (this.readyState != 1 || this._enviado) g.__dashweb_lanzar('InvalidStateError', "Failed to execute 'setRequestHeader': the object's state must be OPENED.");
        k = String(k); v = String(v).replace(/^[\t\n\r ]+|[\t\n\r ]+$/g, '');
        // (ByteString: nada por encima de 255; WPT setrequestheader-bogus-*)
        if (/[^\0-\xff]/.test(k + v)) throw new TypeError("Failed to execute 'setRequestHeader' on 'XMLHttpRequest': String contains non ISO-8859-1 code point.");
        if (!/^[!#$%&'*+\-.^_`|~0-9A-Za-z]+$/.test(k)) g.__dashweb_lanzar('SyntaxError', "'" + k + "' is not a valid HTTP header field name.");
        if (/[\0\r\n]/.test(v)) g.__dashweb_lanzar('SyntaxError', "'" + v + "' is not a valid HTTP header field value.");
        // (las prohibidas de Fetch no se mandan, sin error; ni x-http-method-override y compañía con CONNECT, TRACE o TRACK)
        var kl = k.toLowerCase();
        if (CAB_PROHIBIDAS.test(kl) || (/^x-(http-method|http-method-override|method-override)$/.test(kl) &&
            v.split(',').some(function (m) { return /^(connect|trace|track)$/i.test(m.trim()); }))) return;
        // (la misma cabecera otra vez: los valores juntos, "a, b"; XMLHttpRequest)
        for (var i = 0; i < this._cab.length; i++) {
            var c = this._cab[i], dp = c.indexOf(':');
            if (c.slice(0, dp).toLowerCase() == kl) { this._cab[i] = c + ', ' + v; return; }
        }
        this._cab.push(k + ': ' + v);
    };
    var CAB_PROHIBIDAS = /^(accept-charset|accept-encoding|access-control-request-headers|access-control-request-method|connection|content-length|cookie|cookie2|date|dnt|expect|host|keep-alive|origin|referer|set-cookie|te|trailer|transfer-encoding|upgrade|via|proxy-.*|sec-.*)$/;
    // overrideMimeType: el tipo (y su charset) con que se lee la respuesta; uno que no es un tipo MIME,
    // application/octet-stream
    XP.overrideMimeType = function (t) {
        if (this.readyState >= 3) g.__dashweb_lanzar('InvalidStateError', 'The object\'s state must not be LOADING or DONE.');
        // (analizado y escrito otra vez; si no es un tipo MIME, application/octet-stream)
        var m = mimeAnalizar(t);
        this._omt = m ? mimeEscribir(m) : 'application/octet-stream';
    };
    // El tipo de la respuesta ("final MIME type"): el de overrideMimeType o, si no, el de Content-Type (text/xml si no
    // se entiende); charset: el del primero si lo trae, si no el de Content-Type (XMLHttpRequest)
    function xhrMime(x) {
        if (x._mime && x._mime.de === x._resp) return x._mime;
        var om = x._omt != null ? mimeAnalizar(x._omt) : null, rm = mimeAnalizar(x._resp['content-type'] || '');
        var f = om || rm || {tipo: 'text', subtipo: 'xml', params: new Map()};
        x._mime = {de: x._resp, esencia: f.tipo + '/' + f.subtipo, texto: om ? x._omt : rm ? mimeEscribir(rm) : 'text/xml',
            charset: (om && om.params.get('charset')) || (rm && rm.params.get('charset')) || null};
        return x._mime;
    }
    function mimeXml(e) { return e == 'text/xml' || e == 'application/xml' || /\+xml$/.test(e); }
    // El texto de la respuesta (XMLHttpRequest, "text response"): la BOM manda; si no, el charset del tipo (el de
    // overrideMimeType o el de Content-Type), y con responseType "" y un tipo XML el encoding de <?xml ...?>; si no,
    // UTF-8. Lo normal (UTF-8 sin BOM) es el texto que ya dio C, sin decodificar otra vez
    function xhrTexto(x, texto, bytes) {
        var u = bytes ? new Uint8Array(bytes) : null, enc = null, bom = null;
        if (u && u.length >= 2) {
            if (u[0] == 0xEF && u[1] == 0xBB && u[2] == 0xBF) bom = 'utf-8';
            else if (u[0] == 0xFE && u[1] == 0xFF) bom = 'utf-16be';
            else if (u[0] == 0xFF && u[1] == 0xFE) bom = 'utf-16le';
        }
        if (x._rt == 'json') { enc = 'utf-8'; if (bom != 'utf-8') bom = null; }
        else if (!bom && u) {
            var fm = xhrMime(x);
            if (fm.charset) enc = ENC_ETIQUETAS[fm.charset.trim().toLowerCase()] || null;
            if (!enc && (x._rt == '' || x._rt == 'document') && mimeXml(fm.esencia)) {
                var cab = String.fromCharCode.apply(null, u.subarray(0, 200));
                var d = /^<\?xml\s+version\s*=\s*["'][^"']*["']\s+encoding\s*=\s*["']([^"']+)["']/.exec(cab);
                if (d) enc = ENC_ETIQUETAS[d[1].toLowerCase()] || null;
                if (enc == 'utf-16le' || enc == 'utf-16be') enc = 'utf-8';
            }
            // (un documento HTML: el charset de su <meta> en los primeros 1024 bytes; "document response")
            if (!enc && (x._rt == 'document' || x._pagina) && (fm.esencia == 'text/html' || x._pagina && !fm.esencia)) {
                var mc = /<meta[^>]*?charset\s*=\s*["']?([^"'\s;>\/]+)/i.exec(String.fromCharCode.apply(null, u.subarray(0, 1024)));
                if (mc) enc = ENC_ETIQUETAS[mc[1].toLowerCase()] || null;
                if (enc == 'utf-16le' || enc == 'utf-16be') enc = 'utf-8';
                // (la página de un marco que no lo dice: si no es UTF-8, windows-1252, como una de fuera)
                if (!enc && x._pagina) {
                    try { new g.TextDecoder('utf-8', {fatal: true}).decode(u); } catch (e) { enc = 'windows-1252'; }
                }
                x._encUsado = enc;
            }
        }
        if (bom) enc = bom;
        if (!enc || enc == 'utf-8' && !bom) return texto;
        return new g.TextDecoder(enc).decode(u);
    }
    // timeout (ms; 0, sin límite): no en uno síncrono (InvalidAccessError); en uno en marcha cuenta desde send(). Al
    // pasar, la petición se corta y acaba con un error de red y el evento timeout (XMLHttpRequest)
    Object.defineProperty(XP, 'timeout', {configurable: true, enumerable: true, get: function () { return this._to; },
        set: function (v) {
            if (this._sinc) g.__dashweb_lanzar('InvalidAccessError', "Failed to set the 'timeout' property: timeouts cannot be set for synchronous requests.");
            this._to = Number(v) >>> 0;
            if (this._enviado && peticiones[this._id] === this) xhrPlazo(this);
        }});
    function xhrPlazo(x) {
        if (x._plazo) { g.clearTimeout(x._plazo); x._plazo = 0; }
        if (!x._to || x._sinc) return;
        var id = x._id;
        x._plazo = g.setTimeout(function () {
            x._plazo = 0;
            if (peticiones[id] !== x) return;
            delete peticiones[id]; __dashweb_cancelar(id);
            x._vez = (x._vez || 0) + 1; x._enviado = false;
            xhrErrorRed(x);
            x.readyState = 4;
            x._ev('readystatechange'); subidaFin(x, 'timeout'); x._ev('timeout'); x._ev('loadend');
        }, Math.max(0, x._to - (Date.now() - x._t0)));
    }
    // withCredentials: con una enviada, o ya no sin abrir ni abierta, InvalidStateError (XMLHttpRequest)
    Object.defineProperty(XP, 'withCredentials', {configurable: true, enumerable: true, get: function () { return this._cred; },
        set: function (v) {
            if ((this.readyState != 0 && this.readyState != 1) || this._enviado) g.__dashweb_lanzar('InvalidStateError', "Failed to set the 'withCredentials' property: the value may only be set if the object's state is UNSENT or OPENED.");
            this._cred = !!v;
        }});
    // El documento de la respuesta (XMLHttpRequest, "document response"): según el tipo (el de overrideMimeType o el de
    // Content-Type; si no se entiende, text/xml), HTML solo con responseType "document" y XML (text/xml,
    // application/xml, */*+xml) con el analizador de XML; otro tipo, o XML mal formado, null
    function xhrDocumento(x) {
        if (x._texto == null) return null;
        var tipo = xhrMime(x).esencia, html = tipo == 'text/html';
        if (html ? x._rt == '' : !mimeXml(tipo)) return null;
        var texto = xhrTexto(x, x._texto, x._bytes), d = docNuevo(x.responseURL || document.URL);
        // (sus <script>, ya empezados: pasados a la página no corren, como los de DOMParser; WPT xhr
        // responseXML-xml-scripting-support-disabled)
        if (html) return inertes(docHtml(d, texto));
        N.setAttribute.call(d, 'xml', '1');
        try { return inertes(docXml(d, xmlAnalizar(d, texto), tipo)); } catch (e) { return null; }
    }
    // responseText: solo con responseType "" o "text" (si no, InvalidStateError)
    Object.defineProperty(XP, 'responseText', {configurable: true, enumerable: true, get: function () {
        if (this._rt != '' && this._rt != 'text') g.__dashweb_lanzar('InvalidStateError', "Failed to read the 'responseText' property: the response type is not '' or 'text'.");
        return this._tx;
    }});
    // responseXML: solo con responseType "" o "document" (si no, InvalidStateError) y al acabar; se hace la primera vez
    // que se pide
    Object.defineProperty(XP, 'responseXML', {configurable: true, enumerable: true, get: function () {
        if (this._rt != '' && this._rt != 'document') g.__dashweb_lanzar('InvalidStateError', "Failed to read the 'responseXML' property: the response type is not '' or 'document'.");
        if (this.readyState != 4 || this._doc == null) return null;
        if (this._doc === true) this._doc = xhrDocumento(this);
        return this._doc;
    }});
    // Un tipo MIME (MIME Sniffing, "parse a MIME type"): {tipo, subtipo, params (Map, el primero de cada nombre)} o
    // null si no lo es; y escrito otra vez ("serialize"), con las comillas que hagan falta
    var MIME_TOKEN = /^[!#$%&'*+\-.^_`|~0-9A-Za-z]+$/, MIME_COMILLAS = /^[\t\x20-\x7E\x80-\xFF]*$/;
    function mimeAnalizar(s) {
        s = String(s).replace(/^[\t\n\r ]+|[\t\n\r ]+$/g, '');
        var i = s.indexOf('/');
        if (i < 0) return null;
        var tipo = s.slice(0, i), j = s.indexOf(';', i), sub = (j < 0 ? s.slice(i + 1) : s.slice(i + 1, j)).replace(/[\t\n\r ]+$/, '');
        if (!MIME_TOKEN.test(tipo) || !MIME_TOKEN.test(sub)) return null;
        var r = {tipo: tipo.toLowerCase(), subtipo: sub.toLowerCase(), params: new Map()}, p = j < 0 ? s.length : j;
        while (p < s.length) {
            p++;
            while (/[\t\n\r ]/.test(s[p] || '')) p++;
            var q = p;
            while (p < s.length && s[p] != ';' && s[p] != '=') p++;
            var nombre = s.slice(q, p).toLowerCase(), valor;
            if (p >= s.length) break;
            if (s[p] == ';') continue;
            p++;
            if (s[p] == '"') {
                valor = ''; p++;
                while (p < s.length && s[p] != '"') {
                    if (s[p] == '\\') { p++; valor += p < s.length ? s[p] : '\\'; p++; }
                    else valor += s[p++];
                }
                while (p < s.length && s[p] != ';') p++;
            } else {
                q = p;
                while (p < s.length && s[p] != ';') p++;
                valor = s.slice(q, p).replace(/[\t\n\r ]+$/, '');
                if (valor == '') continue;
            }
            if (nombre && MIME_TOKEN.test(nombre) && MIME_COMILLAS.test(valor) && !r.params.has(nombre)) r.params.set(nombre, valor);
        }
        return r;
    }
    function mimeEscribir(m) {
        var t = m.tipo + '/' + m.subtipo;
        m.params.forEach(function (v, k) {
            t += ';' + k + '=' + (v && MIME_TOKEN.test(v) ? v : '"' + v.replace(/["\\]/g, '\\$&') + '"');
        });
        return t;
    }
    // CORS (Fetch): una petición a otro origen lleva Origin; con un método o una cabecera que no son "seguros", antes
    // va la consulta previa (OPTIONS, con Access-Control-Request-Method y -Headers), que se recuerda lo que diga
    // Access-Control-Max-Age (5 s si no lo dice). La respuesta, solo con Access-Control-Allow-Origin (* sin
    // credenciales, o el origen de la página, y entonces Access-Control-Allow-Credentials: true); de sus cabeceras, la
    // página ve las seguras y las de Access-Control-Expose-Headers. lib/jsdom.dash ya cierra el paso sin
    // Access-Control-Allow-Origin; esto es lo demás. WPT xhr access-control-*
    function paginaOrigen() { var o = g.location && g.location.origin; return o ? String(o) : 'null'; }
    function corsDe(u) {
        if (!/^https?:/i.test(u)) return false;
        try { return new g.URL(u).origin !== paginaOrigen(); } catch (e) { return false; }
    }
    function cabMapa(cab) {
        var h = {};
        String(cab).split('\r\n').forEach(function (l) {
            var p = l.indexOf(':');
            if (p > 0) h[l.slice(0, p).trim().toLowerCase()] = l.slice(p + 1).trim();
        });
        return h;
    }
    var CORS_MALOS = /[\u0000-\u0008\u000a-\u001f"():<>?@\[\\\]{}\u007f]/;
    function cabSegura(k, v) {
        if (v.length > 128) return false;
        if (k == 'accept') return !CORS_MALOS.test(v);
        if (k == 'accept-language' || k == 'content-language') return /^[0-9A-Za-z *,\-.;=]*$/.test(v);
        if (k == 'content-type') {
            var m = !CORS_MALOS.test(v) && mimeAnalizar(v);
            return !!m && /^(application\/x-www-form-urlencoded|multipart\/form-data|text\/plain)$/.test(m.tipo + '/' + m.subtipo);
        }
        if (k == 'range') return /^bytes=\d+-\d*$/.test(v);
        return false;
    }
    function lista(s, bajas) {
        return s == null ? null : s.split(',').map(function (t) { t = t.trim(); return bajas ? t.toLowerCase() : t; }).filter(Boolean);
    }
    var previas = Object.create(null);
    // (null si no hace falta la consulta previa; si no, lo que hay que mandar y comprobar)
    function corsPrevia(m, cab, cred, u, forzar) {
        var raras = [];
        cab.forEach(function (h) {
            var dp = h.indexOf(':'), k = h.slice(0, dp).trim().toLowerCase();
            if (!cabSegura(k, h.slice(dp + 1).trim()) && raras.indexOf(k) < 0) raras.push(k);
        });
        raras.sort();
        var simple = m == 'GET' || m == 'HEAD' || m == 'POST';
        if (simple && !raras.length && !forzar) return null;
        var clave = (cred ? '1 ' : '0 ') + paginaOrigen() + ' ' + u, c = previas[clave];
        if (c && c.hasta <= Date.now()) { delete previas[clave]; c = null; }
        if (c && (c.m[m] || (c.m['*'] && !cred)) && raras.every(function (k) { return c.h[k] || (c.h['*'] && !cred && k != 'authorization'); })) return null;
        var pc = ['Origin: ' + paginaOrigen(), 'Access-Control-Request-Method: ' + m];
        if (raras.length) pc.push('Access-Control-Request-Headers: ' + raras.join(','));
        return {cab: pc, m: m, raras: raras, cred: cred, clave: clave, forzar: forzar};
    }
    function corsBien(h, cred) {
        var a = h['access-control-allow-origin'];
        if (a == null) return false;
        if (a === '*' && !cred) return true;
        return a === paginaOrigen() && (!cred || h['access-control-allow-credentials'] === 'true');
    }
    function corsPreviaBien(pv, estado, cab) {
        var h = cabMapa(cab);
        if (estado < 200 || estado > 299 || !corsBien(h, pv.cred)) return false;
        var ms = lista(h['access-control-allow-methods']) || (pv.forzar ? [pv.m] : []), hs = lista(h['access-control-allow-headers'], true) || [];
        if (!(ms.indexOf(pv.m) >= 0 || (ms.indexOf('*') >= 0 && !pv.cred) || /^(GET|HEAD|POST)$/.test(pv.m))) return false;
        if (!pv.raras.every(function (k) { return hs.indexOf(k) >= 0 || (hs.indexOf('*') >= 0 && !pv.cred && k != 'authorization'); })) return false;
        var edad = parseInt(h['access-control-max-age'], 10);
        if (isNaN(edad)) edad = 5;
        if (edad > 0) {
            var c = previas[pv.clave] || {m: Object.create(null), h: Object.create(null)};
            c.hasta = Date.now() + Math.min(edad, 7200) * 1000;
            ms.forEach(function (x) { c.m[x] = true; });
            hs.forEach(function (x) { c.h[x] = true; });
            previas[pv.clave] = c;
        }
        return true;
    }
    function corsExpuestas(h, cred) {
        var e = lista(h['access-control-expose-headers'], true) || [], todas = e.indexOf('*') >= 0 && !cred;
        return function (k) {
            return todas || e.indexOf(k) >= 0 || /^(cache-control|content-language|content-length|content-type|expires|last-modified|pragma)$/.test(k);
        };
    }
    XP.send = function (b) {
        // (sin abrir, o ya enviada: InvalidStateError; XMLHttpRequest)
        if (this.readyState != 1 || this._enviado) g.__dashweb_lanzar('InvalidStateError', "Failed to execute 'send': the object's state must be OPENED.");
        if (this._m == 'GET' || this._m == 'HEAD') b = null;
        var c = cuerpoDe(b), id = sigPeticion++, puesto = -1;
        this._cab.forEach(function (h, i) { if (/^content-type:/i.test(h)) puesto = i; });
        if (puesto < 0) { if (c.tipo) this._cab.push('Content-Type: ' + c.tipo); }
        else if (typeof b == 'string' || c.doc || b instanceof URLSearchParams) {
            // (el Content-Type de la página, con charset UTF-8 si dice otro: el cuerpo va en UTF-8; si no se entiende
            // como tipo MIME, tal cual; XMLHttpRequest)
            var h = this._cab[puesto], dp = h.indexOf(':'), mt = mimeAnalizar(h.slice(dp + 1));
            if (mt && mt.params.has('charset') && mt.params.get('charset').toLowerCase() != 'utf-8') {
                mt.params.set('charset', 'UTF-8');
                this._cab[puesto] = h.slice(0, dp) + ': ' + mimeEscribir(mt);
            }
        }
        this._id = id;
        peticiones[id] = this;
        this._enviado = true; this._t0 = Date.now();
        // (el plazo cuenta desde que acaba el script que llamó a send(): hasta entonces la petición no avanza, y una
        // tarea larga no debe gastarlo; WPT xhr-timeout-longtask)
        if (this._to && !this._sinc) {
            var yo = this;
            g.setTimeout(function () { if (peticiones[id] === yo) { yo._t0 = Date.now(); xhrPlazo(yo); } }, 0);
        }
        // (uno síncrono, sin loadstart ni los pasos de antes: solo DONE al acabar; si un oyente de loadstart la aborta
        // o la abre otra vez, ya no se pide; XMLHttpRequest)
        this._subida = null;
        if (!this._sinc) {
            var vez = this._vez;
            // (la subida se apunta antes del loadstart: si un oyente suyo aborta, upload también recibe abort y
            // loadend; WPT xhr abort-event-order)
            if (b != null && subidaEscuchada(this.upload))
                this._subida = c.bin !== undefined ? c.bin.length - (c.bin.split('\x01').length - 1) : String(c.texto == null ? '' : c.texto).length;
            this._ev('loadstart');
            if (this._vez !== vez) return;
            if (this._subida != null) {
                subidaEv(this, 'loadstart', this._subida);
                if (this._vez !== vez) return;
            }
        }
        // (una dirección data: o blob: se resuelve aquí, sin red; data: con cualquier método, blob: solo con GET, si no
        // error de red; con HEAD, sin cuerpo; Fetch)
        var local = /^data:/i.test(this._u) ? 1 : /^blob:/i.test(this._u) ? 2 : 0;
        if (local) {
            var dd = local == 1 ? datosDeDataUrl(this._u) : this._m != 'GET' ? null : datosDeBlobUrl(this._u, this._cab), yo = this;
            if (dd && this._m == 'HEAD') { dd.texto = ''; dd.bytes = new Uint8Array(0); }
            var acabar = function () {
                if (!dd) g.__dashweb_respuesta(id, 0, '', '', yo._u, '', null, 'local');
                else g.__dashweb_respuesta(id, dd.estado || 200, dd.razon || 'OK', dd.cab || 'content-type: ' + dd.tipo + '\r\n', yo._u, dd.texto, dd.bytes.buffer, '');
            };
            if (this._sinc) acabar(); else g.setTimeout(acabar, 0);
        } else {
            var au = conAutorizacion(this), m0 = this._m, yx = this;
            var pedir = function (cb) {
                if (c.bin !== undefined) __dashweb_pedir(id, m0, au.u, cb.concat(['x-tachyon-binario: 1']).join('\n'), c.bin);
                else __dashweb_pedir(id, m0, au.u, cb.join('\n'), c.texto);
            };
            // (Origin: a otro origen, o con un método que no es GET ni HEAD; Fetch)
            this._cors = corsDe(au.u);
            var cabs = this._cors || (m0 != 'GET' && m0 != 'HEAD') ? au.cab.concat(['Origin: ' + paginaOrigen()]) : au.cab;
            // (con usuario y contraseña propios, como los navegadores: primero sin ellos, y con el 401, otra vez con ellos)
            this._reintento = au.luego ? function () { pedir(cabs.concat(['Authorization: ' + au.luego])); } : null;
            // (con oyentes en upload, la consulta previa va siempre; XMLHttpRequest, "upload listener flag")
            var pv = this._cors ? corsPrevia(m0, au.cab, !!this._cred, au.u, !this._sinc && subidaEscuchada(this.upload)) : null;
            if (pv) {
                var pid = sigPeticion++;
                peticiones[pid] = {_previa: pv, _fin: function (ok) {
                    if (peticiones[id] !== yx) return;
                    if (ok) pedir(cabs);
                    else g.__dashweb_respuesta(id, 0, '', '', yx._u, '', null, 'CORS');
                }};
                __dashweb_pedir(pid, 'OPTIONS', au.u, pv.cab.join('\n'), '');
                if (this._sinc) __dashweb_esperar(pid);
            } else pedir(cabs);
            if (this._subida != null) { var ys = this; g.setTimeout(function () { if (peticiones[id] === ys) subidaFin(ys); }, 0); }
            if (this._sinc) { __dashweb_esperar(id); while (this._reintentando) { this._reintentando = false; __dashweb_esperar(id); } }
        }
        // (uno síncrono que acaba en error de red lanza NetworkError, sin eventos; XMLHttpRequest)
        if (this._sinc && this._errorRed) { this._errorRed = false; g.__dashweb_lanzar('NetworkError', 'Failed to load \'' + this._u + '\'.'); }
    };
    // Usuario y contraseña (Fetch, "use-URL-credentials" y "authentication entry"): los de la dirección van en
    // Authorization: Basic (y no en la dirección); si la respuesta no es 401, se guardan para su origen y van en las
    // siguientes que no traen los suyos. Un Authorization de setRequestHeader gana. WPT xhr send-authentication-*
    var autorizados = Object.create(null);
    function conAutorizacion(x) {
        var u = x._u, cab = x._cab, m = /^(https?:\/\/)([^\/?#]*)@/i.exec(u), aut = null;
        x._aut = null;
        if (m) {
            u = m[1] + u.slice(m[0].length);
            var ui = m[2], dp = ui.indexOf(':');
            var dec = function (t) { try { return decodeURIComponent(t); } catch (e) { return t; } };
            var par = dec(dp < 0 ? ui : ui.slice(0, dp)) + ':' + (dp < 0 ? '' : dec(ui.slice(dp + 1)));
            aut = 'Basic ' + g.btoa(String.fromCharCode.apply(null, new g.TextEncoder().encode(par)));
        }
        if (!aut && !autorizados.hay) return {u: u, cab: cab};
        for (var i = 0; i < cab.length; i++) if (/^authorization:/i.test(cab[i])) return {u: u, cab: cab};
        var org = /^https?:\/\/[^\/?#]*/i.exec(u);
        org = org ? org[0].toLowerCase() : '';
        if (aut) { x._aut = [org, aut]; if (autorizados[org] !== aut) return {u: u, cab: cab, luego: aut}; }
        else aut = autorizados[org];
        return {u: u, cab: aut ? cab.concat(['Authorization: ' + aut]) : cab};
    }
    // Lo de una dirección blob: (Fetch, "scheme fetch"): el Blob entero (200) o, con una cabecera Range de un solo
    // trozo, ese trozo (206, con Content-Range); null (error de red) si no existe, o con un Range que no vale
    function datosDeBlobUrl(u, cab) {
        var b = blobsUrl.get(u.replace(/#.*$/, ''));
        if (!(b instanceof Blob)) return null;
        var rango = null, total = b.size, t0 = 0, t1 = total;
        cab.forEach(function (h) { if (/^range:/i.test(h)) rango = h.slice(h.indexOf(':') + 1).trim(); });
        var r = {estado: 200, razon: 'OK', cab: 'content-length: ' + total + '\r\ncontent-type: ' + b.type + '\r\n'};
        if (rango !== null) {
            // (parse a single range header value, con espacios: bytes=a-b, bytes=a- o bytes=-n)
            var m = /^bytes[ \t]*=[ \t]*(\d*)[ \t]*-[ \t]*(\d*)$/.exec(rango);
            if (!m || m[1] === '' && m[2] === '') return null;
            var a = m[1] === '' ? null : +m[1], z = m[2] === '' ? null : +m[2];
            if (a !== null && z !== null && a > z) return null;
            if (a === null) { a = Math.max(0, total - z); z = total - 1; }
            else {
                if (a >= total) return null;
                if (z === null || z >= total) z = total - 1;
            }
            t0 = a; t1 = z + 1;
            r = {estado: 206, razon: 'Partial Content', cab: 'content-length: ' + (t1 - t0) + '\r\ncontent-range: bytes ' + a + '-' + z + '/' + total + '\r\ncontent-type: ' + b.type + '\r\n'};
        }
        r.bytes = b._b.slice(t0, t1);
        r.texto = new g.TextDecoder().decode(r.bytes);
        return r;
    }
    // (el tipo, el texto y los bytes de una dirección data:; null si no vale)
    function datosDeDataUrl(u) {
        var coma = u.indexOf(',');
        if (coma < 0) return null;
        var cab = u.slice(5, coma), cuerpo = u.slice(coma + 1), b64 = /;\s*base64\s*$/i.test(cab), bytes;
        if (b64) cab = cab.replace(/;\s*base64\s*$/i, '');
        var tipo = cab.trim() || 'text/plain;charset=US-ASCII';
        if (tipo[0] == ';') tipo = 'text/plain' + tipo;
        try {
            if (b64) {
                var bin = g.atob(decodeURIComponent(cuerpo).replace(/[\t\n\f\r ]/g, ''));
                bytes = new Uint8Array(bin.length);
                for (var i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
            } else {
                var t = unescape(cuerpo);
                bytes = new Uint8Array(t.length);
                for (var j = 0; j < t.length; j++) bytes[j] = t.charCodeAt(j) & 255;
            }
        } catch (e) { return null; }
        return {tipo: tipo, bytes: bytes, texto: new g.TextDecoder().decode(bytes)};
    }
    // abort(): si estaba en marcha (enviada y sin acabar, también desde un readystatechange de la respuesta), DONE
    // con un error de red y sus eventos; y desde DONE, UNSENT sin eventos (XMLHttpRequest)
    function xhrErrorRed(x) {
        x.status = 0; x.statusText = ''; x._resp = {}; x.responseURL = ''; x._tx = ''; x._doc = null;
        x.response = x._rt == '' || x._rt == 'text' ? '' : null;
    }
    XP.abort = function () {
        if (peticiones[this._id] === this) { delete peticiones[this._id]; __dashweb_cancelar(this._id); }
        this._vez = (this._vez || 0) + 1;
        if (this._enviado && this.readyState >= 1 && this.readyState <= 3) {
            this._enviado = false;
            xhrErrorRed(this);
            this.readyState = 4;
            this._ev('readystatechange'); subidaFin(this, 'abort'); this._ev('abort'); this._ev('loadend');
        }
        if (this.readyState == 4) { this.readyState = 0; xhrErrorRed(this); }
    };
    // window.stop(): las peticiones en marcha se cortan, y en una tarea aparte acaban en DONE con abort (sin volver a
    // UNSENT, que eso es de abort()); si antes se abre otra vez, nada (WPT xhr abort-after-stop, open-after-stop)
    g.stop = function () {
        Object.keys(peticiones).forEach(function (id) {
            var x = peticiones[id], vez = x._vez;
            delete peticiones[id]; __dashweb_cancelar(id);
            if (x._plazo) { g.clearTimeout(x._plazo); x._plazo = 0; }
            g.setTimeout(function () {
                if (x._vez !== vez || !x._enviado) return;
                x._vez = (x._vez || 0) + 1; x._enviado = false;
                xhrErrorRed(x);
                x.readyState = 4;
                x._ev('readystatechange'); subidaFin(x, 'abort'); x._ev('abort'); x._ev('loadend');
            }, 0);
        });
    };
    XP.getResponseHeader = function (k) { k = String(k).toLowerCase(); return k in this._resp ? this._resp[k] : null; };
    XP.getAllResponseHeaders = function () {
        // (en minúsculas y por orden de nombre en mayúsculas: "a" antes que "_"; XMLHttpRequest)
        var r = this._resp;
        return Object.keys(r).sort(function (a, b) { a = a.toUpperCase(); b = b.toUpperCase(); return a < b ? -1 : a > b ? 1 : 0; }).map(function (k) { return k + ': ' + r[k] + '\r\n'; }).join('');
    };
    g.__dashweb_respuesta = function (id, estado, razon, cab, url, texto, bytes, error) {
        var x = peticiones[id];
        // (la consulta previa de CORS: sigue la petición o acaba en error de red)
        if (x && x._previa) { delete peticiones[id]; x._fin(!error && corsPreviaBien(x._previa, estado, cab)); return; }
        // (de otro origen, sin el permiso que toca: error de red; si no, la página ve solo las cabeceras expuestas)
        var cors = x && !error && (x._cors || corsDe(url)) ? cabMapa(cab) : null;
        if (cors && !corsBien(cors, !!x._cred)) { error = 'CORS'; x._reintento = null; }
        // (un 401 con usuario y contraseña sin mandar aún: otra vez, ya con ellos)
        if (x && x._reintento && !error && estado == 401) {
            var f = x._reintento;
            x._reintento = null; x._reintentando = true;
            f();
            return;
        }
        delete peticiones[id];
        if (!x) return;
        x._texto = texto; x._bytes = bytes; x._doc = error ? null : true;
        if (x._aut && !error && estado != 401) { autorizados[x._aut[0]] = x._aut[1]; autorizados.hay = true; }
        if (error && x._sinc) { x.readyState = 4; x.status = 0; x._enviado = false; x._errorRed = true; return; }
        if (error) {
            x.readyState = 4; x.status = 0; x._enviado = false;
            x._ev('readystatechange'); subidaFin(x, 'error'); x._ev('error'); x._ev('loadend');
            return;
        }
        subidaFin(x);
        x._resp = {};
        String(cab).split('\r\n').forEach(function (l) {
            var p = l.indexOf(':');
            // (Set-Cookie no se ve desde la página; XMLHttpRequest)
            var k = p > 0 ? l.slice(0, p).trim().toLowerCase() : '';
            // (sin quitar los espacios del final: lib/http.dash ya quitó los de cada valor, y si se juntaron vacíos el
            // ", " del final es parte del valor; XMLHttpRequest)
            if (k && k != 'set-cookie' && k != 'set-cookie2') x._resp[k] = l.slice(p + 1).replace(/^[ \t]+/, '');
        });
        if (cors) { var ve = corsExpuestas(cors, !!x._cred); for (var kr in x._resp) if (!ve(kr)) delete x._resp[kr]; }
        x.status = estado; x.statusText = razon; x.responseURL = url;
        // (vez: si un oyente la aborta o la abre otra vez, lo de esta respuesta acaba ahí)
        var vez = x._vez;
        // (lo que cuentan progress, load y loadend: el total, solo si Content-Length lo dice y el cuerpo no venía
        // comprimido; WPT xhr send-response-event-order, firing-events-http-content-length)
        var n = bytes ? bytes.byteLength : texto ? texto.length : 0, de = 0;
        if (n && !x._resp['content-encoding'] && +x._resp['content-length'] === n) de = n;
        var t = x.responseType, enTexto = t == '' || t == 'text', tx = enTexto || t == 'json' ? xhrTexto(x, texto, bytes) : texto;
        if (!x._sinc) {
            x.readyState = 2; x._ev('readystatechange'); if (x._vez !== vez) return;
            // (LOADING y progress, con el primer trozo del cuerpo: sin cuerpo, de HEADERS_RECEIVED a DONE; XMLHttpRequest)
            // (y en LOADING ya se lee el texto que ha llegado; lo que no es texto, null; response-json-during-loading)
            if (n > 0) {
                if (enTexto) x._tx = x.response = tx; else x.response = null;
                x.readyState = 3; x._ev('readystatechange'); if (x._vez !== vez) return;
            }
            x._ev('progress', n, de); if (x._vez !== vez) return;
        }
        x._tx = tx;
        if (t == 'json') { try { x.response = JSON.parse(tx); } catch (e) { x.response = null; } }
        else if (t == 'arraybuffer') x.response = bytes;
        else if (t == 'blob') x.response = new Blob([bytes], {type: xhrMime(x).texto});
        else x.response = tx;
        x.readyState = 4; x._enviado = false;
        if (t == 'document') x.response = x.responseXML;
        x._ev('readystatechange'); if (x._vez !== vez) return;
        x._ev('load', n, de); if (x._vez !== vez) return;
        x._ev('loadend', n, de);
    };

    // formData() de Response y Request (Fetch): según su Content-Type, urlencoded o multipart/form-data; otro, TypeError
    function aFormData(texto, tipo) {
        var t = String(tipo || '').toLowerCase(), f = new FormData();
        if (t.indexOf('multipart/form-data') >= 0) {
            var m = /boundary=(?:"([^"]+)"|([^;\s]+))/i.exec(String(tipo));
            if (!m) throw new TypeError('Could not parse content as FormData.');
            texto.split('--' + (m[1] || m[2])).slice(1).forEach(function (parte) {
                if (parte.slice(0, 2) == '--') return;
                var i = parte.indexOf('\r\n\r\n');
                if (i < 0) return;
                var cab = parte.slice(0, i), cuerpo = parte.slice(i + 4).replace(/\r\n$/, '');
                var n = /name="([^"]*)"/i.exec(cab), fn = /filename="([^"]*)"/i.exec(cab);
                if (!n) return;
                if (!fn) { f.append(n[1], cuerpo); return; }
                var ct = /content-type:[ \t]*([^\r\n]*)/i.exec(cab);
                f.append(n[1], new Blob([cuerpo], {type: ct ? ct[1] : ''}), fn[1]);
            });
            return f;
        }
        if (t.indexOf('application/x-www-form-urlencoded') >= 0) {
            new URLSearchParams(texto).forEach(function (v, k) { f.append(k, v); });
            return f;
        }
        throw new TypeError('Could not parse content as FormData.');
    }
    function Response(cuerpo, o) {
        o = o || {};
        this.status = o.status === undefined ? 200 : o.status;
        this.statusText = o.statusText || '';
        this.ok = this.status >= 200 && this.status < 300;
        this.headers = new Headers(o.headers);
        this.url = o.url || '';
        this.redirected = false;
        this.type = 'basic';
        this.bodyUsed = false;
        if (cuerpo === undefined || cuerpo === null) { this._texto = ''; this._bytes = new ArrayBuffer(0); }
        else if (cuerpo instanceof ArrayBuffer) { this._bytes = cuerpo; this._texto = null; }
        else { var c = cuerpoDe(cuerpo); this._texto = c.texto; this._bytes = null; if (c.tipo && !this.headers.has('content-type')) this.headers.set('content-type', c.tipo); }
    }
    var RP = Response.prototype;
    RP._t = function () { this.bodyUsed = true; return this._texto !== null ? this._texto : new TextDecoder().decode(new Uint8Array(this._bytes)); };
    RP._b = function () { this.bodyUsed = true; return this._bytes !== null ? this._bytes : new TextEncoder().encode(this._texto).buffer; };
    RP.text = function () { return Promise.resolve(this._t()); };
    RP.json = function () { var t = this._t(); return new Promise(function (ok) { ok(JSON.parse(t)); }); };
    RP.arrayBuffer = function () { return Promise.resolve(this._b()); };
    RP.bytes = function () { return Promise.resolve(new Uint8Array(this._b())); };
    RP.blob = function () { return Promise.resolve(new Blob([this._b()], {type: this.headers.get('content-type') || ''})); };
    RP.formData = function () { var r = this; return new Promise(function (ok) { ok(aFormData(r._t(), r.headers.get('content-type'))); }); };
    RP.clone = function () { var r = Object.create(RP); for (var k in this) if (this.hasOwnProperty(k)) r[k] = this[k]; r.headers = new Headers(this.headers); return r; };
    // body: un ReadableStream con todo de una vez (el cliente de React lee así lo que le da el servidor)
    Object.defineProperty(RP, 'body', {get: function () {
        if (this._cuerpo) return this._cuerpo;
        var b = new Uint8Array(this._bytes !== null ? this._bytes : new TextEncoder().encode(this._texto).buffer);
        this._cuerpo = new ReadableStream({start: function (c) { if (b.length) c.enqueue(b); c.close(); }});
        return this._cuerpo;
    }, configurable: true});
    Response.error = function () { var r = new Response(null, {status: 0}); r.type = 'error'; return r; };
    Response.json = function (d, o) { o = o || {}; var h = new Headers(o.headers); h.set('content-type', 'application/json'); o.headers = h; return new Response(JSON.stringify(d), o); };
    Response.redirect = function (u, s) { return new Response(null, {status: s || 302, headers: {location: String(u)}}); };

    function Request(entrada, o) {
        o = o || {};
        var base = entrada instanceof Request ? entrada : null;
        this.url = base ? base.url : new URL(String(entrada), String(document.baseURI || location.href)).href;
        this.method = String(o.method || (base && base.method) || 'GET').toUpperCase();
        this.headers = new Headers(o.headers || (base && base.headers));
        this.body = o.body !== undefined ? o.body : base ? base.body : null;
        this.signal = o.signal || (base && base.signal) || new AbortSignal();
        this.credentials = o.credentials || 'same-origin';
        this.mode = o.mode || 'cors';
        this.cache = o.cache || 'default';
        this.redirect = o.redirect || 'follow';
        this.referrer = 'about:client';
        this.priority = o.priority || 'auto';
        this.bodyUsed = false;
        if (this.body !== null && !this.headers.has('content-type')) {
            var tc = cuerpoDe(this.body).tipo;
            if (tc) this.headers.set('content-type', tc);
        }
    }
    var QP = Request.prototype;
    QP.clone = function () { return new Request(this); };
    QP._t = function () { this.bodyUsed = true; return cuerpoDe(this.body).texto; };
    QP.text = function () { return Promise.resolve(this._t()); };
    QP.json = function () { var t = this._t(); return new Promise(function (ok) { ok(JSON.parse(t)); }); };
    QP.arrayBuffer = function () { return Promise.resolve(new TextEncoder().encode(this._t()).buffer); };
    QP.bytes = function () { return Promise.resolve(new TextEncoder().encode(this._t())); };
    QP.blob = function () { return Promise.resolve(new Blob([this._t()], {type: this.headers.get('content-type') || ''})); };
    QP.formData = function () { var r = this; return new Promise(function (ok) { ok(aFormData(r._t(), r.headers.get('content-type'))); }); };

    // structuredClone (HTML): copia honda de lo que se puede pasar entre ventanas; funciones, símbolos y objetos de la
    // plataforma (nodos, URL, Promise...), DataCloneError. Las referencias repetidas y circulares se conservan.
    g.structuredClone = function (v) {
        if (arguments.length < 1) throw new TypeError("Failed to execute 'structuredClone': 1 argument required, but only 0 present.");
        var vistos = new Map(), NO = [g.Node, URL, URLSearchParams, Promise, WeakMap, WeakSet, g.Event, Headers, Request,
            Response, FormData, AbortSignal, g.XMLHttpRequest, g.EventTarget, g.WeakRef].filter(function (f) { return typeof f == 'function'; });
        function noSe(x) {
            var n = typeof x == 'function' ? 'function' : typeof x == 'symbol' ? 'Symbol()' : (x && x.constructor && x.constructor.name) || 'object';
            g.__dashweb_lanzar('DataCloneError', "Failed to execute 'structuredClone': " + n + ' could not be cloned.');
        }
        function copia(x) {
            if (typeof x == 'symbol' || typeof x == 'function') noSe(x);
            if (x === null || typeof x != 'object') return x;
            if (vistos.has(x)) return vistos.get(x);
            if (x === g || NO.some(function (f) { return x instanceof f; })) noSe(x);
            var r, T = Object.prototype.toString.call(x).slice(8, -1);
            if (T == 'Boolean' || T == 'Number' || T == 'String' || T == 'BigInt') r = Object(x.valueOf());
            else if (T == 'Date') r = new Date(x.getTime());
            else if (T == 'RegExp') r = new RegExp(x.source, x.flags);
            else if (T == 'ArrayBuffer') r = x.slice(0);
            else if (ArrayBuffer.isView(x)) {
                var b = copia(x.buffer);
                r = T == 'DataView' ? new DataView(b, x.byteOffset, x.byteLength) : new x.constructor(b, x.byteOffset, x.length);
            } else if (x instanceof Blob) r = new Blob([x._b], {type: x.type});
            else if (T == 'Map') { r = new Map(); vistos.set(x, r); x.forEach(function (w, k) { r.set(copia(k), copia(w)); }); return r; }
            else if (T == 'Set') { r = new Set(); vistos.set(x, r); x.forEach(function (w) { r.add(copia(w)); }); return r; }
            else if (T == 'Error' || x instanceof Error) {
                var C = {EvalError: EvalError, RangeError: RangeError, ReferenceError: ReferenceError, SyntaxError: SyntaxError,
                    TypeError: TypeError, URIError: URIError}[x.name] || Error;
                r = new C(x.message);
                if (x.stack !== undefined) r.stack = String(x.stack);
            } else {
                r = Array.isArray(x) ? new Array(x.length) : {};
                vistos.set(x, r);
                Object.keys(x).forEach(function (k) { r[k] = copia(x[k]); });
                return r;
            }
            vistos.set(x, r);
            return r;
        }
        return copia(v);
    };
    g.fetch = function (entrada, o) {
        var q = new Request(entrada, o);
        return new Promise(function (ok, mal) {
            if (q.signal.aborted) { mal(q.signal.reason); return; }
            var x = new XMLHttpRequest();
            x.open(q.method, q.url);
            q.headers.forEach(function (v, k) { x.setRequestHeader(k, v); });
            x.onload = function () {
                var r = new Response(x._bytes, {status: x.status, statusText: x.statusText, headers: x._resp, url: x.responseURL});
                r._texto = x._texto;
                r.redirected = x.responseURL != q.url;
                ok(r);
            };
            x.onerror = function () { mal(new TypeError('Failed to fetch')); };
            q.signal.addEventListener('abort', function () { x.abort(); mal(q.signal.reason); });
            // (un cuerpo que es un ReadableStream se lee entero antes: el XMLHttpRequest de debajo no sabe de flujos.
            // YouTube manda así su petición a youtubei/v1/player y salía "[object Object]": 400, sin vídeo; tarea 64f)
            var b = q.body;
            if (b && typeof b == 'object' && typeof b.getReader == 'function') {
                var lector = b.getReader(), trozos = [], total = 0;
                var leer = function () {
                    lector.read().then(function (r) {
                        if (r.done) {
                            var u = new Uint8Array(total), k = 0;
                            trozos.forEach(function (t) { u.set(t, k); k += t.length; });
                            x.send(u);
                            return;
                        }
                        var t = r.value;
                        if (typeof t == 'string') t = new TextEncoder().encode(t);
                        else if (t instanceof ArrayBuffer) t = new Uint8Array(t);
                        else if (ArrayBuffer.isView(t)) t = new Uint8Array(t.buffer, t.byteOffset, t.byteLength);
                        else t = new TextEncoder().encode(String(t));
                        trozos.push(t);
                        total += t.length;
                        leer();
                    }, function (e) { mal(new TypeError('Failed to fetch')); });
                };
                leer();
                return;
            }
            x.send(b);
        });
    };
    g.XMLHttpRequest = XMLHttpRequest;
    g.Headers = Headers;
    g.Request = Request;
    g.Response = Response;
    g.AbortController = AbortController;
    g.AbortSignal = AbortSignal;
    g.Blob = Blob;
    g.File = File;
    g.FileReader = FileReader;
    g.FormData = FormData;
    // === document.fonts y FontFace (CSS Font Loading). Las fuentes de la página las bajan las hojas; ready se cumple con la
    // página cargada. Una FontFace con url() que se añade a document.fonts es un @font-face más (en un <style>). La portada
    // de github.com espera a document.fonts.ready para partir su título
    (function () {
        var DE = {style: 'normal', weight: 'normal', stretch: 'normal', unicodeRange: 'U+0-10FFFF', variant: 'normal', featureSettings: 'normal', variationSettings: 'normal', display: 'auto', ascentOverride: 'normal', descentOverride: 'normal', lineGapOverride: 'normal'};
        function FontFace(f, s, d) {
            if (!new.target) throw new TypeError("Class constructor FontFace cannot be invoked without 'new'");
            if (arguments.length < 2) throw new TypeError("Failed to construct 'FontFace': 2 arguments required, but only " + arguments.length + ' present.');
            var y = this;
            this.family = String(f);
            for (var k in DE) this[k] = d && d[k] !== undefined ? String(d[k]) : DE[k];
            this._s = s; this._hoja = null;
            this.status = typeof s == 'string' ? 'unloaded' : 'loaded';
            this.loaded = new Promise(function (si) { y._si = si; });
            if (this.status == 'loaded') this._si(this);
        }
        FontFace.prototype.load = function () { if (this.status != 'loaded') { this.status = 'loaded'; this._si(this); } return this.loaded; };
        g.FontFace = FontFace;
        function FontFaceSet() { throw new TypeError('Illegal constructor'); }
        FontFaceSet.prototype = Object.create(g.EventTarget.prototype, {constructor: {value: FontFaceSet, writable: true, configurable: true}});
        FontFaceSet.prototype.addEventListener = function (t, f, o) { escuchar(this, t, f, o); };
        FontFaceSet.prototype.removeEventListener = function (t, f, o) { olvidar(this, t, f, o); };
        var P = {
            add: function (f) {
                if (!(f instanceof FontFace)) throw new TypeError("Failed to execute 'add' on 'FontFaceSet': parameter 1 is not of type 'FontFace'.");
                if (!this._l.has(f)) {
                    this._l.add(f);
                    if (typeof f._s == 'string' && document.head) {
                        var h = document.createElement('style');
                        h.textContent = '@font-face { font-family: ' + JSON.stringify(f.family.replace(/^(["'])(.*)\1$/, '$2')) + '; src: ' + f._s + '; font-weight: ' + f.weight + '; font-style: ' + f.style + '; }';
                        document.head.appendChild(f._hoja = h);
                    }
                }
                return this;
            },
            delete: function (f) { if (f && f._hoja) { f._hoja.remove(); f._hoja = null; } return this._l.delete(f); },
            clear: function () { Array.from(this._l).forEach(function (f) { this.delete(f); }, this); },
            has: function (f) { return this._l.has(f); },
            forEach: function (f, y) { this._l.forEach(function (x) { f.call(y, x, x, this); }, this); },
            entries: function () { return this._l.entries(); }, keys: function () { return this._l.keys(); }, values: function () { return this._l.values(); },
            check: function () { if (!arguments.length) throw new TypeError("Failed to execute 'check' on 'FontFaceSet': 1 argument required, but only 0 present."); return true; },
            load: function () { return Promise.resolve([]); }
        };
        P[Symbol.iterator] = P.values;
        Object.assign(FontFaceSet.prototype, P);
        Object.defineProperty(FontFaceSet.prototype, 'size', {get: function () { return this._l.size; }, enumerable: true, configurable: true});
        Object.defineProperty(FontFaceSet.prototype, Symbol.toStringTag, {value: 'FontFaceSet', configurable: true});
        g.FontFaceSet = FontFaceSet;
        var fs = Object.create(FontFaceSet.prototype);
        Object.defineProperty(fs, '_l', {value: new Set()});
        fs.onloading = fs.onloadingdone = fs.onloadingerror = null;
        Object.defineProperty(fs, 'status', {get: function () { return document.readyState == 'complete' ? 'loaded' : 'loading'; }, enumerable: true, configurable: true});
        var lista = null;
        Object.defineProperty(fs, 'ready', {get: function () {
            if (!lista) lista = new Promise(function (si) {
                if (document.readyState == 'complete') si(fs); else g.addEventListener('load', function () { si(fs); }, {once: true});
            });
            return lista;
        }, enumerable: true, configurable: true});
        Object.defineProperty(document, 'fonts', {get: function () { return fs; }, enumerable: true, configurable: true});
    })();
    // === Web Animations: el.animate(), Animation, KeyframeEffect, document.timeline (WPT web-animations). Llevan bien el
    // tiempo (play, pause, finish, cancel, reverse, finished, onfinish) y dejan puesto el último fotograma si fill lo pide;
    // por el camino no pintan nada. Sin animate, la portada de github.com fallaba al montar una foto y React la rehacía
    // entera una vez por segundo, en blanco y sin parar de pedir memoria.
    (function () {
        var vivas = [], serie = 0;
        function reloj() { return __dashweb_reloj(); }
        function falla(n, m) { throw new g.DOMException(m, n); }
        function DocumentTimeline(o) { this._o = o && +o.originTime || 0; }
        var enHora = -1, enReloj = 0;
        // (no se mueve mientras corre un script)
        function quieto() { var h = animado.hora(); if (h !== enHora) { enHora = h; enReloj = reloj(); } return enReloj; }
        Object.defineProperty(DocumentTimeline.prototype, 'currentTime', {get: function () { return quieto() - this._o; }, enumerable: true, configurable: true});
        function AnimationTimeline() { throw new TypeError('Illegal constructor'); }
        Object.setPrototypeOf(DocumentTimeline.prototype, AnimationTimeline.prototype);
        g.AnimationTimeline = AnimationTimeline;
        g.DocumentTimeline = DocumentTimeline;
        var linea = new DocumentTimeline();
        Object.defineProperty(document, 'timeline', {get: function () { return linea; }, enumerable: true, configurable: true});

        // --- los tiempos de un efecto
        var RELLENOS = ['none', 'forwards', 'backwards', 'both', 'auto'], SENTIDOS = ['normal', 'reverse', 'alternate', 'alternate-reverse'];
        var NUM = '\\s*([-+]?(?:\\d+\\.?\\d*|\\.\\d+)(?:e[-+]?\\d+)?)\\s*', BEZIER = new RegExp('^cubic-bezier\\(' + [NUM, NUM, NUM, NUM].join(',') + '\\)$');
        function curva(e) {
            var t = String(e).trim().toLowerCase(), m;
            if (/^(linear|ease|ease-in|ease-out|ease-in-out|step-start|step-end)$/.test(t)) return t;
            if ((m = BEZIER.exec(t)) && +m[1] >= 0 && +m[1] <= 1 && +m[3] >= 0 && +m[3] <= 1) return 'cubic-bezier(' + [+m[1], +m[2], +m[3], +m[4]].join(', ') + ')';
            if ((m = /^steps\(\s*\+?(\d+)\s*(?:,\s*(start|end|jump-start|jump-end|jump-both|jump-none)\s*)?\)$/.exec(t)) && +m[1] > (m[2] == 'jump-none' ? 1 : 0))
                return 'steps(' + +m[1] + (!m[2] || m[2] == 'end' || m[2] == 'jump-end' ? '' : ', ' + (m[2] == 'jump-start' ? 'start' : m[2])) + ')';
            if (/^linear\(\s*[-+.\d][^()]*\)$/.test(t)) return t;
            throw new TypeError("'" + e + "' is not a valid value for easing");
        }
        function numero(v, n) { v = +v; if (!isFinite(v)) throw new TypeError("Failed to read the '" + n + "' property: the value is not finite"); return v; }
        function tiempos(t, o) {
            var r = Object.assign({}, t);
            if (o.delay !== undefined) r.delay = numero(o.delay, 'delay');
            if (o.endDelay !== undefined) r.endDelay = numero(o.endDelay, 'endDelay');
            if (o.fill !== undefined) { r.fill = String(o.fill); if (RELLENOS.indexOf(r.fill) < 0) throw new TypeError("'" + r.fill + "' is not a valid FillMode"); }
            if (o.iterationStart !== undefined) { r.iterationStart = numero(o.iterationStart, 'iterationStart'); if (r.iterationStart < 0) throw new TypeError('iterationStart must be non-negative'); }
            if (o.iterations !== undefined) { r.iterations = +o.iterations; if (!(r.iterations >= 0)) throw new TypeError('iterations must be non-negative'); }
            if (o.duration !== undefined) {
                if (typeof o.duration == 'string' && o.duration != 'auto') throw new TypeError('duration must be non-negative or auto');
                r.duration = o.duration === 'auto' ? 'auto' : +o.duration;
                if (r.duration !== 'auto' && !(r.duration >= 0)) throw new TypeError('duration must be non-negative or auto');
            }
            if (o.direction !== undefined) { r.direction = String(o.direction); if (SENTIDOS.indexOf(r.direction) < 0) throw new TypeError("'" + r.direction + "' is not a valid PlaybackDirection"); }
            if (o.easing !== undefined) r.easing = curva(o.easing);
            return r;
        }
        function AnimationEffect() { throw new TypeError('Illegal constructor'); }
        function dura(t) { return t.duration === 'auto' ? 0 : t.duration; }
        function activo(t) { var d = dura(t); return d == 0 || t.iterations == 0 ? 0 : d * t.iterations; }
        function acaba(t) { return Math.max(0, t.delay + activo(t) + t.endDelay); }
        AnimationEffect.prototype.getTiming = function () { return Object.assign({}, this._t); };
        AnimationEffect.prototype.updateTiming = function (o) { this._t = tiempos(this._t, Object(o || {})); if (this._a) mirar(this._a, false); };
        AnimationEffect.prototype.getComputedTiming = function () {
            var t = this._t, r = Object.assign({}, t), d = dura(t), ac = activo(t), fin = acaba(t), a = this._a, l = a ? a.currentTime : null;
            r.duration = d; r.fill = t.fill == 'auto' ? 'none' : t.fill;
            r.activeDuration = ac; r.endTime = fin; r.localTime = l; r.progress = null; r.currentIteration = null;
            if (l === null) return r;
            var atras = a && a.playbackRate < 0, antes = Math.max(Math.min(t.delay, fin), 0), des = Math.max(Math.min(t.delay + ac, fin), 0), x = null;
            var fase = l < antes || atras && l == antes ? 'a' : l > des || !atras && l == des ? 'd' : 'v';
            if (fase == 'a') { if (r.fill == 'backwards' || r.fill == 'both') x = Math.max(l - t.delay, 0); }
            else if (fase == 'v') x = l - t.delay;
            else if (r.fill == 'forwards' || r.fill == 'both') x = Math.max(Math.min(l - t.delay, ac), 0);
            if (x === null) return r;
            var total = d == 0 ? (fase == 'a' ? 0 : t.iterations) + t.iterationStart : x / d + t.iterationStart;
            var s = total === Infinity ? t.iterationStart % 1 : total % 1;
            if (s == 0 && (fase == 'v' || fase == 'd') && x == ac && t.iterations != 0) s = 1;
            var it = fase == 'd' && t.iterations === Infinity ? Infinity : s == 1 ? Math.floor(total) - 1 : Math.floor(total);
            var impar = it === Infinity ? 0 : it % 2, inv = t.direction == 'reverse' || t.direction == 'alternate' && impar == 1 || t.direction == 'alternate-reverse' && impar == 0;
            r.currentIteration = it;
            r.progress = t.easing == 'linear' ? (inv ? 1 - s : s) : suaviza(t.easing, inv ? 1 - s : s);
            return r;
        };
        var CURVAS = {ease: [0.25, 0.1, 0.25, 1], 'ease-in': [0.42, 0, 1, 1], 'ease-out': [0, 0, 0.58, 1], 'ease-in-out': [0.42, 0, 0.58, 1]};
        function suaviza(e, x) {
            var c = CURVAS[e], m;
            if (!c && (m = /^cubic-bezier\(([^)]*)\)$/.exec(e))) c = m[1].split(',').map(Number);
            if (c) {
                if (x <= 0 || x >= 1) return x;
                var a = 0, b = 1, u = x;
                for (var i = 0; i < 40; i++) {
                    u = (a + b) / 2;
                    if (3 * u * (1 - u) * (1 - u) * c[0] + 3 * u * u * (1 - u) * c[2] + u * u * u < x) a = u; else b = u;
                }
                return 3 * u * (1 - u) * (1 - u) * c[1] + 3 * u * u * (1 - u) * c[3] + u * u * u;
            }
            if (e == 'step-start') e = 'steps(1, start)';
            if (e == 'step-end') e = 'steps(1)';
            if ((m = /^steps\(\s*(\d+)\s*(?:,\s*([a-z-]+)\s*)?\)$/.exec(e))) {
                var n = +m[1], modo = m[2] || 'end', p = Math.floor(x * n);
                if (modo == 'start' || modo == 'jump-start' || modo == 'jump-both') p++;
                var saltos = modo == 'jump-none' ? n - 1 : modo == 'jump-both' ? n + 1 : n;
                return Math.max(0, Math.min(p, saltos)) / saltos;
            }
            return x;
        }

        // (para getComputedStyle: por donde va un efecto, y los de un elemento, del primero al ultimo)
        avanceDe = function (t, l) { return AnimationEffect.prototype.getComputedTiming.call({_t: t, _a: {currentTime: l, playbackRate: 1}}).progress; };
        avanceDe.suaviza = suaviza;
        efectosWeb = function (el) {
            var r = null;
            vivas.concat(acabadas).forEach(function (a, i, l) {
                var e = a._ef, q;
                if (l.indexOf(a) != i || a._puesto || a._sust == 'removed' || a._css || !e || e._el !== el || e._ps || (q = e.getComputedTiming().progress) === null) return;
                (r = r || []).push({n: a._n, q: q, ks: efectosWeb.cuadros(e)});
            });
            return r && r.sort(function (a, b) { return a.n - b.n; });
        };
        efectosWeb.cuadros = function (e) {
            return e._k.map(function (f) {
                var d = {};
                for (var n in f) if (n != 'offset' && n != 'computedOffset' && n != 'easing' && n != 'composite') d[css(n)] = f[n];
                return {o: f.computedOffset, e: f.easing, c: f.composite == 'auto' ? e._c : f.composite, d: d};
            });
        };
        efectosWeb.valor = animado.valor; efectosWeb.debajo = animado.debajo;
        efectosWeb.hay = function () { return vivas.length || acabadas.length; };
        // --- los fotogramas: [{opacity: 0}, {opacity: 1}] o {opacity: [0, 1]}
        var MEZCLAS = ['replace', 'add', 'accumulate'];
        function mezcla(c, auto) { c = String(c); if (MEZCLAS.indexOf(c) < 0 && !(auto && c == 'auto')) throw new TypeError("'" + c + "' is not a valid CompositeOperation"); return c; }
        function css(p) { return p == 'cssFloat' ? 'float' : p == 'cssOffset' ? 'offset' : p.slice(0, 2) == '--' ? p : p.replace(/[A-Z]/g, function (c) { return '-' + c.toLowerCase(); }); }
        function vale(p) { return p != 'offset' && p != 'easing' && p != 'composite' && p != 'float' && (p.slice(0, 2) == '--' || p.indexOf('-') < 0 && p in document.documentElement.style); }
        function valor(p, v) { v = String(v); return p.slice(0, 2) == '--' || __dashweb_css_vale(css(p), v) ? v : null; }
        function fotogramas(k) {
            if (k === null || k === undefined) return [];
            if (typeof k != 'object' && typeof k != 'function') throw new TypeError('Keyframes must be an object or a sequence');
            var r = [], it = k[Symbol.iterator];
            if (it !== undefined && it !== null) {
                for (var f of k) {
                    if (f !== null && f !== undefined && typeof f != 'object') throw new TypeError('Keyframes must be objects');
                    f = f || {};
                    var q = {offset: null, computedOffset: null, easing: 'linear', composite: 'auto'};
                    var fc = f.composite, fe = f.easing, fo = f.offset;
                    if (fo !== undefined && fo !== null) q.offset = numero(fo, 'offset');
                    if (fe !== undefined) q.easing = String(fe);
                    if (fc !== undefined) q.composite = mezcla(fc, true);
                    Object.keys(f).filter(vale).sort().forEach(function (p) { var v = valor(p, f[p]); if (v !== null) q[p] = v; });
                    r.push(q);
                }
            } else {
                var kc = k.composite, ke = k.easing, ko = k.offset, por = [], lis = function (v) { return v === undefined ? [] : v !== null && typeof v == 'object' && v[Symbol.iterator] ? Array.from(v) : [v]; };
                Object.keys(k).filter(vale).sort().forEach(function (p) {
                    var l = lis(k[p]);
                    l.forEach(function (v, i) {
                        var o = l.length == 1 ? 1 : i / (l.length - 1), q = por.filter(function (x) { return x.computedOffset === o; })[0];
                        if (!q) por.push(q = {offset: null, computedOffset: o, easing: 'linear', composite: 'auto'});
                        v = valor(p, v); if (v !== null) q[p] = v;
                    });
                });
                r = por.sort(function (a, b) { return a.computedOffset - b.computedOffset; });
                var of = lis(ko), es = lis(ke), co = lis(kc);
                r.forEach(function (q, i) {
                    if (i < of.length && of[i] !== null) q.offset = numero(of[i], 'offset');
                    q.computedOffset = null;
                    if (es.length) q.easing = es[i % es.length];
                    if (co.length) q.composite = mezcla(co[i % co.length], true);
                });
                es.forEach(curva);
            }
            var antes = -1;
            r.forEach(function (q) {
                if (q.offset !== null) {
                    if (q.offset < antes) throw new TypeError('Offsets must be monotonically non-decreasing');
                    if (q.offset < 0 || q.offset > 1) throw new TypeError('Offsets must be in the range [0,1]');
                    antes = q.offset;
                }
            });
            r.forEach(function (q) { q.easing = curva(q.easing); q.computedOffset = q.offset; });
            if (r.length) {
                var u = r[r.length - 1];
                if (u.computedOffset === null) u.computedOffset = 1;
                if (r.length > 1 && r[0].computedOffset === null) r[0].computedOffset = 0;
                for (var i = 1, j; i < r.length; i = j) {
                    for (j = i; r[j].computedOffset === null; j++);
                    var a = r[i - 1].computedOffset, b = r[j].computedOffset;
                    for (var h = i; h < j; h++) r[h].computedOffset = a + (b - a) * (h - i + 1) / (j - i + 1);
                    j++;
                }
            }
            return r;
        }
        function KeyframeEffect(el, k, o) {
            if (!new.target) throw new TypeError("Class constructor KeyframeEffect cannot be invoked without 'new'");
            if (el instanceof KeyframeEffect && arguments.length == 1) {
                this._el = el._el; this._k = el._k; this._t = Object.assign({}, el._t); this._c = el._c; this._ic = el._ic; this._ps = el._ps; this._a = null;
                return;
            }
            if (el !== null && !(el && el.nodeType == 1)) throw new TypeError("Failed to construct 'KeyframeEffect': parameter 1 is not of type 'Element'");
            var t = o === undefined || o === null ? {} : typeof o == 'object' ? o : {duration: +o};
            this._el = el; this._a = null;
            this._t = tiempos({delay: 0, direction: 'normal', duration: 'auto', easing: 'linear', endDelay: 0, fill: 'auto', iterationStart: 0, iterations: 1}, t);
            this._c = t.composite === undefined ? 'replace' : mezcla(t.composite);
            this._ic = t.iterationComposite === undefined ? 'replace' : String(t.iterationComposite);
            this._ps = null;
            this.pseudoElement = t.pseudoElement === undefined ? null : t.pseudoElement;
            this._k = fotogramas(k);
        }
        KeyframeEffect.prototype = Object.create(AnimationEffect.prototype, {constructor: {value: KeyframeEffect, writable: true, configurable: true}});
        KeyframeEffect.prototype.getKeyframes = function () { return this._k.map(function (q) { return Object.assign({}, q); }); };
        KeyframeEffect.prototype.setKeyframes = function (k) { this._k = fotogramas(k); };
        function campo(C, n, f, s) { Object.defineProperty(C.prototype, n, {get: f, set: s, enumerable: true, configurable: true}); }
        campo(KeyframeEffect, 'target', function () { return this._el; }, function (e) { this._el = e; });
        campo(KeyframeEffect, 'composite', function () { return this._c; }, function (c) { if (MEZCLAS.indexOf(String(c)) >= 0) this._c = String(c); });
        campo(KeyframeEffect, 'iterationComposite', function () { return this._ic; }, function (c) { if (c == 'replace' || c == 'accumulate') this._ic = c; });
        campo(KeyframeEffect, 'pseudoElement', function () { return this._ps; }, function (p) {
            if (p === null || p === undefined) { this._ps = null; return; }
            p = String(p);
            if (!/^::?[a-z-]+(\(.*\))?$/.test(p) || p[1] != ':' && !/^:(before|after|first-line|first-letter)$/.test(p)) falla('SyntaxError', "'" + p + "' is not a valid pseudo-element");
            this._ps = p[1] == ':' ? p : ':' + p;
        });

        // --- la animación
        function promesa() { var r = {}; r.p = new Promise(function (s, n) { r.si = s; r.no = n; }); r.p.catch(function () {}); return r; }
        function Animation(ef, li) {
            if (!new.target) throw new TypeError("Class constructor Animation cannot be invoked without 'new'");
            this._id = ''; this._n = ++serie; this._ini = null; this._hold = null; this._v = 1; this._vp = null; this._pend = '';
            this._ef = null; this._li = li === undefined ? linea : li; this._reloj = 0; this._puesto = null;
            this._listo = promesa(); this._listo.si(this); this._fin = promesa(); this._hecho = false;
            this.onfinish = null; this.oncancel = null; this.onremove = null;
            if (ef !== undefined && ef !== null) { if (!(ef instanceof AnimationEffect)) throw new TypeError("Failed to construct 'Animation': parameter 1 is not of type 'AnimationEffect'"); this.effect = ef; }
        }
        Animation.prototype = Object.create(g.EventTarget.prototype, {constructor: {value: Animation, writable: true, configurable: true}});
        Animation.prototype.addEventListener = function (t, f, o) { escuchar(this, t, f, o); };
        Animation.prototype.removeEventListener = function (t, f, o) { olvidar(this, t, f, o); };
        function tope(a) { return a._ef ? acaba(a._ef._t) : 0; }
        function hora(a) { return a._li ? a._li.currentTime : null; }
        function punto(a) {
            if (a._hold !== null) return a._hold;
            var t = hora(a);
            return a._ini === null || t === null ? null : (t - a._ini) * a._v;
        }
        function estado(a) {
            var c = punto(a);
            if (c === null && !a._pend) return 'idle';
            if (a._pend == 'pausa' || a._ini === null && a._pend != 'marcha') return 'paused';
            var v = a._vp === null ? a._v : a._vp;
            return c !== null && (v > 0 && c >= tope(a) || v < 0 && c <= 0) ? 'finished' : 'running';
        }
        function avisa(a, tipo, c) {
            var t = hora(a);
            setTimeout(function () { a.dispatchEvent(new g.AnimationPlaybackEvent(tipo, {currentTime: c, timelineTime: t})); }, 0);
        }
        // el último fotograma, si fill lo deja puesto (se quita con cancel)
        function dejar(a) {
            var e = a._ef, f = e && e._t.fill;
            if (!e || !e._el || e._ps || a._puesto || a._css || f != 'forwards' && f != 'both' || !e._k.length) return;
            var p = e.getComputedTiming().progress, q = e._k[p !== null && p < 0.5 ? 0 : e._k.length - 1], st = e._el.style, l = [];
            Object.keys(q).forEach(function (n) {
                if (n == 'offset' || n == 'computedOffset' || n == 'easing' || n == 'composite') return;
                var c = css(n);
                l.push([c, st.getPropertyValue(c), st.getPropertyPriority(c)]);
                st.setProperty(c, q[n]);
            });
            a._puesto = l;
        }
        function quitar(a) {
            if (!a._puesto) return;
            var st = a._ef && a._ef._el && a._ef._el.style;
            if (st) a._puesto.forEach(function (x) { if (x[1]) st.setProperty(x[0], x[1], x[2]); else st.removeProperty(x[0]); });
            a._puesto = null;
        }
        // una animación acabada, con fill, se quita ('removed') si otra posterior también acabada toca todo lo suyo
        var acabadas = [];
        function props(a) {
            var r = {};
            a._ef._k.forEach(function (q) { for (var n in q) if (n != 'offset' && n != 'computedOffset' && n != 'easing' && n != 'composite') r[n] = 1; });
            return Object.keys(r);
        }
        function sustituir() {
            var vistas = [];
            acabadas = acabadas.filter(function (a) { return a._ef && a._ef._el && estado(a) == 'finished' && a._ef.getComputedTiming().progress !== null && a._sust != 'removed'; });
            acabadas.sort(function (a, b) { return b._n - a._n; });
            acabadas.forEach(function (a) {
                var p = props(a), v = vistas.filter(function (x) { return x[0] === a._ef._el && x[1] === a._ef._ps; })[0];
                if (!v) vistas.push(v = [a._ef._el, a._ef._ps, {}]);
                if (a._sust != 'persisted' && p.every(function (n) { return v[2][n]; })) { a._sust = 'removed'; a._puesto = null; avisa(a, 'remove', punto(a)); }
                p.forEach(function (n) { v[2][n] = 1; });
            });
        }
        function apunta(a) { if (vivas.indexOf(a) < 0) vivas.push(a); }
        function borra(a) { var i = vivas.indexOf(a); if (i >= 0) vivas.splice(i, 1); }
        // (salto: se ha puesto a mano la hora, que puede pasarse del final)
        function mirar(a, salto, ya) {
            if (a._reloj) { clearTimeout(a._reloj); a._reloj = 0; }
            var c = a._ini !== null && !a._pend ? (salto && a._hold !== null ? a._hold : hora(a) === null ? null : (hora(a) - a._ini) * a._v) : punto(a), fin = tope(a);
            if (a._ini !== null && !a._pend && c !== null) {
                if (a._v > 0 && c >= fin) a._hold = salto ? c : Math.max(a._antes === undefined ? fin : Math.min(a._antes, c), fin);
                else if (a._v < 0 && c <= 0) a._hold = salto ? c : 0;
                else if (a._v != 0) { if (salto && a._hold !== null) a._ini = hora(a) - a._hold / a._v; a._hold = null; }
            }
            if (estado(a) == 'finished') {
                if (!a._hecho) {
                    a._hecho = true;
                    var f = function () {
                        if (!a._hecho || estado(a) != 'finished' || a._mandado) return;
                        a._mandado = true;
                        dejar(a); a._fin.si(a); borra(a);
                        if (acabadas.indexOf(a) < 0) acabadas.push(a);
                        if (acabadas.length > 1) setTimeout(sustituir, 0);
                        avisa(a, 'finish', punto(a));
                    };
                    if (ya) f(); else Promise.resolve().then(f);
                }
                return;
            }
            if (a._mandado) { a._fin = promesa(); quitar(a); }
            a._hecho = false; a._mandado = false;
            if (estado(a) == 'running' && !a._pend && c !== null && a._v != 0) {
                apunta(a);
                var falta = a._v > 0 ? (fin - c) / a._v : c / -a._v;
                if (falta < 2147483647) a._reloj = setTimeout(function () { a._reloj = 0; mirar(a, false); }, Math.max(0, Math.ceil(falta)));
            }
        }
        function pendiente(a, que) {
            if (a._pend) { a._pend = que; return; }
            a._pend = que; a._listo = promesa();
            var mio = a._listo;
            setTimeout(function () { if (a._pend && a._listo === mio) resuelve(a); }, 0);
        }
        function resuelve(a) {
            var t = hora(a), que = a._pend;
            if (t === null) return;
            a._pend = '';
            if (que == 'pausa') {
                if (a._ini !== null && a._hold === null) a._hold = (t - a._ini) * a._v;
                if (a._vp !== null) { a._v = a._vp; a._vp = null; }
                a._ini = null;
            } else if (a._hold !== null) {
                if (a._vp !== null) { a._v = a._vp; a._vp = null; }
                a._ini = a._v == 0 ? t : t - a._hold / a._v;
                if (a._v != 0) a._hold = null;
            } else if (a._ini !== null && a._vp !== null) {
                var c = (t - a._ini) * a._v;
                a._v = a._vp; a._vp = null;
                if (a._v == 0) { a._hold = c; a._ini = t; } else a._ini = t - c / a._v;
            }
            a._listo.si(a);
            mirar(a, false);
        }
        function arranca(a, rebobina) {
            var c = punto(a), v = a._vp === null ? a._v : a._vp, fin = tope(a), pausada = a._pend == 'pausa', busca = null;
            if (rebobina && v >= 0 && (c === null || c < 0 || c >= fin)) busca = 0;
            else if (rebobina && v < 0 && (c === null || c <= 0 || c > fin)) { if (fin === Infinity) falla('InvalidStateError', 'Cannot play reversed Animation with infinite target effect end.'); busca = fin; }
            else if (c === null) busca = 0;
            if (busca !== null) { a._hold = busca; a._ini = null; }
            else if (a._ini !== null && a._hold !== null) { a._hold = c; a._ini = null; }
            if (a._hold === null && !pausada && a._vp === null) return;
            apunta(a);
            pendiente(a, 'marcha');
            mirar(a, false);
        }
        Animation.prototype.play = function () { arranca(this, true); };
        Animation.prototype.pause = function () {
            if (this._pend == 'pausa' || estado(this) == 'paused') return;
            if (punto(this) === null) {
                if (this._v < 0 && tope(this) === Infinity) falla('InvalidStateError', 'Cannot pause: the animation has no end');
                this._hold = this._v >= 0 ? 0 : tope(this);
            }
            pendiente(this, 'pausa');
            mirar(this, false);
        };
        Animation.prototype.finish = function () {
            var v = this._vp === null ? this._v : this._vp, fin = tope(this);
            if (v == 0 || v > 0 && fin === Infinity) falla('InvalidStateError', 'Cannot finish Animation with an infinite target effect end.');
            this._v = v; this._vp = null;
            var c = v > 0 ? fin : 0, t = hora(this);
            this._hold = c;
            if (t !== null) this._ini = t - c / v;
            if (this._pend) { this._pend = ''; this._listo.si(this); }
            mirar(this, true, true);
        };
        Animation.prototype.cancel = function () {
            if (this._reloj) { clearTimeout(this._reloj); this._reloj = 0; }
            if (estado(this) != 'idle') {
                var e = new g.DOMException('The user aborted a request.', 'AbortError');
                if (this._pend) { this._pend = ''; if (this._vp !== null) { this._v = this._vp; this._vp = null; } this._listo.no(e); this._listo = promesa(); this._listo.si(this); }
                this._fin.no(e); this._fin = promesa();
                this._hecho = this._mandado = false;
                quitar(this);
                avisa(this, 'cancel', null);
            }
            this._hold = null; this._ini = null;
            borra(this);
        };
        Animation.prototype.reverse = function () {
            if (!this._li) falla('InvalidStateError', 'Cannot reverse an animation with no active timeline');
            var v = this._vp === null ? this._v : this._vp, antes = this._vp;
            this._vp = -v;
            try { arranca(this, true); } catch (e) { this._vp = antes; throw e; }
        };
        Animation.prototype.updatePlaybackRate = function (v) {
            v = numero(v, 'playbackRate');
            var s = estado(this);
            this._vp = v;
            if (this._pend) return;
            if (s == 'idle' || s == 'paused') { this._v = v; this._vp = null; }
            else if (s == 'finished') { var c = punto(this); this._ini = v == 0 ? hora(this) : hora(this) - c / v; this._v = v; this._vp = null; mirar(this, false); }
            else arranca(this, false);
        };
        Animation.prototype.persist = function () { this._sust = 'persisted'; };
        Animation.prototype.commitStyles = function () {
            var e = this._ef;
            if (!e || !e._el || e._ps) falla('NoModificationAllowedError', 'Failed to execute commitStyles: the target cannot be styled');
            if (!e._el.isConnected) falla('InvalidStateError', 'Target element is not rendered.');
            quitar(this);
            if (e.getComputedTiming().progress === null) return;
            var f = e._t.fill; e._t.fill = 'both'; dejar(this); e._t.fill = f; this._puesto = null;
        };
        campo(Animation, 'id', function () { return this._id; }, function (v) { this._id = String(v); });
        campo(Animation, 'effect', function () { return this._ef; }, function (e) {
            if (e === undefined) e = null;
            if (e !== null && !(e instanceof AnimationEffect)) throw new TypeError("Failed to set the 'effect' property on 'Animation'");
            if (e === this._ef) return;
            quitar(this);
            if (e && e._a) e._a.effect = null;
            if (this._ef) this._ef._a = null;
            this._ef = e;
            if (e) e._a = this;
            mirar(this, false);
        });
        campo(Animation, 'timeline', function () { return this._li; }, function (l) { this._li = l; });
        campo(Animation, 'startTime', function () { return this._ini; }, function (t) {
            if (t !== null) t = numero(t, 'startTime');
            var c = punto(this);
            if (this._vp !== null) { this._v = this._vp; this._vp = null; }
            this._ini = t;
            if (t !== null) { if (this._v != 0) this._hold = null; } else this._hold = c;
            if (this._pend) { this._pend = ''; this._listo.si(this); }
            mirar(this, true);
        });
        campo(Animation, 'currentTime', function () { return punto(this); }, function (c) {
            if (c === null || c === undefined) { if (punto(this) !== null) throw new TypeError('currentTime may not be changed from resolved to unresolved'); return; }
            c = numero(c, 'currentTime');
            if (this._hold !== null || this._ini === null || this._v == 0 || hora(this) === null) this._hold = c; else this._ini = hora(this) - c / this._v;
            if (this._pend == 'pausa') { this._hold = c; if (this._vp !== null) { this._v = this._vp; this._vp = null; } this._ini = null; this._pend = ''; this._listo.si(this); }
            mirar(this, true);
        });
        campo(Animation, 'playbackRate', function () { return this._v; }, function (v) {
            v = numero(v, 'playbackRate');
            this._vp = null;
            var c = punto(this);
            this._v = v;
            if (c !== null) this.currentTime = c;
        });
        campo(Animation, 'playState', function () { return estado(this); });
        campo(Animation, 'pending', function () { return !!this._pend; });
        campo(Animation, 'replaceState', function () { return this._sust || 'active'; });
        campo(Animation, 'overallProgress', function () {
            var c = punto(this), f = tope(this);
            if (c === null || !this._ef) return null;
            return f == 0 ? (c < 0 ? 0 : 1) : f === Infinity ? 0 : Math.min(Math.max(c / f, 0), 1);
        });
        campo(Animation, 'ready', function () { return this._listo.p; });
        campo(Animation, 'finished', function () { return this._fin.p; });
        g.AnimationEffect = AnimationEffect;
        g.KeyframeEffect = KeyframeEffect;
        g.Animation = Animation;
        [Animation, KeyframeEffect, AnimationEffect, DocumentTimeline, AnimationTimeline].forEach(function (C) {
            Object.defineProperty(C.prototype, Symbol.toStringTag, {value: C.name, configurable: true});
        });
        N.animate = function (k, o) {
            var a = new Animation(new KeyframeEffect(this, k, o), o && typeof o == 'object' && o.timeline !== undefined ? o.timeline : linea);
            if (o && typeof o == 'object' && o.id !== undefined) a.id = o.id;
            a.play();
            return a;
        };
        // Las de CSS: un objeto por transicion o animacion en marcha, que se hace al pedirlo. Van por el mismo reloj que ellas;
        // lo que se pinta sigue por su lado
        function CSSTransition() { throw new TypeError('Illegal constructor'); }
        function CSSAnimation() { throw new TypeError('Illegal constructor'); }
        [CSSTransition, CSSAnimation].forEach(function (C) {
            C.prototype = Object.create(Animation.prototype, {constructor: {value: C, writable: true, configurable: true}});
            Object.defineProperty(C.prototype, Symbol.toStringTag, {value: C.name, configurable: true});
            g[C.name] = C;
        });
        campo(CSSTransition, 'transitionProperty', function () { return this._css.k; });
        campo(CSSAnimation, 'animationName', function () { return this._css.x.n; });
        function js(k) { return k == 'float' ? 'cssFloat' : k == 'offset' ? 'cssOffset' : k.slice(0, 2) == '--' ? k : k.replace(/-([a-z])/g, function (m, l) { return l.toUpperCase(); }); }
        function hazla(C, d, t, ks, t0) {
            var e = new KeyframeEffect(d.el, null, null), a = Reflect.construct(Animation, [], C);
            e._t = t; e._k = ks; e._a = a; e._mios = true;
            a._ef = e; a._css = d;
            arranca(a, true);
            // (la que ya iba, por donde va)
            if (t0 < animado.hora()) { a._ini = linea.currentTime - (animado.hora() - t0); a._hold = null; a._pend = ''; a._listo.si(a); mirar(a, false); }
            return a;
        }
        function cuadro(o, e, c) { return {offset: o, computedOffset: o, easing: e, composite: c}; }
        function deTransicion(d) {
            var v = d.va;
            if (v.anim) return v.anim;
            var a = cuadro(0, 'linear', 'auto'), b = cuadro(1, 'linear', 'auto'), e = 'ease';
            try { e = curva(v.curva); } catch (x) {}
            a[js(d.k)] = v.de; b[js(d.k)] = v.a;
            v.anim = hazla(CSSTransition, d, {delay: v.espera, direction: 'normal', duration: v.dura, easing: e, endDelay: 0, fill: 'backwards', iterationStart: 0, iterations: 1}, [a, b], v.t0);
            return v.anim;
        }
        function cuadrosDe(el, x) {
            var cs = g.getComputedStyle(el), r = [], todas = {};
            x.ks.forEach(function (f) {
                var e = x.curva, q, y;
                try { e = curva(f.e); } catch (z) { try { e = curva(x.curva); } catch (w) { e = 'ease'; } }
                y = f.cs || 'auto';
                q = r.filter(function (z) { return z.offset === f.o && z.easing == e && z.composite == y; })[0];
                if (!q) r.push(q = cuadro(f.o, e, y));
                for (var n in f.d) (CSS_ABR[n] ? CSS_ABR[n].l : [n]).forEach(function (k) {
                    var v = CSS_ABR[n] ? (cssAbrir(n, f.d[n]) || {})[k] : f.d[n];
                    if (v !== undefined) { q[js(k)] = efectosWeb.valor(el, k, v); todas[k] = 1; }
                });
            });
            r = r.filter(function (q) { return Object.keys(q).length > 4; });
            // (sin 0% o sin 100%: lo que vale sin la animacion)
            [0, 1].forEach(function (o) {
                var l = r.filter(function (q) { return q.offset === o; }), faltan = Object.keys(todas).filter(function (k) { return !l.some(function (q) { return js(k) in q; }); });
                if (!faltan.length) return;
                var e = 'ease', q;
                try { e = curva(x.curva); } catch (z) {}
                q = l.filter(function (y) { return y.easing == e && y.composite == 'replace'; })[0];
                if (!q) { q = cuadro(o, e, 'replace'); if (o) r.push(q); else r.unshift(q); }
                faltan.forEach(function (k) { q[js(k)] = efectosWeb.debajo(el, k, x.ks); });
            });
            return r;
        }
        function deAnimacion(d) {
            var x = d.x;
            if (x.anim) { x.anim._css = d; return x.anim; }
            x.anim = hazla(CSSAnimation, d, Object.assign({}, x.t), null, x.t0);
            x.anim._ef._c = MEZCLAS.indexOf(x.modo) >= 0 ? x.modo : 'replace';
            x.quietaEra = x.quieta;
            if (x.quieta) { enCss = true; try { x.anim.pause(); } finally { enCss = false; } }
            return x.anim;
        }
        // (los fotogramas de una de las hojas, al pedirlos)
        var suyosDe = KeyframeEffect.prototype.getKeyframes, ponerlos = KeyframeEffect.prototype.setKeyframes, tiemposDe = AnimationEffect.prototype.getTiming, ponTiempos = AnimationEffect.prototype.updateTiming;
        KeyframeEffect.prototype.getKeyframes = function () {
            var a = this._a, d = a && a._css;
            if (this._mios && d && d.x) { suelto(d.el); this._k = cuadrosDe(d.el, d.x); }
            return suyosDe.call(this);
        };
        KeyframeEffect.prototype.setKeyframes = function (k) { ponerlos.call(this, k); this._mios = false; };
        function suelto(el) { if (el && el.isConnected) g.getComputedStyle(el).getPropertyValue('animation-name'); cssVivas(document); }
        AnimationEffect.prototype.getTiming = function () { if (this._a && this._a._css && this._a._css.x) suelto(this._el); return tiemposDe.call(this); };
        AnimationEffect.prototype.updateTiming = function (o) {
            ponTiempos.call(this, o);
            if (this._a && this._a._css) { this._puestos = this._puestos || {}; for (var k in Object(o || {})) this._puestos[k] = 1; }
        };
        // (lo que mande un script gana a animation-play-state desde entonces: play y pause, siempre; lo demas, si cambia algo)
        function manda(a, f, siempre) {
            if (!a._css || !a._css.x || enCss) return f();
            alCorriente(a);
            var antes = estado(a) == 'paused', r = f();
            if (siempre || antes != (estado(a) == 'paused')) a._mando = true;
            return r;
        }
        ['play', 'pause', 'reverse', 'finish', 'cancel'].forEach(function (k) {
            var f = Animation.prototype[k];
            Animation.prototype[k] = function () { var a = this; return manda(a, function () { return f.call(a); }, k == 'play' || k == 'pause'); };
        });
        // (al leerlas, con el estilo de ahora: si se escondio o cambio su animation-*, se nota)
        var enCss = false, vista = -1;
        function alCorriente(a) {
            var v = __dashweb_version();
            if (!a._css || enCss || v === vista) return;
            vista = v;
            cssVivas(document);
        }
        ['playState', 'pending', 'ready', 'finished', 'currentTime', 'startTime'].forEach(function (k) {
            var d = Object.getOwnPropertyDescriptor(Animation.prototype, k);
            Object.defineProperty(Animation.prototype, k, {get: function () { if (this._css) alCorriente(this); return d.get.call(this); }, set: d.set && function (v) { var a = this; manda(a, function () { d.set.call(a, v); }, false); }, enumerable: true, configurable: true});
        });
        objetoCss = {
            // (la hoja o el style= cambiaron: sus tiempos, menos los que puso el script)
            alDia: function (x) {
                var a = x.anim, e = a._ef, cambia = false;
                if (e && e._mios !== undefined) {
                    var p = e._puestos || {};
                    for (var k in x.t) if (!p[k] && k != 'easing' && e._t[k] !== x.t[k]) { e._t[k] = x.t[k]; cambia = true; }
                    if (cambia) mirar(a, false);
                }
                if (x.quieta === x.quietaEra) return;
                x.quietaEra = x.quieta;
                if (a._mando) return;
                enCss = true;
                try { if (x.quieta) a.pause(); else if (estado(a) == 'paused') a.play(); } finally { enCss = false; }
            },
            suelta: function (a) { enCss = true; try { a.cancel(); } finally { enCss = false; } }
        };
        function deCss(este) {
            return cssVivas(document, este).map(function (d) { return d.va ? deTransicion(d) : deAnimacion(d); });
        }
        // (primero las transiciones, luego las animaciones de las hojas y al final las de animate())
        function orden(a, b) {
            var x = a._css, y = b._css, r = (x ? x.va ? 0 : 1 : 2) - (y ? y.va ? 0 : 1 : 2);
            if (r || !x) return r || a._n - b._n;
            if (x.va && x.va.n != y.va.n) return x.va.n - y.va.n;
            if (x.el !== y.el) return x.el.compareDocumentPosition(y.el) & 4 ? -1 : 1;
            return x.va ? (x.k < y.k ? -1 : 1) : x.i - y.i;
        }
        function relevantes(f, este) {
            return deCss(este).concat(vivas, acabadas).filter(function (a, i, l) { var e = a._ef; if (l.indexOf(a) != i || a._sust == 'removed' || e && estado(a) == 'finished' && e.getComputedTiming().progress === null) return false; return e && e._el && estado(a) != 'idle' && f(e._el, e._ps); }).sort(orden);
        }
        N.getAnimations = function (o) {
            var y = this, hondo = o && o.subtree;
            if (this.nodeType == 9) return relevantes(function (el) { return el.isConnected && el.ownerDocument === y; });
            return relevantes(function (el, ps) { return el === y && (!ps || hondo) || hondo && y.contains(el); }, this);
        };
    })();

    // location: la dirección de la página (lib/jsdom.dash la pone con __dashweb_lugar antes de los scripts)
    var lugar = {}, href = 'about:blank', hashActual = '';
    g.__dashweb_lugar = function (u) {
        var m = /^([a-z][a-z0-9+.-]*:)\/\/([^\/?#:]*)(?::(\d+))?([^?#]*)(\?[^#]*)?(#.*)?$/i.exec(u) || [];
        lugar.protocol = m[1] || 'about:';
        lugar.hostname = m[2] || '';
        lugar.port = m[3] || '';
        lugar.host = lugar.hostname + (lugar.port ? ':' + lugar.port : '');
        lugar.pathname = m[4] || '/';
        lugar.search = m[5] && m[5].length > 1 ? m[5] : '';
        hashActual = m[6] && m[6].length > 1 ? m[6] : '';
        lugar.origin = lugar.protocol + '//' + lugar.host;
        href = u;
        ['URL', 'documentURI'].forEach(function (k) { pon(document, k, u); });
        baseGuardada.v = -1;
        pon(document, 'domain', lugar.hostname);
    };
    // document.baseURI: la del primer <base href> (resuelta contra la de la página) o la de la página; guardada
    // mientras no cambie el DOM (a.href, new URL de los scripts... la leen a menudo; tarea 41d, WPT url/a-element)
    var baseGuardada = {v: -1, r: ''};
    Object.defineProperty(document, 'baseURI', {get: function () {
        // (otro documento que lo herede, de DOMParser o createHTMLDocument: el suyo, no el de la ventana)
        if (this && this !== document && this.nodeType == 9) {
            var du = String(this.URL || 'about:blank'), db = this.querySelector('base[href]');
            if (db) { try { return new URL(db.getAttribute('href'), du).href; } catch (e) {} }
            return du;
        }
        var v = __dashweb_version();
        if (v !== baseGuardada.v) {
            var b = document.querySelector('base[href]'), r = href;
            if (b) { try { r = new URL(b.getAttribute('href'), href).href; } catch (e) {} }
            baseGuardada.v = v;
            baseGuardada.r = r;
        }
        return baseGuardada.r;
    }, configurable: true, enumerable: true});
    // ir a otra página (tarea 51): dashweb la abre en el siguiente tic; replace la pone en lugar de esta en el historial
    // (a otra parte de la misma página: sin cargarla otra vez; location cambia, hashchange después y dashweb solo
    // desplaza; con "#" a secas, ni eso. Antes location.hash no hacía nada y location.href = '#x' la recargaba entera)
    function ir(u, sustituir) {
        u = dirValida(u);
        var sin = function (x) { return x.replace(/#.*$/, ''); };
        if (href != 'about:blank' && u.indexOf('#') >= 0 && sin(u) == sin(href)) {
            var viejo = href;
            if (u == viejo) return;
            g.__dashweb_lugar(u);
            if (/#./.test(u)) g.__dashweb_navegar(u, !!sustituir);
            setTimeout(function () {
                g.dispatchEvent(new g.HashChangeEvent('hashchange', {oldURL: viejo, newURL: u}));
            }, 0);
            return;
        }
        g.__dashweb_navegar(u, !!sustituir);
    }
    Object.defineProperty(lugar, 'hash', {get: function () { return hashActual; }, set: function (v) {
        v = String(v);
        ir(href.replace(/#.*$/, '') + '#' + (v.charAt(0) == '#' ? v.slice(1) : v), false);
    }, enumerable: true, configurable: true});
    Object.defineProperty(lugar, 'href', {get: function () { return href; }, set: function (u) { ir(u, false); }, enumerable: true, configurable: true});
    lugar.toString = function () { return href; };
    lugar.assign = function (u) { ir(u, false); };
    lugar.replace = function (u) { ir(u, true); };
    lugar.reload = function () { ir(href, true); };
    Object.defineProperty(g, 'location', {get: function () { return lugar; }, set: function (u) { ir(u, false); }, enumerable: true, configurable: true});
    Object.defineProperty(document, 'location', {get: function () { return lugar; }, set: function (u) { ir(u, false); }, enumerable: true, configurable: true});

    // Lo de SVG que piden las librerías (tarea 37h2: el CSSPlugin de GSAP llama a getCTM() de lo que anima dentro
    // de un <svg>): ownerSVGElement, getBBox (de los atributos o de su caja), getCTM/getScreenCTM, transform.baseVal
    // vacío, getTotalLength (los tramos entre los puntos de d). Aproximado: no hay geometría de SVG en dashweb.
    function Matriz(a, b, c, d, e, f) {
        this.a = a === undefined ? 1 : a; this.b = b || 0; this.c = c || 0;
        this.d = d === undefined ? 1 : d; this.e = e || 0; this.f = f || 0;
    }
    Matriz.prototype.multiply = function (m) {
        return new Matriz(this.a * m.a + this.c * m.b, this.b * m.a + this.d * m.b, this.a * m.c + this.c * m.d,
            this.b * m.c + this.d * m.d, this.a * m.e + this.c * m.f + this.e, this.b * m.e + this.d * m.f + this.f);
    };
    Matriz.prototype.inverse = function () {
        var k = this.a * this.d - this.b * this.c || 1;
        return new Matriz(this.d / k, -this.b / k, -this.c / k, this.a / k, (this.c * this.f - this.d * this.e) / k,
            (this.b * this.e - this.a * this.f) / k);
    };
    Matriz.prototype.translate = function (x, y) { return this.multiply(new Matriz(1, 0, 0, 1, x || 0, y || 0)); };
    Matriz.prototype.scale = function (k) { return this.multiply(new Matriz(k, 0, 0, k, 0, 0)); };
    if (!g.DOMMatrix) g.DOMMatrix = g.SVGMatrix = Matriz;
    function numeros(v) { return (String(v || '').match(/-?[0-9.]+(e-?[0-9]+)?/gi) || []).map(Number); }
    def('ownerSVGElement', function () {
        for (var p = this.parentNode; p && p.nodeType == 1; p = p.parentNode) if (p.localName == 'svg') return p;
        return null;
    });
    N.getBBox = function () {
        var n = this.localName, a = function (k) { return parseFloat(this.getAttribute(k)) || 0; }.bind(this);
        if (n == 'rect' || n == 'image' || n == 'use') return new g.DOMRect(a('x'), a('y'), a('width'), a('height'));
        if (n == 'circle') return new g.DOMRect(a('cx') - a('r'), a('cy') - a('r'), 2 * a('r'), 2 * a('r'));
        if (n == 'ellipse') return new g.DOMRect(a('cx') - a('rx'), a('cy') - a('ry'), 2 * a('rx'), 2 * a('ry'));
        if (n == 'line') return new g.DOMRect(Math.min(a('x1'), a('x2')), Math.min(a('y1'), a('y2')), Math.abs(a('x2') - a('x1')), Math.abs(a('y2') - a('y1')));
        if (n == 'path' || n == 'polygon' || n == 'polyline') {
            var v = numeros(n == 'path' ? this.getAttribute('d') : this.getAttribute('points')), x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9;
            for (var i = 0; i + 1 < v.length; i += 2) { x0 = Math.min(x0, v[i]); x1 = Math.max(x1, v[i]); y0 = Math.min(y0, v[i + 1]); y1 = Math.max(y1, v[i + 1]); }
            if (x1 >= x0) return new g.DOMRect(x0, y0, x1 - x0, y1 - y0);
        }
        var r = this.getBoundingClientRect();
        return new g.DOMRect(0, 0, r.width, r.height);
    };
    N.getCTM = function () { return new Matriz(); };
    N.getScreenCTM = function () {
        var s = this.localName == 'svg' ? this : this.ownerSVGElement, r = s ? s.getBoundingClientRect() : {left: 0, top: 0};
        return new Matriz(1, 0, 0, 1, r.left, r.top);
    };
    N.createSVGMatrix = function () { return new Matriz(); };
    N.createSVGPoint = function () {
        return {x: 0, y: 0, matrixTransform: function (m) { return {x: m.a * this.x + m.c * this.y + m.e, y: m.b * this.x + m.d * this.y + m.f}; }};
    };
    // getTotalLength y getPointAtLength (SVGGeometryElement): la figura como una línea de puntos (las curvas y los
    // arcos en 16 tramos), guardada mientras no cambien sus atributos. dashos.freemem.space mueve un punto por un
    // path con getPointAtLength, y sin él su JavaScript fallaba y Next.js ponía "This page couldn't load"
    function puntosDeTrazado(d) {
        var t = String(d || '').match(/[MmLlHhVvCcSsQqTtAaZz]|-?(?:[0-9]+\.?[0-9]*|\.[0-9]+)(?:e[-+]?[0-9]+)?/g) || [];
        var p = [], i = 0, c = 'M', x = 0, y = 0, x0 = 0, y0 = 0, cx = 0, cy = 0, qx = 0, qy = 0, ant = '';
        function n() { return parseFloat(t[i++]) || 0; }
        function a(px, py) { p.push(px, py); }
        function bez(x1, y1, x2, y2, x3, y3) {
            for (var k = 1; k <= 16; k++) {
                var s = k / 16, r = 1 - s;
                a(r * r * r * x + 3 * r * r * s * x1 + 3 * r * s * s * x2 + s * s * s * x3,
                  r * r * r * y + 3 * r * r * s * y1 + 3 * r * s * s * y2 + s * s * s * y3);
            }
        }
        function arco(rx, ry, fi, grande, barrido, x2, y2) {
            rx = Math.abs(rx); ry = Math.abs(ry);
            if (!rx || !ry) { a(x2, y2); return; }
            var f = fi * Math.PI / 180, co = Math.cos(f), si = Math.sin(f);
            var dx = (x - x2) / 2, dy = (y - y2) / 2, x1 = co * dx + si * dy, y1 = -si * dx + co * dy;
            var l = x1 * x1 / (rx * rx) + y1 * y1 / (ry * ry);
            if (l > 1) { rx *= Math.sqrt(l); ry *= Math.sqrt(l); }
            var num = rx * rx * ry * ry - rx * rx * y1 * y1 - ry * ry * x1 * x1, den = rx * rx * y1 * y1 + ry * ry * x1 * x1;
            var k = (grande == barrido ? -1 : 1) * Math.sqrt(Math.max(0, num / (den || 1)));
            var ccx = k * rx * y1 / ry, ccy = -k * ry * x1 / rx;
            var mx = co * ccx - si * ccy + (x + x2) / 2, my = si * ccx + co * ccy + (y + y2) / 2;
            var t1 = Math.atan2((y1 - ccy) / ry, (x1 - ccx) / rx), dt = Math.atan2((-y1 - ccy) / ry, (-x1 - ccx) / rx) - t1;
            if (barrido && dt < 0) dt += 2 * Math.PI; else if (!barrido && dt > 0) dt -= 2 * Math.PI;
            for (var j = 1; j <= 16; j++) {
                var u = t1 + dt * j / 16;
                a(mx + rx * Math.cos(u) * co - ry * Math.sin(u) * si, my + rx * Math.cos(u) * si + ry * Math.sin(u) * co);
            }
        }
        while (i < t.length) {
            if (/[A-Za-z]/.test(t[i])) c = t[i++];
            else if (c == 'M') c = 'L'; else if (c == 'm') c = 'l';
            var r = c >= 'a', bx = r ? x : 0, by = r ? y : 0, C = c.toUpperCase();
            if (C == 'Z') { a(x0, y0); x = x0; y = y0; ant = C; continue; }
            if (C == 'M') { x = x0 = bx + n(); y = y0 = by + n(); p.push(NaN); a(x, y); }
            else if (C == 'L') { x = bx + n(); y = by + n(); a(x, y); }
            else if (C == 'H') { x = bx + n(); a(x, y); }
            else if (C == 'V') { y = (r ? y : 0) + n(); a(x, y); }
            else if (C == 'C' || C == 'S') {
                var x1, y1;
                if (C == 'C') { x1 = bx + n(); y1 = by + n(); }
                else { x1 = ant == 'C' || ant == 'S' ? 2 * x - cx : x; y1 = ant == 'C' || ant == 'S' ? 2 * y - cy : y; }
                cx = bx + n(); cy = by + n();
                var x3 = bx + n(), y3 = by + n();
                bez(x1, y1, cx, cy, x3, y3); x = x3; y = y3;
            } else if (C == 'Q' || C == 'T') {
                if (C == 'Q') { qx = bx + n(); qy = by + n(); }
                else { qx = ant == 'Q' || ant == 'T' ? 2 * x - qx : x; qy = ant == 'Q' || ant == 'T' ? 2 * y - qy : y; }
                var x4 = bx + n(), y4 = by + n();
                bez(x + 2 / 3 * (qx - x), y + 2 / 3 * (qy - y), x4 + 2 / 3 * (qx - x4), y4 + 2 / 3 * (qy - y4), x4, y4);
                x = x4; y = y4;
            } else if (C == 'A') {
                var arx = n(), ary = n(), fi = n(), gr = n(), ba = n(), ax = bx + n(), ay = by + n();
                arco(arx, ary, fi, gr, ba, ax, ay); x = ax; y = ay;
            } else i++;
            ant = C;
        }
        return p;
    }
    function puntosDeFigura(el) {
        var n = el.localName, at = function (k) { return parseFloat(el.getAttribute(k)) || 0; };
        if (n == 'path') return puntosDeTrazado(el.getAttribute('d'));
        if (n == 'line') return [NaN, at('x1'), at('y1'), at('x2'), at('y2')];
        if (n == 'polyline' || n == 'polygon') {
            var v = numeros(el.getAttribute('points')), q = [NaN];
            for (var i = 0; i + 1 < v.length; i += 2) q.push(v[i], v[i + 1]);
            if (n == 'polygon' && v.length > 1) q.push(v[0], v[1]);
            return q;
        }
        if (n == 'rect') {
            var rx0 = at('x'), ry0 = at('y'), w = at('width'), h = at('height');
            return [NaN, rx0, ry0, rx0 + w, ry0, rx0 + w, ry0 + h, rx0, ry0 + h, rx0, ry0];
        }
        if (n == 'circle' || n == 'ellipse') {
            var ecx = at('cx'), ecy = at('cy'), erx = n == 'circle' ? at('r') : at('rx'), ery = n == 'circle' ? at('r') : at('ry'), e = [NaN];
            for (var k = 0; k <= 64; k++) e.push(ecx + erx * Math.cos(k * Math.PI / 32), ecy + ery * Math.sin(k * Math.PI / 32));
            return e;
        }
        return [];
    }
    // los tramos de la figura: [x, y, largo acumulado hasta ese punto, ...] (NaN en p empieza un subtrazado)
    function tramosDeFigura(el) {
        var clave = el.localName + '|' + ['d', 'points', 'x', 'y', 'width', 'height', 'x1', 'y1', 'x2', 'y2', 'cx', 'cy', 'r', 'rx', 'ry']
            .map(function (k) { return el.getAttribute(k); }).join('|');
        if (el.__tramos && el.__tramos.clave === clave) return el.__tramos.v;
        var p = puntosDeFigura(el), v = [], total = 0, nuevo = true;
        for (var i = 0; i < p.length; i++) {
            if (p[i] !== p[i]) { nuevo = true; continue; }
            var px = p[i], py = p[++i];
            if (!nuevo && v.length) total += Math.sqrt(Math.pow(px - v[v.length - 3], 2) + Math.pow(py - v[v.length - 2], 2));
            v.push(px, py, total); nuevo = false;
        }
        el.__tramos = {clave: clave, v: v};
        return v;
    }
    N.getTotalLength = function () {
        var v = tramosDeFigura(this);
        return v.length ? v[v.length - 1] : 0;
    };
    N.getPointAtLength = function (l) {
        var v = tramosDeFigura(this), P = g.DOMPoint || function (x, y) { this.x = x; this.y = y; };
        if (!v.length) return new P(0, 0);
        l = Math.max(0, Math.min(+l || 0, v[v.length - 1]));
        for (var i = 3; i < v.length; i += 3) {
            if (v[i + 2] >= l) {
                var tramo = v[i + 2] - v[i - 1], s = tramo > 0 ? (l - v[i - 1]) / tramo : 0;
                return new P(v[i - 3] + (v[i] - v[i - 3]) * s, v[i - 2] + (v[i + 1] - v[i - 2]) * s);
            }
        }
        return new P(v[0], v[1]);
    };
    // transform.baseVal: las funciones del atributo transform (matrix, translate, scale, rotate) como matrices
    function transformaciones(v) {
        var r = [], re = /(matrix|translate|scale|rotate|skewX|skewY)\s*\(([^)]*)\)/g, m;
        while ((m = re.exec(String(v || '')))) {
            var a = numeros(m[2]), t;
            if (m[1] == 'matrix') t = new Matriz(a[0], a[1], a[2], a[3], a[4], a[5]);
            else if (m[1] == 'translate') t = new Matriz(1, 0, 0, 1, a[0] || 0, a[1] || 0);
            else if (m[1] == 'scale') t = new Matriz(a[0], 0, 0, a.length > 1 ? a[1] : a[0], 0, 0);
            else if (m[1] == 'rotate') {
                var g0 = (a[0] || 0) * Math.PI / 180, co = Math.cos(g0), si = Math.sin(g0);
                t = new Matriz(co, si, -si, co, 0, 0);
                if (a.length > 2) t = new Matriz(1, 0, 0, 1, a[1], a[2]).multiply(t).multiply(new Matriz(1, 0, 0, 1, -a[1], -a[2]));
            } else t = new Matriz();
            r.push({matrix: t, type: 1});
        }
        return r;
    }
    def('transform', function () {
        if (!this.ownerSVGElement && this.localName != 'svg') return undefined;
        var lista = transformaciones(this.getAttribute('transform'));
        return {baseVal: {numberOfItems: lista.length, getItem: function (i) { return lista[i]; },
            consolidate: function () {
                if (!lista.length) return null;
                var m = new Matriz();
                lista.forEach(function (x) { m = m.multiply(x.matrix); });
                return {matrix: m, type: 1};
            }}};
    }, function () {});
    // Las longitudes de las formas (rect.width, circle.r...: SVGAnimatedLength con baseVal y animVal, del atributo) y lo
    // del texto (getNumberOfChars, getComputedTextLength, getSubStringLength, aproximados; Acid3 75 y 77). Solo en los
    // elementos de un <svg>: un <img> o un <canvas> tienen su width
    function longitud(el, k) {
        var v = {get value() { return parseFloat(el.getAttribute(k)) || 0; }, set value(x) { el.setAttribute(k, String(x)); },
            get valueAsString() { return el.getAttribute(k) || '0'; }, unitType: 1,
            get valueInSpecifiedUnits() { return this.value; }, convertToSpecifiedUnits: function () {},
            newValueSpecifiedUnits: function (u, x) { this.value = x; }};
        return {baseVal: v, animVal: v};
    }
    [['rect', 'x y width height rx ry'], ['circle', 'cx cy r'], ['ellipse', 'cx cy rx ry'], ['line', 'x1 y1 x2 y2'],
     ['image', 'x y width height'], ['use', 'x y width height'], ['foreignObject', 'x y width height'],
     ['pattern', 'x y width height'], ['mask', 'x y width height'], ['filter', 'x y width height'],
     ['svg', 'x y width height']].forEach(function (q) {
        q[1].split(' ').forEach(function (k) {
            var previo = Object.getOwnPropertyDescriptor(proto(q[0]), k);
            Object.defineProperty(proto(q[0]), k, {configurable: true, get: function () {
                if (q[0] != 'svg' || this.ownerSVGElement || this.namespaceURI == 'http://www.w3.org/2000/svg' || esSvg(this)) return longitud(this, k);
                return previo && previo.get ? previo.get.call(this) : this.getAttribute(k);
            }, set: function (v) { if (previo && previo.set) previo.set.call(this, v); else this.setAttribute(k, v); }});
        });
    });
    ['text', 'tspan', 'textPath'].forEach(function (t) {
        var p = proto(t);
        p.getNumberOfChars = function () { return Array.from(this.textContent || '').length; };
        p.getComputedTextLength = function () {
            var tam = parseFloat(this.getAttribute('font-size') || g.getComputedStyle(this).fontSize) || 16;
            return this.getNumberOfChars() * tam * 0.5;
        };
        p.getSubStringLength = function (i, n) {
            var total = this.getNumberOfChars();
            if (i < 0 || i >= total) g.__dashweb_lanzar('IndexSizeError', 'The charnum provided is out of range.');
            return this.getComputedTextLength() * Math.min(n, total - i) / (total || 1);
        };
        p.getStartPositionOfChar = function (i) { return {x: this.getSubStringLength(0, i || 1) * (i ? 1 : 0), y: 0}; };
        p.selectSubString = function () {};
    });

    // crypto (tarea 37h2: la huella SHA-256 del informe de pre.opentimetrack.com): getRandomValues, randomUUID y
    // subtle.digest con SHA-256 y SHA-1, en JavaScript (sin un generador de verdad: no vale para claves)
    function bytesDe(d) {
        if (d instanceof ArrayBuffer) return new Uint8Array(d);
        if (ArrayBuffer.isView(d)) return new Uint8Array(d.buffer, d.byteOffset, d.byteLength);
        throw new TypeError('crypto: se esperaba un ArrayBuffer o una vista');
    }
    function sha(b, de256) {
        var n = b.length, bits = n * 8, total = ((n + 9 + 63) >> 6) << 6, m = new Uint8Array(total), i, j;
        m.set(b); m[n] = 0x80;
        for (i = 0; i < 4; i++) m[total - 1 - i] = (bits >>> (8 * i)) & 255;
        if (bits > 0xFFFFFFFF) m[total - 5] = Math.floor(bits / 0x100000000) & 255;
        var w = new Array(80), r = function (x, k) { return (x >>> k) | (x << (32 - k)); };
        var h = de256 ? [0x6a09e667, 0xbb67ae85, 0x3c6ef372, 0xa54ff53a, 0x510e527f, 0x9b05688c, 0x1f83d9ab, 0x5be0cd19]
                      : [0x67452301, 0xEFCDAB89, 0x98BADCFE, 0x10325476, 0xC3D2E1F0];
        var K = [0x428a2f98, 0x71374491, 0xb5c0fbcf, 0xe9b5dba5, 0x3956c25b, 0x59f111f1, 0x923f82a4, 0xab1c5ed5,
            0xd807aa98, 0x12835b01, 0x243185be, 0x550c7dc3, 0x72be5d74, 0x80deb1fe, 0x9bdc06a7, 0xc19bf174, 0xe49b69c1,
            0xefbe4786, 0x0fc19dc6, 0x240ca1cc, 0x2de92c6f, 0x4a7484aa, 0x5cb0a9dc, 0x76f988da, 0x983e5152, 0xa831c66d,
            0xb00327c8, 0xbf597fc7, 0xc6e00bf3, 0xd5a79147, 0x06ca6351, 0x14292967, 0x27b70a85, 0x2e1b2138, 0x4d2c6dfc,
            0x53380d13, 0x650a7354, 0x766a0abb, 0x81c2c92e, 0x92722c85, 0xa2bfe8a1, 0xa81a664b, 0xc24b8b70, 0xc76c51a3,
            0xd192e819, 0xd6990624, 0xf40e3585, 0x106aa070, 0x19a4c116, 0x1e376c08, 0x2748774c, 0x34b0bcb5, 0x391c0cb3,
            0x4ed8aa4a, 0x5b9cca4f, 0x682e6ff3, 0x748f82ee, 0x78a5636f, 0x84c87814, 0x8cc70208, 0x90befffa, 0xa4506ceb,
            0xbef9a3f7, 0xc67178f2];
        for (var o = 0; o < total; o += 64) {
            for (i = 0; i < 16; i++) w[i] = (m[o + i * 4] << 24) | (m[o + i * 4 + 1] << 16) | (m[o + i * 4 + 2] << 8) | m[o + i * 4 + 3];
            var a = h[0], bb = h[1], c = h[2], d = h[3], e = h[4], f = h[5], g2 = h[6], hh = h[7], t1, t2;
            if (de256) {
                for (i = 16; i < 64; i++) {
                    var s0 = r(w[i - 15], 7) ^ r(w[i - 15], 18) ^ (w[i - 15] >>> 3), s1 = r(w[i - 2], 17) ^ r(w[i - 2], 19) ^ (w[i - 2] >>> 10);
                    w[i] = (w[i - 16] + s0 + w[i - 7] + s1) | 0;
                }
                for (i = 0; i < 64; i++) {
                    t1 = (hh + (r(e, 6) ^ r(e, 11) ^ r(e, 25)) + ((e & f) ^ (~e & g2)) + K[i] + w[i]) | 0;
                    t2 = ((r(a, 2) ^ r(a, 13) ^ r(a, 22)) + ((a & bb) ^ (a & c) ^ (bb & c))) | 0;
                    hh = g2; g2 = f; f = e; e = (d + t1) | 0; d = c; c = bb; bb = a; a = (t1 + t2) | 0;
                }
                h[5] = (h[5] + f) | 0; h[6] = (h[6] + g2) | 0; h[7] = (h[7] + hh) | 0;
            } else {
                for (i = 16; i < 80; i++) { j = w[i - 3] ^ w[i - 8] ^ w[i - 14] ^ w[i - 16]; w[i] = (j << 1) | (j >>> 31); }
                for (i = 0; i < 80; i++) {
                    var fk = i < 20 ? ((bb & c) | (~bb & d)) + 0x5A827999 : i < 40 ? (bb ^ c ^ d) + 0x6ED9EBA1 :
                             i < 60 ? ((bb & c) | (bb & d) | (c & d)) + 0x8F1BBCDC : (bb ^ c ^ d) + 0xCA62C1D6;
                    t1 = (((a << 5) | (a >>> 27)) + fk + e + w[i]) | 0;
                    e = d; d = c; c = (bb << 30) | (bb >>> 2); bb = a; a = t1;
                }
            }
            h[0] = (h[0] + a) | 0; h[1] = (h[1] + bb) | 0; h[2] = (h[2] + c) | 0; h[3] = (h[3] + d) | 0; h[4] = (h[4] + e) | 0;
        }
        var out = new Uint8Array(h.length * 4);
        for (i = 0; i < h.length; i++) for (j = 0; j < 4; j++) out[i * 4 + j] = (h[i] >>> (24 - 8 * j)) & 255;
        return out.buffer;
    }
    if (!g.crypto) {
        g.crypto = {
            getRandomValues: function (v) {
                var b = bytesDe(v);
                for (var i = 0; i < b.length; i++) b[i] = Math.floor(Math.random() * 256);
                return v;
            },
            randomUUID: function () {
                var b = new Uint8Array(16), i, s = '';
                g.crypto.getRandomValues(b);
                b[6] = (b[6] & 15) | 64; b[8] = (b[8] & 63) | 128;
                for (i = 0; i < 16; i++) s += (i == 4 || i == 6 || i == 8 || i == 10 ? '-' : '') + (b[i] + 256).toString(16).slice(1);
                return s;
            },
            subtle: {
                digest: function (alg, datos) {
                    var n = String(alg && alg.name || alg).toUpperCase().replace('-', '');
                    return new Promise(function (bien, mal) {
                        try {
                            if (n == 'SHA256') bien(sha(bytesDe(datos), true));
                            else if (n == 'SHA1') bien(sha(bytesDe(datos), false));
                            else mal(new Error('crypto.subtle.digest: ' + alg + ' no est\u00e1'));
                        } catch (e) { mal(e); }
                    });
                }
            }
        };
        g.Crypto = function () {};
    }
    // === WebSocket (RFC 6455; HTML, "Web sockets"; tarea 76b) ===
    // La conexión es de lib/jsdom.dash (__dashweb_ws_abrir: abre, manda el Upgrade con el Origin de la página y da sus
    // cabeceras y luego los bytes, __dashweb_ws); aquí, comprobar Sec-WebSocket-Accept, los marcos (con máscara al
    // enviar), los fragmentos, ping/pong y el cierre. Sin extensiones (permessage-deflate no se pide)
    // (los flujos de WebSocket y EventSource van por el mismo __dashweb_ws: cada id, su función)
    var flujos = {}, sigFlujo = 1;
    g.__dashweb_ws = function (id, tipo, bytes, texto) { var f = flujos[id]; if (f) f(tipo, bytes, texto); };
    (function () {
        var GUID = '258EAFA5-E914-47DA-95CA-C5AB0DC85B11';
        var enc = new TextEncoder();
        function b64(u) { var t = ''; for (var i = 0; i < u.length; i++) t += String.fromCharCode(u[i]); return btoa(t); }
        function token(t) { return /^[!#$%&'*+\-.^_`|~0-9A-Za-z]+$/.test(t); }
        function WebSocket(url, protocolos) {
            if (!(this instanceof WebSocket)) throw new TypeError("Failed to construct 'WebSocket': Please use the 'new' operator.");
            if (arguments.length < 1) throw new TypeError("Failed to construct 'WebSocket': 1 argument required, but only 0 present.");
            var u;
            try { u = new URL(String(url), location.href); } catch (e) { throw new g.DOMException("Failed to construct 'WebSocket': The URL '" + url + "' is invalid.", 'SyntaxError'); }
            if (u.protocol == 'http:') u.protocol = 'ws:';
            else if (u.protocol == 'https:') u.protocol = 'wss:';
            if (u.protocol != 'ws:' && u.protocol != 'wss:') throw new g.DOMException("Failed to construct 'WebSocket': The URL's scheme must be either 'http', 'https', 'ws', or 'wss'. '" + u.protocol + "' is not allowed.", 'SyntaxError');
            if (u.hash) throw new g.DOMException("Failed to construct 'WebSocket': The URL contains a fragment identifier ('" + u.hash + "'). Fragment identifiers are not allowed in WebSocket URLs.", 'SyntaxError');
            if (protocolos === undefined) protocolos = [];
            else if (typeof protocolos == 'string' || !(Symbol.iterator in Object(protocolos))) protocolos = [String(protocolos)];
            else protocolos = Array.from(protocolos, String);
            protocolos.forEach(function (p, i) {
                if (!token(p) || protocolos.indexOf(p) != i) throw new g.DOMException("Failed to construct 'WebSocket': The subprotocol '" + p + "' is invalid.", 'SyntaxError');
            });
            var k = new Uint8Array(16);
            g.crypto.getRandomValues(k);
            var yo = this, id = sigFlujo++;
            Object.defineProperty(this, '__w', {value: {id: id, clave: b64(k), prot: protocolos, rs: 0, binario: 'blob', buf: new Uint8Array(0),
                trozos: [], optrozo: 0, protocolo: '', cierre: null, pendiente: 0}});
            Object.defineProperty(this, 'url', {value: u.href, enumerable: true});
            flujos[id] = function (tipo, bytes, texto) { llegada(yo, tipo, bytes, texto); };
            __dashweb_ws_abrir(id, u.href, protocolos.join(', '), this.__w.clave, 'ws');
        }
        var P = WebSocket.prototype;
        ['CONNECTING', 'OPEN', 'CLOSING', 'CLOSED'].forEach(function (k, i) {
            Object.defineProperty(WebSocket, k, {value: i, enumerable: true});
            Object.defineProperty(P, k, {value: i, enumerable: true});
        });
        Object.setPrototypeOf(P, g.EventTarget.prototype);
        ['open', 'message', 'error', 'close'].forEach(function (k) { P['on' + k] = null; });
        P.addEventListener = function (t, f, o) { escuchar(this, t, f, o); };
        P.removeEventListener = function (t, f, o) { olvidar(this, t, f, o); };
        P.dispatchEvent = function (e) { return despachar(this, e); };
        Object.defineProperty(P, 'readyState', {get: function () { return this.__w.rs; }, enumerable: true, configurable: true});
        Object.defineProperty(P, 'bufferedAmount', {get: function () { return this.__w.pendiente; }, enumerable: true, configurable: true});
        Object.defineProperty(P, 'extensions', {get: function () { return ''; }, enumerable: true, configurable: true});
        Object.defineProperty(P, 'protocol', {get: function () { return this.__w.protocolo; }, enumerable: true, configurable: true});
        Object.defineProperty(P, 'binaryType', {enumerable: true, configurable: true,
            get: function () { return this.__w.binario; },
            set: function (v) { if (v === 'blob' || v === 'arraybuffer') this.__w.binario = v; }});
        P[Symbol.toStringTag] = 'WebSocket';
        function evento(ws, t, o) {
            var C = t == 'message' ? g.MessageEvent : t == 'close' ? g.CloseEvent : Ev;
            var e = new C(t, o);
            confiar(e);
            despachar(ws, e);
        }
        // (un marco: FIN, opcode, máscara de 4 bytes y la carga)
        function marco(op, datos) {
            var n = datos.length, cab = n < 126 ? 2 : n < 65536 ? 4 : 10, m = new Uint8Array(cab + 4 + n), mk = new Uint8Array(4), i;
            m[0] = 0x80 | op;
            if (n < 126) m[1] = 0x80 | n;
            else if (n < 65536) { m[1] = 0x80 | 126; m[2] = n >> 8; m[3] = n & 255; }
            else { m[1] = 0x80 | 127; for (i = 0; i < 4; i++) m[9 - i] = (n >>> (8 * i)) & 255; }
            g.crypto.getRandomValues(mk);
            m.set(mk, cab);
            for (i = 0; i < n; i++) m[cab + 4 + i] = datos[i] ^ mk[i & 3];
            return m;
        }
        function mandar(ws, op, datos) {
            var w = ws.__w;
            w.pendiente += datos.length;
            __dashweb_ws_enviar(w.id, marco(op, datos));
            // (la red lo manda en su tarea: se da por enviado en la siguiente vuelta)
            setTimeout(function () { w.pendiente = Math.max(0, w.pendiente - datos.length); }, 0);
        }
        // Se cierra del todo: el evento close (y antes error si no fue limpio)
        function acabar(ws, limpio, codigo, razon) {
            var w = ws.__w;
            if (w.rs == 3) return;
            var antes = w.rs;
            w.rs = 3;
            delete flujos[w.id];
            __dashweb_ws_cerrar(w.id);
            if (!limpio && antes != 3) evento(ws, 'error', {});
            evento(ws, 'close', {wasClean: limpio, code: codigo, reason: razon || ''});
        }
        function fallar(ws) { acabar(ws, false, 1006, ''); }
        function cabeceras(ws, t) {
            var w = ws.__w, lineas = t.split('\r\n'), h = {};
            if (!/^HTTP\/1\.1 101[ ]/.test(lineas[0] + ' ')) return fallar(ws);
            lineas.slice(1).forEach(function (l) {
                var i = l.indexOf(':');
                if (i > 0) { var k = l.slice(0, i).trim().toLowerCase(); h[k] = (h[k] ? h[k] + ', ' : '') + l.slice(i + 1).trim(); }
            });
            var esperado = b64(new Uint8Array(sha(enc.encode(w.clave + GUID), false)));
            if ((h.upgrade || '').toLowerCase() != 'websocket' || !/(^|,)\s*upgrade\s*(,|$)/i.test(h.connection || '') ||
                h['sec-websocket-accept'] !== esperado || h['sec-websocket-extensions']) return fallar(ws);
            var p = h['sec-websocket-protocol'];
            if (p !== undefined && w.prot.indexOf(p) < 0) return fallar(ws);
            w.protocolo = p || '';
            w.rs = 1;
            evento(ws, 'open', {});
        }
        function juntar(a, b) { var r = new Uint8Array(a.length + b.length); r.set(a); r.set(b, a.length); return r; }
        function datos(ws, nuevos) {
            var w = ws.__w;
            w.buf = juntar(w.buf, nuevos);
            while (w.rs == 1 || w.rs == 2) {
                var b = w.buf;
                if (b.length < 2) return;
                var fin = b[0] & 0x80, op = b[0] & 15, n = b[1] & 127, cab = 2, i;
                if ((b[0] & 0x70) || (b[1] & 0x80)) return fallar(ws);   // (bits reservados, o el servidor enmascara)
                if (n == 126) { if (b.length < 4) return; n = (b[2] << 8) | b[3]; cab = 4; }
                else if (n == 127) {
                    if (b.length < 10) return;
                    if (b[2] | b[3] | b[4] | (b[5] & 0x80)) return fallar(ws);
                    n = ((b[6] << 24) >>> 0) + (b[7] << 16) + (b[8] << 8) + b[9] + b[5] * 4294967296; cab = 10;
                }
                if (b.length < cab + n) return;
                var carga = b.slice(cab, cab + n);
                w.buf = b.slice(cab + n);
                if (op >= 8) {
                    if (!fin || n > 125) return fallar(ws);
                    if (op == 8) {
                        var codigo = 1005, razon = '';
                        if (n == 1) return fallar(ws);
                        if (n >= 2) {
                            codigo = (carga[0] << 8) | carga[1];
                            try { razon = new TextDecoder('utf-8', {fatal: true}).decode(carga.subarray(2)); } catch (e) { return fallar(ws); }
                        }
                        if (w.rs == 2) return w.cierre ? acabar(ws, true, w.cierre[0], w.cierre[1]) : acabar(ws, true, codigo, razon);
                        // (lo cierra el servidor: se le contesta y se espera a que corte él; como mucho 2 s)
                        var r = new Uint8Array(2); r[0] = codigo >> 8; r[1] = codigo & 255;
                        mandar(ws, 8, codigo == 1005 ? new Uint8Array(0) : r);
                        w.rs = 2;
                        w.cierre = [codigo, razon];
                        setTimeout(function () { acabar(ws, true, codigo, razon); }, 2000);
                        return;
                    }
                    if (op == 9 && w.rs == 1) mandar(ws, 10, carga);
                    continue;
                }
                if (op == 0) { if (!w.optrozo) return fallar(ws); }
                else if (op == 1 || op == 2) { if (w.optrozo) return fallar(ws); w.optrozo = op; w.trozos = []; }
                else return fallar(ws);
                w.trozos.push(carga);
                if (!fin) continue;
                var todo = w.trozos.reduce(juntar, new Uint8Array(0)), tipo = w.optrozo, d;
                w.optrozo = 0; w.trozos = [];
                if (w.rs != 1) continue;
                if (tipo == 1) {
                    try { d = new TextDecoder('utf-8', {fatal: true}).decode(todo); } catch (e) { return fallar(ws); }
                } else d = w.binario == 'arraybuffer' ? todo.buffer : new g.Blob([todo]);
                evento(ws, 'message', {data: d, origin: new URL(ws.url).origin});
            }
        }
        function llegada(ws, tipo, bytes, texto) {
            if (tipo == 'cabeceras') cabeceras(ws, texto);
            else if (tipo == 'datos') datos(ws, new Uint8Array(bytes));
            else if (tipo == 'error') { if (texto) console.log("WebSocket connection to '" + ws.url + "' failed: " + texto); fallar(ws); }
            else if (tipo == 'cerrado') { if (ws.__w.cierre) acabar(ws, true, ws.__w.cierre[0], ws.__w.cierre[1]); else acabar(ws, false, 1006, ''); }
        }
        P.send = function (d) {
            var w = this.__w, b;
            if (arguments.length < 1) throw new TypeError("Failed to execute 'send' on 'WebSocket': 1 argument required, but only 0 present.");
            if (w.rs == 0) throw new g.DOMException("Failed to execute 'send' on 'WebSocket': Still in CONNECTING state.", 'InvalidStateError');
            var op = 2;
            if (d instanceof ArrayBuffer) b = new Uint8Array(d);
            else if (ArrayBuffer.isView(d)) b = new Uint8Array(d.buffer, d.byteOffset, d.byteLength);
            else if (d instanceof g.Blob) b = d._b;
            else { b = enc.encode(String(d)); op = 1; }
            if (w.rs != 1) { w.pendiente += b.length; return; }
            mandar(this, op, b);
        };
        P.close = function (codigo, razon) {
            var w = this.__w, ws = this;
            if (codigo !== undefined) {
                codigo = Number(codigo);
                if (!isFinite(codigo)) codigo = 0;
                codigo = codigo < 0 ? Math.ceil(codigo) & 0xFFFF : Math.floor(codigo) & 0xFFFF;
                if (codigo != 1000 && (codigo < 3000 || codigo > 4999)) throw new g.DOMException("Failed to execute 'close' on 'WebSocket': The close code must be either 1000, or between 3000 and 4999. " + codigo + " is neither.", 'InvalidAccessError');
            }
            var rz = enc.encode(razon === undefined ? '' : String(razon));
            if (rz.length > 123) throw new g.DOMException("Failed to execute 'close' on 'WebSocket': The close reason must not be greater than 123 UTF-8 bytes.", 'SyntaxError');
            if (w.rs >= 2) return;
            if (w.rs == 0) { w.rs = 2; setTimeout(function () { fallar(ws); }, 0); return; }
            var c = new Uint8Array(codigo === undefined ? 0 : 2 + rz.length);
            if (codigo !== undefined) { c[0] = codigo >> 8; c[1] = codigo & 255; c.set(rz, 2); }
            mandar(this, 8, c);
            w.rs = 2;
            // (si el servidor no contesta a su cierre en 5 s, se corta)
            setTimeout(function () { acabar(ws, false, 1006, ''); }, 5000);
        };
        g.WebSocket = WebSocket;
    })();
    // === EventSource (HTML, "Server-sent events"; tarea 76b) ===
    // El GET de text/event-stream lo abre lib/jsdom.dash como un socket (modo "sse": con Last-Event-ID y Origin; de
    // otro origen, solo si el servidor lo permite) y da las cabeceras y los bytes; aquí, el troceado (chunked), las
    // líneas, los campos (data, event, id, retry) y volver a conectar cuando se corta
    (function () {
        function EventSource(url, o) {
            if (!(this instanceof EventSource)) throw new TypeError("Failed to construct 'EventSource': Please use the 'new' operator.");
            if (arguments.length < 1) throw new TypeError("Failed to construct 'EventSource': 1 argument required, but only 0 present.");
            var u;
            try { u = new URL(String(url), location.href); } catch (e) { u = null; }
            if (!u || (u.protocol != 'http:' && u.protocol != 'https:')) throw new g.DOMException("Failed to construct 'EventSource': Cannot open an EventSource to '" + url + "'. The URL is invalid.", 'SyntaxError');
            Object.defineProperty(this, 'url', {value: u.href, enumerable: true});
            Object.defineProperty(this, 'withCredentials', {value: !!(o && o.withCredentials), enumerable: true});
            Object.defineProperty(this, '__e', {value: {rs: 0, dir: u.href, ultimo: '', idbuf: '', retry: 3000, id: 0, saltos: 0, reloj: 0}});
            conectar(this);
        }
        var P = EventSource.prototype;
        ['CONNECTING', 'OPEN', 'CLOSED'].forEach(function (k, i) {
            Object.defineProperty(EventSource, k, {value: i, enumerable: true});
            Object.defineProperty(P, k, {value: i, enumerable: true});
        });
        Object.setPrototypeOf(P, g.EventTarget.prototype);
        ['open', 'message', 'error'].forEach(function (k) { P['on' + k] = null; });
        P.addEventListener = function (t, f, o) { escuchar(this, t, f, o); };
        P.removeEventListener = function (t, f, o) { olvidar(this, t, f, o); };
        P.dispatchEvent = function (e) { return despachar(this, e); };
        Object.defineProperty(P, 'readyState', {get: function () { return this.__e.rs; }, enumerable: true, configurable: true});
        P[Symbol.toStringTag] = 'EventSource';
        function evento(es, t, o) {
            var e = t == 'open' || t == 'error' ? new Ev(t) : new g.MessageEvent(t, o);
            confiar(e);
            despachar(es, e);
        }
        function conectar(es) {
            var e = es.__e, id = sigFlujo++;
            e.id = id; e.ck = 0; e.cktam = ''; e.ckresto = 0; e.chunked = false; e.texto = ''; e.datos = ''; e.tipo = '';
            e.dec = new TextDecoder('utf-8');
            flujos[id] = function (tipo, bytes, texto) { llegada(es, id, tipo, bytes, texto); };
            __dashweb_ws_abrir(id, e.dir, e.ultimo, '', 'sse');
        }
        function soltar(es) {
            var e = es.__e;
            if (flujos[e.id]) { delete flujos[e.id]; __dashweb_ws_cerrar(e.id); }
        }
        // (no se puede: CLOSED y error, sin volver a intentarlo)
        function fallar(es) {
            soltar(es);
            if (es.__e.rs == 2) return;
            es.__e.rs = 2;
            evento(es, 'error');
        }
        // (se cortó la red: CONNECTING, error y otra vez tras retry ms)
        function reconectar(es) {
            var e = es.__e;
            soltar(es);
            if (e.rs == 2) return;
            e.rs = 0;
            evento(es, 'error');
            if (e.rs == 2) return;
            e.reloj = setTimeout(function () { e.reloj = 0; if (e.rs == 0) conectar(es); }, e.retry);
        }
        function cabeceras(es, t) {
            var e = es.__e, lineas = t.split('\r\n'), h = {}, m = /^HTTP\/1\.[01] (\d+)/.exec(lineas[0]), st = m ? +m[1] : 0;
            lineas.slice(1).forEach(function (l) {
                var i = l.indexOf(':');
                if (i > 0) h[l.slice(0, i).trim().toLowerCase()] = l.slice(i + 1).trim();
            });
            if (st >= 300 && st < 400 && st != 304 && h.location && e.saltos < 10) {
                e.saltos++;
                soltar(es);
                e.dir = new URL(h.location, e.dir).href;
                return conectar(es);
            }
            if (st != 200 || (h['content-type'] || '').split(';')[0].trim().toLowerCase() != 'text/event-stream') return fallar(es);
            e.chunked = /chunked/i.test(h['transfer-encoding'] || '');
            e.rs = 1;
            evento(es, 'open');
        }
        // (el cuerpo troceado: "tamaño en hex", CRLF, los bytes, CRLF; 0 acaba)
        function destrocear(e, b) {
            var out = [], i = 0, n, k;
            while (i < b.length) {
                if (e.ck == 0) {
                    k = b[i++];
                    if (k == 10) { n = parseInt(e.cktam, 16); e.cktam = ''; if (n > 0) { e.ckresto = n; e.ck = 1; } else e.ck = 3; }
                    else if (k != 13) e.cktam += String.fromCharCode(k);
                } else if (e.ck == 1) {
                    k = Math.min(e.ckresto, b.length - i);
                    out.push(b.subarray(i, i + k)); i += k; e.ckresto -= k;
                    if (!e.ckresto) e.ck = 2;
                } else if (e.ck == 2) { if (b[i++] == 10) e.ck = 0; }
                else i = b.length;
            }
            if (out.length == 1) return out[0];
            var r = new Uint8Array(out.reduce(function (s, x) { return s + x.length; }, 0)), p = 0;
            out.forEach(function (x) { r.set(x, p); p += x.length; });
            return r;
        }
        function linea(es, l) {
            var e = es.__e;
            if (l == '') {
                e.ultimo = e.idbuf;
                if (e.datos == '') { e.tipo = ''; return; }
                var d = e.datos.slice(0, -1), t = e.tipo || 'message';
                e.datos = ''; e.tipo = '';
                if (e.rs == 1) evento(es, t, {data: d, origin: new URL(e.dir).origin, lastEventId: e.ultimo});
                return;
            }
            if (l.charAt(0) == ':') return;
            var i = l.indexOf(':'), campo = i < 0 ? l : l.slice(0, i), v = i < 0 ? '' : l.slice(i + 1);
            if (v.charAt(0) == ' ') v = v.slice(1);
            if (campo == 'event') e.tipo = v;
            else if (campo == 'data') e.datos += v + '\n';
            else if (campo == 'id') { if (v.indexOf('\0') < 0) e.idbuf = v; }
            else if (campo == 'retry') { if (/^\d+$/.test(v)) e.retry = +v; }
        }
        function datos(es, b) {
            var e = es.__e;
            if (e.chunked) b = destrocear(e, b);
            e.texto += e.dec.decode(b, {stream: true});
            while (e.rs == 1) {
                var t = e.texto, i = t.search(/[\r\n]/);
                if (i < 0) return;
                // (un \r al final: puede venir su \n en el siguiente trozo)
                if (t.charAt(i) == '\r' && i == t.length - 1) return;
                var largo = t.charAt(i) == '\r' && t.charAt(i + 1) == '\n' ? 2 : 1;
                e.texto = t.slice(i + largo);
                linea(es, t.slice(0, i));
            }
        }
        function llegada(es, id, tipo, bytes, texto) {
            if (es.__e.id != id || es.__e.rs == 2) return;
            if (tipo == 'cabeceras') cabeceras(es, texto);
            else if (tipo == 'datos') { if (es.__e.rs == 1) datos(es, new Uint8Array(bytes)); }
            else if (tipo == 'error') {
                if (/bloqueado/.test(texto || '')) { console.log("EventSource '" + es.url + "': " + texto); fallar(es); }
                else reconectar(es);
            }
            else if (tipo == 'cerrado') reconectar(es);
        }
        P.close = function () {
            var e = this.__e;
            soltar(this);
            if (e.reloj) { clearTimeout(e.reloj); e.reloj = 0; }
            e.rs = 2;
        };
        g.EventSource = EventSource;
    })();
    // === IndexedDB (Indexed Database API 3.0; tarea 76b) ===
    // Las bases de cada origen viven en memoria y, al acabar cada transacción que escribe, se guardan enteras en
    // lib/almacen.dash con la clave del origen y "#idb" (una entrada por base, en JSON). Los valores, en copia
    // estructurada hecha a mano (Date, RegExp, Map, Set, ArrayBuffer, las vistas, Blob y File; con ciclos); las
    // claves, como dice la especificación (número, Date, texto, binario y listas, en ese orden). Las peticiones
    // van en orden y en tareas aparte (setTimeout 0), y una transacción se acaba sola cuando no le quedan.
    (function () {
        var IDB_CUPO = 2000000;     // (caracteres por origen, todas sus bases)
        var bases = null;           // {nombre: {version, stores: {nombre: almacen}}} del origen
        var origenIdb = null;
        var conexiones = [];        // las IDBDatabase abiertas en esta pagina
        function err(n, m) { return new g.DOMException(m || n, n); }
        function tarea(f) { g.setTimeout(f, 0); }
        // --- copia estructurada: a un objeto que JSON sabe guardar, y de vuelta ---
        function b64(u8) { var t = ''; for (var i = 0; i < u8.length; i += 8192) t += String.fromCharCode.apply(null, u8.subarray(i, i + 8192)); return btoa(t); }
        function deb64(s) { var t = atob(s), u = new Uint8Array(t.length); for (var i = 0; i < t.length; i++) u[i] = t.charCodeAt(i); return u; }
        var VISTAS = ['Int8Array', 'Uint8Array', 'Uint8ClampedArray', 'Int16Array', 'Uint16Array', 'Int32Array', 'Uint32Array',
            'Float32Array', 'Float64Array', 'BigInt64Array', 'BigUint64Array', 'DataView'];
        function clonar(v) {
            var vistos = new Map(), n = 0;
            function c(v) {
                var t = typeof v;
                if (v === null || t == 'boolean' || t == 'string') return v;
                if (t == 'undefined') return {$: 'u'};
                if (t == 'number') return isFinite(v) && !(v === 0 && 1 / v < 0) ? v : {$: 'n', v: String(v === 0 ? '-0' : v)};
                if (t == 'bigint') return {$: 'bi', v: String(v)};
                if (t == 'function' || t == 'symbol') throw err('DataCloneError', 'Failed to execute \'put\' on \'IDBObjectStore\': ' + String(v).slice(0, 40) + ' could not be cloned.');
                if (vistos.has(v)) return {$: 'r', v: vistos.get(v)};
                var id = n++;
                vistos.set(v, id);
                if (v instanceof Date) return {$: 'd', i: id, v: v.getTime()};
                if (v instanceof RegExp) return {$: 're', i: id, s: v.source, f: v.flags};
                if (v instanceof ArrayBuffer) return {$: 'ab', i: id, v: b64(new Uint8Array(v))};
                if (ArrayBuffer.isView(v)) {
                    var k = VISTAS.filter(function (x) { return g[x] && v instanceof g[x]; })[0];
                    if (!k) throw err('DataCloneError');
                    return {$: 'vi', i: id, k: k, v: b64(new Uint8Array(v.buffer, v.byteOffset, v.byteLength))};
                }
                if (g.Blob && v instanceof g.Blob) {
                    var r = {$: 'bl', i: id, t: v.type, v: b64(v._b)};
                    if (g.File && v instanceof g.File) { r.n = v.name; r.m = v.lastModified; }
                    return r;
                }
                if (v instanceof Map) { var m = []; v.forEach(function (x, y) { m.push([c(y), c(x)]); }); return {$: 'm', i: id, v: m}; }
                if (v instanceof Set) { var s = []; v.forEach(function (x) { s.push(c(x)); }); return {$: 's', i: id, v: s}; }
                if (v instanceof Boolean || v instanceof Number || v instanceof String) return {$: 'w', i: id, v: c(v.valueOf())};
                if (Array.isArray(v)) { var a = []; for (var q = 0; q < v.length; q++) a.push(q in v ? c(v[q]) : {$: 'h'}); return {$: 'a', i: id, v: a}; }
                if (v instanceof Error) return {$: 'e', i: id, n: v.name, m: v.message};
                if (v.nodeType || v === g || (typeof v.then == 'function' && v instanceof Promise)) throw err('DataCloneError', 'Failed to execute \'put\' on \'IDBObjectStore\': ' + Object.prototype.toString.call(v) + ' could not be cloned.');
                var o = {};
                Object.keys(v).forEach(function (x) { o[x] = c(v[x]); });
                return {$: 'o', i: id, v: o};
            }
            return c(v);
        }
        function revivir(x) {
            var hechos = {};
            function r(x) {
                if (x === null || typeof x != 'object') return x;
                switch (x.$) {
                case 'u': return undefined;
                case 'n': return x.v == '-0' ? -0 : Number(x.v);
                case 'bi': return BigInt(x.v);
                case 'r': return hechos[x.v];
                case 'd': return (hechos[x.i] = new Date(x.v));
                case 're': return (hechos[x.i] = new RegExp(x.s, x.f));
                case 'ab': return (hechos[x.i] = deb64(x.v).buffer);
                case 'vi': var u = deb64(x.v); return (hechos[x.i] = x.k == 'Uint8Array' ? u : new g[x.k](u.buffer));
                case 'bl': var b = x.n !== undefined && g.File ? new g.File([deb64(x.v)], x.n, {type: x.t, lastModified: x.m}) : new g.Blob([deb64(x.v)], {type: x.t}); return (hechos[x.i] = b);
                case 'm': var m = hechos[x.i] = new Map(); x.v.forEach(function (p) { m.set(r(p[0]), r(p[1])); }); return m;
                case 's': var s = hechos[x.i] = new Set(); x.v.forEach(function (p) { s.add(r(p)); }); return s;
                case 'w': return (hechos[x.i] = Object(r(x.v)));
                case 'a': var a = hechos[x.i] = []; a.length = x.v.length; x.v.forEach(function (p, i) { if (!(p && p.$ == 'h')) a[i] = r(p); }); return a;
                case 'e': var e = hechos[x.i] = new (g[x.n] || Error)(x.m); return e;
                case 'o': var o = hechos[x.i] = {}; Object.keys(x.v).forEach(function (k) { o[k] = r(x.v[k]); }); return o;
                }
                return x;
            }
            return r(x);
        }
        // --- claves ---
        function tipoClave(k) {
            if (typeof k == 'number') return isNaN(k) ? 0 : 1;
            if (k instanceof Date) return isNaN(k.getTime()) ? 0 : 2;
            if (typeof k == 'string') return 3;
            if (k instanceof ArrayBuffer || ArrayBuffer.isView(k)) return 4;
            if (Array.isArray(k)) return 5;
            return 0;
        }
        // (una clave válida, ya copiada: las listas y los binarios, nuevos; null si no vale)
        function clave(k, vistos) {
            var t = tipoClave(k);
            if (!t) return null;
            if (t == 2) return new Date(k.getTime());
            if (t == 4) return k instanceof ArrayBuffer ? k.slice(0) : k.buffer.slice(k.byteOffset, k.byteOffset + k.byteLength);
            if (t == 5) {
                vistos = vistos || [];
                if (vistos.indexOf(k) >= 0) return null;
                vistos.push(k);
                var r = [];
                for (var i = 0; i < k.length; i++) { if (!(i in k)) return null; var x = clave(k[i], vistos); if (x === null) return null; r.push(x); }
                vistos.pop();
                return r;
            }
            return k;
        }
        function claveO(k) {
            var r = clave(k);
            if (r === null) throw err('DataError', 'The parameter is not a valid key.');
            return r;
        }
        function cmp(a, b) {
            var ta = tipoClave(a), tb = tipoClave(b);
            if (ta != tb) return ta > tb ? 1 : -1;
            if (ta == 1 || ta == 3) return a < b ? -1 : a > b ? 1 : 0;
            if (ta == 2) { a = a.getTime(); b = b.getTime(); return a < b ? -1 : a > b ? 1 : 0; }
            if (ta == 4) {
                var x = new Uint8Array(a), y = new Uint8Array(b), n = Math.min(x.length, y.length);
                for (var i = 0; i < n; i++) if (x[i] != y[i]) return x[i] < y[i] ? -1 : 1;
                return x.length == y.length ? 0 : x.length < y.length ? -1 : 1;
            }
            for (var j = 0; j < Math.min(a.length, b.length); j++) { var c = cmp(a[j], b[j]); if (c) return c; }
            return a.length == b.length ? 0 : a.length < b.length ? -1 : 1;
        }
        // (la clave que da un keyPath sobre un valor: undefined si no la hay, null si no es válida)
        function deRuta(v, p) {
            if (Array.isArray(p)) {
                var r = [];
                for (var i = 0; i < p.length; i++) { var x = deRuta(v, p[i]); if (x === undefined || x === null) return x === undefined ? undefined : null; r.push(x); }
                return r;
            }
            if (p === '') return clave(v);
            var partes = p.split('.');
            for (var j = 0; j < partes.length; j++) {
                if (v === null || v === undefined) return undefined;
                var n = partes[j];
                if (typeof v == 'string' && n == 'length') v = v.length;
                else if (Array.isArray(v) && n == 'length') v = v.length;
                else if (g.Blob && v instanceof g.Blob && (n == 'size' || n == 'type')) v = v[n];
                else if (typeof v != 'object' || !(n in v)) return undefined;
                else v = v[n];
            }
            return v === undefined ? undefined : clave(v);
        }
        function rutaValida(p) {
            if (Array.isArray(p)) return p.length > 0 && p.every(function (x) { return typeof x == 'string' && rutaValida(x); });
            return typeof p == 'string' && (p === '' || p.split('.').every(function (x) { return /^[A-Za-z_$\u00c0-\uffff][\w$\u00c0-\uffff]*$/.test(x); }));
        }
        function ponerEnRuta(v, p, k) {
            var partes = p.split('.');
            for (var i = 0; i < partes.length - 1; i++) {
                if (typeof v[partes[i]] != 'object' || v[partes[i]] === null) v[partes[i]] = {};
                v = v[partes[i]];
            }
            v[partes[partes.length - 1]] = k;
        }
        // --- búsqueda en una lista ordenada de {k, ...} ---
        function sitio(l, k, f) {
            var a = 0, b = l.length;
            while (a < b) { var m = (a + b) >> 1; if ((f ? f(l[m], k) : cmp(l[m].k, k)) < 0) a = m + 1; else b = m; }
            return a;
        }
        function porIndice(x, y) { var c = cmp(x.k, y.k); return c || cmp(x.p, y.p); }
        // --- guardar y traer (lib/almacen.dash) ---
        function cargar() {
            if (bases) return;
            bases = {};
            var o = g.location && g.location.origin;
            if (typeof o != 'string' || !/^https?:\/\//.test(o) || typeof __dashweb_almacen != 'function') return;
            origenIdb = o + '#idb';
            var t = __dashweb_almacen(origenIdb), l;
            try { l = t ? JSON.parse('[' + t + ']') : []; } catch (e) { l = []; }
            l.forEach(function (p) {
                if (!Array.isArray(p)) return;
                if (!p.length) { bases = {}; return; }
                if (p.length == 1) { delete bases[p[0]]; return; }
                try { bases[p[0]] = desdeTexto(p[1]); } catch (e) {}
            });
        }
        function aTexto(b) {
            var s = {};
            Object.keys(b.stores).forEach(function (n) {
                var st = b.stores[n];
                s[n] = {kp: st.kp, ai: st.ai, sig: st.sig, r: st.r.map(function (x) { return [clonar(x.k), x.v]; }),
                        ix: Object.keys(st.ix).map(function (m) { var i = st.ix[m]; return [m, i.kp, i.u, i.me]; })};
            });
            return JSON.stringify({v: b.version, s: s});
        }
        function desdeTexto(t) {
            var d = JSON.parse(t), b = {version: d.v, stores: {}};
            Object.keys(d.s).forEach(function (n) {
                var x = d.s[n], st = {kp: x.kp, ai: x.ai, sig: x.sig, r: x.r.map(function (p) { return {k: revivir(p[0]), v: p[1]}; }), ix: {}};
                x.ix.forEach(function (i) { st.ix[i[0]] = {kp: i[1], u: i[2], me: i[3], e: []}; rehacerIndice(st, st.ix[i[0]]); });
                b.stores[n] = st;
            });
            return b;
        }
        function guardar(nombre) {
            if (!origenIdb) return;
            var t = bases[nombre] ? aTexto(bases[nombre]) : null;
            if (t && t.length > IDB_CUPO) throw err('QuotaExceededError', 'The quota has been exceeded.');
            var p = t === null ? [nombre] : [nombre, t];
            __dashweb_almacen_poner(origenIdb, JSON.stringify(p).replace(/[\u007f-\uffff]/g, function (c) { return '\\u' + ('000' + c.charCodeAt(0).toString(16)).slice(-4); }), false);
        }
        // --- índices ---
        function entradasDe(i, v, pk) {
            var k = deRuta(revivir(JSON.parse(v)), i.kp);
            if (k === undefined || k === null) return [];
            if (i.me && Array.isArray(k)) {
                var r = [];
                k.forEach(function (x) { if (!r.some(function (y) { return cmp(x, y) == 0; })) r.push(x); });
                return r.map(function (x) { return {k: x, p: pk}; });
            }
            return [{k: k, p: pk}];
        }
        function rehacerIndice(st, i) {
            i.e = [];
            st.r.forEach(function (x) { entradasDe(i, x.v, x.k).forEach(function (e) { i.e.splice(sitio(i.e, e, porIndice), 0, e); }); });
        }
        // --- DOMStringList ---
        function lista(nombres) {
            var l = nombres.slice().sort();
            l.item = function (i) { return i >= 0 && i < l.length ? l[i] : null; };
            l.contains = function (n) { return l.indexOf(String(n)) >= 0; };
            return l;
        }
        // --- clases ---
        function Destino() {}
        Destino.prototype = Object.create(g.EventTarget.prototype);
        Destino.prototype.addEventListener = function (t, f, o) { escuchar(this, t, f, o); };
        Destino.prototype.removeEventListener = function (t, f, o) { olvidar(this, t, f, o); };
        Destino.prototype.dispatchEvent = function (e) { return despachar(this, e); };
        function clase(nombre, padre) {
            var F = function () { throw new TypeError('Illegal constructor'); };
            Object.defineProperty(F, 'name', {value: nombre});
            F.prototype = Object.create((padre || Destino).prototype);
            F.prototype.constructor = F;
            F.prototype[Symbol.toStringTag] = nombre;
            g[nombre] = F;
            return F;
        }
        function nuevo(F) { return Object.create(F.prototype); }
        var IDBRequest = clase('IDBRequest');
        var IDBOpenDBRequest = clase('IDBOpenDBRequest', IDBRequest);
        ['success', 'error'].forEach(function (k) { IDBRequest.prototype['on' + k] = null; });
        ['blocked', 'upgradeneeded'].forEach(function (k) { IDBOpenDBRequest.prototype['on' + k] = null; });
        Object.defineProperty(IDBRequest.prototype, 'result', {get: function () { if (this.readyState != 'done') throw err('InvalidStateError', 'The request has not finished.'); return this._r; }});
        Object.defineProperty(IDBRequest.prototype, 'error', {get: function () { if (this.readyState != 'done') throw err('InvalidStateError', 'The request has not finished.'); return this._e; }});
        function peticion(F, fuente, tx) {
            var r = nuevo(F || IDBRequest);
            r.readyState = 'pending'; r.source = fuente || null; r.transaction = tx || null; r._r = undefined; r._e = null;
            return r;
        }
        var IDBVersionChangeEvent = function (t, o) {
            var e = new Ev(t, o);
            Object.setPrototypeOf(e, IDBVersionChangeEvent.prototype);
            e.oldVersion = o && o.oldVersion || 0;
            e.newVersion = o && o.newVersion !== undefined ? o.newVersion : null;
            return e;
        };
        IDBVersionChangeEvent.prototype = Object.create(Ev.prototype);
        g.IDBVersionChangeEvent = IDBVersionChangeEvent;
        function evento(t, o) { var e = new Ev(t, o); confiar(e); return e; }
        // --- IDBKeyRange ---
        var IDBKeyRange = function () { throw new TypeError('Illegal constructor'); };
        g.IDBKeyRange = IDBKeyRange;
        function rango(l, u, lo, uo) { var r = Object.create(IDBKeyRange.prototype); r.lower = l; r.upper = u; r.lowerOpen = !!lo; r.upperOpen = !!uo; return r; }
        IDBKeyRange.only = function (k) { k = claveO(k); return rango(k, k, false, false); };
        IDBKeyRange.lowerBound = function (k, o) { return rango(claveO(k), undefined, o, true); };
        IDBKeyRange.upperBound = function (k, o) { return rango(undefined, claveO(k), true, o); };
        IDBKeyRange.bound = function (a, b, lo, uo) {
            a = claveO(a); b = claveO(b);
            var c = cmp(a, b);
            if (c > 0 || (c == 0 && (lo || uo))) throw err('DataError', 'The lower key is greater than the upper key.');
            return rango(a, b, lo, uo);
        };
        IDBKeyRange.prototype.includes = function (k) {
            k = claveO(k);
            if (this.lower !== undefined) { var a = cmp(this.lower, k); if (a > 0 || (a == 0 && this.lowerOpen)) return false; }
            if (this.upper !== undefined) { var b = cmp(this.upper, k); if (b < 0 || (b == 0 && this.upperOpen)) return false; }
            return true;
        };
        function aRango(q, nulo) {
            if (q instanceof IDBKeyRange) return q;
            if (q === undefined || (q === null && nulo)) return rango(undefined, undefined, true, true);
            return IDBKeyRange.only(q);
        }
        // --- IDBFactory ---
        var IDBFactory = clase('IDBFactory', Object);
        var fabrica = nuevo(IDBFactory);
        IDBFactory.prototype.cmp = function (a, b) { return cmp(claveO(a), claveO(b)); };
        IDBFactory.prototype.databases = function () {
            cargar();
            return Promise.resolve(Object.keys(bases).map(function (n) { return {name: n, version: bases[n].version}; }));
        };
        function avisarCambio(nombre, viejo, nuevoV, salvo) {
            conexiones.slice().forEach(function (c) {
                if (c !== salvo && c.name == nombre && !c._cerrada) despachar(c, IDBVersionChangeEvent('versionchange', {oldVersion: viejo, newVersion: nuevoV}));
            });
        }
        IDBFactory.prototype.open = function (nombre, version) {
            if (arguments.length < 1) throw new TypeError("Failed to execute 'open' on 'IDBFactory': 1 argument required, but only 0 present.");
            nombre = String(nombre);
            if (version !== undefined) {
                version = Number(version);
                if (!isFinite(version) || version < 1 || version > 9007199254740991) throw new TypeError("Failed to execute 'open' on 'IDBFactory': Value is outside the 'unsigned long long' value range.");
                version = Math.floor(version);
            }
            var req = peticion(IDBOpenDBRequest);
            tarea(function () {
                cargar();
                var b = bases[nombre], viejo = b ? b.version : 0;
                var v = version === undefined ? (viejo || 1) : version;
                if (v < viejo) return fallar(req, err('VersionError', 'The requested version (' + v + ') is less than the existing version (' + viejo + ').'));
                var db = conexion(nombre);
                if (v == viejo) { db.version = v; return acabar(req, db); }
                avisarCambio(nombre, viejo, v, db);
                var antes = b ? desdeTexto(aTexto(b)) : null;
                if (!b) b = bases[nombre] = {version: 0, stores: {}};
                b.version = v;
                db.version = v;
                var tx = transaccion(db, Object.keys(b.stores), 'versionchange');
                tx._antes = antes;
                tx._peticionAbrir = req;
                req.transaction = tx;
                req.readyState = 'done';
                req._r = db;
                tx._activa = true;
                despachar(req, IDBVersionChangeEvent('upgradeneeded', {oldVersion: viejo, newVersion: v}));
                tx._activa = false;
                seguir(tx);
            });
            return req;
        };
        IDBFactory.prototype.deleteDatabase = function (nombre) {
            if (arguments.length < 1) throw new TypeError("Failed to execute 'deleteDatabase' on 'IDBFactory': 1 argument required, but only 0 present.");
            nombre = String(nombre);
            var req = peticion(IDBOpenDBRequest);
            tarea(function () {
                cargar();
                var viejo = bases[nombre] ? bases[nombre].version : 0;
                avisarCambio(nombre, viejo, null, null);
                if (bases[nombre]) { delete bases[nombre]; try { guardar(nombre); } catch (e) {} }
                req.readyState = 'done';
                req._r = undefined;
                despachar(req, IDBVersionChangeEvent('success', {oldVersion: viejo, newVersion: null}));
            });
            return req;
        };
        function acabar(req, r) {
            req.readyState = 'done'; req._r = r; req._e = null;
            despachar(req, evento('success'));
        }
        function fallar(req, e) {
            req.readyState = 'done'; req._r = undefined; req._e = e;
            return despachar(req, evento('error', {bubbles: true, cancelable: true}));
        }
        // --- IDBDatabase ---
        var IDBDatabase = clase('IDBDatabase');
        ['abort', 'close', 'error', 'versionchange'].forEach(function (k) { IDBDatabase.prototype['on' + k] = null; });
        function conexion(nombre) {
            var db = nuevo(IDBDatabase);
            db.name = nombre; db.version = 0; db._cerrada = false; db._tx = null;
            conexiones.push(db);
            return db;
        }
        function baseDe(db) { return bases[db.name]; }
        Object.defineProperty(IDBDatabase.prototype, 'objectStoreNames', {get: function () { var b = baseDe(this); return lista(b && !this._cerrada || this._tx ? Object.keys(b ? b.stores : {}) : []); }});
        IDBDatabase.prototype.close = function () { this._cerrada = true; var i = conexiones.indexOf(this); if (i >= 0) conexiones.splice(i, 1); };
        function enCambio(db, f) {
            var tx = db._tx;
            if (!tx || tx.mode != 'versionchange') throw err('InvalidStateError', "Failed to execute '" + f + "' on 'IDBDatabase': The database is not running a version change transaction.");
            if (!tx._activa) throw err('TransactionInactiveError', "Failed to execute '" + f + "' on 'IDBDatabase': The transaction is not active.");
            return tx;
        }
        IDBDatabase.prototype.createObjectStore = function (nombre, o) {
            var tx = enCambio(this, 'createObjectStore'), b = baseDe(this);
            nombre = String(nombre);
            var kp = o && o.keyPath !== undefined && o.keyPath !== null ? o.keyPath : null, ai = !!(o && o.autoIncrement);
            if (kp !== null && !Array.isArray(kp)) kp = String(kp);
            if (kp !== null && !rutaValida(kp)) throw err('SyntaxError', "Failed to execute 'createObjectStore' on 'IDBDatabase': The keyPath option is not a valid key path.");
            if (b.stores[nombre]) throw err('ConstraintError', "Failed to execute 'createObjectStore' on 'IDBDatabase': An object store with the specified name already exists.");
            if (ai && (kp === '' || Array.isArray(kp))) throw err('InvalidAccessError', "Failed to execute 'createObjectStore' on 'IDBDatabase': The autoIncrement option was set but the keyPath option was empty or an array.");
            b.stores[nombre] = {kp: kp, ai: ai, sig: 1, r: [], ix: {}};
            tx._nombres.push(nombre);
            return almacen(tx, nombre);
        };
        IDBDatabase.prototype.deleteObjectStore = function (nombre) {
            var tx = enCambio(this, 'deleteObjectStore'), b = baseDe(this);
            nombre = String(nombre);
            if (!b.stores[nombre]) throw err('NotFoundError', "Failed to execute 'deleteObjectStore' on 'IDBDatabase': The specified object store was not found.");
            delete b.stores[nombre];
            tx._nombres = tx._nombres.filter(function (n) { return n != nombre; });
        };
        IDBDatabase.prototype.transaction = function (nombres, modo, o) {
            if (this._cerrada) throw err('InvalidStateError', "Failed to execute 'transaction' on 'IDBDatabase': The database connection is closing.");
            if (this._tx && this._tx.mode == 'versionchange' && !this._tx._hecha) throw err('InvalidStateError', "Failed to execute 'transaction' on 'IDBDatabase': A version change transaction is running.");
            var b = baseDe(this), l = typeof nombres == 'string' ? [nombres] : Array.from(nombres || [], String);
            if (!l.length) throw err('InvalidAccessError', "Failed to execute 'transaction' on 'IDBDatabase': The storeNames parameter was empty.");
            l.forEach(function (n) { if (!b || !b.stores[n]) throw err('NotFoundError', "Failed to execute 'transaction' on 'IDBDatabase': One of the specified object stores was not found."); });
            modo = modo === undefined ? 'readonly' : String(modo);
            if (modo != 'readonly' && modo != 'readwrite') throw new TypeError("Failed to execute 'transaction' on 'IDBDatabase': The provided value '" + modo + "' is not a valid enum value of type IDBTransactionMode.");
            var tx = transaccion(this, l.filter(function (n, i) { return l.indexOf(n) == i; }), modo, o && o.durability);
            tarea(function () { seguir(tx); });
            return tx;
        };
        // --- IDBTransaction ---
        var IDBTransaction = clase('IDBTransaction');
        ['abort', 'complete', 'error'].forEach(function (k) { IDBTransaction.prototype['on' + k] = null; });
        function transaccion(db, nombres, modo, dur) {
            var tx = nuevo(IDBTransaction);
            tx.db = db; tx.mode = modo; tx.durability = dur || 'default'; tx.error = null;
            tx._nombres = nombres.slice(); tx._cola = []; tx._activa = true; tx._hecha = false; tx._copias = {}; tx._almacenes = {};
            if (modo == 'versionchange') db._tx = tx;
            // (activa mientras corre el código que la creó)
            Promise.resolve().then(function () { tx._activa = false; });
            return tx;
        }
        Object.defineProperty(IDBTransaction.prototype, 'objectStoreNames', {get: function () { return lista(this._nombres); }});
        IDBTransaction.prototype.objectStore = function (n) {
            if (this._hecha) throw err('InvalidStateError', "Failed to execute 'objectStore' on 'IDBTransaction': The transaction has finished.");
            n = String(n);
            if (this._nombres.indexOf(n) < 0 || !baseDe(this.db).stores[n]) throw err('NotFoundError', "Failed to execute 'objectStore' on 'IDBTransaction': The specified object store was not found.");
            return almacen(this, n);
        };
        IDBTransaction.prototype.abort = function () {
            if (this._hecha) throw err('InvalidStateError', "Failed to execute 'abort' on 'IDBTransaction': The transaction has already been committed or aborted.");
            abortar(this, null);
        };
        IDBTransaction.prototype.commit = function () {
            if (this._hecha) throw err('InvalidStateError', "Failed to execute 'commit' on 'IDBTransaction': The transaction has already been committed or aborted.");
            this._commit = true;
        };
        // (antes de escribir en un almacén, su copia: para deshacerlo si la transacción se aborta)
        function copiar(tx, n) {
            if (tx.mode == 'versionchange' || tx._copias[n]) return;
            var st = baseDe(tx.db).stores[n];
            var c = {sig: st.sig, r: st.r.slice(), ix: {}};
            Object.keys(st.ix).forEach(function (m) { c.ix[m] = st.ix[m].e.slice(); });
            tx._copias[n] = c;
        }
        function abortar(tx, e) {
            if (tx._hecha) return;
            tx._hecha = true;
            tx.error = e;
            var b = baseDe(tx.db);
            if (tx.mode == 'versionchange') {
                if (tx._antes) bases[tx.db.name] = tx._antes; else delete bases[tx.db.name];
                tx.db.version = tx._antes ? tx._antes.version : 0;
                tx.db._tx = null;
            } else if (b) {
                Object.keys(tx._copias).forEach(function (n) {
                    var st = b.stores[n], c = tx._copias[n];
                    if (!st) return;
                    st.sig = c.sig; st.r = c.r;
                    Object.keys(c.ix).forEach(function (m) { if (st.ix[m]) st.ix[m].e = c.ix[m]; });
                });
            }
            tx._cola.forEach(function (p) { if (p.req.readyState != 'done') fallar(p.req, err('AbortError', 'The transaction was aborted, so the request cannot be fulfilled.')); });
            tx._cola = [];
            tarea(function () {
                despachar(tx, evento('abort', {bubbles: true}));
                if (tx._peticionAbrir) {
                    tx._peticionAbrir.transaction = null;
                    tx.db.close();
                    fallar(tx._peticionAbrir, err('AbortError', 'Version change transaction was aborted in upgradeneeded event handler.'));
                }
            });
        }
        // (las peticiones de la cola, de una en una; sin ninguna, se acaba)
        function seguir(tx) {
            if (tx._hecha || tx._corriendo) return;
            if (!tx._cola.length) {
                if (tx._activa) { tarea(function () { seguir(tx); }); return; }
                return acabarTx(tx);
            }
            var p = tx._cola.shift();
            tx._corriendo = true;
            var r, e = null;
            try { r = p.f(); } catch (x) { e = x; }
            tx._corriendo = false;
            tx._activa = true;
            if (e && e.name !== undefined && e instanceof g.DOMException) {
                if (fallar(p.req, e) && !tx._hecha) {   // (sin preventDefault, la transaccion se aborta)
                    if (tx.onerror !== undefined) despachar(tx, evento('error', {bubbles: true, cancelable: true}));
                    abortar(tx, e);
                }
            } else if (e) {
                tx._activa = false;
                abortar(tx, e);
                throw e;
            } else acabar(p.req, r);
            tx._activa = false;
            tarea(function () { seguir(tx); });
        }
        function acabarTx(tx) {
            tx._hecha = true;
            if (tx.mode != 'readonly') {
                try { guardar(tx.db.name); } catch (x) { tx._hecha = false; return abortar(tx, x); }
            }
            if (tx.mode == 'versionchange') tx.db._tx = null;
            despachar(tx, evento('complete'));
            if (tx._peticionAbrir) { tx._peticionAbrir.transaction = null; acabar(tx._peticionAbrir, tx.db); }
        }
        function pedir(tx, fuente, f, escribe) {
            if (tx._hecha) throw err('TransactionInactiveError', 'The transaction has finished.');
            if (!tx._activa) throw err('TransactionInactiveError', 'The transaction is not active.');
            if (escribe && tx.mode == 'readonly') throw err('ReadOnlyError', 'The transaction is read-only.');
            var req = peticion(null, fuente, tx);
            tx._cola.push({req: req, f: f});
            return req;
        }
        // --- IDBObjectStore ---
        var IDBObjectStore = clase('IDBObjectStore', Object);
        function almacen(tx, n) {
            if (tx._almacenes[n]) return tx._almacenes[n];
            var s = nuevo(IDBObjectStore);
            s.transaction = tx; s._n = n;
            tx._almacenes[n] = s;
            return s;
        }
        function st(s) {
            var x = baseDe(s.transaction.db) && baseDe(s.transaction.db).stores[s._n];
            if (!x) throw err('InvalidStateError', 'The object store has been deleted.');
            return x;
        }
        Object.defineProperty(IDBObjectStore.prototype, 'name', {get: function () { return this._n; }, set: function (v) {
            var tx = enCambio(this.transaction.db, 'name'), b = baseDe(tx.db);
            v = String(v);
            if (v == this._n) return;
            if (b.stores[v]) throw err('ConstraintError', 'An object store with the specified name already exists.');
            b.stores[v] = b.stores[this._n]; delete b.stores[this._n];
            tx._nombres[tx._nombres.indexOf(this._n)] = v; delete tx._almacenes[this._n]; tx._almacenes[v] = this; this._n = v;
        }});
        Object.defineProperty(IDBObjectStore.prototype, 'keyPath', {get: function () { var k = st(this).kp; return Array.isArray(k) ? k.slice() : k; }});
        Object.defineProperty(IDBObjectStore.prototype, 'autoIncrement', {get: function () { return st(this).ai; }});
        Object.defineProperty(IDBObjectStore.prototype, 'indexNames', {get: function () { return lista(Object.keys(st(this).ix)); }});
        // (poner un registro: con su clave, del keyPath o del contador; los índices únicos se miran antes)
        function escribir(s, valor, k, sinPisar) {
            var x = st(s), v = clonar(valor), vv = revivir(v);
            if (x.kp !== null) {
                if (k !== undefined) throw err('DataError', "Failed to execute 'put' on 'IDBObjectStore': The object store uses in-line keys and the key parameter was provided.");
                k = deRuta(vv, x.kp);
                if (k === null) throw err('DataError', "Failed to execute 'put' on 'IDBObjectStore': Evaluating the object store's key path yielded a value that is not a valid key.");
                if (k === undefined && !x.ai) throw err('DataError', "Failed to execute 'put' on 'IDBObjectStore': Evaluating the object store's key path did not yield a value.");
                if (k === undefined && (typeof vv != 'object' || vv === null)) throw err('DataError', "Failed to execute 'put' on 'IDBObjectStore': The object store's key path could not be set on the value.");
            } else if (k === undefined) {
                if (!x.ai) throw err('DataError', "Failed to execute 'put' on 'IDBObjectStore': The object store uses out-of-line keys and has no key generator and the key parameter was not provided.");
            } else k = claveO(k);
            return function () {
                var y = st(s), clave2 = k;
                if (clave2 === undefined) {
                    if (y.sig > 9007199254740992) throw err('ConstraintError', 'The key generator has reached its maximum value.');
                    clave2 = y.sig++;
                    if (y.kp !== null) { var w = revivir(v); ponerEnRuta(w, y.kp, clave2); v = clonar(w); }
                } else if (y.ai && typeof clave2 == 'number' && clave2 >= y.sig) y.sig = Math.floor(clave2) + 1;
                var i = sitio(y.r, clave2), hay = i < y.r.length && cmp(y.r[i].k, clave2) == 0;
                if (hay && sinPisar) throw err('ConstraintError', 'Key already exists in the object store.');
                var texto = JSON.stringify(v);
                Object.keys(y.ix).forEach(function (m) {
                    var ix = y.ix[m];
                    if (!ix.u) return;
                    entradasDe(ix, texto, clave2).forEach(function (e) {
                        var j = sitio(ix.e, {k: e.k, p: undefined}, function (a, b) { return cmp(a.k, b.k); });
                        for (; j < ix.e.length && cmp(ix.e[j].k, e.k) == 0; j++) if (cmp(ix.e[j].p, clave2) != 0) throw err('ConstraintError', 'Unable to add key to index \'' + m + '\': at least one key does not satisfy the uniqueness requirements.');
                    });
                });
                copiar(s.transaction, s._n);
                if (hay) quitarDeIndices(y, y.r[i]);
                var reg = {k: clave2, v: texto};
                if (hay) y.r[i] = reg; else y.r.splice(i, 0, reg);
                Object.keys(y.ix).forEach(function (m) { var ix = y.ix[m]; entradasDe(ix, texto, clave2).forEach(function (e) { ix.e.splice(sitio(ix.e, e, porIndice), 0, e); }); });
                return clave2;
            };
        }
        function quitarDeIndices(y, reg) {
            Object.keys(y.ix).forEach(function (m) {
                var ix = y.ix[m];
                ix.e = ix.e.filter(function (e) { return cmp(e.p, reg.k) != 0; });
            });
        }
        function pideArg(a, n, f, c) { if (a.length < n) throw new TypeError("Failed to execute '" + f + "' on '" + c + "': " + n + ' argument' + (n > 1 ? 's' : '') + ' required, but only ' + a.length + ' present.'); }
        IDBObjectStore.prototype.put = function (v, k) { pideArg(arguments, 1, 'put', 'IDBObjectStore'); if (this.transaction.mode == 'readonly') throw err('ReadOnlyError', "Failed to execute 'put' on 'IDBObjectStore': The transaction is read-only."); return pedir(this.transaction, this, escribir(this, v, k, false), true); };
        IDBObjectStore.prototype.add = function (v, k) { pideArg(arguments, 1, 'add', 'IDBObjectStore'); if (this.transaction.mode == 'readonly') throw err('ReadOnlyError', "Failed to execute 'add' on 'IDBObjectStore': The transaction is read-only."); return pedir(this.transaction, this, escribir(this, v, k, true), true); };
        // (los registros de un rango, en orden; n como mucho)
        function enRango(l, q, n, f) {
            var r = [], i = q.lower === undefined ? 0 : sitio(l, q.lower, f);
            for (; i < l.length && (n === undefined || r.length < n); i++) {
                var k = l[i].k;
                if (q.lower !== undefined && q.lowerOpen && cmp(k, q.lower) == 0) continue;
                if (q.upper !== undefined) { var c = cmp(k, q.upper); if (c > 0 || (c == 0 && q.upperOpen)) break; }
                r.push(l[i]);
            }
            return r;
        }
        function cuantos(n) { if (n === undefined) return undefined; n = Number(n); if (!(n >= 0) || n > 4294967295) throw new TypeError('The count is out of range.'); return n === 0 ? undefined : Math.floor(n); }
        IDBObjectStore.prototype.get = function (q) {
            pideArg(arguments, 1, 'get', 'IDBObjectStore');
            var s = this, rg = aRango(q);
            if (rg.lower === undefined && rg.upper === undefined) throw err('DataError', "Failed to execute 'get' on 'IDBObjectStore': No key or key range specified.");
            return pedir(s.transaction, s, function () { var x = enRango(st(s).r, rg, 1)[0]; return x ? revivir(JSON.parse(x.v)) : undefined; });
        };
        IDBObjectStore.prototype.getKey = function (q) {
            pideArg(arguments, 1, 'getKey', 'IDBObjectStore');
            var s = this, rg = aRango(q);
            return pedir(s.transaction, s, function () { var x = enRango(st(s).r, rg, 1)[0]; return x ? clave(x.k) : undefined; });
        };
        IDBObjectStore.prototype.getAll = function (q, n) {
            var s = this, rg = aRango(q, true); n = cuantos(n);
            return pedir(s.transaction, s, function () { return enRango(st(s).r, rg, n).map(function (x) { return revivir(JSON.parse(x.v)); }); });
        };
        IDBObjectStore.prototype.getAllKeys = function (q, n) {
            var s = this, rg = aRango(q, true); n = cuantos(n);
            return pedir(s.transaction, s, function () { return enRango(st(s).r, rg, n).map(function (x) { return clave(x.k); }); });
        };
        IDBObjectStore.prototype.count = function (q) {
            var s = this, rg = aRango(q, true);
            return pedir(s.transaction, s, function () { return enRango(st(s).r, rg).length; });
        };
        IDBObjectStore.prototype.delete = function (q) {
            pideArg(arguments, 1, 'delete', 'IDBObjectStore');
            if (this.transaction.mode == 'readonly') throw err('ReadOnlyError', "Failed to execute 'delete' on 'IDBObjectStore': The transaction is read-only.");
            var s = this, rg = aRango(q);
            return pedir(s.transaction, s, function () {
                var y = st(s);
                copiar(s.transaction, s._n);
                enRango(y.r, rg).forEach(function (x) { quitarDeIndices(y, x); y.r.splice(y.r.indexOf(x), 1); });
                return undefined;
            }, true);
        };
        IDBObjectStore.prototype.clear = function () {
            if (this.transaction.mode == 'readonly') throw err('ReadOnlyError', "Failed to execute 'clear' on 'IDBObjectStore': The transaction is read-only.");
            var s = this;
            return pedir(s.transaction, s, function () { var y = st(s); copiar(s.transaction, s._n); y.r = []; Object.keys(y.ix).forEach(function (m) { y.ix[m].e = []; }); return undefined; }, true);
        };
        IDBObjectStore.prototype.createIndex = function (nombre, kp, o) {
            pideArg(arguments, 2, 'createIndex', 'IDBObjectStore');
            enCambio(this.transaction.db, 'createIndex');
            var y = st(this);
            nombre = String(nombre);
            if (!Array.isArray(kp)) kp = String(kp);
            if (y.ix[nombre]) throw err('ConstraintError', "Failed to execute 'createIndex' on 'IDBObjectStore': An index with the specified name already exists.");
            if (!rutaValida(kp)) throw err('SyntaxError', "Failed to execute 'createIndex' on 'IDBObjectStore': The keyPath argument contains an invalid key path.");
            var me = !!(o && o.multiEntry);
            if (me && Array.isArray(kp)) throw err('InvalidAccessError', "Failed to execute 'createIndex' on 'IDBObjectStore': The keyPath argument was an array and the multiEntry option is true.");
            var ix = y.ix[nombre] = {kp: kp, u: !!(o && o.unique), me: me, e: []};
            rehacerIndice(y, ix);
            if (ix.u) for (var i = 1; i < ix.e.length; i++) if (cmp(ix.e[i - 1].k, ix.e[i].k) == 0) {
                var tx = this.transaction;
                delete y.ix[nombre];
                tarea(function () { abortar(tx, err('ConstraintError', 'Unable to create index: the existing records do not satisfy the uniqueness requirements.')); });
                break;
            }
            return indice(this, nombre);
        };
        IDBObjectStore.prototype.deleteIndex = function (nombre) {
            enCambio(this.transaction.db, 'deleteIndex');
            var y = st(this);
            if (!y.ix[String(nombre)]) throw err('NotFoundError', "Failed to execute 'deleteIndex' on 'IDBObjectStore': The specified index was not found.");
            delete y.ix[String(nombre)];
        };
        IDBObjectStore.prototype.index = function (nombre) {
            if (this.transaction._hecha) throw err('InvalidStateError', "Failed to execute 'index' on 'IDBObjectStore': The transaction has finished.");
            if (!st(this).ix[String(nombre)]) throw err('NotFoundError', "Failed to execute 'index' on 'IDBObjectStore': The specified index was not found.");
            return indice(this, String(nombre));
        };
        IDBObjectStore.prototype.openCursor = function (q, d) { return cursor(this, null, q, d, true); };
        IDBObjectStore.prototype.openKeyCursor = function (q, d) { return cursor(this, null, q, d, false); };
        // --- IDBIndex ---
        var IDBIndex = clase('IDBIndex', Object);
        function indice(s, n) { var i = nuevo(IDBIndex); i.objectStore = s; i._n = n; return i; }
        function ixDe(i) { var x = st(i.objectStore).ix[i._n]; if (!x) throw err('InvalidStateError', 'The index has been deleted.'); return x; }
        Object.defineProperty(IDBIndex.prototype, 'name', {get: function () { return this._n; }});
        Object.defineProperty(IDBIndex.prototype, 'keyPath', {get: function () { var k = ixDe(this).kp; return Array.isArray(k) ? k.slice() : k; }});
        Object.defineProperty(IDBIndex.prototype, 'unique', {get: function () { return ixDe(this).u; }});
        Object.defineProperty(IDBIndex.prototype, 'multiEntry', {get: function () { return ixDe(this).me; }});
        function registro(s, pk) { var y = st(s), j = sitio(y.r, pk); return y.r[j]; }
        function pk(a, b) { return cmp(a.k, b); }
        IDBIndex.prototype.get = function (q) {
            var i = this, s = i.objectStore, rg = aRango(q);
            return pedir(s.transaction, i, function () { var e = enRango(ixDe(i).e, rg, 1, pk)[0]; return e ? revivir(JSON.parse(registro(s, e.p).v)) : undefined; });
        };
        IDBIndex.prototype.getKey = function (q) {
            var i = this, s = i.objectStore, rg = aRango(q);
            return pedir(s.transaction, i, function () { var e = enRango(ixDe(i).e, rg, 1, pk)[0]; return e ? clave(e.p) : undefined; });
        };
        IDBIndex.prototype.getAll = function (q, n) {
            var i = this, s = i.objectStore, rg = aRango(q, true); n = cuantos(n);
            return pedir(s.transaction, i, function () { return enRango(ixDe(i).e, rg, n, pk).map(function (e) { return revivir(JSON.parse(registro(s, e.p).v)); }); });
        };
        IDBIndex.prototype.getAllKeys = function (q, n) {
            var i = this, s = i.objectStore, rg = aRango(q, true); n = cuantos(n);
            return pedir(s.transaction, i, function () { return enRango(ixDe(i).e, rg, n, pk).map(function (e) { return clave(e.p); }); });
        };
        IDBIndex.prototype.count = function (q) {
            var i = this, s = i.objectStore, rg = aRango(q, true);
            return pedir(s.transaction, i, function () { return enRango(ixDe(i).e, rg, undefined, pk).length; });
        };
        IDBIndex.prototype.openCursor = function (q, d) { return cursor(this.objectStore, this, q, d, true); };
        IDBIndex.prototype.openKeyCursor = function (q, d) { return cursor(this.objectStore, this, q, d, false); };
        // --- IDBCursor ---
        var IDBCursor = clase('IDBCursor', Object);
        var IDBCursorWithValue = clase('IDBCursorWithValue', IDBCursor);
        function cursor(s, ix, q, d, conValor) {
            var rg = aRango(q, true);
            d = d === undefined ? 'next' : String(d);
            if (['next', 'nextunique', 'prev', 'prevunique'].indexOf(d) < 0) throw new TypeError("The provided value '" + d + "' is not a valid enum value of type IDBCursorDirection.");
            var c = nuevo(conValor ? IDBCursorWithValue : IDBCursor);
            c.source = ix || s; c.direction = d; c.key = undefined; c.primaryKey = undefined;
            if (conValor) c.value = undefined;
            c._s = s; c._ix = ix; c._rg = rg; c._pos = null; c._req = null; c._listo = false;
            var req = pedir(s.transaction, ix || s, function () { return mover(c, undefined, undefined, 1); });
            c._req = req;
            return req;
        }
        // (la siguiente entrada en su sentido, tras la de ahora; con hasta (clave) o pk, la primera desde ahí)
        function mover(c, hasta, pkHasta, cuenta) {
            var l = c._ix ? ixDe(c._ix).e : st(c._s).r.map(function (x) { return {k: x.k, p: x.k}; });
            var todos = enRango(l, c._rg, undefined, c._ix ? pk : undefined);
            var atras = c.direction.indexOf('prev') == 0, unico = c.direction.indexOf('unique') > 0;
            if (atras) todos = todos.slice().reverse();
            var i = 0;
            if (c._pos) {
                var pos = c._pos;
                i = todos.findIndex(function (e) {
                    var k = cmp(e.k, pos.k), p = cmp(e.p, pos.p);
                    return atras ? (k < 0 || (k == 0 && p < 0)) : (k > 0 || (k == 0 && p > 0));
                });
                if (i < 0) i = todos.length;
            }
            for (; i < todos.length; i++) {
                var e = todos[i];
                if (unico && c._pos && cmp(e.k, c._pos.k) == 0) continue;
                if (hasta !== undefined) { var h = cmp(e.k, hasta); if (atras ? h > 0 : h < 0) continue; if (h == 0 && pkHasta !== undefined) { var hp = cmp(e.p, pkHasta); if (atras ? hp > 0 : hp < 0) continue; } }
                if (unico && atras) { while (i + 1 < todos.length && cmp(todos[i + 1].k, e.k) == 0) e = todos[++i]; }
                if (--cuenta > 0) { c._pos = e; continue; }
                c._pos = e;
                c.key = clave(e.k); c.primaryKey = clave(e.p);
                if ('value' in c) c.value = revivir(JSON.parse(registro(c._s, e.p).v));
                c._listo = true;
                return c;
            }
            c._pos = null; c.key = undefined; c.primaryKey = undefined;
            if ('value' in c) c.value = undefined;
            c._listo = false;
            return null;
        }
        function reabrir(c, f) {
            var tx = c._s.transaction;
            if (tx._hecha || !tx._activa) throw err('TransactionInactiveError', "Failed to execute '" + f + "' on 'IDBCursor': The transaction is not active.");
            if (!c._listo) throw err('InvalidStateError', "Failed to execute '" + f + "' on 'IDBCursor': The cursor is being iterated or has iterated past its end.");
        }
        function otraVez(c, fn) {
            c._listo = false;
            var req = c._req;
            req.readyState = 'pending';
            c._s.transaction._cola.push({req: req, f: fn});
            return undefined;
        }
        IDBCursor.prototype.continue = function (k) {
            reabrir(this, 'continue');
            var c = this;
            if (k !== undefined) {
                k = claveO(k);
                var h = cmp(k, c._pos.k);
                if (c.direction.indexOf('prev') == 0 ? h >= 0 : h <= 0) throw err('DataError', "Failed to execute 'continue' on 'IDBCursor': The parameter is less than or equal to this cursor's position.");
            }
            otraVez(c, function () { return mover(c, k, undefined, 1); });
        };
        IDBCursor.prototype.continuePrimaryKey = function (k, p) {
            reabrir(this, 'continuePrimaryKey');
            var c = this;
            if (!c._ix) throw err('InvalidAccessError', "Failed to execute 'continuePrimaryKey' on 'IDBCursor': The cursor's source is not an index.");
            k = claveO(k); p = claveO(p);
            otraVez(c, function () { return mover(c, k, p, 1); });
        };
        IDBCursor.prototype.advance = function (n) {
            n = Number(n);
            if (!(n >= 1) || n > 4294967295) throw new TypeError("Failed to execute 'advance' on 'IDBCursor': A count argument with value 0 (zero) was supplied, must be greater than 0.");
            reabrir(this, 'advance');
            var c = this;
            otraVez(c, function () { return mover(c, undefined, undefined, Math.floor(n)); });
        };
        IDBCursor.prototype.update = function (v) {
            reabrir(this, 'update');
            var c = this, s = c._s;
            if (s.transaction.mode == 'readonly') throw err('ReadOnlyError', "Failed to execute 'update' on 'IDBCursor': The record may not be updated inside a read-only transaction.");
            if (!('value' in c)) throw err('InvalidStateError', "Failed to execute 'update' on 'IDBCursor': The cursor is a key cursor.");
            var y = st(s);
            if (y.kp !== null) {
                var nk = deRuta(revivir(clonar(v)), y.kp);
                if (nk === undefined || nk === null || cmp(nk, c._pos.p) != 0) throw err('DataError', "Failed to execute 'update' on 'IDBCursor': The effective object store of this cursor uses in-line keys and evaluating the key path of the value parameter results in a different value than the cursor's effective key.");
                return pedir(s.transaction, c, escribir(s, v, undefined, false), true);
            }
            return pedir(s.transaction, c, escribir(s, v, clave(c._pos.p), false), true);
        };
        IDBCursor.prototype.delete = function () {
            reabrir(this, 'delete');
            var c = this, s = c._s;
            if (s.transaction.mode == 'readonly') throw err('ReadOnlyError', "Failed to execute 'delete' on 'IDBCursor': The record may not be deleted inside a read-only transaction.");
            if (!('value' in c)) throw err('InvalidStateError', "Failed to execute 'delete' on 'IDBCursor': The cursor is a key cursor.");
            return IDBObjectStore.prototype.delete.call(s, clave(c._pos.p));
        };
        Object.defineProperty(IDBCursor.prototype, 'request', {get: function () { return this._req; }});
        g.indexedDB = fabrica;
    })();

    // Los <script> que mete el JavaScript después de cargar (tarea 37h: Next.js y Turbopack cargan así los trozos de
    // un componente al llegar a él): en línea, se ejecutan al entrar; con src, se bajan (XMLHttpRequest), se ejecutan
    // y lanzan load (o error). Mientras, document.currentScript es él (Turbopack apunta con él cada trozo).
    var scriptActual = null;
    (function () {
        var o = document, d = null;
        while (o && !d) { d = Object.getOwnPropertyDescriptor(o, 'currentScript'); o = Object.getPrototypeOf(o); }
        var nativo = d && d.get;
        Object.defineProperty(document, 'currentScript', {configurable: true, get: function () {
            return scriptActual || (nativo ? nativo.call(document) : null);
        }});
    })();
    // document.title = ... (Next.js lo pone al cambiar de página): el <title> de <head>, creado si no hay
    (function () {
        var d = Object.getOwnPropertyDescriptor(document, 'title');
        var leer = d && d.get;
        // (en otro documento, el de un marco o de createDocument, su <title>; Acid3 98)
        Object.defineProperty(document, 'title', {configurable: true,
            get: function () {
                if (this !== document && this && this.nodeType == 9) {
                    var e = this.querySelector('title');
                    return e ? e.textContent.replace(/[ \t\n\f\r]+/g, ' ').trim() : '';
                }
                return leer ? leer.call(document) : '';
            },
            set: function (v) {
                var d = this && this.nodeType == 9 ? this : document, t = d.querySelector('title');
                if (!t) { t = d.createElement('title'); (d.head || d.documentElement).appendChild(t); }
                t.textContent = String(v);
            }});
    })();
    function esScriptJS(s) {
        var t = (s.getAttribute('type') || '').toLowerCase().trim();
        return t == '' || t == 'text/javascript' || t == 'application/javascript' || t == 'text/ecmascript' ||
            t == 'application/ecmascript' || t == 'module';
    }
    var modulosEnLinea = 0;
    function correr(s, codigo) {
        var antes = scriptActual, nombre = s.getAttribute('src') || '(en linea)';
        var modulo = (s.getAttribute('type') || '').toLowerCase().trim() == 'module';
        scriptActual = s;
        // (en la traza, al empezar y al acabar: tarea 64g)
        g.__dashweb_traza('script anadido ' + nombre + ': ' + codigo.length + ' bytes, empieza');
        try {
            // (un módulo, con sus import: se llama por su dirección, o la de la página con un número si va en línea)
            if (modulo) g.__dashweb_modulo(codigo, s.getAttribute('src') ? s.src : String(location.href).split('#')[0] + '#modulo-a' + (++modulosEnLinea));
            else (0, eval)(codigo);
        } catch (e) { console.log('JS (script a\u00f1adido): ' + (e && e.stack ? e + ' | ' + e.stack : e)); }
        g.__dashweb_traza('script anadido ' + nombre + ': acaba');
        scriptActual = antes;
    }
    // Uno con src que no es módulo lo compila el C desde los bytes que llegaron (_jsdom_responder), sin hacerlo texto
    // de JavaScript ni ArrayBuffer ni pasarlo otra vez a UTF-8 para eval, y sin guardar su código si es grande: con el
    // de YouTube, de 9,7 MB, eran tres bloques seguidos de 10 a 20 MB más, y en un Amiga con 146 MB libres pero
    // troceados, "out of memory" (lo vio el usuario en su Coffin, 0.13.6). Antes de compilarlo el C pregunta aquí si
    // la respuesta es de un script así (con sus cabeceras), y después da su excepción (o undefined).
    g.__dashweb_script_antes = function (id, largo, cab) {
        var x = peticiones[id], s = x && x._comoScript;
        // (uno con otro juego de letras en su Content-Type, por el camino de siempre: xhrTexto lo decodifica)
        var cs = /^content-type:[^\r\n]*;\s*charset\s*=\s*"?([^";\s\r\n]+)/im.exec(String(cab));
        if (!s || cs && !/^utf-?8$/i.test(cs[1])) return false;
        x._corrido = true; x._antes = scriptActual;
        scriptActual = s;
        g.__dashweb_traza('script anadido ' + s.getAttribute('src') + ': ' + largo + ' bytes, empieza');
        return true;
    };
    g.__dashweb_script_despues = function (id, e, hubo) {
        var x = peticiones[id], s = x && x._comoScript;
        if (!s) return;
        if (hubo) console.log('JS (script a\u00f1adido): ' + (e && e.stack ? e + ' | ' + e.stack : e));
        g.__dashweb_traza('script anadido ' + s.getAttribute('src') + ': acaba');
        scriptActual = x._antes; x._antes = null;
    };
    // (uno sin src ni texto no cuenta todavía: se ejecuta cuando le ponen src o texto, como en HTML. El reproductor
    // de YouTube mete su <script> y luego le pone src: se quedaba marcado como hecho y base.js no corría; tarea 64d)
    function ejecutarScript(s) {
        if (s.__dashweb_hecho || !enPagina(s) || !esScriptJS(s)) return;
        var src = s.getAttribute('src');
        if (!src && !s.textContent) return;
        Object.defineProperty(s, '__dashweb_hecho', {value: true});
        if (!src) { correr(s, s.textContent); return; }
        var x = new g.XMLHttpRequest();
        x.open('GET', s.src);
        if ((s.getAttribute('type') || '').toLowerCase().trim() != 'module') x._comoScript = s;
        x.onload = function () {
            if (x.status >= 200 && x.status < 300) {
                if (!x._corrido) correr(s, x.responseText);
                despachar(s, new Ev('load'));
            } else despachar(s, new Ev('error'));
        };
        x.onerror = function () { despachar(s, new Ev('error')); };
        x.send();
    }
    // Un <link rel=stylesheet> que mete el JavaScript avisa con load, como en un navegador: la hoja la trae el estilo
    // al pintar (de la caché si ya vino). El reproductor de YouTube espera ese load de link#player-css para pasar
    // #movie_player del esqueleto a ytd-player; sin él se quedaba en 608x304
    function hojaAvisar(n) {
        if (!n || n.nodeType != 1 || n.__dashweb_hecho || n.localName != 'link' && n.localName != 'style' || !enPagina(n)) return;
        if (n.localName == 'style') {
            // (un <style>, también: con sus @import ya traídos)
            if (n.getAttribute('data-dashweb') || n.type && !/^text\/css$/i.test(n.type)) return;
            g.setTimeout(function () { despachar(n, new Ev('load')); }, 0);
            return;
        }
        if (!/(^|\s)stylesheet(\s|$)/i.test(n.getAttribute('rel') || '') || !n.getAttribute('href')) return;
        Object.defineProperty(n, '__dashweb_hecho', {value: true});
        g.setTimeout(function () { despachar(n, new Ev('load')); }, 0);
    }
    function scriptsDe(n) {
        if (!n || n.nodeType != 1) return [];
        if (n.tagName == 'SCRIPT') return [n];
        if (!n.firstElementChild) return [];
        return Array.prototype.slice.call(n.getElementsByTagName('script'));
    }
    // (setAttribute y toggleAttribute comprueban el nombre como DOM: vacío, blancos, NUL, /, = o >, InvalidCharacterError;
    // WPT dom/nodes name-validation)
    (function () {
        var poner = N.setAttribute, alternar = N.toggleAttribute;
        function nombre(k) {
            k = String(k);
            if (!g.__dashweb_atributo_valido(k)) g.__dashweb_lanzar('InvalidCharacterError', "The qualified name provided ('" + k + "') contains an invalid character.");
        }
        if (typeof poner == 'function') N.setAttribute = function (k, v) { nombre(k); return poner.apply(this, arguments); };
        if (typeof alternar == 'function') N.toggleAttribute = function (k) { nombre(k); return alternar.apply(this, arguments); };
    })();
    // (src puesto a un <script> ya en la página que aún no corrió: ahora)
    (function () {
        var poner = N.setAttribute;
        if (typeof poner == 'function') N.setAttribute = function (k, v) {
            var r = poner.call(this, k, v);
            if (this.localName == 'script' && String(k).toLowerCase() == 'src' && !this.__dashweb_hecho && enPagina(this)) ejecutarScript(this);
            return r;
        };
    })();
    // (la de fuera: los atributos que ninguna de las anteriores mira van directos a C, sin sus seis envolturas)
    (function () {
        var poner = N.setAttribute, LLANOS = Object.create(null), DATOS = /^(data|aria)-[a-z][a-z0-9-]*$/;
        ['class', 'id', 'title', 'style', 'alt', 'role', 'lang', 'dir', 'tabindex'].forEach(function (k) { LLANOS[k] = true; });
        if (typeof poner == 'function') N.setAttribute = function (k, v) {
            if (arguments.length == 2 && !mo_vivos && !ce.n && !haySombras && (LLANOS[k] === true || typeof k == 'string' && DATOS.test(k)))
                return ATR_PONER.call(this, k, v);
            return poner.apply(this, arguments);
        };
    })();
    ['appendChild', 'insertBefore', 'replaceChild'].forEach(function (k) {
        var orig = N[k];
        if (typeof orig != 'function') return;
        N[k] = function (nuevo, b) {
            // (un texto no lleva scripts; tarea 76a)
            var t = nuevo && nuevo.nodeType;
            if (t != 1 && t != 11) return orig.call(this, nuevo, b);
            // (de un fragmento salen sus hijos: se miran antes)
            var lista = t == 11 ? Array.prototype.slice.call(nuevo.childNodes) : [nuevo];
            var r = orig.call(this, nuevo, b);
            lista.forEach(function (n) { scriptsDe(n).forEach(ejecutarScript); hojaAvisar(n); });
            return r;
        };
    });
    // (y con append, before, replaceChildren...: no pasan por los de arriba)
    ['append', 'prepend', 'before', 'after', 'replaceWith', 'replaceChildren', 'insertAdjacentElement'].forEach(function (k) {
        var orig = N[k];
        if (typeof orig != 'function') return;
        N[k] = function () {
            var lista = null;
            for (var i = 0; i < arguments.length; i++) {
                var n = arguments[i], t = n && typeof n == 'object' && n.nodeType;
                if (t == 11) (lista = lista || []).push.apply(lista, Array.prototype.slice.call(n.childNodes));
                else if (t == 1) (lista = lista || []).push(n);
            }
            var r = orig.apply(this, arguments);
            if (lista) lista.forEach(function (n) { scriptsDe(n).forEach(ejecutarScript); hojaAvisar(n); });
            return r;
        };
    });

    // === <dialog> y popover (HTML 4.11.4 y 6.12): la capa alta la llevan lib/jsdom.dash (__dashweb_alta: 1 modal, 2
    // popover) y lib/maqueta.dash; aquí, sus métodos, sus avisos, el foco, Esc, el clic fuera y los botones que los abren ===
    // (los <dialog> modales y los popover abiertos, el último encima)
    var modales = [], abiertos = [];
    function enAlta(l, k) {
        // (un modal al que la página le quita el atributo open, sin close(), también sale)
        for (var i = l.length - 1; i >= 0; i--) {
            if (k == 1 && __dashweb_alta(l[i]) == 1 && !l[i].hasAttribute('open')) __dashweb_alta(l[i], 0);
            if (__dashweb_alta(l[i]) != k) l.splice(i, 1);
        }
        return l;
    }
    // ¿No puede tener el foco? (dentro de un inert, o fuera del <dialog> modal de encima)
    function contieneTodo(a, n) {
        for (; n; n = n.parentNode || n.host) if (n === a) return true;
        return false;
    }
    function inerte(el) {
        for (var e = el; e; e = e.parentNode || e.host) if (e.nodeType == 1 && e.hasAttribute('inert')) return true;
        if (!modales.length || el.ownerDocument !== document) return false;
        var l = enAlta(modales, 1), m = l[l.length - 1];
        return !!m && !contieneTodo(m, el) && !enAlta(abiertos, 2).some(function (p) { return contieneTodo(p, el); });
    }
    // El primero hacia fuera que no es inerte; si no hay, <html>
    function sinInertes(n) {
        if (n.nodeType != 1) return n;
        for (var e = n; e && e.nodeType != 9; e = e.parentNode || e.host) if (e.nodeType == 1 && !inerte(e)) return e;
        return n.ownerDocument.documentElement || n;
    }
    // El aviso toggle, en una tarea; varios seguidos son uno solo, con el estado del que venía
    function avisoToggle(el, viejo, nuevo, desde) {
        var q = el.__toggle;
        if (q) { q.nuevo = nuevo; q.desde = desde; return; }
        Object.defineProperty(el, '__toggle', {value: q = {viejo: viejo, nuevo: nuevo, desde: desde}, writable: true, configurable: true});
        setTimeout(function () {
            el.__toggle = null;
            despachar(el, confiar(new g.ToggleEvent('toggle', {oldState: q.viejo, newState: q.nuevo, source: q.desde || null})));
        }, 0);
    }
    function avisoAntes(el, nuevo, desde) {
        return despachar(el, confiar(new g.ToggleEvent('beforetoggle', {cancelable: nuevo == 'open', oldState: nuevo == 'open' ? 'closed' : 'open', newState: nuevo, source: desde || null})));
    }
    // A quién va el foco al abrirse: al que lleva autofocus (él también), al primero que pueda, o a él mismo
    function primeroConFoco(el) {
        var l = el.querySelectorAll('*'), i;
        for (i = 0; i < l.length; i++) if (l[i].hasAttribute('autofocus') && enfocable(l[i])) return l[i];
        for (i = 0; i < l.length; i++) if (enfocable(l[i]) && !/^\s*-/.test(l[i].getAttribute('tabindex') || '') && !l[i].closest('dialog:not([open])') && __dashweb_calculado(l[i], 'display') != 'none') return l[i];
        return null;
    }
    function llevarFoco(a) {
        var de = document.activeElement;
        if (de === a) return;
        moverFoco(de && de !== document.body && enPagina(de) ? de : null, a);
    }
    function guardarFoco(el) {
        Object.defineProperty(el, '__antes', {value: document.activeElement, writable: true, configurable: true});
    }
    function devolverFoco(el) {
        var a = el.__antes, de = document.activeElement;
        el.__antes = null;
        if (a && a !== document.body && (!de || de === document.body || contieneTodo(el, de))) a.focus();
        else if (de && contieneTodo(el, de)) llevarFoco(null);
    }
    function malEstado(f, por) { g.__dashweb_lanzar('InvalidStateError', "Failed to execute '" + f + "': " + por); }
    var D = proto('dialog');
    function metodoDe(P, k, f) { Object.defineProperty(P, k, {value: f, writable: true, configurable: true, enumerable: true}); }
    function abrirDialogo(el, modal, desde) {
        var es = modal ? 'showModal' : 'show';
        if (el.hasAttribute('open')) {
            if ((__dashweb_alta(el) == 1) == modal) return;
            malEstado(es, "The dialog is already open as " + (modal ? 'non-' : '') + "modal.");
        }
        if (modal && !enPagina(el)) malEstado(es, 'The element is not in a Document.');
        if (__dashweb_alta(el) == 2) malEstado(es, 'The dialog is already open as a Popover.');
        if (!avisoAntes(el, 'open', desde)) return;
        if (el.hasAttribute('open') || (modal && (!enPagina(el) || __dashweb_alta(el) == 2))) return;
        avisoToggle(el, 'closed', 'open', desde);
        el.setAttribute('open', '');
        if (modal) { __dashweb_alta(el, 1); enAlta(modales, 1).push(el); }
        guardarFoco(el);
        cerrarPopovers(ancestroPopover(el));
        if (!enPagina(el) || !el.hasAttribute('open') || el.closest('[inert]')) return;
        llevarFoco(el.hasAttribute('autofocus') ? el : primeroConFoco(el) || el);
    }
    function cerrarDialogo(el, valor, desde) {
        if (!el.hasAttribute('open')) return;
        avisoAntes(el, 'closed', desde);
        if (!el.hasAttribute('open')) return;
        avisoToggle(el, 'open', 'closed', desde);
        el.removeAttribute('open');
        var modal = __dashweb_alta(el) == 1;
        if (modal) __dashweb_alta(el, 0);
        enAlta(modales, 1);
        if (valor !== undefined) el.__vuelve = String(valor);
        devolverFoco(el);
        setTimeout(function () { despachar(el, confiar(new Ev('close'))); }, 0);
    }
    function pedirCierre(el, valor, desde) {
        if (!el.hasAttribute('open') || el.__cerrando) return;
        el.__cerrando = true;
        try { if (!despachar(el, confiar(new Ev('cancel', {cancelable: true})))) return; } finally { el.__cerrando = false; }
        cerrarDialogo(el, valor, desde);
    }
    metodoDe(D, 'show', function show() { abrirDialogo(this, false); });
    metodoDe(D, 'showModal', function showModal() { abrirDialogo(this, true); });
    metodoDe(D, 'close', function close(v) { cerrarDialogo(this, v); });
    metodoDe(D, 'requestClose', function requestClose(v) { pedirCierre(this, v); });
    defEn('dialog', 'returnValue', function () { return this.__vuelve || ''; }, function (v) { this.__vuelve = String(v); });
    // closedby: any (Esc y el clic fuera), closerequest (Esc) o none; sin él, un modal es closerequest y el otro, none
    defEn('dialog', 'closedBy', function () {
        var v = (this.getAttribute('closedby') || '').toLowerCase();
        return /^(any|closerequest|none)$/.test(v) ? v : __dashweb_alta(this) == 1 ? 'closerequest' : 'none';
    }, function (v) { this.setAttribute('closedby', String(v)); });

    var H = N;
    function tipoPopover(el) {
        if (el.nodeType != 1 || !el.hasAttribute('popover')) return null;
        var v = el.getAttribute('popover').toLowerCase();
        return v === '' ? 'auto' : v == 'auto' || v == 'hint' ? v : 'manual';
    }
    def('popover', function () { return tipoPopover(this); }, function (v) {
        if (v === null || v === undefined) this.removeAttribute('popover'); else this.setAttribute('popover', String(v));
    });
    def('inert', function () { return this.hasAttribute('inert'); }, function (v) { if (v) this.setAttribute('inert', ''); else this.removeAttribute('inert'); });
    function valePopover(el, abierto, f) {
        if (!tipoPopover(el)) g.__dashweb_lanzar('NotSupportedError', "Failed to execute '" + f + "' on 'HTMLElement': Not supported on elements that do not have a valid value for the 'popover' attribute.");
        if ((__dashweb_alta(el) == 2) != abierto) return false;
        if (!enPagina(el)) malEstado(f, 'Invalid on disconnected popover elements.');
        if (!abierto && (__dashweb_alta(el) == 1 || (el.localName == 'dialog' && el.hasAttribute('open')))) malEstado(f, 'The dialog is already open.');
        return true;
    }
    // El popover abierto del que cuelga: el que lo contiene, o el que contiene el botón que lo abre
    function ancestroPopover(el, desde) {
        var l = enAlta(abiertos, 2);
        for (var i = l.length - 1; i >= 0; i--) {
            if (l[i] === el || tipoPopover(l[i]) == 'manual') continue;
            if (contieneTodo(l[i], el) || (desde && contieneTodo(l[i], desde))) return l[i];
            if (el.__desde && contieneTodo(l[i], el.__desde)) return l[i];
        }
        return null;
    }
    // Cierra los auto (y hint) que haya por encima de hasta (null: todos)
    function cerrarPopovers(hasta, sinFoco, soloHint) {
        for (var vueltas = 0; vueltas < 100; vueltas++) {
            var l = enAlta(abiertos, 2).filter(function (p) { return soloHint ? tipoPopover(p) == 'hint' : tipoPopover(p) != 'manual'; }), u = l[l.length - 1];
            if (!u || u === hasta) return;
            if (hasta && l.indexOf(hasta) < 0) { if (soloHint && __dashweb_alta(hasta) == 2) { if (!contieneTodo(hasta, u)) { cerrarPopover(u, !sinFoco, true); continue; } return; } hasta = null; }
            cerrarPopover(u, !sinFoco, true);
        }
    }
    function abrirPopover(el, desde) {
        if (!valePopover(el, false, 'showPopover')) return;
        if (!avisoAntes(el, 'open', desde) || !valePopover(el, false, 'showPopover')) return;
        var tipo = tipoPopover(el), primero = false;
        if (tipo != 'manual') {
            cerrarPopovers(ancestroPopover(el, desde), true, tipo == 'hint');
            if (!tipoPopover(el) || !valePopover(el, false, 'showPopover')) return;
            primero = !enAlta(abiertos, 2).some(function (p) { return tipoPopover(p) != 'manual'; });
        }
        var de = document.activeElement;
        Object.defineProperty(el, '__desde', {value: desde || null, writable: true, configurable: true});
        __dashweb_alta(el, 2);
        Object.defineProperty(el, '__tipopop', {value: tipo, writable: true, configurable: true});
        enAlta(abiertos, 2).push(el);
        // (el foco solo se mueve si algo de dentro lleva autofocus)
        var a = el.hasAttribute('autofocus') ? el : null;
        if (!a) a = Array.prototype.filter.call(el.querySelectorAll('[autofocus]'), enfocable)[0] || (el.localName == 'dialog' ? primeroConFoco(el) || el : null);
        if (a) llevarFoco(a);
        if (primero) Object.defineProperty(el, '__antes', {value: de, writable: true, configurable: true});
        avisoToggle(el, 'closed', 'open', desde);
    }
    function cerrarPopover(el, conFoco, avisos, desde) {
        if (__dashweb_alta(el) != 2) return;
        if (tipoPopover(el) != 'manual') {
            // (antes, los que cuelgan de él)
            var l = enAlta(abiertos, 2);
            for (var i = l.length - 1; i >= 0 && l[i] !== el; i--) {
                var a = l[i];
                if (tipoPopover(a) == 'manual') continue;
                while (a && a !== el) a = ancestroPopover(a);
                if (a === el) cerrarPopover(l[i], conFoco, avisos);
            }
        }
        if (avisos) { avisoAntes(el, 'closed', desde); if (__dashweb_alta(el) != 2) return; }
        __dashweb_alta(el, 0);
        enAlta(abiertos, 2);
        el.__desde = null;
        if (avisos) avisoToggle(el, 'open', 'closed', desde);
        var antes = el.__antes, de = document.activeElement;
        el.__antes = null;
        if (de && contieneTodo(el, de)) { if (conFoco && antes && antes !== document.body) antes.focus(); else llevarFoco(null); }
    }
    // (al cambiarle el atributo popover por otro tipo, o quitárselo, se cierra)
    function cambiaPopover(el) {
        if (__dashweb_alta(el) == 2 && tipoPopover(el) !== el.__tipopop) cerrarPopover(el, true, true);
    }
    metodoDe(H, 'showPopover', function showPopover(o) { abrirPopover(this, o && o.source); });
    metodoDe(H, 'hidePopover', function hidePopover() { if (valePopover(this, true, 'hidePopover')) cerrarPopover(this, true, true); });
    metodoDe(H, 'togglePopover', function togglePopover(o) {
        var f = o && typeof o == 'object' ? o.force : o, ab = __dashweb_alta(this) == 2;
        if (ab && (f === undefined || !f)) this.hidePopover();
        else if (!ab && (f === undefined || f)) abrirPopover(this, o && o.source);
        else valePopover(this, ab, 'togglePopover');
        return __dashweb_alta(this) == 2;
    });
    // Los botones que abren o cierran: popovertarget y popovertargetaction, commandfor y command
    function apuntaA(el, atr, prop) {
        if (el[prop] && el.getAttribute(atr) === '') return enPagina(el[prop]) ? el[prop] : null;
        var id = el.getAttribute(atr), r = el.getRootNode();
        return id && r.getElementById ? r.getElementById(id) : null;
    }
    function defApunta(etiquetas, nombre, atr, prop) {
        defEn(etiquetas, nombre, function () { return apuntaA(this, atr, prop); }, function (v) {
            if (v !== null && v !== undefined && !(v instanceof g.Element)) throw new TypeError("Failed to set the '" + nombre + "' property: The provided value is not of type 'Element'.");
            if (!v) { this[prop] = null; this.removeAttribute(atr); return; }
            this.setAttribute(atr, '');
            Object.defineProperty(this, prop, {value: v, writable: true, configurable: true});
        });
    }
    defApunta('button input', 'popoverTargetElement', 'popovertarget', '__popoverde');
    defApunta('button', 'commandForElement', 'commandfor', '__mandoa');
    defEn('button input', 'popoverTargetAction', function () {
        var v = (this.getAttribute('popovertargetaction') || '').toLowerCase();
        return v == 'show' || v == 'hide' ? v : 'toggle';
    }, function (v) { this.setAttribute('popovertargetaction', String(v)); });
    var MANDOS = /^(toggle-popover|show-popover|hide-popover|close|request-close|show-modal)$/;
    defEn('button', 'command', function () {
        var v = this.getAttribute('command') || '';
        return MANDOS.test(v.toLowerCase()) ? v.toLowerCase() : v.slice(0, 2) == '--' ? v : '';
    }, function (v) { this.setAttribute('command', String(v)); });
    // Lo que hace un botón de estos al pulsarlo; true si era uno
    function mandoBoton(b, objetivo) {
        var t = tipoDe(b), a = (b.getAttribute('type') || '').toLowerCase();
        if (b.localName != 'button' && !/^(button|submit|reset|image)$/.test(t) || apagado(b)) return false;
        // (en un formulario, los de enviar y los de vaciar hacen lo suyo)
        if (b.form && enPagina(b.form) && (b.localName == 'button' ? a == 'submit' || a == 'reset' || (a != 'button' && !b.hasAttribute('command') && !b.hasAttribute('commandfor')) : t != 'button')) return false;
        var el = b.localName == 'button' && apuntaA(b, 'commandfor', '__mandoa'), k = el && b.command;
        if (el) {
            if (!k) return false;
            var pop = /-popover$/.test(k), propio = k.slice(0, 2) != '--';
            if (propio && (pop ? !tipoPopover(el) : el.localName != 'dialog')) return true;
            if (!despachar(el, confiar(new g.CommandEvent('command', {cancelable: true, source: b, command: k}))) || !propio) return true;
            var ab = __dashweb_alta(el) == 2;
            if (pop) {
                if (ab && k != 'show-popover') cerrarPopover(el, true, true, b);
                else if (!ab && k != 'hide-popover' && enPagina(el) && !(el.localName == 'dialog' && el.hasAttribute('open'))) abrirPopover(el, b);
            } else if (k == 'show-modal') { if (!el.hasAttribute('open') && enPagina(el) && !ab) abrirDialogo(el, true, b); }
            else if (el.hasAttribute('open')) (k == 'close' ? cerrarDialogo : pedirCierre)(el, b.hasAttribute('value') ? b.getAttribute('value') : undefined, b);
            return true;
        }
        el = apuntaA(b, 'popovertarget', '__popoverde');
        if (!el || !tipoPopover(el)) return false;
        // (un clic dentro del popover, si está dentro de su propio botón, no lo cierra)
        if (objetivo && contieneTodo(el, objetivo) && contieneTodo(b, el)) return true;
        var q = b.popoverTargetAction, abierto = __dashweb_alta(el) == 2;
        if (abierto && q != 'show') cerrarPopover(el, true, true, b);
        else if (!abierto && q != 'hide' && enPagina(el) && !(el.localName == 'dialog' && el.hasAttribute('open'))) abrirPopover(el, b);
        return true;
    }
    // Un clic fuera cierra los popover auto y los <dialog closedby=any>
    function cerrarFuera(n, x, y) {
        var l = enAlta(abiertos, 2), d;
        if (l.length) {
            var dentro = null, i;
            for (i = l.length - 1; i >= 0 && !dentro; i--) {
                if (contieneTodo(l[i], n)) dentro = l[i];
                // (el botón que lo abrió lo cierra él, en su clic)
                else if (l[i].__desde && contieneTodo(l[i].__desde, n)) dentro = l[i];
            }
            if (dentro && dentro === n && !enSuCaja(n, x, y)) dentro = null;
            while (dentro && tipoPopover(dentro) == 'manual') dentro = ancestroPopover(dentro);
            cerrarPopovers(dentro, true);
        }
        if (!document.querySelector('dialog[open][closedby]')) return;
        d = Array.prototype.filter.call(document.querySelectorAll('dialog[open]'), function (e) { return e.closedBy == 'any'; });
        d = d[d.length - 1];
        if (d && (!contieneTodo(d, n) || (n === d && !enSuCaja(d, x, y)))) pedirCierre(d);
    }
    function enSuCaja(el, x, y) {
        var r = el.getBoundingClientRect();
        return x >= r.left && x < r.right && y >= r.top && y < r.bottom;
    }
    // Esc cierra lo último que se abrió: true si cerró (o quiso cerrar) algo
    function cerrarConEsc() {
        var p = enAlta(abiertos, 2).filter(function (e) { return tipoPopover(e) != 'manual'; }), m = enAlta(modales, 1);
        if (p.length) { cerrarPopover(p[p.length - 1], true, true); return true; }
        var d = m[m.length - 1];
        if (!d) { d = Array.prototype.filter.call(document.querySelectorAll('dialog[open][closedby]'), function (e) { return e.closedBy != 'none'; }); d = d[d.length - 1]; }
        if (!d || d.closedBy == 'none') return !!d;
        pedirCierre(d);
        return true;
    }

    // === Tablas: caption, tHead, tFoot, tBodies, rows, cells, insertRow... (tarea 41c, Acid3 49 a 51) ===
    (function () {
        function metodo(etiquetas, nombre, f) {
            etiquetas.split(' ').forEach(function (t) {
                Object.defineProperty(proto(t), nombre, {value: f, writable: true, configurable: true});
            });
        }
        function hijos(el, nombres) {
            var r = [];
            for (var c = el.firstChild; c; c = c.nextSibling) if (c.nodeType == 1 && nombres.indexOf(c.localName) >= 0) r.push(c);
            return r;
        }
        function coleccion(a) {
            Object.defineProperty(a, 'item', {value: function (i) { return a[i] || null; }});
            Object.defineProperty(a, 'namedItem', {value: function (k) { return a.filter(function (e) { return e.id == k || e.getAttribute('name') == k; })[0] || null; }});
            return a;
        }
        function quitar(el) { if (el && el.parentNode) el.parentNode.removeChild(el); }
        function fuera(i, n) { if (i < -1 || i > n) g.__dashweb_lanzar('IndexSizeError', 'The index provided (' + i + ') is outside the range [-1, ' + n + '].'); }
        function filas(t) {
            var r = [];
            hijos(t, ['thead']).forEach(function (s) { r = r.concat(hijos(s, ['tr'])); });
            for (var c = t.firstChild; c; c = c.nextSibling) {
                if (c.nodeType != 1) continue;
                if (c.localName == 'tr') r.push(c);
                else if (c.localName == 'tbody') r = r.concat(hijos(c, ['tr']));
            }
            hijos(t, ['tfoot']).forEach(function (s) { r = r.concat(hijos(s, ['tr'])); });
            return r;
        }
        function parte(nombre, antesDe) {
            return {
                get: function () { return hijos(this, [nombre])[0] || null; },
                set: function (v) {
                    quitar(hijos(this, [nombre])[0]);
                    if (v) this.insertBefore(v, antesDe(this));
                }
            };
        }
        // (thead, antes del primero que no sea caption ni colgroup; caption, el primero; tfoot, al final)
        function trasCabeza(t) {
            for (var c = t.firstChild; c; c = c.nextSibling) if (c.nodeType == 1 && c.localName != 'caption' && c.localName != 'colgroup') return c;
            return null;
        }
        var partes = {caption: function (t) { return t.firstChild; }, thead: trasCabeza, tfoot: function () { return null; }};
        [['caption', 'caption', 'Caption'], ['tHead', 'thead', 'THead'], ['tFoot', 'tfoot', 'TFoot']].forEach(function (q) {
            var d = parte(q[1], partes[q[1]]);
            defEn('table', q[0], d.get, d.set);
            metodo('table', 'create' + q[2], function () {
                var e = d.get.call(this);
                if (!e) { e = this.ownerDocument.createElement(q[1]); this.insertBefore(e, partes[q[1]](this)); }
                return e;
            });
            metodo('table', 'delete' + q[2], function () { quitar(d.get.call(this)); });
        });
        defEn('table', 'tBodies', function () { return coleccion(hijos(this, ['tbody'])); });
        defEn('table', 'rows', function () { return coleccion(filas(this)); });
        metodo('table', 'createTBody', function () {
            var b = this.ownerDocument.createElement('tbody'), l = hijos(this, ['tbody']);
            this.insertBefore(b, l.length ? l[l.length - 1].nextSibling : null);
            return b;
        });
        metodo('table', 'insertRow', function (i) {
            i = i === undefined ? -1 : +i;
            var r = filas(this), tr = this.ownerDocument.createElement('tr');
            fuera(i, r.length);
            var cuerpos = hijos(this, ['tbody']);
            if (!r.length && !cuerpos.length) {
                var b = this.ownerDocument.createElement('tbody');
                this.appendChild(b);
                b.appendChild(tr);
            } else if (!r.length) cuerpos[cuerpos.length - 1].appendChild(tr);
            else if (i == -1 || i == r.length) r[r.length - 1].parentNode.appendChild(tr);
            else r[i].parentNode.insertBefore(tr, r[i]);
            return tr;
        });
        metodo('table', 'deleteRow', function (i) {
            var r = filas(this);
            i = +i;
            if (i == -1) { quitar(r[r.length - 1]); return; }
            fuera(i, r.length - 1);
            quitar(r[i]);
        });
        defEn('thead tbody tfoot', 'rows', function () { return coleccion(hijos(this, ['tr'])); });
        metodo('thead tbody tfoot', 'insertRow', function (i) {
            i = i === undefined ? -1 : +i;
            var r = hijos(this, ['tr']), tr = this.ownerDocument.createElement('tr');
            fuera(i, r.length);
            this.insertBefore(tr, i == -1 || i == r.length ? null : r[i]);
            return tr;
        });
        metodo('thead tbody tfoot', 'deleteRow', function (i) {
            var r = hijos(this, ['tr']);
            i = +i;
            if (i == -1) { quitar(r[r.length - 1]); return; }
            fuera(i, r.length - 1);
            quitar(r[i]);
        });
        defEn('tr', 'cells', function () { return coleccion(hijos(this, ['td', 'th'])); });
        defEn('tr', 'rowIndex', function () {
            var p = this.parentNode, t = p && p.localName == 'table' ? p : p && /^t(head|body|foot)$/.test(p.localName) && p.parentNode && p.parentNode.localName == 'table' ? p.parentNode : null;
            return t ? filas(t).indexOf(this) : -1;
        });
        defEn('tr', 'sectionRowIndex', function () {
            var p = this.parentNode;
            return p ? hijos(p, ['tr']).indexOf(this) : -1;
        });
        metodo('tr', 'insertCell', function (i) {
            i = i === undefined ? -1 : +i;
            var c = hijos(this, ['td', 'th']), td = this.ownerDocument.createElement('td');
            fuera(i, c.length);
            this.insertBefore(td, i == -1 || i == c.length ? null : c[i]);
            return td;
        });
        metodo('tr', 'deleteCell', function (i) {
            var c = hijos(this, ['td', 'th']);
            i = +i;
            if (i == -1) { quitar(c[c.length - 1]); return; }
            fuera(i, c.length - 1);
            quitar(c[i]);
        });
        defEn('td th', 'cellIndex', function () { return this.parentNode ? hijos(this.parentNode, ['td', 'th']).indexOf(this) : -1; });
    })();

    // === DOMException y las comprobaciones del DOM (tarea 41c, Acid3) ===
    // Los nombres de createElement y createElementNS se comprueban (InvalidCharacterError, NamespaceError), meter un
    // nodo donde no cabe da HierarchyRequestError, y los errores llevan sus constantes y su code como en un navegador.
    (function () {
        var CONSTANTES = ['INDEX_SIZE_ERR', 'DOMSTRING_SIZE_ERR', 'HIERARCHY_REQUEST_ERR', 'WRONG_DOCUMENT_ERR',
            'INVALID_CHARACTER_ERR', 'NO_DATA_ALLOWED_ERR', 'NO_MODIFICATION_ALLOWED_ERR', 'NOT_FOUND_ERR',
            'NOT_SUPPORTED_ERR', 'INUSE_ATTRIBUTE_ERR', 'INVALID_STATE_ERR', 'SYNTAX_ERR', 'INVALID_MODIFICATION_ERR',
            'NAMESPACE_ERR', 'INVALID_ACCESS_ERR', 'VALIDATION_ERR', 'TYPE_MISMATCH_ERR', 'SECURITY_ERR', 'NETWORK_ERR',
            'ABORT_ERR', 'URL_MISMATCH_ERR', 'QUOTA_EXCEEDED_ERR', 'TIMEOUT_ERR', 'INVALID_NODE_TYPE_ERR', 'DATA_CLONE_ERR'];
        var NOMBRES = ['IndexSizeError', 'DOMStringSizeError', 'HierarchyRequestError', 'WrongDocumentError',
            'InvalidCharacterError', 'NoDataAllowedError', 'NoModificationAllowedError', 'NotFoundError',
            'NotSupportedError', 'InUseAttributeError', 'InvalidStateError', 'SyntaxError', 'InvalidModificationError',
            'NamespaceError', 'InvalidAccessError', 'ValidationError', 'TypeMismatchError', 'SecurityError', 'NetworkError',
            'AbortError', 'URLMismatchError', 'QuotaExceededError', 'TimeoutError', 'InvalidNodeTypeError', 'DataCloneError'];
        function DOMException(mensaje, nombre) {
            if (!(this instanceof DOMException)) throw new TypeError("Constructor DOMException requires 'new'");
            var n = nombre === undefined ? 'Error' : String(nombre);
            Object.defineProperty(this, 'message', {value: mensaje === undefined ? '' : String(mensaje), writable: true, configurable: true});
            Object.defineProperty(this, 'name', {value: n, writable: true, configurable: true});
            Object.defineProperty(this, 'code', {value: NOMBRES.indexOf(n) + 1, writable: true, configurable: true});
            Object.defineProperty(this, 'stack', {value: new Error(this.message).stack, writable: true, configurable: true});
        }
        DOMException.prototype = Object.create(Error.prototype);
        Object.defineProperty(DOMException.prototype, 'constructor', {value: DOMException, writable: true, configurable: true});
        CONSTANTES.forEach(function (k, i) {
            Object.defineProperty(DOMException, k, {value: i + 1, enumerable: true});
            Object.defineProperty(DOMException.prototype, k, {value: i + 1, enumerable: true});
        });
        if (typeof g.DOMException != 'function') g.DOMException = DOMException;
        function lanzar(nombre, m) { throw new g.DOMException(m || nombre, nombre); }
        g.__dashweb_lanzar = lanzar;

        var XHTML = 'http://www.w3.org/1999/xhtml', SVGNS = 'http://www.w3.org/2000/svg',
            XMLNS = 'http://www.w3.org/2000/xmlns/', XMLNS_XML = 'http://www.w3.org/XML/1998/namespace';
        // (prefijo y nombre local de un nombre con espacio de nombres, o NamespaceError; los nombres, como DOM desde
        // 2025: casi todo vale salvo blancos, NUL, / y > (y = en atributos), y un elemento empieza por una letra
        // ASCII, o por :, _ o algo de fuera de ASCII seguido solo de letras, cifras, - . : _ y lo de fuera de ASCII;
        // WPT dom/nodes name-validation, createDocumentType, createElementNS...)
        function partir(ns, q, atributo) {
            var i = q.indexOf(':'), prefijo = null, local = q;
            if (i >= 0) {
                prefijo = q.slice(0, i);
                local = q.slice(i + 1);
                // (un prefijo o un local vacío, NamespaceError como antes: Acid3 23, ":div")
                if (!prefijo || !local) lanzar('NamespaceError', "The qualified name provided ('" + q + "') is malformed.");
                if (!g.__dashweb_prefijo_valido(prefijo)) lanzar('InvalidCharacterError', "The qualified name provided ('" + q + "') has an invalid prefix.");
            }
            if (!(atributo ? g.__dashweb_atributo_valido(local) : g.__dashweb_elemento_valido(local)))
                lanzar('InvalidCharacterError', "The qualified name provided ('" + q + "') contains an invalid character.");
            if (prefijo !== null && ns === null) lanzar('NamespaceError');
            if (prefijo == 'xml' && ns != XMLNS_XML) lanzar('NamespaceError');
            if ((q == 'xmlns' || prefijo == 'xmlns') != (ns == XMLNS)) lanzar('NamespaceError');
            return [prefijo, local];
        }
        var crear = document.createElement;
        document.createElement = function (n, op) {
            n = String(n);
            if (!g.__dashweb_elemento_valido(n)) lanzar('InvalidCharacterError', "The tag name provided ('" + n + "') is not a valid name.");
            var el = crear.call(this, n, op);
            // (createElement("svg") en un documento HTML es un elemento de HTML, no un <svg>: namespaceURI lo diría por
            // su nombre; WPT dom/nodes)
            if (n.length < 5 && /^(svg|math)$/i.test(n)) Object.defineProperty(el, 'namespaceURI', {value: XHTML, configurable: true});
            // (en un documento XML, el nombre tal cual y sin espacio de nombres; en uno XHTML, el de XHTML: DOM)
            var ct = this && this.nodeType == 9 ? this.contentType : null;
            if (ct && ct != 'text/html') {
                var ns = ct == 'application/xhtml+xml' ? XHTML : null;
                [['tagName', n], ['nodeName', n], ['localName', n], ['namespaceURI', ns]].forEach(function (p) {
                    Object.defineProperty(el, p[0], {value: p[1], configurable: true});
                });
            }
            return el;
        };
        document.createElementNS = function (ns, q) {
            ns = ns === null || ns === undefined || ns === '' ? null : String(ns);
            q = String(q);
            var pl = partir(ns, q);
            if (ns == XHTML || ns == SVGNS) {
                var h = crear.call(document, pl[1]);
                if (ns == SVGNS) Object.defineProperty(h, 'namespaceURI', {value: SVGNS, configurable: true});
                // (con prefijo: el suyo, y el nombre con él; WPT dom/nodes case)
                if (pl[0] !== null) {
                    var tn = ns == XHTML ? q.toUpperCase() : q;
                    [['prefix', pl[0]], ['tagName', tn], ['nodeName', tn]].forEach(function (p) {
                        Object.defineProperty(h, p[0], {value: p[1], configurable: true});
                    });
                }
                return h;
            }
            var el = crear.call(document, pl[1]);
            Object.defineProperties(el, {tagName: {value: q, configurable: true}, nodeName: {value: q, configurable: true},
                prefix: {value: pl[0], configurable: true}, localName: {value: pl[1], configurable: true},
                namespaceURI: {value: ns, configurable: true}});
            return el;
        };
        // Atributos con espacio de nombres (DOM): Dash guarda los atributos por su nombre en minúsculas (el CSS los
        // busca así); de los que llegan por setAttributeNS con espacio de nombres o prefijo, cada elemento apunta en
        // __ans (clave: ese nombre en minúsculas) el nombre tal cual, el espacio de nombres, el prefijo y el local.
        // getAttributeNS, hasAttributeNS y removeAttributeNS los buscan por espacio de nombres y local; los de
        // siempre (sin apunte) son de ningún espacio de nombres con su nombre de local (WPT dom/nodes)
        function attrNs(ns) { return ns === null || ns === undefined || ns === '' ? null : String(ns); }
        // (los que el analizador de HTML pone con espacio de nombres en SVG y MathML, "adjust foreign attributes":
        // xlink:href, xml:lang, xmlns:xlink...; Dash los guarda con su nombre tal cual)
        var XLINK = 'http://www.w3.org/1999/xlink', XMLNS_ = 'http://www.w3.org/XML/1998/namespace';
        var AJENOS = {xlink: XLINK, xml: XMLNS_, xmlns: 'http://www.w3.org/2000/xmlns/'};
        function ajeno(el, k) {
            if (el.__xml || el.namespaceURI == XHTML || !el.namespaceURI) return null;
            var dp = k.indexOf(':'), pre = dp > 0 ? k.slice(0, dp) : k == 'xmlns' ? 'xmlns' : null, ns = pre && AJENOS[pre];
            if (!ns || (pre == 'xmlns' && dp > 0 && k != 'xmlns:xlink') || (pre == 'xml' && k != 'xml:lang' && k != 'xml:space' && k != 'xml:base')) return null;
            return dp > 0 ? {q: k, ns: ns, prefix: pre, local: k.slice(dp + 1)} : {q: k, ns: ns, prefix: null, local: k};
        }
        function claveNs(el, ns, local) {
            var r = el.__ans, k;
            if (r) for (k in r) if (r[k].ns === ns && r[k].local === local) return k;
            if (ns !== null && (ns == XLINK || ns == XMLNS_ || ns == AJENOS.xmlns)) {
                for (var p in AJENOS) if (AJENOS[p] == ns) {
                    k = p == 'xmlns' && local == 'xmlns' ? 'xmlns' : p + ':' + local;
                    if ((!r || !r[k]) && el.hasAttribute(k) && ajeno(el, k)) return k;
                }
                return null;
            }
            if (ns === null && local.indexOf(':') > 0 && ajeno(el, local)) return null;
            if (ns === null && (!r || !r[local]) && local === local.toLowerCase() && el.hasAttribute(local)) return local;
            return null;
        }
        N.setAttributeNS = function (ns, q, v) {
            ns = attrNs(ns);
            q = String(q);
            var pl = partir(ns, q, true), k = claveNs(this, ns, pl[1]) || q.toLowerCase();
            if (mo_vivos || ce.n) mo_ns = {ns: ns, local: pl[1]};
            // (apuntado antes: attributeChangedCallback ya lo puede leer con getAttributeNS)
            if (ns === null && pl[0] === null && q === k) { if (this.__ans) delete this.__ans[k]; }
            else {
                if (!this.__ans) Object.defineProperty(this, '__ans', {value: Object.create(null), configurable: true});
                this.__ans[k] = {q: q, ns: ns, prefix: pl[0], local: pl[1]};
            }
            try { this.setAttribute(k, v); } finally { mo_ns = null; }
        };
        N.getAttributeNS = function (ns, local) { var k = claveNs(this, attrNs(ns), String(local)); return k === null ? null : this.getAttribute(k); };
        N.hasAttributeNS = function (ns, local) { return claveNs(this, attrNs(ns), String(local)) !== null; };
        // (el Attr del atributo con clave k, siempre el mismo mientras esté puesto)
        function atrNodo(el, k) {
            var c = el.__nodosAtr;
            if (!c) Object.defineProperty(el, '__nodosAtr', {value: c = Object.create(null), configurable: true});
            var a = c[k];
            if (a && a.__el === el) return a;
            var r = el.__ans && el.__ans[k] || k.indexOf(':') > 0 && ajeno(el, k);
            a = r ? g.__dashweb_atr_suelto(null, r.q, r.ns, r.prefix, r.local) : g.__dashweb_atr_suelto(null, k, null, null, k);
            a.__el = el; a.__k = k;
            return c[k] = a;
        }
        // (el que se quita se queda con su valor y sin elemento)
        function soltarAtr(el, k) {
            var c = el.__nodosAtr, a = c && c[k];
            if (!a) return;
            a.__v = el.getAttribute(k) || ''; a.__el = null; a.__doc = el.ownerDocument;
            delete c[k];
        }
        N.getAttributeNode = function (n) {
            var k = String(n).toLowerCase();
            return this.hasAttribute(k) ? atrNodo(this, k) : null;
        };
        N.getAttributeNodeNS = function (ns, local) {
            var k = claveNs(this, attrNs(ns), String(local));
            return k === null ? null : atrNodo(this, k);
        };
        N.removeAttributeNode = function (a) {
            if (!a || a.__el !== this) lanzar('NotFoundError', 'The node provided is owned by another element.');
            this.removeAttribute(a.__k);
            return a;
        };
        N.setAttributeNode = N.setAttributeNodeNS = function (a) {
            if (!(a instanceof g.Attr)) throw new TypeError("Failed to execute 'setAttributeNode' on 'Element': parameter 1 is not of type 'Attr'.");
            if (a.__el === this) return a;
            if (a.__el) lanzar('InUseAttributeError', 'The node provided is an attribute node that is already an attribute of another Element; attribute nodes must be explicitly cloned.');
            var ns = a.namespaceURI, k = claveNs(this, ns, a.localName), viejo = k === null ? null : atrNodo(this, k), v = a.__v;
            if (viejo) {
                soltarAtr(this, k);
                this.setAttribute(k, v);
            } else if (ns === null && a.prefix === null) this.setAttribute(k = a.localName.toLowerCase(), v);
            else { this.setAttributeNS(ns, a.name, v); k = claveNs(this, ns, a.localName); }
            if (k === null) return viejo;
            a.__el = this; a.__k = k;
            if (!this.__nodosAtr) atrNodo(this, k);
            this.__nodosAtr[k] = a;
            return viejo;
        };
        document.createAttributeNS = function (ns, q) {
            ns = attrNs(ns); q = String(q);
            var pl = partir(ns, q, true);
            return g.__dashweb_atr_suelto(this, q, ns, pl[0], pl[1]);
        };
        N.removeAttributeNS = function (ns, local) { var k = claveNs(this, attrNs(ns), String(local)); if (k === null) return; if (ce.n) mo_ns = {ns: attrNs(ns), local: String(local)}; try { this.removeAttribute(k); } finally { mo_ns = null; } };
        // (quitar uno quita su apunte; por fuera de lo que envuelve removeAttribute)
        var quitarAtr = N.removeAttribute;
        N.removeAttribute = function (n) {
            if (this.__nodosAtr) soltarAtr(this, String(n).toLowerCase());
            var r = quitarAtr.call(this, n);
            if (this.__ans) delete this.__ans[String(n).toLowerCase()];
            if (this.__tipopop && String(n).toLowerCase() == 'popover') cambiaPopover(this);
            return r;
        };
        Object.defineProperty(g, '__dashweb_attr_ns', {configurable: true, writable: true, value: function (el, o) {
            // (por la clave de Dash: el Attr de ese atributo, siempre el mismo)
            return atrNodo(el, o.name);
        }});
        var porId = document.getElementById;
        // (en otro documento, el de un marco o de createHTMLDocument, en el suyo: el de C mira siempre la página; Acid3 46)
        document.getElementById = function (id) {
            id = String(id);
            if (id === '' || id.indexOf('\0') >= 0) return null;
            if (this === document || !this || this.nodeType != 9) return porId.call(document, id);
            var l = this.getElementsByTagName('*');
            for (var i = 0; i < l.length; i++) if (l[i].id === id) return l[i];
            return null;
        };
        var impl = document.implementation;
        impl.createDocumentType = function (q, publico, sistema) {
            q = String(q);
            if (/[\t\n\f\r \0>]/.test(q)) lanzar('InvalidCharacterError', "The qualified name provided ('" + q + "') contains an invalid character.");
            // (empezar o acabar en ":", NamespaceError como antes: Acid3 25, "a:")
            if (/^:|:$/.test(q)) lanzar('NamespaceError', "The qualified name provided ('" + q + "') is malformed.");
            return __dashweb_tipo_doc(q, publico == null ? '' : String(publico), sistema == null ? '' : String(sistema));
        };
        impl.createDocument = function (ns, q, tipo) {
            var d = impl.createHTMLDocument('');
            while (d.firstChild) d.removeChild(d.firstChild);
            Object.defineProperty(d, 'documentElement', {configurable: true, get: function () {
                for (var c = this.firstChild; c; c = c.nextSibling) if (c.nodeType == 1) return c;
                return null;
            }});
            // (su tipo según el espacio de nombres, como dice DOM)
            var ct = ns == 'http://www.w3.org/1999/xhtml' ? 'application/xhtml+xml' : ns == 'http://www.w3.org/2000/svg' ? 'image/svg+xml' : 'application/xml';
            Object.defineProperty(d, 'contentType', {value: ct, configurable: true});
            if (tipo) d.appendChild(tipo);
            if (q) d.appendChild(d.createElementNS(ns, String(q)));
            return d;
        };
        // (meter n en p antes de ref, o en lugar de viejo: las comprobaciones de DOM "ensure pre-insert validity" y las
        // de "replace", en su orden: primero el padre y los antepasados, luego si ref o viejo es hijo de p, luego el
        // tipo de n y lo que un documento admite: un doctype, antes del elemento, y un solo elemento; WPT Node-insertBefore,
        // Node-replaceChild)
        Object.defineProperty(g, '__dashweb_cabe', {configurable: true, value: function (p, n) { cabe(p, n, null, undefined, true); }});
        // (vacio: como si p no tuviera hijos, para replaceChildren)
        function cabe(p, n, ref, viejo, vacio) {
            if (!esNodo(n)) return;
            var tp = p.nodeType, tn = n.nodeType, cambio = viejo !== undefined;
            if (tp != 1 && tp != 9 && tp != 11) lanzar('HierarchyRequestError', 'This node type does not support this method.');
            // (un texto o un comentario no puede contener a nadie; tarea 76a)
            if (tn == 1 || tn == 11) for (var a = p; a; a = a.parentNode) if (a === n) lanzar('HierarchyRequestError', 'The new child element contains the parent.');
            if (cambio ? !viejo || viejo.parentNode !== p : ref != null && ref.parentNode !== p)
                lanzar('NotFoundError', cambio ? 'The node to be replaced is not a child of this node.' : 'The node before which the new node is to be inserted is not a child of this node.');
            if (tn != 1 && tn != 3 && tn != 4 && tn != 7 && tn != 8 && tn != 10 && tn != 11) lanzar('HierarchyRequestError', 'Nodes of this type may not be inserted.');
            if ((tn == 3 && tp == 9) || (tn == 10 && tp != 9)) lanzar('HierarchyRequestError', 'Nodes of this type may not be inserted here.');
            if (tp != 9) return;
            var c, k = cambio ? viejo : ref;
            function hay(t, salvo) { if (vacio) return false; for (var x = p.firstChild; x; x = x.nextSibling) if (x.nodeType == t && x !== salvo) return true; return false; }
            function detras(t) { if (!k) return false; for (var x = k.nextSibling; x; x = x.nextSibling) if (x.nodeType == t) return true; return false; }
            function delante(t) { var x = k ? k.previousSibling : p.lastChild; for (; x; x = x.previousSibling) if (x.nodeType == t) return true; return false; }
            var uno = 'Only one element on document allowed.';
            if (tn == 11) {
                var els = 0, txt = false;
                for (c = n.firstChild; c; c = c.nextSibling) { if (c.nodeType == 1) els++; else if (c.nodeType == 3) txt = true; }
                if (els > 1 || txt) lanzar('HierarchyRequestError', uno);
                if (els == 1 && (hay(1, cambio ? viejo : null) || (!cambio && k && k.nodeType == 10) || detras(10))) lanzar('HierarchyRequestError', uno);
            } else if (tn == 1) {
                if (hay(1, cambio ? viejo : n) || (!cambio && k && k.nodeType == 10) || detras(10)) lanzar('HierarchyRequestError', uno);
            } else if (tn == 10) {
                if (hay(10, cambio ? viejo : n)) lanzar('HierarchyRequestError', 'Only one doctype on document allowed.');
                if (cambio ? delante(1) : k ? delante(1) : hay(1, null)) lanzar('HierarchyRequestError', 'The doctype must go before the element.');
            }
        }
        var meter = N.appendChild, antes = N.insertBefore, cambiar = N.replaceChild;
        N.appendChild = function (n) { cabe(this, n, null); return meter.call(this, n); };
        N.insertBefore = function (n, ref) {
            if (arguments.length < 2) throw new TypeError("Failed to execute 'insertBefore' on 'Node': 2 arguments required, but only " + arguments.length + ' present.');
            if (ref != null && !esNodo(ref)) throw new TypeError("Failed to execute 'insertBefore' on 'Node': parameter 2 is not of type 'Node'.");
            cabe(this, n, ref);
            return antes.call(this, n, ref);
        };
        N.replaceChild = function (n, viejo) {
            cabe(this, n, null, viejo || null);
            return cambiar.call(this, n, viejo);
        };
    })();

    // === document.styleSheets y las reglas (CSSOM; tarea 41c, Acid3 72; WPT css/cssom) ===
    // Una hoja por cada <style> y <link rel=stylesheet>. Las reglas se leen del texto del <style> cuando se piden, y se
    // vuelven a leer si la página cambia ese texto; lo que se toca en ellas (insertRule, selectorText, rule.style...) se
    // escribe en el <style>, y el estilo se rehace. Las de <link> no tienen reglas a la vista (como una de otro origen).
    (function () {
        // Un miembro de una clase: solo vale en un objeto suyo (llamado en el prototipo dejaba allí su lista, y la heredaban
        // todas las hojas), con los argumentos que pide
        var ARGUMENTOS = {addRule: 0, removeRule: 0, insertRule: 1, deleteRule: 1};
        function miembro(C, k, d) {
            function bien(o) { if (!(o instanceof C) || Object.prototype.hasOwnProperty.call(o, 'constructor')) throw new TypeError('Illegal invocation'); }
            var ge = d.get, se = d.set, f = d.value, n;
            if (ge) d.get = {get: function () { bien(this); return ge.call(this); }}.get;
            if (se) d.set = {set: function (v) { bien(this); se.call(this, v); }}.set;
            if (typeof f == 'function') {
                n = ARGUMENTOS[k]; if (n === undefined) n = f.length;
                d.value = function () {
                    try {
                        bien(this);
                        if (arguments.length < n) throw new TypeError("Failed to execute '" + k + "' on '" + C.name + "': " + n + ' argument' + (n > 1 ? 's' : '') + ' required, but only ' + arguments.length + ' present.');
                    } catch (e) { if (k == 'replace') return Promise.reject(e); throw e; }
                    return f.apply(this, arguments);
                };
                Object.defineProperty(d.value, 'name', {value: k, configurable: true}); Object.defineProperty(d.value, 'length', {value: n, configurable: true});
            }
            d.enumerable = true;
            nombrar(d, k);
            Object.defineProperty(C.prototype, k, d);
        }
        function clase(nombre, base, props) {
            var C = {}[nombre] = function () { throw new TypeError('Illegal constructor'); };
            if (base) { C.prototype = Object.create(base.prototype); Object.setPrototypeOf(C, base); }
            Object.defineProperty(C.prototype, 'constructor', {value: C, writable: true, configurable: true});
            Object.defineProperty(C.prototype, Symbol.toStringTag, {value: nombre, configurable: true});
            Object.defineProperty(C, 'name', {value: nombre, configurable: true});
            Object.defineProperty(C, 'prototype', {writable: false});
            for (var k in props || {}) miembro(C, k, Object.getOwnPropertyDescriptor(props, k));
            Object.defineProperty(g, nombre, {value: C, writable: true, configurable: true});
            return C;
        }
        var NUMEROS = {STYLE_RULE: 1, CHARSET_RULE: 2, IMPORT_RULE: 3, MEDIA_RULE: 4, FONT_FACE_RULE: 5, PAGE_RULE: 6, MARGIN_RULE: 9, KEYFRAMES_RULE: 7, KEYFRAME_RULE: 8, NAMESPACE_RULE: 10, COUNTER_STYLE_RULE: 11, SUPPORTS_RULE: 12};
        // una lista viva: con índices, item y length
        function lista(C, de) {
            var o = Object.create(C.prototype);
            return new Proxy(o, {
                get: function (t, k) {
                    if (typeof k == 'string' && /^\d+$/.test(k)) return de()[+k];
                    if (k === 'length') return de().length;
                    if (k === Symbol.iterator) return function () { return de().slice()[Symbol.iterator](); };
                    return t[k];
                },
                has: function (t, k) { return typeof k == 'string' && /^\d+$/.test(k) ? +k < de().length : k in t; },
                ownKeys: function (t) { return de().map(function (x, i) { return String(i); }).concat(Reflect.ownKeys(t)); },
                getOwnPropertyDescriptor: function (t, k) {
                    if (typeof k == 'string' && /^\d+$/.test(k)) return +k < de().length ? {value: de()[+k], enumerable: true, configurable: true, writable: false} : undefined;
                    return Object.getOwnPropertyDescriptor(t, k);
                }
            });
        }
        var ListaReglas = clase('CSSRuleList', null, {item: function (i) { return this[i >>> 0] || null; }, get length() { return 0; }});
        var ListaHojas = clase('StyleSheetList', null, {item: function (i) { return this[i >>> 0] || null; }, get length() { return 0; }});
        // (una condición de medios como la escriben los navegadores: "screen and (min-width: 10px)")
        function medio(q) {
            q = q.replace(/\/\*[\s\S]*?\*\//g, ' ').trim().replace(/\s+/g, ' ');
            if (/[;{}]/.test(q) || q && !/^((not|only)\s+)?[-\w]+(\s+and\s+\(.*\))*$|^\(.*\)$|^not\s*\(.*\)$/i.test(q)) return 'not all';
            q = q.toLowerCase().replace(/\s*:\s*/g, ': ').replace(/\(\s+/g, '(').replace(/\s+\)/g, ')').replace(/\s*(<=|>=|<(?!=)|>(?!=))\s*/g, ' $1 ');
            return q.replace(/^all and (?=\()/, '');
        }
        function medios(t) { t = String(t).trim(); return t ? cssPartir(t, ',').map(medio) : []; }
        var Medios = clase('MediaList', null, {
            get mediaText() { return this.__l().join(', '); }, set mediaText(v) { this.__pon(v === null ? [] : medios(v)); },
            get length() { return this.__l().length; },
            item: function (i) { var x = this.__l()[i >>> 0]; return x === undefined ? null : x; },
            appendMedium: function (m) { m = medio(String(m)); var l = this.__l(); if (l.indexOf(m) < 0) this.__pon(l.concat(m)); },
            deleteMedium: function (m) { m = medio(String(m)); var l = this.__l(); if (l.indexOf(m) < 0) g.__dashweb_lanzar('NotFoundError', "Failed to execute 'deleteMedium' on 'MediaList': Failed to delete '" + m + "'."); this.__pon(l.filter(function (x) { return x != m; })); },
            toString: function () { return this.mediaText; }
        });
        function listaMedios(leer, poner) {
            var o = Object.create(Medios.prototype);
            Object.defineProperty(o, '__l', {value: leer}); Object.defineProperty(o, '__pon', {value: poner});
            return new Proxy(o, {get: function (t, k) { return typeof k == 'string' && /^\d+$/.test(k) ? leer()[+k] : k === Symbol.iterator ? function () { return leer().slice()[Symbol.iterator](); } : Reflect.get(t, k, t); },
                                 set: function (t, k, v) { return Reflect.set(t, k, v, t); }});
        }
        // Un selector como lo escriben los navegadores
        // esp: los @namespace de su hoja ({prefijo: dirección}, '' el de por defecto)
        var NOMBRE = '(?:[-\\w\\u0080-\\uffff]|\\\\[0-9a-fA-F]{1,6}\\s?|\\\\[^\\n])+', CON_ESPACIO = new RegExp('^(' + NOMBRE + '|\\*)?\\|(' + NOMBRE + '|\\*)'),
            UN_ATRIBUTO = new RegExp('^\\[\\s*(?:(' + NOMBRE + '|\\*)?\\|)?(' + NOMBRE + ')\\s*(?:([~|^$*]?=)\\s*("(?:[^"\\\\]|\\\\.)*"|\'(?:[^\'\\\\]|\\\\.)*\'|[^\\s\\]]+)\\s*([iIsS])?\\s*)?\\]$');
        function conEspacio(m, hoja) {
            var esp = hoja && hoja.__esp || {}, def = esp[''], n = m[2] == '*' ? '*' : cssEscapar(cssDesescapar(m[2]));
            if (m[1] === undefined) return '|' + n;
            if (m[1] == '*') return def === undefined ? n : '*|' + n;
            var p = cssDesescapar(m[1]);
            return esp[p] === def ? n : cssEscapar(p) + '|' + n;
        }
        function selector(t, hoja) {
            return cssPartir(t.replace(/\/\*[\s\S]*?\*\//g, ''), ',').map(function (s) {
                var r = '', i = 0, n = s.length, q, ini = true;
                s = s.trim(); n = s.length;
                while (i < n) {
                    var c = s[i];
                    if (ini && s.indexOf('|', i) >= 0 && (q = CON_ESPACIO.exec(s.slice(i)))) { r += conEspacio(q, hoja); i += q[0].length; ini = false; continue; }
                    ini = false;
                    if (c == '\\') { r += s.substr(i, 2); i += 2; continue; }
                    if (c == '[') {
                        q = i; var com = '';
                        for (i++; i < n && (com || s[i] != ']'); i++) if (!com && s[i] == '\\') i++; else if (com) { if (s[i] == '\\') i++; else if (s[i] == com) com = ''; } else if (s[i] == '"' || s[i] == "'") com = s[i];
                        i++;
                        var m = UN_ATRIBUTO.exec(s.slice(q, i));
                        if (m) { var pa = m[1]; m.splice(1, 1); m[1] = (pa === undefined ? '' : pa == '*' ? '*|' : cssEscapar(cssDesescapar(pa)) + '|') + cssEscapar(cssDesescapar(m[1])); }
                        r += m ? '[' + m[1] + (m[2] ? m[2] + '"' + (/^["']/.test(m[3]) ? m[3].slice(1, -1).replace(/\\'/g, "'").replace(/([^\\]|^)"/g, '$1\\"') : m[3]) + '"' + (m[4] ? ' ' + m[4].toLowerCase() : '') : '') + ']' : s.slice(q, i);
                        continue;
                    }
                    if (c == '(') {
                        var p = 1; q = i + 1;
                        for (i++; i < n && p; i++) if (s[i] == '(') p++; else if (s[i] == ')') p--;
                        var d = s.slice(q, i - 1), f = /:([-\w]+)$/.exec(r);
                        r += '(' + (f && /^(is|not|where|has|host|host-context|slotted|-webkit-any)$/i.test(f[1]) ? selector(d, hoja) : f && /^nth-/.test(f[1]) ? enesimo(d) : d.trim().replace(/\s*,\s*/g, ', ')) + ')';
                        continue;
                    }
                    if (/[\s>+~]/.test(c)) {
                        q = '';
                        while (i < n && /[\s>+~]/.test(s[i])) { if (!/\s/.test(s[i])) q += s[i]; i++; }
                        r += q ? (r ? ' ' : '') + q + ' ' : i < n ? ' ' : '';
                        ini = true;
                        continue;
                    }
                    if (c == ':') { q = /^::?[-\w]+/.exec(s.slice(i)); if (q) { q = q[0].toLowerCase(); if (/^:(before|after|first-line|first-letter)$/.test(q)) q = ':' + q; r += q; i += q.length - (q[1] == ':' && s[i + 1] != ':' ? 1 : 0); continue; } }
                    r += c; i++;
                }
                // (el * de delante de algo sobra)
                return r.trim().replace(/(^|[\s>+~(])\*(?=[.#\[:])/g, '$1');
            }).join(', ');
        }
        function enesimo(t) {
            t = t.trim().toLowerCase().replace(/\s*([+-])\s*/g, '$1');
            if (t == 'odd') return '2n+1';
            if (t == 'even') return '2n';
            var m = /^([-+]?\d*)n([-+]\d+)?(.*)$/.exec(t);
            function tope(x) { return Math.max(-2147483648, Math.min(2147483647, +x)); }
            if (!m) return /^[-+]?\d+$/.test(t) ? String(tope(t)) : t.replace(/^\+/, '');
            var a = m[1] == '-' ? '-' : m[1] == '' || m[1] == '+' || +m[1] == 1 ? '' : +m[1] == -1 ? '-' : String(tope(m[1])), b = tope(m[2] || 0);
            return a + 'n' + (b ? (b > 0 ? '+' : '') + b : '') + m[3];
        }
        // El texto de una hoja en trozos: {c: cabeza, b: lo de entre llaves (undefined si acaba en ;)}
        function partir(t) {
            t = String(t).replace(/\/\*[\s\S]*?(\*\/|$)/g, ' ').replace(/^\s*(<!--|-->)/g, '');
            var r = [], i = 0, n = t.length;
            while (i < n) {
                while (i < n && /\s/.test(t[i])) i++;
                if (i >= n) break;
                var ini = i, prof = 0, comillas = null, llave = -1, par = 0, cierra = false;
                for (; i < n; i++) {
                    var c = t[i];
                    if (comillas) { if (c == '\\') i++; else if (c == comillas || c == '\n') comillas = null; continue; }
                    if (c == '\\') i++;
                    else if (c == '"' || c == "'") comillas = c;
                    else if (c == '(' || c == '[') par++;
                    else if (c == ')' || c == ']') par--;
                    else if (c == '{') { if (!prof++) llave = i; }
                    else if (c == '}') { if (--prof <= 0) { cierra = prof == 0; i++; break; } }
                    else if (c == ';' && !prof && par <= 0) { i++; break; }
                }
                if (llave >= 0) r.push({c: t.slice(ini, llave).trim(), b: t.slice(llave + 1, cierra ? i - 1 : i)});
                else if (t.slice(ini, i).replace(/[;}\s]/g, '')) r.push({c: t.slice(ini, i).replace(/;$/, '').trim()});
            }
            return r;
        }
        function cuelga(o, k, v) { Object.defineProperty(o, k, {value: v, writable: true, configurable: true}); return v; }
        var Regla = clase('CSSRule', null, {
            get type() { return this.__tipo || 0; },
            get cssText() { return this.__texto(); }, set cssText(v) {},
            get parentRule() { return this.__madre || null; },
            get parentStyleSheet() { return this.__hoja || null; }
        });
        for (var kn in NUMEROS) [Regla, Regla.prototype].forEach(function (o) { Object.defineProperty(o, kn, {value: NUMEROS[kn], enumerable: true}); });
        // (algo de la regla ha cambiado: la hoja se escribe otra vez)
        function tocada(r) { if (r.__hoja) r.__hoja.__escribir(); }
        // (ok: qué propiedades admite esa regla; las demás no entran)
        function colar(e, ok) {
            if (ok) e.orden = e.orden.filter(function (k) { if (ok(k, e.o[k])) return true; delete e.o[k]; return false; });
            return e;
        }
        // El bloque de un @page: solo sus descriptores
        function bloquePagina(b) {
            return new Proxy(Object.create(CSSPageDescriptors.prototype), {
                get: function (t, k) { return k === Symbol.iterator || typeof k == 'string' && k in b && (DEL_BLOQUE[k] || typeof b[k] == 'function' || /^\d+$/.test(k) || DE_PAGINA[guion(k)]) && k != 'cssFloat' ? b[k] : t[k]; },
                set: function (t, k, v) { if (k == 'cssText' || typeof k == 'string' && DE_PAGINA[guion(k)]) b[k] = v; return true; },
                getOwnPropertyDescriptor: function (t, k) { return typeof k == 'string' && /^\d+$/.test(k) && +k < b.length ? {value: b[k], enumerable: true, configurable: true} : undefined; }
            });
        }
        function conEstilo(r, cuerpo, ok) {
            cuelga(r, '__est', leerBloque(cuerpo, ok));
            cuelga(r, '__style', bloqueEstilo(function () { return r.__est; }, function (e) {
                e.orden = e.orden.filter(function (k) { return e.o[k] !== undefined && e.o[k] !== ''; });
                r.__est = colar(e, ok); tocada(r);
            }, function (t) { r.__est = leerBloque(t, ok); tocada(r); }, r, null, ok));
        }
        function dentroDe(r) { return r.__hijas.map(function (x) { return '  ' + x.cssText.replace(/\n/g, '\n  ') + '\n'; }).join(''); }
        function grupo(texto) { return function () { return texto(this) + ' {\n' + dentroDe(this) + '}'; }; }
        var CON_HIJAS = {
            get cssRules() { var r = this; return this.__lista || cuelga(this, '__lista', lista(ListaReglas, function () { return r.__hijas; })); },
            insertRule: function (t, i) { if (!arguments.length) throw new TypeError("Failed to execute 'insertRule': 1 argument required, but only 0 present."); return meter(this, t, i); },
            deleteRule: function (i) { if (!arguments.length) throw new TypeError("Failed to execute 'deleteRule': 1 argument required, but only 0 present."); sacar(this, i); }
        };
        var Grupo = clase('CSSGroupingRule', Regla, CON_HIJAS);
        var DeEstilo = clase('CSSStyleRule', Grupo, {
            get selectorText() { return this.__sel; },
            set selectorText(v) { v = String(v); if (/[{};]/.test(v) || !vale(v, this.__hoja)) return; this.__sel = selector(v, this.__hoja); tocada(this); },
            get style() { return this.__style; }, set style(v) { this.__style.cssText = v; }
        });
        var Condicion = clase('CSSConditionRule', Grupo, {get conditionText() { return this.__cond; }});
        var DeMedios = clase('CSSMediaRule', Condicion, {
            get media() { var r = this; return this.__medios || cuelga(this, '__medios', listaMedios(function () { return r.__lm; }, function (l) { r.__lm = l; tocada(r); })); },
            set media(v) { this.media.mediaText = v; },
            get matches() { return __dashweb_media(this.__lm.join(', ') || 'all'); },
            get conditionText() { return this.__lm.join(', '); }
        });
        var DeSoporte = clase('CSSSupportsRule', Condicion, {get matches() { return __dashweb_soporta(this.__cond); }});
        var DeContenedor = clase('CSSContainerRule', Condicion, {
            get containerName() { var m = /^(?!(?:not|and|or|style)\b)([-\w]+)/i.exec(this.__cond); return m ? m[1] : ''; },
            get containerQuery() { return this.__cond.slice(this.containerName.length).trim(); }
        });
        var DeCapa = clase('CSSLayerBlockRule', Grupo, {get name() { return this.__cond; }});
        var DeOrdenCapas = clase('CSSLayerStatementRule', Regla, {get nameList() { return Object.freeze(this.__cond.split(/\s*,\s*/)); }});
        var DeAmbito = clase('CSSScopeRule', Grupo, {get start() { return this.__ini === undefined ? null : this.__ini; }, get end() { return this.__fin === undefined ? null : this.__fin; }});
        // Las declaraciones sueltas tras una regla anidada, o dentro de un @scope o de un grupo anidado
        var DeSueltas = clase('CSSNestedDeclarations', Regla, {get style() { return this.__style; }, set style(v) { this.__style.cssText = v; }});
        var DePosicion = clase('CSSPositionTryRule', Regla, {get name() { return this.__cond; }, get style() { return this.__style; }, set style(v) { this.__style.cssText = v; }});
        var VALE_POSICION = /^(top|right|bottom|left|inset(-.+)?|margin(-.+)?|(min-|max-)?(width|height|inline-size|block-size)|(align|justify|place)-self|position-(anchor|area))$/;
        function sueltas(cuerpo, hoja, madre) {
            var r = nueva(DeSueltas, 0, hoja, madre, function () { return textoDe(this.__est); });
            conEstilo(r, cuerpo);
            return r.__est.orden.length ? r : null;
        }
        // De quién cuelga lo anidado: 'e', de una regla de estilo; 's', de un @scope; '', de ninguno
        function deQuien(x) {
            for (; x; x = x.__madre) { if (x instanceof DeEstilo) return 'e'; if (x instanceof DeAmbito) return 's'; }
            return '';
        }
        // "(inicio) to (fin)": [inicio, fin] (null, el que falta), o null si no vale
        function ambito(x, hoja) {
            var i = 0, r = [null, null];
            function grupo() {
                if (x[i] != '(') return null;
                var p = 0, q = i, com = '';
                for (; i < x.length; i++) {
                    var c = x[i];
                    if (com) { if (c == '\\') i++; else if (c == com) com = ''; }
                    else if (c == '"' || c == "'") com = c;
                    else if (c == '(') p++;
                    else if (c == ')' && !--p) { i++; return x.slice(q + 1, i - 1).trim(); }
                }
                return null;
            }
            function lee() {
                var s = grupo();
                if (!s || /::|:(before|after|first-line|first-letter)\b/i.test(s.replace(/"[^"]*"|'[^']*'/g, ''))) return null;
                var l = cssPartir(s, ',');
                if (!l.length || !l.every(function (y) { return y && vale(y.replace(/^[>+~]\s*/, ''), hoja); })) return null;
                return selector(s, hoja);
            }
            if (!x) return r;
            if (x[0] == '(') { if ((r[0] = lee()) === null) return null; while (x[i] == ' ') i++; }
            if (i < x.length) {
                if (!/^to\s*\(/i.test(x.slice(i))) return null;
                i = x.indexOf('(', i);
                if ((r[1] = lee()) === null || x.slice(i).trim()) return null;
            }
            return r;
        }
        var DeInicio = clase('CSSStartingStyleRule', Grupo, {});
        var DeImporte = clase('CSSImportRule', Regla, {
            get href() { return this.__href; },
            get media() { var r = this; return this.__medios || cuelga(this, '__medios', listaMedios(function () { return r.__lm; }, function (l) { r.__lm = l; tocada(r); })); },
            set media(v) { this.media.mediaText = v; },
            get styleSheet() { if (!this.__suya) { cuelga(this, '__suya', new Hoja()); cuelga(this.__suya, '__importada', this); } return this.__suya; },
            get layerName() { return this.__capa; }, get supportsText() { return this.__sop; }
        });
        var DeLetra = clase('CSSFontFaceRule', Regla, {get style() { return this.__style; }, set style(v) { this.__style.cssText = v; }});
        // El selector de un @page: un nombre y :first, :left, :right o :blank, sin blancos en medio; null si no vale
        function selPagina(x) {
            return !x || cssPartir(x, ',').every(function (y) { return /^(?!auto\b)(-?[a-z_\u0080-\uffff][-\w\u0080-\uffff]*)?(:(first|left|right|blank))*$/i.test(y) && y; }) ? x.replace(/:\w+/g, function (m) { return m.toLowerCase(); }) : null;
        }
        var DePagina = clase('CSSPageRule', Grupo, {get selectorText() { return this.__sel; }, set selectorText(v) { v = selPagina(String(v).trim()); if (v === null) return; this.__sel = v; tocada(this); }, get style() { return this.__style; }, set style(v) { this.__style.cssText = v; }});
        var DeMargen = clase('CSSMarginRule', Regla, {get name() { return this.__cond; }, get style() { return this.__style; }, set style(v) { this.__style.cssText = v; }});
        var DeEspacio = clase('CSSNamespaceRule', Regla, {get namespaceURI() { return this.__href; }, get prefix() { return this.__cond; }});
        var DePropiedad = clase('CSSPropertyRule', Regla, {
            get name() { return this.__cond; }, get syntax() { return this.__p.syntax || ''; }, get inherits() { return this.__p.inherits == 'true'; },
            get initialValue() { return this.__p['initial-value'] === undefined ? null : this.__p['initial-value']; }
        });
        var Fotograma = clase('CSSKeyframeRule', Regla, {
            get keyText() { return this.__sel; },
            set keyText(v) { v = claves(String(v)); if (v === null) g.__dashweb_lanzar('SyntaxError', "Failed to set the 'keyText' property on 'CSSKeyframeRule'"); this.__sel = v; tocada(this); },
            get style() { return this.__style; }, set style(v) { this.__style.cssText = v; }
        });
        var Fotogramas = clase('CSSKeyframesRule', Regla, {
            get name() { return this.__cond; }, set name(v) { this.__cond = String(v); tocada(this); },
            get cssRules() { var r = this; return this.__lista || cuelga(this, '__lista', lista(ListaReglas, function () { return r.__hijas; })); },
            get length() { return this.__hijas.length; },
            appendRule: function (t) { var p = partir(t)[0], x = p && fotograma(this, p); if (x) { this.__hijas.push(x); tocada(this); } },
            deleteRule: function (k) { var i = this.__cual(k); if (i >= 0) { this.__hijas.splice(i, 1); tocada(this); } },
            findRule: function (k) { return this.__hijas[this.__cual(k)] || null; }
        });
        Object.defineProperty(Fotogramas.prototype, '__cual', {value: function (k) { k = claves(String(k)); for (var i = this.__hijas.length - 1; i >= 0; i--) if (this.__hijas[i].__sel == k) return i; return -1; }});
        function claves(t) {
            var l = cssPartir(t, ',').map(function (x) { x = x.toLowerCase(); x = x == 'from' ? '0%' : x == 'to' ? '100%' : x; return /^\+?(\d+\.?\d*|\.\d+)%$/.test(x) && parseFloat(x) <= 100 ? cssNum(parseFloat(x)) + '%' : null; });
            return l.length && l.indexOf(null) < 0 ? l.join(', ') : null;
        }
        // (el nombre de una capa: identificadores con puntos en medio)
        var CAPA = /^(?!(?:.*\.)?(?:initial|inherit|unset|revert|revert-layer|default)(?:\.|$))(?:-?[A-Za-z_\u0080-\uffff\\]|--)[-\w\u0080-\uffff\\]*(?:\.(?:-?[A-Za-z_\u0080-\uffff\\]|--)[-\w\u0080-\uffff\\]*)*$/i;
        function vale(s, hoja) {
            var esp = hoja && hoja.__esp;
            // (los prefijos de su hoja, que lib/css.dash no conoce fuera de ella)
            if (esp && s.indexOf('|') >= 0) s = s.replace(ESPACIOS, function (m, com, p) { return com || (Object.prototype.hasOwnProperty.call(esp, cssDesescapar(p)) ? '*|' : m); });
            try { return !!g.__dashweb_selector_vale(s.replace(/&/g, ':scope')); } catch (e) { return false; }
        }
        var ESPACIOS = new RegExp('("(?:[^"\\\\]|\\\\.)*"|\'(?:[^\'\\\\]|\\\\.)*\')|(' + NOMBRE + ')\\|(?![=|])', 'g');
        function nueva(C, tipo, hoja, madre, texto) {
            var r = Object.create(C.prototype);
            cuelga(r, '__tipo', tipo); cuelga(r, '__hoja', hoja); cuelga(r, '__madre', madre || null); cuelga(r, '__texto', texto);
            ['__sel', '__cond', '__lm', '__href', '__hijas'].forEach(function (k) { cuelga(r, k, undefined); });
            return r;
        }
        function fotograma(r, p) {
            var k = p.b === undefined ? null : claves(p.c);
            if (k === null) return null;
            var f = nueva(Fotograma, 8, r.__hoja, r, function () { return this.__sel + ' { ' + (textoDe(this.__est) + ' ').replace(/^ $/, '') + '}'; });
            f.__sel = k; conEstilo(f, p.b, function (k, v) { return !(/^animation(-|$)/.test(k) && k != 'animation-timing-function' && k != 'animation-composition') && !/!important$/.test(v || ''); });
            return f;
        }
        // Las reglas de dentro de b, a r.__hijas; lo suelto, en CSSNestedDeclarations (propio: lo de antes de la primera
        // regla es de la propia r, y se devuelve)
        function meterHijas(r, b, hoja, propio) {
            var suelto = '', mio = '', anida = propio || deQuien(r);
            function echar() {
                if (!suelto) return;
                if (propio && !r.__hijas.length) mio += suelto;
                else if (anida) { var x = sueltas(suelto, hoja, r); if (x) r.__hijas.push(x); }
                suelto = '';
            }
            partir(b).forEach(function (q) {
                if (q.b === undefined && q.c[0] != '@') { suelto += q.c + ';'; return; }
                if (q.c.slice(0, 2) == '--') { suelto += q.c + '{' + q.b + '};'; return; }
                var h = hacer(q, hoja, r);
                if (!h || h.__tipo == 3 || h.__tipo == 10) return;
                echar(); r.__hijas.push(h);
            });
            echar();
            return mio;
        }
        // Una regla de su texto; null si no vale
        function hacer(p, hoja, madre) {
            var r, c = p.c, m;
            if (c[0] != '@') {
                if (p.b === undefined || !c) return null;
                var anidada = deQuien(madre);
                if (!vale(anidada ? cssPartir(c, ',').map(function (x) { return x.replace(/^[>+~]\s*/, ''); }).join(',') : c, hoja)) return null;
                r = nueva(DeEstilo, 1, hoja, madre, function () {
                    var d = textoDe(this.__est);
                    if (this.__hijas.length) return this.__sel + ' {\n' + (d ? '  ' + d + '\n' : '') + dentroDe(this) + '}';
                    return this.__sel + ' { ' + (d ? d + ' ' : '') + '}';
                });
                r.__sel = selector(c, hoja);
                if (anidada == 'e') r.__sel = cssPartir(r.__sel, ',').map(function (x) { return x.indexOf('&') < 0 ? '& ' + x : x; }).join(', ');
                r.__hijas = [];
                if (p.b.indexOf('{') < 0) { conEstilo(r, p.b); return r; }
                conEstilo(r, meterHijas(r, p.b, hoja, true));
                return r;
            }
            m = /^@([-\w]+)\s*([\s\S]*)$/.exec(c);
            if (!m) return null;
            var n = m[1].toLowerCase(), x = m[2].trim().replace(/\s+/g, ' ');
            if (p.b === undefined) {
                if (n == 'import') {
                    var u = /^(?:url\(\s*(?:"([^"]*)"|'([^']*)'|([^)]*?))\s*\)|"([^"]*)"|'([^']*)')\s*([\s\S]*)$/i.exec(x);
                    if (!u) return null;
                    r = nueva(DeImporte, 3, hoja, madre, function () { return '@import url("' + this.__href + '")' + (this.__capa === null ? '' : this.__capa ? ' layer(' + this.__capa + ')' : ' layer') + (this.__sop === null ? '' : ' supports(' + this.__sop + ')') + (this.__lm.length ? ' ' + this.__lm.join(', ') : '') + ';'; });
                    r.__href = u[1] || u[2] || u[3] || u[4] || u[5] || '';
                    x = u[6];
                    var capa = null, sop = null;
                    x = x.replace(/^layer(?:\(\s*([-\w.]+)\s*\)|(?![-\w(]))\s*/i, function (t, q) { capa = q || ''; return ''; });
                    if (/^supports\(/i.test(x)) { var ps = cssPartir(x, ' ')[0]; sop = ps.slice(9, -1).trim(); x = x.slice(ps.length).trim(); }
                    cuelga(r, '__capa', capa); cuelga(r, '__sop', sop);
                    r.__lm = medios(x);
                    return r;
                }
                if (n == 'namespace') {
                    u = /^([-\w]+\s+)?(?:url\(\s*["']?([^"')]*)["']?\s*\)|"([^"]*)"|'([^']*)')$/i.exec(x);
                    if (!u) return null;
                    r = nueva(DeEspacio, 10, hoja, madre, function () { return '@namespace ' + (this.__cond ? this.__cond + ' ' : '') + 'url("' + this.__href + '");'; });
                    r.__cond = (u[1] || '').trim(); r.__href = u[2] || u[3] || u[4] || '';
                    return r;
                }
                if (n == 'layer' && x && x.split(/\s*,\s*/).every(function (y) { return CAPA.test(y); })) { r = nueva(DeOrdenCapas, 0, hoja, madre, function () { return '@layer ' + this.__cond + ';'; }); r.__cond = x.replace(/\s*,\s*/g, ', '); return r; }
                return null;
            }
            function conHijas(C, tipo, texto) {
                r = nueva(C, tipo, hoja, madre, grupo(texto));
                r.__cond = x;
                r.__hijas = [];
                meterHijas(r, p.b, hoja, false);
                return r;
            }
            if (n == 'media') { r = conHijas(DeMedios, 4, function (r) { return '@media ' + r.__lm.join(', '); }); r.__lm = medios(x); return r; }
            if (n == 'supports') return x ? conHijas(DeSoporte, 12, function (r) { return '@supports ' + r.__cond; }) : null;
            if (n == 'container') return x ? conHijas(DeContenedor, 0, function (r) { return '@container ' + r.__cond; }) : null;
            if (n == 'layer' && x && !CAPA.test(x)) return null;
            if (n == 'layer') return conHijas(DeCapa, 0, function (r) { return '@layer' + (r.__cond ? ' ' + r.__cond : ''); });
            if (n == 'scope') {
                var am = ambito(x, hoja);
                if (!am) return null;
                r = conHijas(DeAmbito, 0, function (r) { return '@scope' + (r.__ini == null ? '' : ' (' + r.__ini + ')') + (r.__fin == null ? '' : ' to (' + r.__fin + ')'); });
                cuelga(r, '__ini', am[0]); cuelga(r, '__fin', am[1]);
                return r;
            }
            if (n == 'position-try') {
                if (!/^--[-\w]/.test(x)) return null;
                r = nueva(DePosicion, 0, hoja, madre, function () { var d = textoDe(this.__est); return '@position-try ' + this.__cond + ' { ' + (d ? d + ' ' : '') + '}'; });
                r.__cond = x; conEstilo(r, p.b, function (k) { return VALE_POSICION.test(k); });
                return r;
            }
            if (n == 'starting-style') return conHijas(DeInicio, 0, function () { return '@starting-style'; });
            if (n == 'font-face') { r = nueva(DeLetra, 5, hoja, madre, function () { var d = textoDe(this.__est); return '@font-face { ' + (d ? d + ' ' : '') + '}'; }); conEstilo(r, p.b); return r; }
            if (n == 'page') {
                r = nueva(DePagina, 6, hoja, madre, function () { var d = textoDe(this.__est), h = this.__hijas.map(function (x) { return x.cssText + ' '; }).join(''); return '@page ' + (this.__sel ? this.__sel + ' ' : '') + '{ ' + (d ? d + ' ' : '') + h + '}'; });
                r.__sel = selPagina(x); r.__hijas = [];
                if (r.__sel === null) return null;
                var su = '';
                partir(p.b).forEach(function (q) {
                    if (q.b === undefined) { su += q.c + ';'; return; }
                    var h = /^([\s\S]*;)?\s*@([-\w]+)\s*$/.exec(q.c);
                    if (!h) return;
                    var f = nueva(DeMargen, 9, hoja, r, function () { var d = textoDe(this.__est); return '@' + this.__cond + ' { ' + (d ? d + ' ' : '') + '}'; });
                    f.__cond = h[2].toLowerCase(); conEstilo(f, q.b); r.__hijas.push(f);
                });
                conEstilo(r, su, function (k) { return DE_PAGINA[k] || k.slice(0, 2) == '--'; });
                r.__style = bloquePagina(r.__style);
                return r;
            }
            if (n == 'property') {
                if (!/^--[-\w]+$/.test(x)) return null;
                r = nueva(DePropiedad, 0, hoja, madre, function () { var q = this.__p, t = ''; for (var k in q) t += k + ': ' + (k == 'syntax' ? '"' + q[k] + '"' : q[k]) + '; '; return '@property ' + this.__cond + ' { ' + t + '}'; });
                r.__cond = x; var pp = {};
                p.b.split(';').forEach(function (d) { var i = d.indexOf(':'); if (i > 0) pp[d.slice(0, i).trim().toLowerCase()] = d.slice(i + 1).trim().replace(/^["']|["']$/g, ''); });
                cuelga(r, '__p', pp);
                return r;
            }
            if (/^(-webkit-|-moz-)?keyframes$/.test(n)) {
                r = nueva(Fotogramas, 7, hoja, madre, function () { return '@keyframes ' + this.__cond + ' { \n' + dentroDe(this) + '}'; });
                r.__cond = x.replace(/^["']|["']$/g, '');
                r.__hijas = [];
                partir(p.b).forEach(function (q) { var f = fotograma(r, q); if (f) r.__hijas.push(f); });
                return r;
            }
            return null;
        }
        // Un @namespace que ya está en su hoja: su prefijo vale en los selectores
        function apuntarEspacio(r) { if (r.__tipo == 10) { if (!r.__hoja.__esp) cuelga(r.__hoja, '__esp', {}); r.__hoja.__esp[r.__cond] = r.__href; } }
        // insertRule y deleteRule, en la hoja o en un grupo
        function meter(en, t, i) {
            var hoja = en.__hoja || en, l = en.__hijas, p = partir(t);
            i = i === undefined ? 0 : i >>> 0;
            if (i > l.length) g.__dashweb_lanzar('IndexSizeError', "Failed to execute 'insertRule': The index provided (" + i + ') is larger than the maximum index (' + l.length + ').');
            var r = p.length == 1 ? hacer(p[0], hoja, en === hoja ? null : en) : null;
            if (!r && en !== hoja && deQuien(en) && p.length && p.every(function (q) { return q.b === undefined && q.c[0] != '@'; })) r = sueltas(t, hoja, en);
            if (!r) g.__dashweb_lanzar('SyntaxError', "Failed to execute 'insertRule': Failed to parse the rule '" + t + "'.");
            function de(x) { return x.__tipo == 3 ? 0 : x.__tipo == 10 ? 1 : x instanceof DeOrdenCapas ? -1 : 2; }
            var q = de(r);
            if (en !== hoja && (q == 0 || q == 1) || q >= 0 && (l.slice(0, i).some(function (x) { return de(x) > q; }) || l.slice(i).some(function (x) { return de(x) >= 0 && de(x) < q; })))
                g.__dashweb_lanzar('HierarchyRequestError', "Failed to execute 'insertRule': Failed to insert the rule.");
            if (q == 1 && l.some(function (x) { return de(x) == 2; })) g.__dashweb_lanzar('InvalidStateError', "Failed to execute 'insertRule': Failed to insert the rule");
            if (q == 0 && hoja.__construida) g.__dashweb_lanzar('SyntaxError', "Failed to execute 'insertRule': @import rules are not allowed here.");
            l.splice(i, 0, r);
            apuntarEspacio(r);
            hoja.__escribir();
            return i;
        }
        function sacar(en, i) {
            var hoja = en.__hoja || en, l = en.__hijas;
            i = i >>> 0;
            if (i >= l.length) g.__dashweb_lanzar('IndexSizeError', "Failed to execute 'deleteRule': The index provided (" + i + ') is larger than the maximum index (' + (l.length - 1) + ').');
            var r = l.splice(i, 1)[0];
            r.__hoja = null; r.__madre = null;
            hoja.__escribir();
        }
        var Hoja0 = clase('StyleSheet', null, {
            get type() { return 'text/css'; },
            get href() { return this.ownerNode && this.ownerNode.localName == 'link' ? this.ownerNode.href : null; },
            get ownerNode() { return this.__de || null; },
            get parentStyleSheet() { return this.__importada ? this.__importada.__hoja : null; },
            get title() { return this.__de ? this.__de.getAttribute('title') || null : null; },
            get media() {
                var h = this;
                return this.__medios || cuelga(this, '__medios', listaMedios(function () { return h.__de ? medios(h.__de.getAttribute('media') || '') : h.__lm || []; },
                    function (l) { if (h.__de) h.__de.setAttribute('media', l.join(', ')); else { cuelga(h, '__lm', l); h.__escribir(); } }));
            },
            set media(v) { this.media.mediaText = v; },
            get disabled() { return this.__de ? this.__de.hasAttribute('disabled') || !!this.__de.__desactivada : !!this.__apagada; },
            set disabled(v) {
                if (!this.__de) { cuelga(this, '__apagada', !!v); this.__escribir(); return; }
                this.__de.__desactivada = !!v;
                if (v) this.__de.setAttribute('disabled', ''); else this.__de.removeAttribute('disabled');
            }
        });
        // (new CSSStyleSheet(): una hoja construida, sin <style>; github.com la usa para ver si un selector vale)
        function Hoja() {
            var op = arguments[0];
            if (!(this instanceof Hoja)) throw new TypeError("Failed to construct 'CSSStyleSheet': Please use the 'new' operator, this DOM object constructor cannot be called as a function.");
            cuelga(this, '__construida', true); cuelga(this, '__reglas', []); cuelga(this, '__raices', []);
            if (op && op.media) cuelga(this, '__lm', medios(typeof op.media == 'string' ? op.media : op.media.mediaText));
            if (op && op.disabled) cuelga(this, '__apagada', true);
        }
        function hojaDe(el) { var h = Object.create(Hoja.prototype); cuelga(h, '__de', el); cuelga(h, '__t', null); cuelga(h, '__reglas', []); return h; }
        Hoja.prototype = Object.create(Hoja0.prototype);
        Object.setPrototypeOf(Hoja, Hoja0);
        Object.defineProperty(Hoja.prototype, 'constructor', {value: Hoja, writable: true, configurable: true});
        Object.defineProperty(Hoja.prototype, Symbol.toStringTag, {value: 'CSSStyleSheet', configurable: true});
        Object.defineProperty(Hoja, 'name', {value: 'CSSStyleSheet', configurable: true});
        function leerReglas(t, h) {
            var otra = false;
            cuelga(h, '__esp', null);
            // (un @namespace detrás de otra regla no vale)
            return partir(t).map(function (p) { if (otra && /^@namespace\b/i.test(p.c)) return null; var r = hacer(p, h, null); if (r) apuntarEspacio(r); if (r && r.__tipo != 3 && r.__tipo != 10 && !(r instanceof DeOrdenCapas)) otra = true; return r; }).filter(function (r) { return r && !(h.__construida && r.__tipo == 3); });
        }
        Object.defineProperty(Hoja.prototype, '__hijas', {get: function () {
            if (this.__de && this.__de.localName == 'style') {
                var t = this.__de.textContent;
                if (t !== this.__t) { this.__t = t; this.__reglas = leerReglas(t, this); }
            }
            return this.__reglas;
        }});
        Object.defineProperty(Hoja.prototype, '__escribir', {value: function () {
            if (this.__importada) return;
            if (this.__de) {
                if (this.__de.localName != 'style') return;
                var t = this.__reglas.map(function (r) { return r.cssText; }).join('\n');
                this.__t = t; this.__de.textContent = t;
            } else this.__raices.forEach(function (r) { r.__adoptadas.pintar(); });
        }});
        var MET = {
            get ownerRule() { return this.__importada || null; },
            get cssRules() { var h = this; return this.__lista || cuelga(this, '__lista', lista(ListaReglas, function () { return h.__hijas; })); },
            get rules() { return this.cssRules; },
            insertRule: CON_HIJAS.insertRule, deleteRule: CON_HIJAS.deleteRule,
            addRule: function (s, d, i) { meter(this, (s === undefined ? 'undefined' : s) + ' { ' + (d === undefined ? 'undefined' : d) + ' }', i === undefined ? this.__hijas.length : i); return -1; },
            removeRule: function (i) { sacar(this, i || 0); },
            replaceSync: function (t) {
                if (!this.__construida) g.__dashweb_lanzar('NotAllowedError', "Failed to execute 'replaceSync' on 'CSSStyleSheet': Can't call replaceSync on non-constructed CSSStyleSheets.");
                this.__reglas.forEach(function (r) { r.__hoja = null; });
                this.__reglas = leerReglas(String(t), this); this.__escribir();
            },
            replace: function (t) {
                var h = this;
                if (!this.__construida) return Promise.reject(new g.DOMException("Failed to execute 'replace' on 'CSSStyleSheet': Can't call replace on non-constructed CSSStyleSheets.", 'NotAllowedError'));
                return Promise.resolve().then(function () { h.replaceSync(t); return h; });
            }
        };
        Object.defineProperty(Hoja, 'prototype', {writable: false});
        for (var km in MET) miembro(Hoja, km, Object.getOwnPropertyDescriptor(MET, km));
        Object.defineProperty(g, 'CSSStyleSheet', {value: Hoja, writable: true, configurable: true});
        // document.adoptedStyleSheets: las hojas construidas que adopta la página; sus reglas, en un <style> escondido
        // del <head> para que cuenten en el estilo (github.com pone así los estilos de sus popover)
        // (las raíces de sombra también: github.com añade así los estilos de sus elementos)
        function adoptadasDe(raiz, quien) {
            if (raiz.__adoptadas) return raiz.__adoptadas;
            var a = {l: [], el: null, quien: quien};
            a.pintar = function () {
                var t = a.l.map(function (h) { return h.__apagada ? '' : h.__lm && h.__lm.length ? '@media ' + h.__lm.join(', ') + ' {' + h.__reglas.map(function (r) { return r.cssText; }).join('\n') + '}' : h.__reglas.map(function (r) { return r.cssText; }).join('\n'); }).join('\n');
                // (en una sombra, en un atributo de la raíz que lee el estilo: un <style> dentro saldría en su textContent)
                if (raiz.nodeType != 9) { if (t) ATR_PONER.call(raiz, 'data-dashweb-adoptadas', t); else ATR_QUITAR.call(raiz, 'data-dashweb-adoptadas'); return; }
                if (!a.el) {
                    if (!t) return;
                    a.el = document.createElement('style');
                    a.el.setAttribute('data-dashweb', 'adoptadas');
                }
                a.el.textContent = t;
                if (document.head && !a.el.isConnected) document.head.appendChild(a.el);
            };
            function poner(l) {
                l.forEach(function (h) {
                    if (!(h instanceof Hoja)) throw new TypeError("Failed to set the 'adoptedStyleSheets' property on '" + quien + "': Failed to convert value to 'CSSStyleSheet'.");
                    if (!h.__construida) g.__dashweb_lanzar('NotAllowedError', "Failed to set the 'adoptedStyleSheets' property on '" + quien + "': Can't adopt non-constructed stylesheets.");
                });
                a.l.forEach(function (h) { var i = h.__raices.indexOf(raiz); if (i >= 0) h.__raices.splice(i, 1); });
                a.l = l;
                l.forEach(function (h) { h.__raices.push(raiz); });
                a.pintar();
            }
            a.poner = poner;
            // (una lista de verdad: push, splice y length también cuentan)
            a.ver = new Proxy([], {
                get: function (t, k, r) { return k === 'length' ? a.l.length : typeof k == 'string' && /^\d+$/.test(k) ? a.l[+k] : Reflect.get(t, k, r); },
                set: function (t, k, v) {
                    if (k === 'length') { t.length = v; poner(a.l.slice(0, +v)); return true; }
                    if (typeof k == 'string' && /^\d+$/.test(k)) { var l = a.l.slice(); if (+k > l.length) return false; l[+k] = v; poner(l); t[k] = v; return true; }
                    t[k] = v; return true;
                },
                deleteProperty: function (t, k) { if (+k == a.l.length - 1) poner(a.l.slice(0, -1)); delete t[k]; return true; },
                has: function (t, k) { return typeof k == 'string' && /^\d+$/.test(k) ? +k < a.l.length : k in t; },
                defineProperty: function (t, k, d) { return this.set(t, k, d.value); }
            });
            Object.defineProperty(raiz, '__adoptadas', {value: a});
            return a;
        }
        function propAdoptadas(o, quien) {
            Object.defineProperty(o, 'adoptedStyleSheets', {configurable: true,
                get: function () { return adoptadasDe(o, quien).ver; },
                set: function (v) { var a = adoptadasDe(o, quien), l = Array.from(v); a.poner(l); var t = a.ver; for (var i = 0; i < 0; i++) t[i] = l[i]; }});
        }
        propAdoptadas(document, 'Document');
        var sombra = N.attachShadow;
        N.attachShadow = function (o) {
            var r = sombra.call(this, o);
            propAdoptadas(r, 'ShadowRoot');
            Object.defineProperty(r, 'styleSheets', {configurable: true, get: function () { return r.__hojas || cuelga(r, '__hojas', lista(ListaHojas, function () { return r.isConnected ? hojasDe(r) : []; })); }});
            return r;
        };
        function suHoja(e) {
            if (e.localName == 'link' ? !/(^|\s)stylesheet(\s|$)/i.test(e.getAttribute('rel') || '') : e.type && !/^text\/css$/i.test(e.type)) return null;
            if (!e.isConnected && e.ownerDocument === document) return null;
            if (!e.__hoja) Object.defineProperty(e, '__hoja', {value: hojaDe(e), configurable: true});
            return e.__hoja;
        }
        function hojasDe(raiz) { return Array.prototype.filter.call(raiz.querySelectorAll('style, link'), function (e) { return e.getAttribute('data-dashweb') != 'adoptadas'; }).map(suHoja).filter(Boolean); }
        Object.defineProperty(document, 'styleSheets', {configurable: true, enumerable: true, get: function () {
            var d = this && this.nodeType == 9 ? this : document;
            return d.__hojas || cuelga(d, '__hojas', lista(ListaHojas, function () { return hojasDe(d); }));
        }});
        ['style', 'link'].forEach(function (t) {
            Object.defineProperty(proto(t), 'sheet', {configurable: true, enumerable: true, get: function () { return suHoja(this); }});
        });
        // img.width y height: lo del CSS si va en px; si no, el atributo (como el tamaño que se pinta, a falta de medir)
        ['width', 'height'].forEach(function (k) {
            defEn('img', k, function () {
                var c = g.__dashweb_estilo_dado(this, k);
                if (/^-?[\d.]+px$/.test(c)) return Math.round(parseFloat(c));
                var a = parseInt(this.getAttribute(k));
                if (!isNaN(a)) return a;
                // (sin atributo: lo que mide en la página y, si no se ve, el tamaño de la imagen)
                c = this.isConnected ? parseFloat(g.getComputedStyle(this)[k]) : NaN;
                return isNaN(c) ? this[k == 'width' ? 'naturalWidth' : 'naturalHeight'] : Math.round(c);
            }, function (v) { this.setAttribute(k, String(v >>> 0)); });
        });
    })();

    // === Más DOM de WPT (tarea 41d, dom/nodes) ===
    (function () {
        function datos(n) { return n && (n.nodeType == 3 || n.nodeType == 4 || n.nodeType == 7 || n.nodeType == 8); }
        function fuera(n, o) {
            if (o > n.data.length) g.__dashweb_lanzar('IndexSizeError', 'The offset ' + o + ' is greater than the node\'s length (' + n.data.length + ').');
        }
        // CharacterData: substringData, appendData, insertData, deleteData, replaceData (con los Range vivos)
        N.substringData = function (o, k) {
            if (arguments.length < 2) throw new TypeError("Failed to execute 'substringData': 2 arguments required.");
            o = o >>> 0; k = k >>> 0; fuera(this, o);
            return this.data.substr(o, k);
        };
        N.appendData = function (t) {
            if (arguments.length < 1) throw new TypeError("Failed to execute 'appendData': 1 argument required.");
            cambiarDatos(this, this.data.length, 0, String(t));
        };
        N.insertData = function (o, t) {
            if (arguments.length < 2) throw new TypeError("Failed to execute 'insertData': 2 arguments required.");
            o = o >>> 0; fuera(this, o);
            cambiarDatos(this, o, 0, String(t));
        };
        N.deleteData = function (o, k) {
            if (arguments.length < 2) throw new TypeError("Failed to execute 'deleteData': 2 arguments required.");
            o = o >>> 0; k = k >>> 0; fuera(this, o);
            cambiarDatos(this, o, k, '');
        };
        N.replaceData = function (o, k, t) {
            if (arguments.length < 3) throw new TypeError("Failed to execute 'replaceData': 3 arguments required.");
            o = o >>> 0; k = k >>> 0; fuera(this, o);
            cambiarDatos(this, o, k, String(t));
        };
        // (sin length en los nodos: N es también el de los elementos, y un elemento con length parecería una lista a las
        // librerías que miran 'length' in x)
        // ParentNode.replaceChildren (DOM, "replace all"): un solo registro para los observadores, con lo que sale y lo
        // que entra; las comprobaciones, antes de tocar nada
        N.replaceChildren = function () {
            var d = this.nodeType == 9 ? this : this.ownerDocument || document, n = null, k;
            if (arguments.length == 1) n = esNodo(arguments[0]) ? arguments[0] : d.createTextNode(String(arguments[0]));
            else if (arguments.length) {
                n = d.createDocumentFragment();
                for (k = 0; k < arguments.length; k++) n.appendChild(esNodo(arguments[k]) ? arguments[k] : d.createTextNode(String(arguments[k])));
            }
            if (n) g.__dashweb_cabe(this, n);
            var antes = mo_vivos ? hijos(this) : null, nuevos = !mo_vivos || !n ? [] : n.nodeType == 11 ? hijos(n) : [n], mio = mo_callado;
            if (mo_vivos) mo_callado = this;
            try {
                while (this.firstChild) this.removeChild(this.firstChild);
                if (n) this.appendChild(n);
            } finally { mo_callado = mio; }
            if (antes && (antes.length || nuevos.length)) mo_apuntar(this, 'childList', function (x) { x.removedNodes = antes; x.addedNodes = nuevos; });
        };
        // getElementsByTagNameNS: por espacio de nombres y nombre local ("*" vale para cualquiera)
        N.getElementsByTagNameNS = function (ns, local) {
            ns = ns === null || ns === undefined || ns === '' ? null : String(ns);
            local = String(local);
            return __dashweb_coleccion(this, function (e) {
                return (ns === '*' || e.namespaceURI === ns) && (local === '*' || e.localName === local);
            });
        };
        // lookupNamespaceURI, lookupPrefix e isDefaultNamespace (DOM "locate a namespace", con los xmlns de los atributos)
        function elementoDe(n) {
            if (n.nodeType == 1) return n;
            if (n.nodeType == 9) return n.documentElement;
            if (n.nodeType == 10 || n.nodeType == 11) return null;
            return n.parentNode && n.parentNode.nodeType == 1 ? n.parentNode : n.parentElement || null;
        }
        function buscarNs(e, prefijo) {
            for (; e && e.nodeType == 1; e = e.parentNode) {
                if (e.namespaceURI && (e.prefix || null) === prefijo) return e.namespaceURI;
                var v = prefijo === null ? e.getAttribute('xmlns') : e.getAttribute('xmlns:' + prefijo);
                if (v !== null) return v === '' ? null : v;
            }
            return null;
        }
        N.lookupNamespaceURI = function (prefijo) {
            prefijo = prefijo === undefined || prefijo === null || prefijo === '' ? null : String(prefijo);
            if (prefijo === 'xml') return 'http://www.w3.org/XML/1998/namespace';
            if (prefijo === 'xmlns') return 'http://www.w3.org/2000/xmlns/';
            return buscarNs(elementoDe(this), prefijo);
        };
        N.isDefaultNamespace = function (ns) {
            ns = ns === undefined || ns === null || ns === '' ? null : String(ns);
            return this.lookupNamespaceURI(null) === ns;
        };
        N.lookupPrefix = function (ns) {
            ns = ns === undefined || ns === null || ns === '' ? null : String(ns);
            if (ns === null) return null;
            for (var e = elementoDe(this); e && e.nodeType == 1; e = e.parentNode) {
                if (e.namespaceURI === ns && e.prefix) return e.prefix;
                for (var i = 0; i < e.attributes.length; i++) {
                    var a = e.attributes[i];
                    if (/^xmlns:/.test(a.name) && a.value === ns) return a.name.slice(6);
                }
            }
            return null;
        };
        // (DOMImplementation: no se construye; la de cada documento es una; WPT dom/nodes)
        (function () {
            function DOMImplementation() { throw new TypeError('Illegal constructor'); }
            Object.defineProperty(g, 'DOMImplementation', {value: DOMImplementation, writable: true, configurable: true});
            Object.defineProperty(DOMImplementation, Symbol.hasInstance, {value: function (o) {
                return o === document.implementation || (o !== null && typeof o == 'object' && typeof o.createHTMLDocument == 'function' && typeof o.hasFeature == 'function');
            }});
        })();
        interfaz('XMLDocument', function (o) { return o.nodeType == 9 && !!o.contentType && o.contentType != 'text/html' && !o.__dp; });
        // (los de createDocument tienen de prototipo XMLDocument.prototype, que hereda del de document; new Document(),
        // el de document; WPT dom/nodes DOMImplementation-createDocument)
        // (hecho con el primero, sobre el prototipo de los documentos aparte, que no es el de document)
        var protoXml = null;
        var crearDoc = document.implementation.createDocument;
        document.implementation.createDocument = function (ns, q, tipo) {
            if (arguments.length < 2) throw new TypeError("Failed to execute 'createDocument' on 'DOMImplementation': 2 arguments required, but only " + arguments.length + ' present.');
            if (tipo != null && !(typeof tipo == 'object' && tipo.nodeType == 10)) throw new TypeError("Failed to execute 'createDocument' on 'DOMImplementation': parameter 3 is not of type 'DocumentType'.");
            var d = crearDoc.apply(this, arguments);
            if (!protoXml) g.XMLDocument.prototype = protoXml = Object.create(Object.getPrototypeOf(d));
            Object.setPrototypeOf(d, protoXml);
            return d;
        };
        // compareDocumentPosition de dos árboles distintos: desconectados y en un orden fijo entre las dos raíces (un
        // número para cada raíz), el contrario al revés (DOM; WPT dom/nodes)
        (function () {
            var f = N.compareDocumentPosition, raices = new WeakMap(), siguiente = 1;
            if (typeof f != 'function') return;
            function numero(n) {
                while (n.parentNode) n = n.parentNode;
                if (!raices.has(n)) raices.set(n, siguiente++);
                return raices.get(n);
            }
            N.compareDocumentPosition = function (o) {
                if (!esNodo(o)) throw new TypeError("Failed to execute 'compareDocumentPosition': parameter 1 is not of type 'Node'.");
                if (o === this) return 0;
                var a = numero(this), b = numero(o);
                if (a !== b) return 1 + 32 + (b < a ? 2 : 4);
                return f.call(this, o);
            };
        })();
        // createProcessingInstruction: destino con nombre válido y datos sin "?>" (DOM; WPT dom/nodes)
        document.createProcessingInstruction = function (destino, datos) {
            destino = String(destino); datos = String(datos);
            if (!/^[A-Za-z_:\u00C0-\uFFFD][A-Za-z0-9_:.\-\u00B7-\uFFFD]*$/.test(destino))
                g.__dashweb_lanzar('InvalidCharacterError', "The target provided ('" + destino + "') is not a valid name.");
            if (datos.indexOf('?>') >= 0)
                g.__dashweb_lanzar('InvalidCharacterError', "The data provided ('" + datos + "') contains '?>'.");
            var n = __dashweb_instruccion(destino, datos);
            // (su prototipo es el de su destino, que no tiene data: el de los textos)
            var dd = Object.getOwnPropertyDescriptor(proto('#text'), 'data');
            if (dd) Object.defineProperty(n, 'data', dd);
            Object.defineProperty(n, 'length', Object.getOwnPropertyDescriptor(proto('#text'), 'length'));
            if (this && this !== document && this.nodeType == 9)
                try { Object.defineProperty(n, '__doc', {value: this, writable: true, configurable: true}); } catch (e) {}
            return n;
        };
        // createCDATASection: en un documento XML, un texto con nodeType 4; en uno HTML, NotSupportedError (DOM)
        document.createCDATASection = function (datos) {
            datos = String(datos);
            if (!this.contentType || this.contentType == 'text/html') g.__dashweb_lanzar('NotSupportedError', 'This operation is not supported for HTML documents.');
            if (datos.indexOf(']]>') >= 0) g.__dashweb_lanzar('InvalidCharacterError', "String cannot contain ']]>' since that is the end delimiter of a CData section.");
            var n = this.createTextNode(datos);
            Object.defineProperty(n, 'nodeType', {value: 4, configurable: true});
            Object.defineProperty(n, 'nodeName', {value: '#cdata-section', configurable: true});
            return n;
        };
        // rootElement de un documento: su <svg> raíz (SVG), o null
        def('rootElement', function () {
            if (this.nodeType != 9) return undefined;
            var r = this.documentElement;
            return r && r.localName == 'svg' && r.namespaceURI == 'http://www.w3.org/2000/svg' ? r : null;
        });
        def('target', function () { return this.nodeType == 7 ? this.nodeName : undefined; },
            function (v) { Object.defineProperty(this, 'target', {value: v, writable: true, configurable: true}); });
        // prefix de un elemento: null (el de createElementNS con prefijo va en el propio elemento)
        def('prefix', function () { return this.nodeType == 1 ? null : undefined; },
            function (v) { Object.defineProperty(this, 'prefix', {value: v, writable: true, configurable: true}); });
        // ownerDocument de un nodo hecho por otro documento (createElement de uno de createHTMLDocument, de un marco...)
        // mientras está suelto: el que lo hizo (el de C sube por el árbol y, suelto, da la página)
        ['createElement', 'createElementNS', 'createTextNode', 'createComment', 'createDocumentFragment',
         'createProcessingInstruction', 'createCDATASection', 'createAttribute', 'createRange'].forEach(function (k) {
            var f = document[k];
            if (typeof f != 'function') return;
            document[k] = function () {
                var n = f.apply(this, arguments);
                if (this && this !== document && this.nodeType == 9 && n && typeof n == 'object')
                    try { Object.defineProperty(n, '__doc', {value: this, writable: true, configurable: true}); } catch (e) {}
                return n;
            };
        });
        var od = Object.getOwnPropertyDescriptor(N, 'ownerDocument');
        if (od && od.get) Object.defineProperty(N, 'ownerDocument', {configurable: true, get: function () {
            var d = od.get.call(this);
            // (el de la raíz del árbol suelto en que está; lo de una sombra, el de su anfitrión)
            if (d === document && (this.__doc || docInerte)) {
                var r = this;
                for (;;) {
                    while (r.parentNode) r = r.parentNode;
                    if (!esSombra(r)) break;
                    r = r.host;
                }
                if (r.nodeType != 9) return r.__doc || d;
                return r;
            }
            return d;
        }});
        // new Text(), new Comment(), new DocumentFragment(), new Document() (DOM; WPT dom/nodes)
        g.Text.__construir = function (nt, a) { return document.createTextNode(a[0] !== undefined ? String(a[0]) : ''); };
        g.Comment.__construir = function (nt, a) { return document.createComment(a[0] !== undefined ? String(a[0]) : ''); };
        g.DocumentFragment.__construir = function () { return document.createDocumentFragment(); };
        g.Document.__construir = function () {
            var d = document.implementation.createDocument(null, null, null);
            Object.setPrototypeOf(d, Object.getPrototypeOf(protoXml));
            Object.defineProperty(d, 'contentType', {value: 'application/xml', configurable: true});
            return d;
        };
        // (un selector que no vale da un DOMException SyntaxError, no un SyntaxError de JavaScript)
        // (lo de querySelectorAll sigue siendo un Array, con NodeList.prototype: item(); WPT
        // ParentNode-querySelectorAll-scope-change)
        var protoNL = g.NodeList.prototype;
        ['querySelector', 'querySelectorAll', 'matches', 'closest', 'webkitMatchesSelector'].forEach(function (k) {
            var f = N[k];
            if (typeof f != 'function') return;
            N[k] = k == 'querySelectorAll' ? function (s) {
                try { var l = f.call(this, s); Object.setPrototypeOf(l, protoNL); return l; }
                catch (e) {
                    if (e instanceof SyntaxError) g.__dashweb_lanzar('SyntaxError', e.message);
                    throw e;
                }
            } : function (s) {
                try { return f.call(this, s); }
                catch (e) {
                    if (e instanceof SyntaxError) g.__dashweb_lanzar('SyntaxError', e.message);
                    throw e;
                }
            };
        });
        // isSameNode, isEqualNode (DOM: mismo tipo, nombre, espacio de nombres, atributos, datos e hijos iguales) y
        // normalize (junta los textos seguidos y quita los vacíos)
        N.isSameNode = function (o) { return this === o; };
        N.isEqualNode = function igual(o) {
            if (!esNodo(o)) return false;
            var a = this, b = o;
            if (a === b) return true;
            if (a.nodeType !== b.nodeType || a.nodeName !== b.nodeName) return false;
            if (a.nodeType == 1) {
                if (a.namespaceURI !== b.namespaceURI || a.prefix !== b.prefix || a.localName !== b.localName) return false;
                var x = a.attributes, y = b.attributes;
                if (x.length !== y.length) return false;
                for (var i = 0; i < x.length; i++) if (b.getAttribute(x[i].name) !== x[i].value) return false;
            } else if (a.nodeType == 10) {
                if (a.name !== b.name || a.publicId !== b.publicId || a.systemId !== b.systemId) return false;
            } else if (a.nodeType == 3 || a.nodeType == 4 || a.nodeType == 7 || a.nodeType == 8) {
                if (a.data !== b.data) return false;
            }
            var ha = a.childNodes, hb = b.childNodes;
            if (ha.length !== hb.length) return false;
            for (var k = 0; k < ha.length; k++) if (!igual.call(ha[k], hb[k])) return false;
            return true;
        };
        N.normalize = function () {
            var c = this.firstChild;
            while (c) {
                var sig = c.nextSibling;
                if (c.nodeType == 3) {
                    if (c.data === '') { this.removeChild(c); c = sig; continue; }
                    // (los de después, a c; los rangos vivos que estaban en ellos, o entre ellos en el padre, pasan a
                    // c con su sitio; DOM normalize)
                    var t = '', s2 = sig;
                    for (; s2 && s2.nodeType == 3; s2 = s2.nextSibling) t += s2.data;
                    if (t) {
                        var len = c.data.length, p = this;
                        cambiarDatos(c, len, 0, t);
                        for (var cur = sig; cur && cur.nodeType == 3; cur = cur.nextSibling) {
                            var idx = indice(cur);
                            vivos(function (r) {
                                if (r.startContainer === cur) { r.startOffset += len; r.startContainer = c; }
                                if (r.endContainer === cur) { r.endOffset += len; r.endContainer = c; }
                                if (r.startContainer === p && r.startOffset == idx) { r.startContainer = c; r.startOffset = len; }
                                if (r.endContainer === p && r.endOffset == idx) { r.endContainer = c; r.endOffset = len; }
                            });
                            len += cur.data.length;
                        }
                    }
                    while (sig && sig.nodeType == 3) {
                        var mas = sig.nextSibling;
                        this.removeChild(sig);
                        sig = mas;
                    }
                } else if (c.nodeType == 1) c.normalize();
                c = sig;
            }
        };
    })();

    // Al acabar los scripts: DOMContentLoaded y load (como un navegador)
    g.__dashweb_cargado = function () {
        // (los <script> de la página ya los ejecutó dashweb: si el JavaScript los mueve, no otra vez)
        Array.prototype.forEach.call(document.getElementsByTagName('script'), function (s) {
            if (!s.__dashweb_hecho) Object.defineProperty(s, '__dashweb_hecho', {value: true});
        });
        Array.prototype.forEach.call(document.querySelectorAll('iframe, object, frame'), marcoPuesto);
        sombrasDeclaradas(document);
        pon(document, 'readyState', 'interactive');
        despachar(document, new Ev('readystatechange'));
        // (de confianza, y mientras va no se puede volver a despachar; WPT dom/events/Event-dispatch-redispatch)
        var dcl = new Ev('DOMContentLoaded', {bubbles: true});
        confiar(dcl); dcl._despachando = true;
        despachar(document, dcl);
        dcl._despachando = false;
        if (!focoEn) focoEn = document.body;
        enfocarAuto();
        // load, después de lo que DOMContentLoaded haya dejado para luego (el ready de jQuery), de las imágenes (como
        // un navegador; __dashweb_imgs lo pone dashweb, como mucho 60 s) y de las peticiones que ya iban (como mucho
        // 4 s). Hay páginas que ponen su addEventListener('load') tras un await fetch (la barra de noticias de
        // amigatronics.com no se movía bajo la cabecera; tarea 55)
        var desde = Date.now();
        g.setTimeout(function cargar() {
            var t = Date.now() - desde;
            if ((g.__dashweb_imgs > 0 && t < 60000) || (Object.keys(peticiones).length > 0 && t < 4000)) {
                g.setTimeout(cargar, 50);
                return;
            }
            pon(document, 'readyState', 'complete');
            despachar(document, new Ev('readystatechange'));
            // (el atributo onload de <body> es el de window: <body onload="boom()"> de Web Platform Tests; tarea 41b)
            var b = document.body;
            if (typeof g.onload != 'function' && b && b.hasAttribute && b.hasAttribute('onload')) {
                try { g.onload = new Function('event', b.getAttribute('onload')); } catch (e) { console.log('JS: ' + e); }
            }
            enfocarAuto();
            despachar(g, new Ev('load'));
        }, 0);
    };
    // autofocus: el cursor, al primero que lo lleva, si nadie lo ha puesto ya en otro sitio ni se va a un #ancla (HTML,
    // "flush autofocus candidates"); una vez por página
    var yaAuto = false;
    function enfocarAuto() {
        var a = document.activeElement;
        if (yaAuto || (a && a !== document.body) || document.querySelector('dialog[open]')) return;
        if (location.hash.length > 1) { yaAuto = true; return; }
        a = Array.prototype.filter.call(document.querySelectorAll('[autofocus]'), function (e) { return enfocable(e) && !e.closest('dialog, [popover]') && __dashweb_calculado(e, 'display') != 'none'; })[0];
        if (a) { yaAuto = true; a.focus(); }
    }
    // Los avisos de las animaciones y transiciones de CSS (animationstart, animationend, transitionend...): quien los
    // espera (una capa que se quita cuando acaba de esconderse) se quedaba esperando. Solo si alguien los escucha: en sus
    // elementos se mira cada 100 ms, si algo cambio, que animaciones tienen y si cambio alguna propiedad con transicion
    // (lo pintado va por su lado: el valor nuevo ya esta puesto)
    (function () {
        var miran = [], reloj = 0, version = -1, vuelta = 0;
        var TODAS = ['opacity', 'transform', 'visibility', 'height', 'width', 'max-height', 'max-width', 'top', 'right', 'bottom', 'left',
            'margin-top', 'margin-left', 'margin-right', 'margin-bottom', 'padding-top', 'padding-bottom', 'color', 'background-color', 'border-top-color', 'filter', 'font-size'];
        function lista(v) { return String(v || '').split(/\s*,\s*/); }
        function ms(v) { var n = parseFloat(v) || 0; return /ms$/.test(v) ? n : n * 1000; }
        function manda(el, clase, tipo, d) {
            if (!el.isConnected) return;
            d.bubbles = true;
            var ev = new clase(tipo, d);
            Object.defineProperty(ev, 'isTrusted', {value: true});
            el.dispatchEvent(ev);
        }
        // (las de un elemento: nombre, cuando empezo y por donde va)
        function animaciones(el, ahora) {
            var cs = g.getComputedStyle(el), hay = el.isConnected && cs.display != 'none' ? lista(cs.animationName) : [], vivas = el.__animCss || [], nuevas = [];
            var du = lista(cs.animationDuration), de = lista(cs.animationDelay), ve = lista(cs.animationIterationCount), pa = lista(cs.animationPlayState);
            hay.forEach(function (nombre, i) {
                if (!nombre || nombre == 'none') return;
                var a = vivas.filter(function (x) { return x.nombre == nombre && nuevas.indexOf(x) < 0; })[0];
                if (!a) a = {nombre: nombre, t: 0, visto: ahora, fase: 0, vueltas: 0};
                a.dura = ms(du[i % du.length]); a.espera = ms(de[i % de.length]);
                var v = ve[i % ve.length]; a.veces = v == 'infinite' ? Infinity : isNaN(+v) ? 1 : +v;
                a.quieta = pa[i % pa.length] == 'paused';
                nuevas.push(a);
            });
            vivas.forEach(function (a) { if (nuevas.indexOf(a) < 0 && a.fase == 1) manda(el, g.AnimationEvent, 'animationcancel', {animationName: a.nombre, elapsedTime: Math.max(0, a.t - a.espera) / 1000}); });
            Object.defineProperty(el, '__animCss', {value: nuevas, writable: true, configurable: true});
        }
        // cuanto falta para su siguiente aviso (y los que ya tocan)
        function avanza(el, ahora) {
            var falta = Infinity;
            (el.__animCss || []).slice().forEach(function (a) {
                if (!a.quieta) a.t += ahora - a.visto;
                a.visto = ahora;
                var o = (el.__animDesde || []).filter(function (x) { return x.n == a.nombre && x.anim; })[0], h;
                if (o || a.o) {
                    a.o = o = o ? o.anim : a.o;
                    h = o._ef === null ? a.espera + a.dura * a.veces : o.currentTime;
                    if (h === null || o.playState == 'idle') {
                        if (a.fase == 1) manda(el, g.AnimationEvent, 'animationcancel', {animationName: a.nombre, elapsedTime: Math.max(0, a.t - a.espera) / 1000});
                        a.fase = 2;
                        return;
                    }
                    a.t = h; a.quieta = false;
                    falta = 16;
                }
                var fin = a.espera + a.dura * a.veces;
                if (a.fase == 0 && a.t >= a.espera && !(a.quieta && a.t == 0 && a.espera > 0)) {
                    a.fase = 1;
                    manda(el, g.AnimationEvent, 'animationstart', {animationName: a.nombre, elapsedTime: Math.min(a.dura * a.veces, Math.max(0, -a.espera)) / 1000 || 0});
                }
                if (a.fase == 1 && a.t >= fin) {
                    a.fase = 2;
                    manda(el, g.AnimationEvent, 'animationend', {animationName: a.nombre, elapsedTime: a.dura * a.veces / 1000});
                } else if (a.fase == 1 && a.dura > 0) {
                    var v = Math.floor((a.t - a.espera) / a.dura);
                    if (v > a.vueltas) { a.vueltas = v; manda(el, g.AnimationEvent, 'animationiteration', {animationName: a.nombre, elapsedTime: v * a.dura / 1000}); }
                }
                if (a.quieta || a.fase == 2) return;
                falta = Math.min(falta, a.fase == 0 ? a.espera - a.t : Math.min(fin, a.espera + (a.vueltas + 1) * a.dura) - a.t);
            });
            return falta;
        }
        function vale(cs, el) {
            var du = lista(cs.transitionDuration), de = lista(cs.transitionDelay), pr = lista(cs.transitionProperty), r = {}, alguna = false;
            pr.forEach(function (p, i) {
                var d = ms(du[i % du.length]), e = ms(de[i % de.length]);
                if (d + e <= 0) return;
                (p == 'all' ? TODAS : cssPartes(p)).forEach(function (k) { r[k] = {dura: d, espera: e, v: cs.getPropertyValue(k)}; alguna = true; });
            });
            return alguna ? r : null;
        }
        function cssPartes(p) { return p == 'none' ? [] : CSS_ABR[p] ? TODAS.filter(function (k) { return k.indexOf(p) == 0; }) : [p]; }
        // (los valores de llegada: a medias, cada vuelta pareceria un cambio)
        function transiciones(m, ahora) {
            var a = alFinal;
            alFinal = true;
            try { mira(m, ahora); } finally { alFinal = a; }
        }
        // (la que se nota al leer el estilo empieza ahi, no en la vuelta siguiente)
        avisaTr = function (el, k, t) {
            var m = miran.filter(function (x) { return x.n === el && x.que & 2; })[0];
            if (!m) return;
            m.van = m.van.filter(function (x) { return x.k != k || x.va; });
            m.van.push({k: k, t0: t.t0, espera: t.espera, dura: t.dura, fase: 0, nueva: true, va: t});
            if (reloj) clearTimeout(reloj);
            reloj = setTimeout(revisar, 0);
        };
        function mira(m, ahora) {
            var el = m.n, cs = g.getComputedStyle(el), v = el.isConnected && cs.display != 'none' ? vale(cs, el) : null, antes = m.antes;
            m.antes = {};
            // (se guarda lo de todas, tambien sin transicion: la clase que la pone puede llegar con el cambio)
            TODAS.forEach(function (k) { m.antes[k] = v && v[k] ? v[k].v : cs.getPropertyValue(k); });
            if (v) for (var q in v) m.antes[q] = v[q].v;
            if (!antes || !v) return;
            Object.keys(v).forEach(function (k) {
                if (antes[k] === undefined || antes[k] === v[k].v || !cambia(k, antes[k], v[k].v) || m.van.some(function (x) { return x.k == k && x.nueva; })) return;
                m.van = m.van.filter(function (x) {
                    if (x.k != k) return true;
                    manda(el, g.TransitionEvent, 'transitioncancel', {propertyName: k, elapsedTime: Math.max(0, ahora - x.t0 - x.espera) / 1000});
                    return false;
                });
                m.van.push({k: k, t0: ahora, espera: v[k].espera, dura: v[k].dura, fase: 0});
                manda(el, g.TransitionEvent, 'transitionrun', {propertyName: k, elapsedTime: Math.max(0, -v[k].espera) / 1000});
            });
        }
        // (con auto no hay transicion)
        function cambia(k, a, b) { return !(/^(height|width|top|left|right|bottom|max-|margin)/.test(k) && (/^(auto|none)$/.test(a) || /^(auto|none)$/.test(b))); }
        function avanzaTr(m, ahora) {
            var falta = Infinity;
            m.van.slice().forEach(function (x) {
                var t = ahora - x.t0, an = x.va && x.va.anim;
                if (an && (an._ef === null || an.currentTime !== null)) t = an._ef === null ? x.espera + x.dura : an.currentTime;
                // (cortada: por otra, porque se escondio, o con cancel())
                if (x.va && x.va.corte !== undefined || an && an.playState == 'idle') {
                    m.van.splice(m.van.indexOf(x), 1);
                    if (x.nueva) manda(m.n, g.TransitionEvent, 'transitionrun', {propertyName: x.k, elapsedTime: Math.max(0, -x.espera) / 1000});
                    manda(m.n, g.TransitionEvent, 'transitioncancel', {propertyName: x.k, elapsedTime: Math.max(0, (x.t || 0) - x.espera) / 1000});
                    return;
                }
                x.t = t;
                if (an) falta = 16;
                if (x.nueva) { x.nueva = false; manda(m.n, g.TransitionEvent, 'transitionrun', {propertyName: x.k, elapsedTime: Math.max(0, -x.espera) / 1000}); }
                if (x.fase == 0 && t >= x.espera) { x.fase = 1; manda(m.n, g.TransitionEvent, 'transitionstart', {propertyName: x.k, elapsedTime: Math.max(0, -x.espera) / 1000}); }
                if (t >= x.espera + x.dura) {
                    m.van.splice(m.van.indexOf(x), 1);
                    manda(m.n, g.TransitionEvent, 'transitionend', {propertyName: x.k, elapsedTime: x.dura / 1000});
                } else falta = Math.min(falta, (x.fase ? x.espera + x.dura : x.espera) - t);
            });
            return falta;
        }
        function suyos(n) {
            var l = [];
            try { l = Array.prototype.slice.call((n.querySelectorAll ? n : document).querySelectorAll(':-dashweb-animado')); } catch (e) {}
            if (n.nodeType == 1) l.unshift(n);
            return l;
        }
        function revisar() {
            reloj = 0;
            var ahora = __dashweb_reloj(), v = __dashweb_version(), cambio = v !== version, falta = 100;
            version = v;
            miran.slice().forEach(function (m) {
                if (m.que & 1) {
                    if (cambio || !m.an) { m.an = suyos(m.n).concat((m.an || []).filter(function (e) { return e.__animCss && e.__animCss.length; })); m.an = m.an.filter(function (e, i) { return m.an.indexOf(e) == i; }); m.an.forEach(function (e) { animaciones(e, ahora); }); }
                    m.an.forEach(function (e) { if (e.__animVuelta !== vuelta) { Object.defineProperty(e, '__animVuelta', {value: vuelta, writable: true, configurable: true}); falta = Math.min(falta, avanza(e, ahora)); } });
                }
                if (m.que & 2) {
                    if (cambio) transiciones(m, ahora);
                    falta = Math.min(falta, avanzaTr(m, ahora));
                }
            });
            vuelta++;
            // (quien ya no esta en la pagina ni lo sujeta nadie mas)
            if (miran.length > 40) miran = miran.filter(function (m) { return m.n === g || m.n.nodeType == 9 || m.n.isConnected || m.van.length; });
            if (miran.length) reloj = setTimeout(revisar, Math.max(1, falta));
        }
        vigilar = function (n, que) {
            // (las transiciones, en quien escucha; en el documento o la ventana, las de todos serian mirar la pagina entera)
            if (que == 2 && n.nodeType != 1) return;
            var m = miran.filter(function (x) { return x.n === n; })[0];
            if (!m) miran.push(m = {n: n, que: 0, van: [], antes: null, an: null});
            var nuevo = !(m.que & que);
            m.que |= que;
            // (como estaba al ponerse a escuchar: lo de despues ya es un cambio)
            if (nuevo && que == 2) transiciones(m, __dashweb_reloj());
            if (nuevo) version = -1;
            if (!reloj) reloj = setTimeout(revisar, 0);
        };
    })();
    // removeChild de algo que no es hijo: NotFoundError (DOMException), no el RangeError de C; de algo que no es un
    // nodo, TypeError (DOM; WPT dom/nodes Node-removeChild). Por fuera de todo lo que lo envuelve
    (function () {
        var quitar = N.removeChild;
        N.removeChild = function (h) {
            if (!h || !esNodo(h)) throw new TypeError("Failed to execute 'removeChild' on 'Node': parameter 1 is not of type 'Node'.");
            if (h.parentNode !== this) g.__dashweb_lanzar('NotFoundError', "Failed to execute 'removeChild' on 'Node': The node to be removed is not a child of this node.");
            return quitar.call(this, h);
        };
    })();
    // El documento con su prototipo, como en un navegador (createElement y los demás eran propiedades suyas y tapaban
    // lo que un polyfill pone en Document.prototype: el de componentes web de YouTube parchea ahí createElement para
    // dar los elementos propios ya mejorados, y sin eso iron-overlay-backdrop no tenía prepare(); tarea 38)
    (function () {
        var P = Object.create(N);
        Object.getOwnPropertyNames(document).forEach(function (k) {
            var d = Object.getOwnPropertyDescriptor(document, k);
            if (!d.configurable) return;
            Object.defineProperty(P, k, d);
            delete document[k];
        });
        Object.setPrototypeOf(document, P);
        g.Document.prototype = P;
        g.HTMLDocument.prototype = P;
    })();
    sombrasDeclaradas(document);
})(globalThis);
