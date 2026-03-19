const express = require('express');
const router = express.Router();
const pool = require('../db');

// Agregar stock (bolsas)
router.post('/', async (req, res) => {
  try {
    const { presentacion_id, cantidad } = req.body;

    // Validación
    if (!presentacion_id || !cantidad) {
      return res.status(400).json({ error: 'Datos incompletos' });
    }

    // Verificar presentación
    const pres = await pool.query(
      'SELECT * FROM presentaciones WHERE id = $1',
      [presentacion_id]
    );

    const presentacion = pres.rows[0];
    

    if (!presentacion) {
      return res.status(404).json({ error: 'Presentación no encontrada' });
    }

    // Actualizar stock
    await pool.query(
      `UPDATE presentaciones 
       SET stock_unidades = stock_unidades + $1 
       WHERE id = $2`,
      [cantidad, presentacion_id]
    );

    // Descripción movimiento
    const descripcion = `Ingreso de ${cantidad} bolsa(s) de ${presentacion.nombre}`;

    // Registrar movimiento
    await pool.query(
      `INSERT INTO movimientos (tipo, presentacion_id, cantidad, descripcion)
       VALUES ('ajuste', $1, $2, $3)`,
      [presentacion_id, cantidad, descripcion]
    );

    res.json({ message: 'Stock agregado correctamente' });

  } catch (error) {
    console.error(error);
    res.status(500).json({ error: 'Error en el servidor' });
  }
});

module.exports = router;