const express = require("express");

function ejemplaresRoutes(db) {
  const router = express.Router();

  const toInt = (v, d = 0) => {
    const n = Number(v);
    return Number.isFinite(n) ? n : d;
  };

  router.get("/", (req, res) => {
    const q = String(req.query.q || "").trim();
    const estado = String(req.query.estado || "").trim();
    const rows = db.prepare(`SELECT J.ID, J.EDICION_ID, J.CODIGO_BARRAS, J.UBICACION, J.ESTADO, J.FECHA_ALTA, L.TITULO AS LIBRO_TITULO, E.ISBN_EDICION, ED.NOMBRE AS EDITORIAL_NOMBRE FROM EJEMPLAR J JOIN EDICION E ON E.ID = J.EDICION_ID JOIN LIBRO L ON L.ID = E.LIBRO_ID JOIN EDITORIAL ED ON ED.ID = E.EDITORIAL_ID WHERE (?='' OR J.CODIGO_BARRAS LIKE '%'||?||'%' OR L.TITULO LIKE '%'||?||'%') AND (?='' OR J.ESTADO = ?) ORDER BY J.ID DESC;`).all(q, q, q, estado, estado);
    res.json({ ok: true, data: rows });
  });

  // --- NUEVA RUTA DE DETALLE AQUÍ ---
  router.get(["/:id", "/:id/detail"], (req, res) => {
    const id = toInt(req.params.id, 0);
    if (!id) return res.status(400).json({ ok: false, message: "ID inválido." });
    
    const row = db.prepare(`
      SELECT J.ID, J.EDICION_ID, J.CODIGO_BARRAS, J.UBICACION, J.ESTADO, J.FECHA_ALTA,
        L.TITULO AS LIBRO_TITULO, E.ISBN_EDICION, ED.NOMBRE AS EDITORIAL_NOMBRE
      FROM EJEMPLAR J
      JOIN EDICION E ON E.ID = J.EDICION_ID
      JOIN LIBRO L ON L.ID = E.LIBRO_ID
      JOIN EDITORIAL ED ON ED.ID = E.EDITORIAL_ID
      WHERE J.ID=?;
    `).get(id);
    
    if (!row) return res.status(404).json({ ok: false, message: "Ejemplar no encontrado." });
    res.json({ ok: true, data: row });
  });

  router.get("/lookup", (req, res) => {
    const codigo = String(req.query.codigo || "").trim();
    const row = db.prepare(`SELECT J.ID, J.CODIGO_BARRAS, J.ESTADO, L.TITULO AS LIBRO_TITULO FROM EJEMPLAR J JOIN EDICION E ON E.ID = J.EDICION_ID JOIN LIBRO L ON L.ID = E.LIBRO_ID WHERE J.CODIGO_BARRAS=?;`).get(codigo);
    if (!row) return res.status(404).json({ ok: false, message: "No encontrado" });
    res.json({ ok: true, data: row });
  });

  router.post("/", (req, res) => {
    const { edicion_id, codigo_barras, ubicacion, estado } = req.body || {};
    const info = db.prepare(`INSERT INTO EJEMPLAR (EDICION_ID, CODIGO_BARRAS, UBICACION, ESTADO) VALUES (?,?,?,?);`).run(Number(edicion_id), String(codigo_barras).trim(), ubicacion ?? null, estado ?? "disponible");
    res.status(201).json({ ok: true, id: info.lastInsertRowid });
  });

  router.put("/:id", (req, res) => {
    const id = toInt(req.params.id, 0);
    const { ubicacion, estado } = req.body || {};
    const info = db.prepare(`UPDATE EJEMPLAR SET UBICACION=?, ESTADO=? WHERE ID=?;`).run(ubicacion ?? null, estado ?? "disponible", id);
    res.json({ ok: true, changes: info.changes });
  });

  router.delete("/:id", (req, res) => {
    const id = toInt(req.params.id, 0);
    const info = db.prepare(`DELETE FROM EJEMPLAR WHERE ID=?;`).run(id);
    res.json({ ok: true, changes: info.changes });
  });

  return router;
}

module.exports = ejemplaresRoutes;