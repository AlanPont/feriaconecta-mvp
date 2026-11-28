var $ = function (s) {
  return document.querySelector(s);
};
var esc = function (s) {
  return String(s).replace(/[&<>"]/g, function (c) {
    return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c];
  });
};
var DB_KEY = "fc_db_v5";
var db;
try {
  db = JSON.parse(localStorage.getItem(DB_KEY));
} catch (e) {
  db = null;
}
if (!db || !db.products) db = JSON.parse(JSON.stringify(SEED));

function tile(p) {
  var bg = COL[p.c] || "#F1F5F9";
  var fallback =
    '<span class="mt" style="display:' +
    (p.img ? "none" : "block") +
    '">Sin imagen</span>';
  var img = p.img
    ? '<img src="' +
      esc(p.img) +
      '" alt="' +
      esc(p.n) +
      '" loading="lazy" onerror="this.style.display=\'none\';this.nextElementSibling.style.display=\'block\'">'
    : "";
  return '<div class="tile" style="background:' + bg + '">' + img + fallback + "</div>";
}

function save() {
  try {
    localStorage.setItem(DB_KEY, JSON.stringify(db));
  } catch (e) {}
}

function resetDemo() {
  try {
    localStorage.removeItem(DB_KEY);
  } catch (e) {}
  db = JSON.parse(JSON.stringify(SEED));
  S = { view: "shop", q: "", cat: "Todos", ent: "Todos", sort: "a" };
  DEL = "feria";
  if ($("#q")) $("#q").value = "";
  head();
  main();
  toast("Datos de demostración reiniciados.");
}

var S = { view: "shop", q: "", cat: "Todos", ent: "Todos", sort: "a" };
function user() {
  return (
    db.users.filter(function (u) {
      return u.email === db.session;
    })[0] || null
  );
}
function isHub() {
  var u = user();
  return !!(u && u.role === "hub");
}
function toast(m) {
  var t = $("#toast");
  t.textContent = m;
  t.className = "toast on";
  clearTimeout(toast.h);
  toast.h = setTimeout(function () {
    t.className = "toast";
  }, 2400);
}
function om(h) {
  $("#md").innerHTML =
    '<button class="x" onclick="cm()" aria-label="Cerrar">×</button>' + h;
  $("#ov").className = "ov on";
}
function cm() {
  $("#ov").className = "ov";
}
function go(v) {
  S.view = v;
  if (v === "shop" && !arguments[1] && $("#q")) $("#q").value = S.q;
  head();
  main();
  window.scrollTo(0, 0);
}

function bindSearchControls() {
  var qEl = $("#q");
  var csEl = $("#cs");
  if (qEl && !qEl.dataset.fcBound) {
    qEl.dataset.fcBound = "1";
    qEl.addEventListener("input", function () {
      S.q = qEl.value;
      if (S.view !== "shop") S.view = "shop";
      main();
    });
    qEl.addEventListener("keydown", function (ev) {
      if (ev.key === "Enter") {
        ev.preventDefault();
        S.q = qEl.value;
        if (S.view !== "shop") S.view = "shop";
        main();
      }
    });
  }
  if (csEl && !csEl.dataset.fcBound) {
    csEl.dataset.fcBound = "1";
    csEl.addEventListener("change", function () {
      S.cat = csEl.value;
      if (S.view !== "shop") S.view = "shop";
      head();
      main();
    });
  }
}

