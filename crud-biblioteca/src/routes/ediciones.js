const express = require("express");

function edicionesRoutes(db) {
  const router = express.Router();

  const toInt = (v, d = 0) => {
    const n = Number(v);
    return Number.isFinite(n) ? n : d;
  };

  router.get("/", (req, res) => {
    const libroId = toInt(req.query.libro_id, 0);
    const rows = db.prepare(`SELECT E.ID, E.LIBRO_ID, E.EDITORIAL_ID, E.NUM_EDICION, E.FECHA_LANZAMIENTO, E.LUGAR_PUBLICACION, E.ISBN_EDICION, L.TITULO AS LIBRO_TITULO, ED.NOMBRE AS EDITORIAL_NOMBRE FROM EDICION E JOIN LIBRO L ON L.ID = E.LIBRO_ID JOIN EDITORIAL ED ON ED.ID = E.EDITORIAL_ID WHERE (?=0 OR E.LIBRO_ID=?) ORDER BY E.ID DESC;`).all(libroId, libroId);
    res.json({ ok: true, data: rows });
  });

  // --- NUEVA RUTA DE DETALLE AQUÍ ---
  router.get(["/:id", "/:id/detail"], (req, res) => {
    const id = toInt(req.params.id, 0);
    if (!id) return res.status(400).json({ ok: false, message: "ID inválido." });
    
    const row = db.prepare(`
      SELECT E.ID, E.LIBRO_ID, E.EDITORIAL_ID, E.NUM_EDICION, E.FECHA_LANZAMIENTO, E.LUGAR_PUBLICACION, E.ISBN_EDICION,
        L.TITULO AS LIBRO_TITULO, ED.NOMBRE AS EDITORIAL_NOMBRE
      FROM EDICION E
      JOIN LIBRO L ON L.ID = E.LIBRO_ID
      JOIN EDITORIAL ED ON ED.ID = E.EDITORIAL_ID
      WHERE E.ID=?;
    `).get(id);
    
    if (!row) return res.status(404).json({ ok: false, message: "Edición no encontrada." });
    res.json({ ok: true, data: row });
  });

  router.post("/", (req, res) => {
    const { libro_id, editorial_id, num_edicion, fecha_lanzamiento, lugar_publicacion, isbn_edicion } = req.body || {};
    const info = db.prepare(`INSERT INTO EDICION (LIBRO_ID, EDITORIAL_ID, NUM_EDICION, FECHA_LANZAMIENTO, LUGAR_PUBLICACION, ISBN_EDICION) VALUES (?,?,?,?,?,?);`).run(Number(libro_id), Number(editorial_id), num_edicion ?? null, fecha_lanzamiento ?? null, lugar_publicacion ?? null, isbn_edicion ?? null);
    res.status(201).json({ ok: true, id: info.lastInsertRowid });
  });

  router.put("/:id", (req, res) => {
    const id = toInt(req.params.id, 0);
    const { libro_id, editorial_id, num_edicion, fecha_lanzamiento, lugar_publicacion, isbn_edicion } = req.body || {};
    const info = db.prepare(`UPDATE EDICION SET LIBRO_ID=?, EDITORIAL_ID=?, NUM_EDICION=?, FECHA_LANZAMIENTO=?, LUGAR_PUBLICACION=?, ISBN_EDICION=? WHERE ID=?;`).run(Number(libro_id), Number(editorial_id), num_edicion ?? null, fecha_lanzamiento ?? null, lugar_publicacion ?? null, isbn_edicion ?? null, id);
    res.json({ ok: true, changes: info.changes });
  });

  router.delete("/:id", (req, res) => {
    const id = toInt(req.params.id, 0);
    const info = db.prepare(`DELETE FROM EDICION WHERE ID=?;`).run(id);
    res.json({ ok: true, changes: info.changes });
  });

  return router;
}

module.exports = edicionesRoutes;