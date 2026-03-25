const express = require("express");

function reservasRoutes(db) {
  const router = express.Router();

  const toInt = (v, d = 0) => {
    const n = Number(v);
    return Number.isFinite(n) ? n : d;
  };

  router.get("/", (req, res) => {
    const estado = String(req.query.estado || "").trim();
    const rows = db.prepare(`SELECT R.ID, R.USUARIO_ID, U.NOMBRE AS USUARIO_NOMBRE, R.LIBRO_ID, L.TITULO AS LIBRO_TITULO, R.FECHA_RESERVA, R.EXPIRA_EN, R.ESTADO FROM RESERVA R JOIN USUARIO U ON U.ID = R.USUARIO_ID JOIN LIBRO L ON L.ID = R.LIBRO_ID WHERE (?='' OR R.ESTADO=?) ORDER BY R.ID DESC;`).all(estado, estado);
    res.json({ ok: true, data: rows });
  });

  router.post("/", (req, res) => {
    const { usuario_id, libro_id, expira_en } = req.body || {};
    const info = db.prepare(`INSERT INTO RESERVA (USUARIO_ID, LIBRO_ID, EXPIRA_EN) VALUES (?,?,?);`).run(Number(usuario_id), Number(libro_id), expira_en ?? null);
    res.status(201).json({ ok: true, id: info.lastInsertRowid });
  });

  router.put("/:id/cancelar", (req, res) => {
    const info = db.prepare(`UPDATE RESERVA SET ESTADO='cancelada' WHERE ID=?;`).run(toInt(req.params.id, 0));
    res.json({ ok: true, changes: info.changes });
  });

  router.put("/:id/cumplir", (req, res) => {
    const info = db.prepare(`UPDATE RESERVA SET ESTADO='cumplida' WHERE ID=?;`).run(toInt(req.params.id, 0));
    res.json({ ok: true, changes: info.changes });
  });

  return router;
}

module.exports = reservasRoutes;