const express = require("express");
const { openDb } = require("./db");

// Importamos todos nuestros módulos limpios
const autoresRoutes = require("./routes/autores");
const librosRoutes = require("./routes/libros");
const editorialesRoutes = require("./routes/editoriales");
const usuariosRoutes = require("./routes/usuarios");
const edicionesRoutes = require("./routes/ediciones");
const ejemplaresRoutes = require("./routes/ejemplares");
const prestamosRoutes = require("./routes/prestamos");
const reservasRoutes = require("./routes/reservas");
const selectsRoutes = require("./routes/selects");

function apiRouter() {
  const router = express.Router();
  
 
  const db = openDb();

  // Conectamos cada ruta con su prefijo correspondiente
  router.use("/autores", autoresRoutes(db));
  router.use("/libros", librosRoutes(db));
  router.use("/editoriales", editorialesRoutes(db));
  router.use("/usuarios", usuariosRoutes(db));
  router.use("/ediciones", edicionesRoutes(db));
  router.use("/ejemplares", ejemplaresRoutes(db));
  router.use("/prestamos", prestamosRoutes(db));
  router.use("/reservas", reservasRoutes(db));
  router.use("/select", selectsRoutes(db));

  return router;
}

module.exports = { apiRouter };