const express = require("express");

function editorialesRoutes(db) {
  const router = express.Router();

  const toInt = (v, d = 0) => {
    const n = Number(v);
    return Number.isFinite(n) ? n : d;
  };

  router.get("/", (req, res) => {
    const q = String(req.query.q || "").trim();
    const rows = db.prepare(`SELECT ID, NOMBRE, DIRECCION, TELEFONO, EMAIL, CREATED_AT, UPDATED_AT FROM EDITORIAL WHERE (?='' OR NOMBRE LIKE '%'||?||'%' OR EMAIL LIKE '%'||?||'%') ORDER BY ID DESC;`).all(q, q, q);
    res.json({ ok: true, data: rows });
  });

  // --- NUEVA RUTA DE DETALLE AQUÍ ---
  router.get(["/:id", "/:id/detail"], (req, res) => {
    const id = toInt(req.params.id, 0);
    if (!id) return res.status(400).json({ ok: false, message: "ID inválido." });
    
    const row = db.prepare(`SELECT ID, NOMBRE, DIRECCION, TELEFONO, EMAIL, CREATED_AT, UPDATED_AT FROM EDITORIAL WHERE ID=?;`).get(id);
    if (!row) return res.status(404).json({ ok: false, message: "Editorial no encontrada." });
    
    res.json({ ok: true, data: row });
  });

  router.post("/", (req, res) => {
    const { nombre, direccion, telefono, email } = req.body || {};
    if (!nombre || String(nombre).trim().length < 2) return res.status(400).json({ ok: false, message: "Nombre de editorial requerido." });
    const info = db.prepare(`INSERT INTO EDITORIAL (NOMBRE, DIRECCION, TELEFONO, EMAIL) VALUES (?,?,?,?)`).run(String(nombre).trim(), direccion ?? null, telefono ?? null, email ?? null);
    res.status(201).json({ ok: true, id: info.lastInsertRowid });
  });

  router.put("/:id", (req, res) => {
    const id = toInt(req.params.id, 0);
    const { nombre, direccion, telefono, email } = req.body || {};
    if (!id || !nombre) return res.status(400).json({ ok: false, message: "Datos inválidos." });
    const info = db.prepare(`UPDATE EDITORIAL SET NOMBRE=?, DIRECCION=?, TELEFONO=?, EMAIL=? WHERE ID=?;`).run(String(nombre).trim(), direccion ?? null, telefono ?? null, email ?? null, id);
    res.json({ ok: true, changes: info.changes });
  });

  router.delete("/:id", (req, res) => {
    const id = toInt(req.params.id, 0);
    const info = db.prepare(`DELETE FROM EDITORIAL WHERE ID=?;`).run(id);
    res.json({ ok: true, changes: info.changes });
  });

  return router;
}

module.exports = editorialesRoutes;