const express = require("express");

function autoresRoutes(db) {
  const router = express.Router();

  const toInt = (v, d = 0) => {
    const n = Number(v);
    return Number.isFinite(n) ? n : d;
  };

  router.get("/", (req, res) => {
    const q = String(req.query.q || "").trim();
    const limit = Math.min(toInt(req.query.limit, 50), 200);
    const offset = Math.max(toInt(req.query.offset, 0), 0);

    const rows = db.prepare(`
        SELECT ID, NOMBRE, NACIONALIDAD, BIBLIOGRAFIA, CREATED_AT, UPDATED_AT
        FROM AUTOR
        WHERE (? = '' OR NOMBRE LIKE '%' || ? || '%' OR NACIONALIDAD LIKE '%' || ? || '%')
        ORDER BY ID DESC
        LIMIT ? OFFSET ?;
      `).all(q, q, q, limit, offset);

    res.json({ ok: true, data: rows });
  });

  // --- NUEVA RUTA DE DETALLE AQUÍ ---
  router.get(["/:id", "/:id/detail"], (req, res) => {
    const id = toInt(req.params.id, 0);
    if (!id) return res.status(400).json({ ok: false, message: "ID inválido." });
    
    const row = db.prepare(`SELECT ID, NOMBRE, NACIONALIDAD, BIBLIOGRAFIA, CREATED_AT, UPDATED_AT FROM AUTOR WHERE ID=?;`).get(id);
    if (!row) return res.status(404).json({ ok: false, message: "Autor no encontrado." });
    
    res.json({ ok: true, data: row });
  });

  router.post("/", (req, res) => {
    const { nombre, nacionalidad, bibliografia } = req.body || {};
    if (!nombre || String(nombre).trim().length < 2) {
      return res.status(400).json({ ok: false, message: "Nombre de autor requerido." });
    }

    const info = db.prepare(`INSERT INTO AUTOR (NOMBRE, NACIONALIDAD, BIBLIOGRAFIA) VALUES (?,?,?)`)
      .run(String(nombre).trim(), nacionalidad ?? null, bibliografia ?? null);

    res.status(201).json({ ok: true, id: info.lastInsertRowid });
  });

  router.put("/:id", (req, res) => {
    const id = toInt(req.params.id, 0);
    const { nombre, nacionalidad, bibliografia } = req.body || {};

    if (!id) return res.status(400).json({ ok: false, message: "ID inválido." });
    if (!nombre || String(nombre).trim().length < 2) {
      return res.status(400).json({ ok: false, message: "Nombre requerido." });
    }

    const info = db.prepare(`
        UPDATE AUTOR
        SET NOMBRE=?, NACIONALIDAD=?, BIBLIOGRAFIA=?
        WHERE ID=?;
      `).run(String(nombre).trim(), nacionalidad ?? null, bibliografia ?? null, id);

    res.json({ ok: true, changes: info.changes });
  });

  router.delete("/:id", (req, res) => {
    const id = toInt(req.params.id, 0);
    if (!id) return res.status(400).json({ ok: false, message: "ID inválido." });

    const info = db.prepare(`DELETE FROM AUTOR WHERE ID=?;`).run(id);
    res.json({ ok: true, changes: info.changes });
  });

  return router;
}

module.exports = autoresRoutes;