function head() {
  var u = user();
  var cntEl = $("#cnt");
  var cartBtn =
    $("#cartBtn") ||
    (cntEl && cntEl.closest ? cntEl.closest("button") : null);
  if (cartBtn) {
    if (isHub()) {
      cartBtn.style.display = "none";
    } else {
      cartBtn.style.display = "";
      var totalQ = db.cart.reduce(function (a, c) {
        return a + c.q;
      }, 0);
      cartBtn.innerHTML = 'Carrito<span class="cnt" id="cnt">' + totalQ + "</span>";
    }
  }
  if ($("#cs")) {
    $("#cs").innerHTML = CATS.map(function (c) {
      return (
        "<option" + (c === S.cat ? " selected" : "") + ">" + esc(c) + "</option>"
      );
    }).join("");
  }
  $("#sess").innerHTML = u
    ? '<span class="mt">Hola, <b>' +
      esc(u.name.split(" ")[0]) +
      '</b></span> <button class="btn g sm" onclick="logout()">Salir</button>'
    : '<button class="btn" onclick="loginM()">Ingresar</button>';

  var n = [["shop", "Tienda"]];
  if (u && u.role === "buyer") n.push(["orders", "Mis Pedidos"]);
  if (u && u.role === "seller") n.push(["seller", "Mi Tienda"]);
  if (u && u.role === "hub") n.push(["hub", "Punto Market B"]);
  $("#nav").innerHTML = n
    .map(function (x) {
      return (
        '<button class="' +
        (S.view === x[0] ? "on" : "") +
        '" onclick="go(\'' +
        x[0] +
        "')\">" +
        x[1] +
        "</button>"
      );
    })
    .join("");
  bindSearchControls();
}

function demoFooter() {
  return (
    '<div style="margin-top:36px;padding-top:14px;border-top:1px solid rgba(15,23,42,.08);display:flex;justify-content:space-between;align-items:center;gap:12px;flex-wrap:wrap">' +
    '<span class="mt">Prototipo FeriaConecta · Semana E Cochabamba</span>' +
    '<button class="btn g sm" onclick="resetDemo()">Reiniciar demo</button>' +
    "</div>"
  );
}

function main() {
  var u = user(),
    v = S.view;
  if (v === "orders" && (!u || u.role !== "buyer")) v = S.view = "shop";
  if (v === "seller" && (!u || u.role !== "seller")) v = S.view = "shop";
  if (v === "hub" && (!u || u.role !== "hub")) v = S.view = "shop";
  var body =
    v === "shop"
      ? shop()
      : v === "orders"
        ? orders()
        : v === "hub"
          ? hub()
          : seller();
  $("#app").innerHTML = body + demoFooter();
}

/* ---------- TIENDA ---------- */
function shop() {
  var q = S.q.toLowerCase(),
    L = db.products.filter(function (p) {
      return (
        (S.cat === "Todos" || p.c === S.cat) &&
        (S.ent === "Todos" || p.en.indexOf(S.ent) > -1) &&
        (!q || (p.n + " " + p.d + " " + p.s).toLowerCase().indexOf(q) > -1)
      );
    });
  if (S.sort === "d")
    L.sort(function (a, b) {
      return b.p - a.p;
    });
  else
    L.sort(function (a, b) {
      return a.p - b.p;
    });

  var h =
    "<h1>FeriaConecta · Cochabamba</h1>" +
    '<div class="trust"><span>Pago retenido en garantía</span><span>Tiendas verificadas</span><span>Feria Semana E y Market B</span></div>' +
    '<div class="bar">' +
    CATS.map(function (c) {
      return (
        '<button class="chip' +
        (S.cat === c ? " on" : "") +
        '" onclick="S.cat=\'' +
        esc(c) +
        "';head();main()\">" +
        esc(c) +
        "</button>"
      );
    }).join("") +
    "</div>" +
    '<div class="bar"><select aria-label="Modalidad de entrega" onchange="S.ent=this.value;main()"><option value="Todos">Entrega: todas</option><option value="feria"' +
    (S.ent === "feria" ? " selected" : "") +
    ">" +
    esc(ENT.feria) +
    '</option><option value="market"' +
    (S.ent === "market" ? " selected" : "") +
    ">" +
    esc(ENT.market) +
    "</option></select>" +
    '<select aria-label="Ordenar por precio" onchange="S.sort=this.value;main()"><option value="a"' +
    (S.sort === "a" ? " selected" : "") +
    '>Precio: menor a mayor</option><option value="d"' +
    (S.sort === "d" ? " selected" : "") +
    '>Precio: mayor a menor</option></select><span class="mt">' +
    L.length +
    " productos</span></div>";

  if (!L.length) return h + '<div class="empty">Sin resultados.</div>';
  return (
    h +
    '<div class="grid">' +
    L.map(function (p) {
      return (
        '<div class="card" tabindex="0" onclick="prodM(' +
        p.id +
        ')" onkeydown="if(event.key===\'Enter\')prodM(' +
        p.id +
        ')">' +
        tile(p) +
        '<div class="cb">' +
        '<div class="nm">' +
        esc(p.n) +
        '</div><div class="pr">Bs ' +
        p.p +
        '</div><div class="mt">' +
        esc(p.s) +
        '</div><span class="bd">Verificada (CI + QR)</span>' +
        '<div class="mt">' +
        esc(p.c) +
        " · Stock: " +
        p.st +
        '</div><div class="mt">' +
        esc(p.t) +
        "</div></div></div>"
      );
    }).join("") +
    "</div>"
  );
}

