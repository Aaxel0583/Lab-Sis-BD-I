const express = require("express");

function librosRoutes(db) {
  const router = express.Router();

  const toInt = (v, d = 0) => {
    const n = Number(v);
    return Number.isFinite(n) ? n : d;
  };

  // GET /api/libros
  router.get("/", (req, res) => {
    const q = String(req.query.q || "").trim();
    const limit = Math.min(toInt(req.query.limit, 50), 200);
    const offset = Math.max(toInt(req.query.offset, 0), 0);

    const rows = db.prepare(`
        SELECT L.ID, L.TITULO, L.ISBN, L.GENERO, L.IDIOMA, L.PAGINAS, L.FECHA_PUBLICACION,
          (SELECT GROUP_CONCAT(A.NOMBRE, ', ') FROM LIBRO_AUTOR LA JOIN AUTOR A ON A.ID = LA.AUTOR_ID WHERE LA.LIBRO_ID = L.ID ORDER BY COALESCE(LA.ORDEN_AUTORIA, 9999), A.NOMBRE) AS AUTORES,
          (SELECT COUNT(*) FROM EDICION E JOIN EJEMPLAR J ON J.EDICION_ID = E.ID WHERE E.LIBRO_ID = L.ID) AS TOTAL_EJEMPLARES,
          (SELECT COUNT(*) FROM EDICION E JOIN EJEMPLAR J ON J.EDICION_ID = E.ID WHERE E.LIBRO_ID = L.ID AND J.ESTADO = 'disponible') AS DISPONIBLES
        FROM LIBRO L
        WHERE (?='' OR L.TITULO LIKE '%'||?||'%' OR L.ISBN LIKE '%'||?||'%' OR L.GENERO LIKE '%'||?||'%')
        ORDER BY L.ID DESC LIMIT ? OFFSET ?;
      `).all(q, q, q, q, limit, offset);

    res.json({ ok: true, data: rows });
  });

  // GET /api/libros/:id/detail
  router.get("/:id/detail", (req, res) => {
    const id = toInt(req.params.id, 0);
    if (!id) return res.status(400).json({ ok: false, message: "ID inválido." });

    const libro = db.prepare(`SELECT ID, TITULO, ISBN, GENERO, IDIOMA, PAGINAS, FECHA_PUBLICACION, DESCRIPCION, CREATED_AT, UPDATED_AT FROM LIBRO WHERE ID=?;`).get(id);
    if (!libro) return res.status(404).json({ ok: false, message: "Libro no encontrado." });

    const autores = db.prepare(`SELECT A.ID, A.NOMBRE, LA.ORDEN_AUTORIA, LA.ROL FROM LIBRO_AUTOR LA JOIN AUTOR A ON A.ID = LA.AUTOR_ID WHERE LA.LIBRO_ID=? ORDER BY COALESCE(LA.ORDEN_AUTORIA, 9999), A.NOMBRE;`).all(id);
    const ediciones = db.prepare(`SELECT E.ID, E.LIBRO_ID, E.EDITORIAL_ID, E.NUM_EDICION, E.FECHA_LANZAMIENTO, E.LUGAR_PUBLICACION, E.ISBN_EDICION, ED.NOMBRE AS EDITORIAL_NOMBRE, (SELECT COUNT(*) FROM EJEMPLAR J WHERE J.EDICION_ID = E.ID) AS TOTAL_EJEMPLARES, (SELECT COUNT(*) FROM EJEMPLAR J WHERE J.EDICION_ID = E.ID AND J.ESTADO='disponible') AS DISPONIBLES FROM EDICION E JOIN EDITORIAL ED ON ED.ID = E.EDITORIAL_ID WHERE E.LIBRO_ID=? ORDER BY E.ID DESC;`).all(id);

    res.json({ ok: true, data: { libro, autores, ediciones } });
  });

  // POST /api/libros
  router.post("/", (req, res) => {
    const { titulo, isbn, genero, idioma, paginas, fecha_publicacion, descripcion } = req.body || {};
    if (!titulo || String(titulo).trim().length < 2) return res.status(400).json({ ok: false, message: "Título requerido." });

    const info = db.prepare(`INSERT INTO LIBRO (TITULO, ISBN, GENERO, IDIOMA, PAGINAS, FECHA_PUBLICACION, DESCRIPCION) VALUES (?,?,?,?,?,?,?);`)
      .run(String(titulo).trim(), isbn ?? null, genero ?? null, idioma ?? null, paginas ?? null, fecha_publicacion ?? null, descripcion ?? null);
    res.status(201).json({ ok: true, id: info.lastInsertRowid });
  });

  // PUT /api/libros/:id
  router.put("/:id", (req, res) => {
    const id = toInt(req.params.id, 0);
    const { titulo, isbn, genero, idioma, paginas, fecha_publicacion, descripcion } = req.body || {};
    if (!id) return res.status(400).json({ ok: false, message: "ID inválido." });

    const info = db.prepare(`UPDATE LIBRO SET TITULO=?, ISBN=?, GENERO=?, IDIOMA=?, PAGINAS=?, FECHA_PUBLICACION=?, DESCRIPCION=? WHERE ID=?;`)
      .run(String(titulo).trim(), isbn ?? null, genero ?? null, idioma ?? null, paginas ?? null, fecha_publicacion ?? null, descripcion ?? null, id);
    res.json({ ok: true, changes: info.changes });
  });

  // DELETE /api/libros/:id
  router.delete("/:id", (req, res) => {
    const id = toInt(req.params.id, 0);
    if (!id) return res.status(400).json({ ok: false, message: "ID inválido." });

    const info = db.prepare(`DELETE FROM LIBRO WHERE ID=?;`).run(id);
    res.json({ ok: true, changes: info.changes });
  });

  // PUT /api/libros/:id/autores
  router.put("/:id/autores", (req, res) => {
    const libroId = toInt(req.params.id, 0);
    const list = Array.isArray(req.body?.autores) ? req.body.autores : [];
    if (!libroId) return res.status(400).json({ ok: false, message: "ID inválido." });

    const doTx = db.transaction(() => {
      db.prepare(`DELETE FROM LIBRO_AUTOR WHERE LIBRO_ID=?;`).run(libroId);
      const ins = db.prepare(`INSERT INTO LIBRO_AUTOR (LIBRO_ID, AUTOR_ID, ORDEN_AUTORIA, ROL) VALUES (?,?,?,?);`);
      for (const a of list) {
        const autorId = Number(a.autor_id);
        if (!Number.isFinite(autorId) || autorId <= 0) continue;
        ins.run(libroId, autorId, a.orden_autoria ?? null, a.rol ?? null);
      }
    });

    doTx();
    res.json({ ok: true });
  });

  return router;
}

module.exports = librosRoutes;