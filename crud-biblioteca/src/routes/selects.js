const express = require("express");

function selectsRoutes(db) {
  const router = express.Router();

  const toInt = (v, d = 0) => {
    const n = Number(v);
    return Number.isFinite(n) ? n : d;
  };

  router.get("/autores", (req, res) => {
    const rows = db.prepare(`SELECT ID, NOMBRE FROM AUTOR ORDER BY NOMBRE;`).all();
    res.json({ ok: true, data: rows });
  });

  router.get("/editoriales", (req, res) => {
    const rows = db.prepare(`SELECT ID, NOMBRE FROM EDITORIAL ORDER BY NOMBRE;`).all();
    res.json({ ok: true, data: rows });
  });

  router.get("/libros", (req, res) => {
    const rows = db.prepare(`SELECT ID, TITULO FROM LIBRO ORDER BY TITULO;`).all();
    res.json({ ok: true, data: rows });
  });

  router.get("/usuarios", (req, res) => {
    const rows = db.prepare(`SELECT ID, NOMBRE FROM USUARIO WHERE ACTIVO=1 ORDER BY NOMBRE;`).all();
    res.json({ ok: true, data: rows });
  });

  router.get("/ediciones", (req, res) => {
    const libroId = toInt(req.query.libro_id, 0);
    const rows = db.prepare(`SELECT E.ID, (L.TITULO || ' — ' || ED.NOMBRE || COALESCE(' — Ed.' || E.NUM_EDICION,'') ) AS LABEL FROM EDICION E JOIN LIBRO L ON L.ID = E.LIBRO_ID JOIN EDITORIAL ED ON ED.ID = E.EDITORIAL_ID WHERE (?=0 OR E.LIBRO_ID=?) ORDER BY E.ID DESC;`).all(libroId, libroId);
    res.json({ ok: true, data: rows });
  });

  return router;
}

module.exports = selectsRoutes;