function prodM(id) {
  var p = db.products.filter(function (x) {
      return x.id === id;
    })[0],
    s = db.stores[p.s] || { ot: 90, v: "CI + QR" };
  var buyAction = isHub()
    ? '<p class="mt">Perfil de paquetería: solo visualización.</p>'
    : '<button class="btn" style="width:100%" ' +
      (p.st < 1 ? "disabled" : "") +
      ' onclick="add(' +
      p.id +
      ')">' +
      (p.st < 1 ? "Sin stock" : "Agregar al carrito") +
      "</button>";

  om(
    "" +
      tile(p) +
      "<h2>" +
      esc(p.n) +
      '</h2><div class="pr">Bs ' +
      p.p +
      "</div><p>" +
      esc(p.d) +
      "</p>" +
      '<p class="mt">Tienda: <b>' +
      esc(p.s) +
      "</b> · Verificación: " +
      esc(s.v) +
      "<br>Puntualidad: <b>" +
      s.ot +
      "%</b> · Stock: " +
      p.st +
      "<br>Disponibilidad: " +
      esc(p.t) +
      "<br>Puntos permitidos: " +
      p.en
        .map(function (k) {
          return ENT[k];
        })
        .join(" / ") +
      "</p>" +
      buyAction
  );
}

function add(id) {
  if (isHub()) {
    toast("El perfil de paquetería no puede realizar compras.");
    return;
  }
  var u = user();
  if (u && u.role !== "buyer") {
    toast("Ingresa como comprador para comprar.");
    return;
  }
  var p = db.products.filter(function (x) {
      return x.id === id;
    })[0],
    c = db.cart.filter(function (x) {
      return x.id === id;
    })[0];
  if ((c ? c.q : 0) + 1 > p.st) {
    toast("Stock máximo alcanzado.");
    return;
  }
  if (c) c.q++;
  else db.cart.push({ id: id, q: 1 });
  save();
  head();
  cm();
  toast("Agregado: " + p.n);
}

/* ---------- CARRITO / PAGO ---------- */
var DEL = "feria";
function getCartDeliverySupport() {
  var prods = db.cart
    .map(function (c) {
      return db.products.filter(function (x) {
        return x.id === c.id;
      })[0];
    })
    .filter(Boolean);
  var canFeria = prods.every(function (p) {
    return Array.isArray(p.en) && p.en.indexOf("feria") > -1;
  });
  var canMarket = prods.every(function (p) {
    return Array.isArray(p.en) && p.en.indexOf("market") > -1;
  });
  return { prods: prods, canFeria: canFeria, canMarket: canMarket };
}

