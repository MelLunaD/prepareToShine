// Brasas que suben y ceniza que cae, en un canvas chico agrandado (se ven pixeladas).
// Cuántas de cada una lo dicen data-brasas y data-ceniza (dependen de la fase).
(function () {
    var canvas = document.querySelector(".fondo-brasas");
    if (!canvas) return;
    // En la portada el tema puede pasar de Shine a Souls con el secreto de los 5 clicks:
    // las brasas arrancan recién cuando el body tiene la clase tema-souls.
    if (!document.body.classList.contains("tema-souls")) {
        var observador = new MutationObserver(function () {
            if (document.body.classList.contains("tema-souls")) {
                observador.disconnect();
                empezar();
            }
        });
        observador.observe(document.body, { attributes: true, attributeFilter: ["class"] });
        return;
    }
    empezar();

    function empezar() {
        var ctx = canvas.getContext("2d");
        var ESCALA = 4, quieto = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
        var celular = innerWidth < 768, w, h, particulas = [];
        var TIPOS = {
            brasa:  { colores: ["#e8833a", "#ffb35c", "#c4502a", "#a3161a"], sube: true },
            ceniza: { colores: ["#6e655a", "#5a5045", "#8c8273", "#4a4238"], sube: false }
        };
        function medir() { w = canvas.width = Math.ceil(innerWidth / ESCALA); h = canvas.height = Math.ceil(innerHeight / ESCALA); }
        function nueva(tipo, cualquierAltura) {
            var t = TIPOS[tipo];
            return { tipo: tipo, x: Math.random() * w,
                     y: cualquierAltura ? Math.random() * h : (t.sube ? h + 2 : -2),
                     v: (t.sube ? 0.08 + Math.random() * 0.18 : 0.06 + Math.random() * 0.12),
                     viento: t.sube ? 0 : 0.05 + Math.random() * 0.08,
                     fase: Math.random() * 6.28, vida: 0.6 + Math.random() * 0.4,
                     c: t.colores[(Math.random() * t.colores.length) | 0], t: Math.random() < 0.3 ? 2 : 1 };
        }
        medir(); addEventListener("resize", medir);
        var factor = celular ? 0.5 : 1;
        ["brasas", "ceniza"].forEach(function (clave) {
            var n = Math.round((parseInt(canvas.dataset[clave], 10) || 0) * factor);
            for (var i = 0; i < n; i++) particulas.push(nueva(clave === "brasas" ? "brasa" : "ceniza", true));
        });
        function dibujar() {
            ctx.clearRect(0, 0, w, h);
            particulas.forEach(function (p, i) {
                var sube = TIPOS[p.tipo].sube;
                p.fase += 0.02;
                p.y += sube ? -p.v : p.v;
                p.x += Math.sin(p.fase) * 0.12 + p.viento;
                if (p.x > w + 2) p.x = -2;
                var alfa = sube ? Math.min(1, (p.y / h) * 1.4) : Math.min(1, (1 - p.y / h) * 2);
                ctx.globalAlpha = Math.max(0, alfa) * p.vida;
                ctx.fillStyle = p.c; ctx.fillRect(p.x | 0, p.y | 0, p.t, p.t);
                if (p.y < -2 || p.y > h + 2) particulas[i] = nueva(p.tipo, false);
            });
            if (!quieto) requestAnimationFrame(dibujar);
        }
        dibujar();
    }
})();
