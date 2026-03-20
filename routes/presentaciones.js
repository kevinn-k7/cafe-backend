const express = require('express');
const router = express.Router();
const pool = require('../db');

// 🔹 Obtener todas las presentaciones
router.get('/', async (req, res) => {
  try {
    const data = await pool.query('SELECT * FROM presentaciones ORDER BY id');
    res.json(data.rows);
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: 'Error al obtener presentaciones' });
  }
});


// 📦 Agregar stock manual (MEJORADO)
router.put('/:id/stock', async (req, res) => {
  try {
    const { id } = req.params;
    const { cantidad } = req.body;

    // 🔒 Validación
    if (!cantidad || cantidad <= 0) {
      return res.status(400).json({ error: 'Cantidad inválida' });
    }

    await pool.query(
      `UPDATE presentaciones
       SET stock_unidades = stock_unidades + $1
       WHERE id = $2`,
      [cantidad, id]
    );

    // 🔥 Registrar movimiento
    await pool.query(
      `INSERT INTO movimientos (tipo, presentacion_id, cantidad, descripcion)
       VALUES ('entrada', $1, $2, $3)`,
      [id, cantidad, `Ingreso manual de ${cantidad} unidades`]
    );

    res.json({ message: 'Stock actualizado' });

  } catch (error) {
    console.error(error);
    res.status(500).json({ error: 'Error al actualizar stock' });
  }
});


// 🔥 NUEVO → Quitar stock
router.put('/:id/stock/reducir', async (req, res) => {
  try {
    const { id } = req.params;
    const { cantidad } = req.body;

    // 🔒 Validación
    if (!cantidad || cantidad <= 0) {
      return res.status(400).json({ error: 'Cantidad inválida' });
    }

    // 🔍 Verificar stock actual
    const result = await pool.query(
      'SELECT stock_unidades FROM presentaciones WHERE id = $1',
      [id]
    );

    const stockActual = result.rows[0]?.stock_unidades;

    if (stockActual === undefined) {
      return res.status(404).json({ error: 'Presentación no encontrada' });
    }

    if (stockActual < cantidad) {
      return res.status(400).json({ error: 'Stock insuficiente' });
    }

    // 🔻 Restar stock
    await pool.query(
      `UPDATE presentaciones
       SET stock_unidades = stock_unidades - $1
       WHERE id = $2`,
      [cantidad, id]
    );

    // 🔥 Registrar movimiento
    await pool.query(
      `INSERT INTO movimientos (tipo, presentacion_id, cantidad, descripcion)
       VALUES ('salida', $1, $2, $3)`,
      [id, cantidad, `Salida manual de ${cantidad} unidades`]
    );

    res.json({ message: 'Stock reducido correctamente' });

  } catch (error) {
    console.error(error);
    res.status(500).json({ error: 'Error al reducir stock' });
  }
});


// ⚙️ Actualizar configuración (SIN CAMBIOS, SOLO ORDENADO)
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