function cartM() {
  if (isHub()) {
    toast("El perfil de paquetería no tiene acceso a compras.");
    return;
  }
  if (!db.cart.length) {
    om('<h2>Tu carrito</h2><div class="empty">Carrito vacío.</div>');
    return;
  }
  var sup = getCartDeliverySupport();
  if (DEL === "feria" && !sup.canFeria && sup.canMarket) DEL = "market";
  if (DEL === "market" && !sup.canMarket && sup.canFeria) DEL = "feria";

  var sub = 0,
    h = "<h2>Tu carrito</h2>";
  db.cart.forEach(function (c) {
    var p = db.products.filter(function (x) {
      return x.id === c.id;
    })[0];
    sub += p.p * c.q;
    h +=
      '<div class="ci"><div style="flex:1"><div class="nm">' +
      esc(p.n) +
      '</div><div class="mt">' +
      esc(p.s) +
      " · Bs " +
      p.p +
      " · " +
      esc(p.t) +
      '</div></div><span class="qt"><button onclick="qty(' +
      c.id +
      ',-1)" aria-label="Menos">−</button> ' +
      c.q +
      ' <button onclick="qty(' +
      c.id +
      ',1)" aria-label="Más">+</button></span></div>';
  });

  var stores = [];
  db.cart.forEach(function (c) {
    var s = db.products.filter(function (x) {
      return x.id === c.id;
    })[0].s;
    if (stores.indexOf(s) < 0) stores.push(s);
  });

  var validSelection =
    (DEL === "feria" && sup.canFeria) || (DEL === "market" && sup.canMarket);
  var ship = validSelection && DEL === "market" ? 5 * stores.length : 0;

  var aviso = "";
  if (!sup.canFeria && !sup.canMarket) {
    aviso =
      '<p class="mt" style="color:var(--okt)">Los productos de tu carrito no comparten un mismo punto de entrega. Separa los pedidos por modalidad.</p>';
  }

  h +=
    '<h2 style="margin-top:18px">Punto de entrega</h2>' +
    aviso +
    '<label class="opt" style="opacity:' +
    (sup.canFeria ? "1" : "0.55") +
    '"><input type="radio" name="d" ' +
    (!sup.canFeria ? "disabled " : "") +
    (DEL === "feria" && sup.canFeria ? "checked" : "") +
    ' onchange="DEL=\'feria\';cartM()"><span><b>Retiro en Feria Semana E</b><br><span class="mt">' +
    (sup.canFeria
      ? "Bs 0 · Valida el vendedor"
      : "No disponible para todos los productos del carrito") +
    "</span></span></label>" +
    '<label class="opt" style="opacity:' +
    (sup.canMarket ? "1" : "0.55") +
    '"><input type="radio" name="d" ' +
    (!sup.canMarket ? "disabled " : "") +
    (DEL === "market" && sup.canMarket ? "checked" : "") +
    ' onchange="DEL=\'market\';cartM()"><span><b>Paquetería Céntrica tipo Market B</b><br><span class="mt">' +
    (sup.canMarket
      ? "Bs 5 por tienda · Valida el intermediario al recoger"
      : "No disponible para todos los productos del carrito") +
    "</span></span></label>" +
    '<div class="tot"><span>Subtotal</span><span>Bs ' +
    sub +
    '</span></div><div class="tot"><span>Custodia</span><span>Bs ' +
    ship +
    '</span></div><div class="tot b"><span>Total</span><span>Bs ' +
    (sub + ship) +
    "</span></div>" +
    '<button class="btn" style="width:100%;margin-top:14px" ' +
    (!validSelection ? "disabled" : "") +
    ' onclick="checkout()">Pagar con QR</button>';
  om(h);
}

function qty(id, d) {
  var c = db.cart.filter(function (x) {
      return x.id === id;
    })[0],
    p = db.products.filter(function (x) {
      return x.id === id;
    })[0];
  c.q += d;
  if (c.q > p.st) {
    c.q = p.st;
    toast("Stock máximo alcanzado.");
  }
  if (c.q < 1)
    db.cart = db.cart.filter(function (x) {
      return x.id !== id;
    });
  save();
  head();
  cartM();
}

