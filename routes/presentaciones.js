const express = require('express');
const router = express.Router();
const pool = require('../db');

// Obtener todas las presentaciones
router.get('/', async (req, res) => {
  try {
    const data = await pool.query('SELECT * FROM presentaciones');
    res.json(data.rows);
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: 'Error al obtener presentaciones' });
  }
});

// 📦 Agregar stock manual
router.put('/:id/stock', async (req, res) => {
  try {
    const { id } = req.params;
    const { cantidad } = req.body;

    await pool.query(
      `UPDATE presentaciones
       SET stock_unidades = stock_unidades + $1
       WHERE id = $2`,
      [cantidad, id]
    );

    res.json({ message: 'Stock actualizado' });

  } catch (error) {
    console.error(error);
    res.status(500).json({ error: 'Error al actualizar stock' });
  }
});

// ⚙️ Actualizar configuración
router.put('/:id/config', async (req, res) => {
  try {
    const { id } = req.params;
    const { nombre, precio_venta, precio_mayoreo } = req.body;

    await pool.query(
      `UPDATE presentaciones
       SET nombre = $1,
           precio_venta = $2,
           precio_mayoreo = $3
       WHERE id = $4`,
      [nombre, precio_venta, precio_mayoreo, id]
    );

    res.json({ message: 'Configuración actualizada' });

  } catch (error) {
    console.error(error);
    res.status(500).json({ error: 'Error al actualizar' });
  }
});

module.exports = router;