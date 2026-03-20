const express = require('express');
const router = express.Router();
const pool = require('../db');

router.get('/', async (req, res) => {
  try {

    // 🗓️ Ventas del mes
    const ventasMes = await pool.query(`
      SELECT COALESCE(SUM(total), 0) AS total_ventas
      FROM ventas
      WHERE DATE_TRUNC('month', fecha) = DATE_TRUNC('month', CURRENT_DATE)
    `);

    // 💸 Gastos del mes
    const gastosMes = await pool.query(`
      SELECT COALESCE(SUM(total), 0) AS total_gastos
      FROM compras
      WHERE DATE_TRUNC('month', fecha) = DATE_TRUNC('month', CURRENT_DATE)
    `);

    // 🗓️🔥 Ventas del día (NUEVO)
    const ventasHoy = await pool.query(`
      SELECT COALESCE(SUM(total), 0) AS total_hoy
      FROM ventas
      WHERE DATE(fecha) = CURRENT_DATE
    `);

    // 💳 Ventas pendientes
    const pendientes = await pool.query(`
      SELECT COUNT(*) AS total_pendientes
      FROM ventas
      WHERE estado_pago = 'pendiente'
    `);

    // 📊 Ventas por mes
    const ventasPorMes = await pool.query(`
      SELECT 
        TO_CHAR(fecha, 'YYYY-MM') AS mes,
        SUM(total) AS total
      FROM ventas
      GROUP BY mes
      ORDER BY mes
    `);

    // 📄 Últimas ventas
    const ventasLista = await pool.query(`
      SELECT 
        v.fecha, 
        p.nombre AS presentacion, 
        v.cantidad, 
        v.total
      FROM ventas v
      JOIN presentaciones p ON v.presentacion_id = p.id
      ORDER BY v.fecha DESC
      LIMIT 50
    `);

    // 📄 Compras / gastos
    const comprasLista = await pool.query(`
      SELECT fecha, descripcion, total
      FROM compras
      ORDER BY fecha DESC
      LIMIT 50
    `);

    // 🥧 Estado de pagos
    const estadoPagosQuery = await pool.query(`
      SELECT 
        estado_pago,
        COUNT(*) AS total
      FROM ventas
      GROUP BY estado_pago
    `);

    const estadoPagos = estadoPagosQuery.rows.map(r => ({
      estado_pago: r.estado_pago,
      total: Number(r.total)
    }));

    // 🔥 Cálculos
    const ventas = Number(ventasMes.rows[0].total_ventas);
    const gastos = Number(gastosMes.rows[0].total_gastos);
    const gananciaReal = ventas - gastos;
    const ventasDelDia = Number(ventasHoy.rows[0].total_hoy);

    // 📤 Respuesta
    res.json({
      ventas_mes: ventas,
      gastos_mes: gastos,
      ganancia_mes: gananciaReal,
      ventas_hoy: ventasDelDia, // 🔥 NUEVO
      ventas_pendientes: Number(pendientes.rows[0].total_pendientes),

      ventas_lista: ventasLista.rows,
      compras_lista: comprasLista.rows,

      ventas_por_mes: ventasPorMes.rows.map(r => ({
        mes: r.mes,
        total: Number(r.total)
      })),

      estado_pagos: estadoPagos
    });

  } catch (error) {
    console.error(error);
    res.status(500).json({ error: 'Error en el servidor' });
  }
});

module.exports = router;