function checkout() {
  if (isHub()) {
    toast("El perfil de paquetería no puede comprar.");
    return;
  }
  var sup = getCartDeliverySupport();
  var validSelection =
    (DEL === "feria" && sup.canFeria) || (DEL === "market" && sup.canMarket);
  if (!validSelection) {
    toast("Elige un punto de entrega compatible con tus productos.");
    return;
  }
  var u = user();
  if (!u) {
    loginM("Ingresa como comprador para continuar.");
    return;
  }
  if (u.role !== "buyer") {
    toast("Usa una cuenta de comprador para pagar.");
    return;
  }
  var by = {};
  db.cart.forEach(function (c) {
    var p = db.products.filter(function (x) {
      return x.id === c.id;
    })[0];
    (by[p.s] = by[p.s] || []).push({
      pid: p.id,
      n: p.n,
      p: p.p,
      q: c.q,
    });
    p.st -= c.q;
  });
  var ids = [];
  Object.keys(by).forEach(function (s) {
    var sub = by[s].reduce(function (a, i) {
        return a + i.p * i.q;
      }, 0),
      sh = DEL === "market" ? 5 : 0;
    db.seq++;
    var o = {
      id: "#FC-" + db.seq,
      buyer: u.email,
      bname: u.name,
      store: s,
      items: by[s],
      del: DEL,
      ship: sh,
      total: sub + sh,
      status: "pending",
      hubReady: false,
      code: null,
    };
    db.orders.push(o);
    ids.push(o.id);
  });
  db.cart = [];
  save();
  head();
  payM(ids);
}

function qrSvg() {
  var n = 25,
    r = [],
    seed = 7,
    i,
    j,
    f = function (x, y) {
      return (x < 8 && y < 8) || (x > 16 && y < 8) || (x < 8 && y > 16);
    };
  function rnd() {
    seed = (seed * 9301 + 49297) % 233280;
    return seed / 233280;
  }
  for (i = 0; i < n; i++)
    for (j = 0; j < n; j++) {
      if (f(i, j)) {
        var a = i > 16 ? i - 17 : i,
          b = j > 16 ? j - 17 : j,
          on =
            a === 0 ||
            a === 6 ||
            b === 0 ||
            b === 6 ||
            (a > 1 && a < 5 && b > 1 && b < 5);
        if (a < 7 && b < 7 && on)
          r.push('<rect x="' + i + '" y="' + j + '" width="1" height="1"/>');
      } else if (rnd() > 0.5)
        r.push('<rect x="' + i + '" y="' + j + '" width="1" height="1"/>');
    }
  return (
    '<svg class="qr" viewBox="-1 -1 27 31" role="img" aria-label="QR simulado"><rect x="-1" y="-1" width="27" height="31" fill="#fff"/><g fill="#0F172A">' +
    r.join("") +
    '</g><text x="12.5" y="28" font-size="1.7" text-anchor="middle" fill="#E11D48" font-family="sans-serif" font-weight="700">QR SIMULADO - DEMO</text></svg>'
  );
}

function payM(ids) {
  var os = db.orders.filter(function (o) {
      return ids.indexOf(o.id) > -1;
    }),
    t = os.reduce(function (a, o) {
      return a + o.total;
    }, 0);
  om(
    "<h2>Pago por QR</h2><div class=\"mt\">Pedido(s): <b>" +
      ids.join(", ") +
      "</b></div>" +
      qrSvg() +
      '<div class="tot b"><span>Total a pagar</span><span>Bs ' +
      t +
      "</span></div>" +
      '<label class="mt">Comprobante (opcional)</label><input class="in" type="file" accept="image/*" style="margin:6px 0 14px">' +
      '<button class="btn ok" style="width:100%" onclick="paid(\'' +
      ids.join("|") +
      "')\">Simular Pago Exitoso</button>" +
      '<button class="btn g" style="width:100%;margin-top:8px" onclick="cm();go(\'orders\')">Pagar después</button>'
  );
}

function paid(s) {
  s.split("|").forEach(function (id) {
    var o = db.orders.filter(function (x) {
      return x.id === id;
    })[0];
    if (o && o.status === "pending") {
      o.status = "held";
      o.code = String(1000 + Math.floor(Math.random() * 9000));
    }
  });
  save();
  cm();
  go("orders");
  toast("Pago retenido en garantía.");
}

