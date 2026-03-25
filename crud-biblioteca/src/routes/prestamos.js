const express = require("express");

function prestamosRoutes(db) {
  const router = express.Router();

  const toInt = (v, d = 0) => {
    const n = Number(v);
    return Number.isFinite(n) ? n : d;
  };

  router.get("/", (req, res) => {
    const estado = String(req.query.estado || "").trim();
    const rows = db.prepare(`SELECT P.ID, P.USUARIO_ID, U.NOMBRE AS USUARIO_NOMBRE, P.FECHA_PRESTAMO, P.ESTADO, P.OBSERVACIONES, (SELECT COUNT(*) FROM PRESTAMO_ITEM PI WHERE PI.PRESTAMO_ID=P.ID) AS ITEMS, (SELECT COUNT(*) FROM PRESTAMO_ITEM PI WHERE PI.PRESTAMO_ID=P.ID AND PI.ESTADO='activo' AND datetime(PI.FECHA_VENCIMIENTO) < datetime('now')) AS VENCIDOS FROM PRESTAMO P JOIN USUARIO U ON U.ID = P.USUARIO_ID WHERE (?='' OR P.ESTADO=?) ORDER BY P.ID DESC;`).all(estado, estado);
    res.json({ ok: true, data: rows });
  });

  router.get("/:id", (req, res) => {
    const id = toInt(req.params.id, 0);
    const prestamo = db.prepare(`SELECT P.ID, P.USUARIO_ID, U.NOMBRE AS USUARIO_NOMBRE, P.FECHA_PRESTAMO, P.ESTADO, P.OBSERVACIONES FROM PRESTAMO P JOIN USUARIO U ON U.ID = P.USUARIO_ID WHERE P.ID=?;`).get(id);
    if (!prestamo) return res.status(404).json({ ok: false, message: "Préstamo no encontrado." });
    const items = db.prepare(`SELECT PI.PRESTAMO_ID, PI.EJEMPLAR_ID, PI.FECHA_VENCIMIENTO, PI.FECHA_DEVOLUCION, PI.ESTADO, PI.CONDICION_DEVOLUCION, PI.MULTA_MXN, J.CODIGO_BARRAS, L.TITULO AS LIBRO_TITULO FROM PRESTAMO_ITEM PI JOIN EJEMPLAR J ON J.ID = PI.EJEMPLAR_ID JOIN EDICION E ON E.ID = J.EDICION_ID JOIN LIBRO L ON L.ID = E.LIBRO_ID WHERE PI.PRESTAMO_ID=? ORDER BY PI.EJEMPLAR_ID DESC;`).all(id);
    res.json({ ok: true, data: { prestamo, items } });
  });

  router.post("/", (req, res) => {
    const { usuario_id, observaciones, items } = req.body || {};
    if (!usuario_id || !Array.isArray(items) || items.length === 0) return res.status(400).json({ ok: false, message: "usuario_id e items[] son requeridos." });

    const createTx = db.transaction(() => {
      const user = db.prepare(`SELECT ID, ACTIVO FROM USUARIO WHERE ID=?;`).get(Number(usuario_id));
      if (!user) throw new Error("USUARIO_NO_EXISTE");
      if (user.ACTIVO !== 1) throw new Error("USUARIO_INACTIVO");

      const insPrestamo = db.prepare(`INSERT INTO PRESTAMO (USUARIO_ID, OBSERVACIONES) VALUES (?,?);`);
      const pInfo = insPrestamo.run(Number(usuario_id), observaciones ?? null);
      const prestamoId = pInfo.lastInsertRowid;

      const insItem = db.prepare(`INSERT INTO PRESTAMO_ITEM (PRESTAMO_ID, EJEMPLAR_ID, FECHA_VENCIMIENTO, ESTADO, MULTA_MXN) VALUES (?,?,?,?,0);`);
      const updEj = db.prepare(`UPDATE EJEMPLAR SET ESTADO='prestado' WHERE ID=?;`);
      const getEj = db.prepare(`SELECT ID, ESTADO FROM EJEMPLAR WHERE ID=?;`);

      for (const it of items) {
        const ejemplarId = Number(it.ejemplar_id);
        const fechaVenc = String(it.fecha_vencimiento || "").trim();
        if (!ejemplarId || !fechaVenc) throw new Error("ITEM_INVALIDO");
        const ej = getEj.get(ejemplarId);
        if (!ej) throw new Error("EJEMPLAR_NO_EXISTE");
        if (String(ej.ESTADO) !== "disponible") throw new Error("EJEMPLAR_NO_DISPONIBLE");

        insItem.run(prestamoId, ejemplarId, fechaVenc, "activo");
        updEj.run(ejemplarId);
      }
      return prestamoId;
    });

    try {
      const prestamoId = createTx();
      res.status(201).json({ ok: true, id: prestamoId });
    } catch (e) {
      if (e.message === "USUARIO_NO_EXISTE") return res.status(400).json({ ok: false, message: "Usuario no existe." });
      if (e.message === "USUARIO_INACTIVO") return res.status(400).json({ ok: false, message: "Usuario inactivo." });
      if (e.message === "EJEMPLAR_NO_DISPONIBLE") return res.status(409).json({ ok: false, message: "Hay un ejemplar no disponible." });
      if (e.message === "ITEM_INVALIDO") return res.status(400).json({ ok: false, message: "Item inválido." });
      throw e;
    }
  });

  router.post("/:id/devolver", (req, res) => {
    const prestamoId = toInt(req.params.id, 0);
    const { ejemplar_id, condicion_devolucion, multa_mxn } = req.body || {};
    const tx = db.transaction(() => {
      const item = db.prepare(`SELECT ESTADO FROM PRESTAMO_ITEM WHERE PRESTAMO_ID=? AND EJEMPLAR_ID=?;`).get(prestamoId, Number(ejemplar_id));
      if (!item) throw new Error("ITEM_NO_EXISTE");
      if (item.ESTADO !== "activo") throw new Error("ITEM_NO_ACTIVO");

      db.prepare(`UPDATE PRESTAMO_ITEM SET ESTADO='devuelto', FECHA_DEVOLUCION=CURRENT_TIMESTAMP, CONDICION_DEVOLUCION=?, MULTA_MXN=? WHERE PRESTAMO_ID=? AND EJEMPLAR_ID=?;`).run(condicion_devolucion ?? null, Number(multa_mxn || 0), prestamoId, Number(ejemplar_id));
      db.prepare(`UPDATE EJEMPLAR SET ESTADO='disponible' WHERE ID=?;`).run(Number(ejemplar_id));

      const open = db.prepare(`SELECT COUNT(*) AS c FROM PRESTAMO_ITEM WHERE PRESTAMO_ID=? AND ESTADO='activo';`).get(prestamoId);
      if (open.c === 0) db.prepare(`UPDATE PRESTAMO SET ESTADO='cerrado' WHERE ID=?;`).run(prestamoId);
    });

    try {
      tx();
      res.json({ ok: true });
    } catch (e) {
      if (e.message === "ITEM_NO_EXISTE") return res.status(404).json({ ok: false, message: "Item no existe." });
      if (e.message === "ITEM_NO_ACTIVO") return res.status(409).json({ ok: false, message: "Item no está activo." });
      throw e;
    }
  });

  return router;
}

module.exports = prestamosRoutes;