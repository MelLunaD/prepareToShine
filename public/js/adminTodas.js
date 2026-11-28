// Listado de todas las preguntas (/admin/todas): filtros, páginas y Shine/Die sin recargar
// la página (AJAX). Es el mismo camino que el ranking (public/js/ranking.js):
//   1. fetch() a /admin/todasLista con los mismos parámetros de la URL.
//   2. El servidor devuelve el HTML ya armado con Mustache (adminTodasContenido).
//   3. Se pone adentro de #admin-todas-contenido y la URL de la barra pasa a /admin/todas?...
// Sin JavaScript todo sigue andando: los filtros son un formulario GET y las páginas, links.
(function () {
    var contenido = document.getElementById("admin-todas-contenido");
    if (!contenido) {
        return;
    }

    // Con JS los selects filtran solos al cambiar: el CSS esconde el botón "Filtrar".
    contenido.classList.add("admin-todas-con-js");

    // Para cancelar un pedido viejo si se cambia de filtro antes de que llegue la respuesta.
    var pedidoEnCurso = null;

    // ---------- 1. Pedir la lista al servidor y ponerla en la página ----------

    // query: "modo=die&estado=activa&pagina=3", sin el "?" adelante.
    // historial: "agregar" (cada filtro o página es un paso para el botón atrás),
    // "reemplazar" (mientras se escribe en Buscar: no se llena el historial con cada letra)
    // o null (venimos de los botones atrás/adelante: la URL ya está bien).
    // subir: true al cambiar de página, para volver al principio de la lista.
    function cargar(query, historial, subir) {
        if (pedidoEnCurso) {
            pedidoEnCurso.abort();
        }
        pedidoEnCurso = new AbortController();
        contenido.classList.add("cargando");

        // El navegador manda la cookie de sesión como en cualquier pedido: el Router sabe
        // quién es y solo deja pasar al admin.
        fetch("/admin/todasLista?" + query, { signal: pedidoEnCurso.signal })
            .then(function (respuesta) {
                // Si la sesión venció (o no es admin), el Router redirige: ahí recargamos todo.
                if (!respuesta.ok || respuesta.redirected) {
                    throw new Error("respuesta inesperada");
                }
                return respuesta.text();
            })
            .then(function (html) {
                // Si se estaba escribiendo en Buscar, el campo nuevo sigue con el foco, con lo
                // que haya escrito hasta ahora (pudo seguir escribiendo mientras llegaba esto)
                // y con el cursor en el mismo lugar.
                var buscar = contenido.querySelector("input[name=q]");
                var escribiendo = buscar !== null && document.activeElement === buscar;
                var texto = escribiendo ? buscar.value : null;
                var cursor = escribiendo ? buscar.selectionStart : null;

                contenido.innerHTML = html;

                if (escribiendo) {
                    buscar = contenido.querySelector("input[name=q]");
                    buscar.value = texto;
                    buscar.focus();
                    buscar.setSelectionRange(cursor, cursor);
                }
                contenido.classList.remove("cargando");
                pedidoEnCurso = null;

                // La URL cambia sin recargar: recargar, compartir el link o volver atrás
                // muestran esta misma página del listado.
                if (historial === "agregar") {
                    history.pushState(null, "", "/admin/todas?" + query);
                } else if (historial === "reemplazar") {
                    history.replaceState(null, "", "/admin/todas?" + query);
                }
                if (subir) {
                    contenido.scrollIntoView({ block: "start", behavior: "smooth" });
                }
            })
            .catch(function (error) {
                if (error.name === "AbortError") {
                    return; // lo cancelamos nosotros: ya hay otro pedido en camino
                }
                // Cualquier otro problema (sin conexión, sesión vencida): se recarga normal.
                window.location.href = "/admin/todas?" + query;
            });
    }

    // Arma "modo=shine&estado=activa..." con los campos del formulario, sin los vacíos
    // ("Todos" o "Todas" = no filtrar). Cambiar un filtro o el orden vuelve a la página 1.
    function queryDelFormulario(formulario) {
        var parametros = new URLSearchParams();
        new FormData(formulario).forEach(function (valor, nombre) {
            // "id-asc" es el orden de siempre: no hace falta escribirlo en la URL.
            if (valor !== "" && !(nombre === "orden" && valor === "id-asc")) {
                parametros.append(nombre, valor);
            }
        });
        return parametros.toString();
    }

    // ---------- 2. Escuchar lo que toca el admin ----------
    // Los listeners van en "contenido" (que no se reemplaza) y no en cada link o select
    // (que sí se reemplazan con cada respuesta): el evento "sube" desde lo tocado hasta acá.

    contenido.addEventListener("click", function (evento) {
        // Páginas, Anterior/Siguiente, Shine/Die, "Sacar filtros" y los títulos de la tabla
        // (ordenar por esa columna): todos ya traen su URL.
        // (El texto de cada pregunta sigue siendo un link normal a su detalle).
        var link = evento.target.closest("a.paginador-paso, a.paginador-numero, .admin-modos a, a.admin-todas-limpiar, a.admin-todas-orden");
        if (!link) {
            return;
        }
        evento.preventDefault(); // que el link no recargue la página
        cargar(link.search.slice(1), "agregar", link.matches(".paginador a"));
    });

    contenido.addEventListener("change", function (evento) {
        if (evento.target.matches("[data-filtros-todas] select")) {
            cargar(queryDelFormulario(evento.target.form), "agregar", false);
        }
    });

    // Buscar: pide la lista cuando se deja de escribir por un momento (300 ms), no con cada
    // letra. Así "mario" es un solo pedido y no cinco.
    var esperaBuscar = null;
    contenido.addEventListener("input", function (evento) {
        if (!evento.target.matches("[data-filtros-todas] input[name=q]")) {
            return;
        }
        var formulario = evento.target.form;
        clearTimeout(esperaBuscar);
        esperaBuscar = setTimeout(function () {
            cargar(queryDelFormulario(formulario), "reemplazar", false);
        }, 300);
    });

    contenido.addEventListener("submit", function (evento) {
        if (evento.target.matches("[data-filtros-todas]")) {
            evento.preventDefault();
            clearTimeout(esperaBuscar); // Enter en Buscar: ya mismo, sin esperar
            cargar(queryDelFormulario(evento.target), "agregar", false);
        }
    });

    // Botones atrás/adelante del navegador: la URL ya cambió, se pide la lista de esa URL.
    window.addEventListener("popstate", function () {
        cargar(window.location.search.slice(1), null, false);
    });
})();