/* ---------- COMPRADOR ---------- */
var ST = {
  pending: ["Pendiente de pago", "w"],
  held: ["Pago Retenido", ""],
  done: ["Entregado", ""],
  disputed: ["En disputa / Reembolso", "w"],
};

function disputeOrder(id) {
  var o = db.orders.filter(function (x) {
    return x.id === id;
  })[0];
  if (!o || o.status !== "held") return;
  o.status = "disputed";
  o.items.forEach(function (item) {
    var p = db.products.filter(function (x) {
      return x.id === item.pid;
    })[0];
    if (p) p.st += item.q;
  });
  save();
  main();
  toast("Incidencia registrada. Fondos congelados para reembolso.");
}

function orders() {
  var u = user(),
    L = db.orders
      .filter(function (o) {
        return o.buyer === u.email;
      })
      .reverse();
  var h = "<h1>Mis Pedidos</h1>";
  if (!L.length) return h + '<div class="empty">Sin pedidos todavía.</div>';
  return (
    h +
    L.map(function (o) {
      var stInfo = ST[o.status] || ["Estado", ""];
      var destino =
        o.del === "market" ? "Intermediario Market B" : "Vendedor en feria";
      return (
        '<div class="pan"><div class="row"><b>' +
        o.id +
        " · " +
        esc(o.store) +
        '</b><span class="bd' +
        (stInfo[1] ? " " + stInfo[1] : "") +
        '">' +
        stInfo[0] +
        '</span></div><p class="mt">' +
        o.items
          .map(function (i) {
            return esc(i.n) + " × " + i.q;
          })
          .join("<br>") +
        "<br>" +
        esc(ENT[o.del]) +
        " · Total Bs " +
        o.total +
        "</p>" +
        (o.status === "held"
          ? '<div class="mt">Código de único uso (entregar a ' +
            destino +
            ')</div><div class="code">' +
            o.code +
            '</div><button class="btn g sm" style="margin-top:10px" onclick="disputeOrder(\'' +
            o.id +
            "')\">Reportar problema / Reembolso</button>"
          : "") +
        (o.status === "disputed"
          ? '<div class="mt">Pago congelado en garantía. El código de entrega quedó anulado y el stock se repuso.</div>'
          : "") +
        (o.status === "pending"
          ? '<button class="btn sm" onclick="payM([\'' +
            o.id +
            "'])\">Pagar ahora</button>"
          : "") +
        "</div>"
      );
    }).join("")
  );
}

