const express = require("express");

function usuariosRoutes(db) {
  const router = express.Router();

  const toInt = (v, d = 0) => {
    const n = Number(v);
    return Number.isFinite(n) ? n : d;
  };

  router.get("/", (req, res) => {
    const q = String(req.query.q || "").trim();
    const rows = db.prepare(`SELECT ID, NOMBRE, EMAIL, TELEFONO, DIRECCION, TIPO, ACTIVO, FECHA_REGISTRO, UPDATED_AT FROM USUARIO WHERE (?='' OR NOMBRE LIKE '%'||?||'%' OR EMAIL LIKE '%'||?||'%') ORDER BY ID DESC;`).all(q, q, q);
    res.json({ ok: true, data: rows });
  });

  // --- NUEVA RUTA DE DETALLE AQUÍ ---
  router.get(["/:id", "/:id/detail"], (req, res) => {
    const id = toInt(req.params.id, 0);
    if (!id) return res.status(400).json({ ok: false, message: "ID inválido." });
    
    const row = db.prepare(`SELECT ID, NOMBRE, EMAIL, TELEFONO, DIRECCION, TIPO, ACTIVO, FECHA_REGISTRO, UPDATED_AT FROM USUARIO WHERE ID=?;`).get(id);
    if (!row) return res.status(404).json({ ok: false, message: "Usuario no encontrado." });
    
    res.json({ ok: true, data: row });
  });

  router.post("/", (req, res) => {
    const { nombre, email, telefono, direccion, tipo, activo } = req.body || {};
    const info = db.prepare(`INSERT INTO USUARIO (NOMBRE, EMAIL, TELEFONO, DIRECCION, TIPO, ACTIVO) VALUES (?,?,?,?,?,?);`).run(String(nombre).trim(), email ?? null, telefono ?? null, direccion ?? null, tipo ?? "alumno", typeof activo === "number" ? activo : 1);
    res.status(201).json({ ok: true, id: info.lastInsertRowid });
  });

  router.put("/:id", (req, res) => {
    const id = toInt(req.params.id, 0);
    const { nombre, email, telefono, direccion, tipo, activo } = req.body || {};
    const info = db.prepare(`UPDATE USUARIO SET NOMBRE=?, EMAIL=?, TELEFONO=?, DIRECCION=?, TIPO=?, ACTIVO=? WHERE ID=?;`).run(String(nombre).trim(), email ?? null, telefono ?? null, direccion ?? null, tipo ?? "alumno", typeof activo === "number" ? activo : 1, id);
    res.json({ ok: true, changes: info.changes });
  });

  router.delete("/:id", (req, res) => {
    const id = toInt(req.params.id, 0);
    const info = db.prepare(`UPDATE USUARIO SET ACTIVO=0 WHERE ID=?;`).run(id);
    res.json({ ok: true, changes: info.changes });
  });

  return router;
}

module.exports = usuariosRoutes;