const express = require('express');
const router = express.Router();
const pool = require('../db');

// 📌 Obtener clientes
router.get('/', async (req, res) => {
  const result = await pool.query('SELECT * FROM clientes ORDER BY id DESC');
  res.json(result.rows);
});

// 📌 Crear cliente
router.post('/', async (req, res) => {
  const { nombre, telefono, ubicacion } = req.body;

  const result = await pool.query(
    `INSERT INTO clientes (nombre, telefono, ubicacion)
     VALUES ($1, $2, $3)
     RETURNING *`,
    [nombre, telefono, ubicacion]
  );

  res.json(result.rows[0]);
});


// ✏️ Actualizar cliente
router.put('/:id', async (req, res) => {
  const { id } = req.params;
  const { nombre, telefono, ubicacion } = req.body;

  const result = await pool.query(
    `UPDATE clientes
     SET nombre = $1,
         telefono = $2,
         ubicacion = $3
     WHERE id = $4
     RETURNING *`,
    [nombre, telefono, ubicacion, id]
  );

  res.json(result.rows[0]);
});

module.exports = router;