/* ---------- VENDEDOR ---------- */
function seller() {
  var u = user(),
    L = db.orders
      .filter(function (o) {
        return o.store === u.store && o.status !== "pending";
      })
      .reverse();
  var held = 0,
    rel = 0;
  L.forEach(function (o) {
    var sub = o.total - o.ship;
    if (o.status === "held") held += sub;
    if (o.status === "done") rel += sub * 0.92;
  });
  var h =
    "<h1>" +
    esc(u.store) +
    '</h1><div class="mets"><div class="met"><span class="mt">Saldo retenido</span><b>Bs ' +
    held.toFixed(2) +
    '</b></div><div class="met"><span class="mt">Saldo liberado (-8%)</span><b>Bs ' +
    rel.toFixed(2) +
    '</b></div><div class="met"><span class="mt">Pedidos</span><b>' +
    L.length +
    "</b></div></div><h2>Pedidos</h2>";
  if (!L.length) h += '<div class="empty">Sin pedidos pagados.</div>';
  h += L.map(function (o) {
    var isMarket = o.del === "market";
    var badge =
      o.status === "done"
        ? "Entregado"
        : o.status === "disputed"
          ? "En disputa"
          : isMarket
            ? o.hubReady
              ? "En Market B"
              : "Llevar a Market B"
            : "Listo para entregar";
    var act = "";
    if (o.status === "held") {
      if (isMarket) {
        act = o.hubReady
          ? '<div class="mt">Registrado en Market B. Valida el intermediario al entregar.</div>'
          : '<button class="btn sm" onclick="marcarMarket(\'' +
            o.id +
            "')\">Marcar depositado en Market B</button>";
      } else {
        act =
          '<div class="row" style="justify-content:flex-start"><input class="in" id="cv' +
          o.id.slice(4) +
          '" inputmode="numeric" maxlength="4" placeholder="Código de 4 dígitos" style="max-width:200px"><button class="btn ok" onclick="validar(\'' +
          o.id +
          "','cv')\">Validar código</button></div>";
      }
    }
    return (
      '<div class="pan"><div class="row"><b>' +
      o.id +
      " · " +
      esc(o.bname) +
      '</b><span class="bd' +
      (o.status === "held" || o.status === "disputed" ? " w" : "") +
      '">' +
      badge +
      '</span></div><p class="mt">' +
      o.items
        .map(function (i) {
          return esc(i.n) + " × " + i.q;
        })
        .join("<br>") +
      "<br>" +
      esc(ENT[o.del]) +
      " · Bs " +
      (o.total - o.ship) +
      "</p>" +
      act +
      "</div>"
    );
  }).join("");

  h +=
    '<h2 style="margin-top:30px">Nuevo producto</h2><div class="pan"><div class="fm">' +
    '<input id="pn" placeholder="Nombre" aria-label="Nombre"><input id="pp" type="number" min="1" placeholder="Precio Bs" aria-label="Precio">' +
    '<select id="pc" aria-label="Categoría">' +
    CATS.slice(1)
      .map(function (c) {
        return "<option>" + esc(c) + "</option>";
      })
      .join("") +
    '</select><input id="ps" type="number" min="1" placeholder="Stock" aria-label="Stock">' +
    '<input id="pt" placeholder="Disponibilidad (ej. Listo en 24 h)" aria-label="Disponibilidad">' +
    '<input id="pd" placeholder="Descripción" aria-label="Descripción">' +
    '<input id="pi" placeholder="Ruta o enlace de imagen" aria-label="Ruta imagen">' +
    '<label class="mt">Archivo de imagen <input id="pf" type="file" accept="image/*"></label></div>' +
    '<button class="btn" style="margin-top:14px" onclick="publish()">Publicar</button></div>';
  return h;
}

function marcarMarket(id) {
  var o = db.orders.filter(function (x) {
    return x.id === id;
  })[0];
  if (!o) return;
  o.hubReady = true;
  save();
  main();
  toast("Registrado en Market B.");
}

/* ---------- INTERMEDIARIO MARKET B ---------- */
function hub() {
  var u = user(),
    L = db.orders
      .filter(function (o) {
        return o.del === "market" && o.status !== "pending";
      })
      .reverse();
  var pendingHub = L.filter(function (o) {
    return o.status === "held";
  }).length;
  var doneHub = L.filter(function (o) {
    return o.status === "done";
  }).length;
  var h =
    "<h1>" +
    esc(u.name) +
    '</h1><div class="mets"><div class="met"><span class="mt">Por entregar</span><b>' +
    pendingHub +
    '</b></div><div class="met"><span class="mt">Entregados</span><b>' +
    doneHub +
    "</b></div></div>";
  if (!L.length)
    return h + '<div class="empty">Sin pedidos de paquetería.</div>';
  return (
    h +
    L.map(function (o) {
      return (
        '<div class="pan"><div class="row"><b>' +
        o.id +
        " · " +
        esc(o.store) +
        '</b><span class="bd' +
        (o.status === "held" || o.status === "disputed" ? " w" : "") +
        '">' +
        (o.status === "done"
          ? "Entregado"
          : o.status === "disputed"
            ? "En disputa"
            : o.hubReady
              ? "Listo para entregar"
              : "Esperando al vendedor") +
        '</span></div><p class="mt">Comprador: <b>' +
        esc(o.bname) +
        "</b><br>" +
        o.items
          .map(function (i) {
            return esc(i.n) + " × " + i.q;
          })
          .join("<br>") +
        "<br>Neto vendedor (-8%): Bs " +
        ((o.total - o.ship) * 0.92).toFixed(2) +
        "</p>" +
        (o.status === "held"
          ? '<div class="row" style="justify-content:flex-start"><input class="in" id="ch' +
            o.id.slice(4) +
            '" inputmode="numeric" maxlength="4" placeholder="Código de 4 dígitos" style="max-width:210px"><button class="btn ok" onclick="validar(\'' +
            o.id +
            "','ch')\">Confirmar entrega</button></div>"
          : "") +
        "</div>"
      );
    }).join("")
  );
}

