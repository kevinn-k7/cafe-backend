const express = require('express');
const router = express.Router();
const pool = require('../db');

// 📌 Obtener compras
router.get('/', async (req, res) => {
  try {
    const result = await pool.query(
      'SELECT * FROM compras ORDER BY fecha DESC'
    );
    res.json(result.rows);
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: 'Error al obtener compras' });
  }
});

// 📌 Registrar compra / gasto
router.post('/', async (req, res) => {
  try {
    const { tipo, descripcion, cantidad_kg, precio_por_kg, total } = req.body;

    let totalFinal = total;

    // 🧠 si es café, calcular total
    if (tipo === 'cafe') {
      totalFinal = cantidad_kg * precio_por_kg;
    }

    await pool.query(
      `INSERT INTO compras 
      (tipo, descripcion, cantidad_kg, precio_por_kg, total)
      VALUES ($1,$2,$3,$4,$5)`,
      [tipo, descripcion, cantidad_kg || null, precio_por_kg || null, totalFinal]
    );

    res.json({ message: 'Compra registrada correctamente' });

  } catch (error) {
    console.error(error);
    res.status(500).json({ error: 'Error al registrar compra' });
  }
});

// ✏️ Editar compra
router.put('/:id', async (req, res) => {
  try {
    const { id } = req.params;
    const { tipo, descripcion, cantidad_kg, precio_por_kg, total } = req.body;

    let totalFinal = total;

    if (tipo === 'cafe') {
      totalFinal = cantidad_kg * precio_por_kg;
    }

    await pool.query(
      `UPDATE compras
       SET tipo = $1,
           descripcion = $2,
           cantidad_kg = $3,
           precio_por_kg = $4,
           total = $5
       WHERE id = $6`,
      [tipo, descripcion, cantidad_kg, precio_por_kg, totalFinal, id]
    );

    res.json({ message: 'Compra actualizada' });

  } catch (error) {
    console.error(error);
    res.status(500).json({ error: 'Error al actualizar compra' });
  }
});

module.exports = router;