function validar(id, prefix) {
  var o = db.orders.filter(function (x) {
      return x.id === id;
    })[0],
    el = $("#" + (prefix || "cv") + id.slice(4));
  if (!o || !el) return;
  if (el.value.trim() === o.code) {
    o.status = "done";
    save();
    main();
    toast("Entrega confirmada.");
  } else {
    toast("Código incorrecto.");
    el.focus();
  }
}

function publish() {
  var u = user(),
    n = $("#pn").value.trim(),
    p = +$("#pp").value,
    s = +$("#ps").value;
  if (!n || !(p > 0) || !(s > 0)) {
    toast("Completa nombre, precio y stock.");
    return;
  }
  function fin(img) {
    db.products.unshift({
      id: Date.now(),
      img: img || "",
      n: n,
      p: p,
      c: $("#pc").value,
      s: u.store,
      st: s,
      en: ["feria", "market"],
      t: $("#pt").value.trim() || "Entrega coordinada",
      d: $("#pd").value.trim() || "Producto de " + u.store + ".",
    });
    save();
    main();
    toast("Publicado: " + n);
  }
  var f = $("#pf").files[0];
  if (f) {
    var r = new FileReader();
    r.onload = function () {
      var im = new Image();
      im.onload = function () {
        var k = Math.min(1, 500 / im.width),
          cv = document.createElement("canvas");
        cv.width = im.width * k;
        cv.height = im.height * k;
        cv.getContext("2d").drawImage(im, 0, 0, cv.width, cv.height);
        fin(cv.toDataURL("image/jpeg", 0.8));
      };
      im.src = r.result;
    };
    r.readAsDataURL(f);
  } else fin($("#pi").value.trim());
}

/* ---------- SESIÓN ---------- */
function loginM(msg) {
  om(
    "<h2>Ingresar</h2>" +
      (msg ? '<p class="mt">' + esc(msg) + "</p>" : "") +
      '<input class="in" id="le" type="email" placeholder="Correo" aria-label="Correo" style="margin-bottom:10px"><input class="in" id="lp" type="password" placeholder="Contraseña" aria-label="Contraseña" style="margin-bottom:12px" onkeydown="if(event.key===\'Enter\')login()">' +
      '<button class="btn" style="width:100%" onclick="login()">Ingresar</button>' +
      '<div class="demo"><b class="mt">Cuentas demo</b>' +
      db.users
        .map(function (u) {
          var rol =
            u.role === "buyer"
              ? "Comprador"
              : u.role === "hub"
                ? "Paquetería Market B"
                : "Vendedor";
          return (
            '<button class="btn g" onclick="login(\'' +
            esc(u.email) +
            "','" +
            esc(u.pass) +
            "')\">" +
            rol +
            " · " +
            esc(u.name) +
            "</button>"
          );
        })
        .join("") +
      "</div>"
  );
}

function login(e, p) {
  e = e || $("#le").value.trim().toLowerCase();
  p = p || $("#lp").value;
  var u = db.users.filter(function (x) {
    return x.email === e && x.pass === p;
  })[0];
  if (!u) {
    toast("Datos incorrectos.");
    return;
  }
  db.session = u.email;
  save();
  cm();
  S.view = u.role === "seller" ? "seller" : u.role === "hub" ? "hub" : "shop";
  head();
  main();
}

function logout() {
  db.session = null;
  save();
  S.view = "shop";
  head();
  main();
}

head();
main();