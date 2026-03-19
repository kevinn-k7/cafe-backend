const express = require('express');
const router = express.Router();
const pool = require('../db');

// Registrar venta
router.post('/', async (req, res) => {
  try {
     console.log('BODY:', req.body);

    const { presentacion_id, cantidad, estado_pago, tipo_venta, cliente_id } = req.body;

    // Validación básica
    if (!presentacion_id || !cantidad) {
      return res.status(400).json({ error: 'Datos incompletos' });
    }

    // 1. Obtener presentación
    const pres = await pool.query(
      'SELECT * FROM presentaciones WHERE id = $1',
      [presentacion_id]
    );

    const presentacion = pres.rows[0];

    if (!presentacion) {
      return res.status(404).json({ error: 'Presentación no encontrada' });
    }

    // 2. Validar stock
    if (presentacion.stock_unidades < cantidad) {
      return res.status(400).json({ error: 'Stock insuficiente' });
    }

    // 3. Obtener producto
    const producto = await pool.query(
      'SELECT * FROM productos WHERE id = $1',
      [presentacion.producto_id]
    );

    if (!producto.rows[0]) {
      return res.status(404).json({ error: 'Producto no encontrado' });
    }

    const costo_por_kg = producto.rows[0].costo_por_kg;


const tipo = tipo_venta || 'menudeo';

let precio_unitario;

if (tipo === 'mayoreo') {

  // validar que no sea 250g
  if (presentacion.peso_gramos === 250) {
    return res.status(400).json({
      error: 'La presentación de 250g no aplica para mayoreo'
    });
  }

  const precio_por_kg = 260;

  // calcular precio según peso
  precio_unitario = (presentacion.peso_gramos / 1000) * precio_por_kg;

} else {
  precio_unitario = presentacion.precio_venta;
}
    // 4. Cálculos

    const total = precio_unitario * cantidad;

    const peso_total_kg = (presentacion.peso_gramos * cantidad) / 1000;
    const costo_total = costo_por_kg * peso_total_kg;

    const ganancia = total - costo_total;

    // asegurar estado_pago
    const estado = estado_pago ? estado_pago : 'pagado';

    console.log('tipo:', tipo);
    console.log('precio usado:', precio_unitario)
    console.log('estado final:', estado);

    const descripcion = `Venta de ${cantidad} bolsa(s) de ${presentacion.nombre}`;

    // 5. Insertar venta
    await pool.query(
      `INSERT INTO ventas 
      (presentacion_id, cantidad, precio_unitario, total, costo_total, ganancia, estado_pago, tipo_venta, cliente_id)
      VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9)`,
      [
        presentacion_id,
        cantidad,
        precio_unitario,
        total,
        costo_total,
        ganancia,
        estado,
        tipo,
        cliente_id
      ]
    );

    

    // 6. Actualizar stock
    await pool.query(
      `UPDATE presentaciones 
       SET stock_unidades = stock_unidades - $1 
       WHERE id = $2`,
      [cantidad, presentacion_id]
    );

    // 7. Movimiento
    await pool.query(
      `INSERT INTO movimientos (tipo, presentacion_id, cantidad, descripcion)
       VALUES ('venta', $1, $2, $3)`,
      [presentacion_id, cantidad, descripcion]
    );

    res.json({ message: 'Venta registrada correctamente' });

  } catch (error) {
    console.error(error);
    res.status(500).json({ error: 'Error en el servidor' });
  }
});


// Marcar venta como pagada
router.put('/:id/pagar', async (req, res) => {
  try {
    const { id } = req.params;

    // Verificar que exista la venta
    const venta = await pool.query(
      'SELECT * FROM ventas WHERE id = $1',
      [id]
    );

    if (!venta.rows[0]) {
      return res.status(404).json({ error: 'Venta no encontrada' });
    }

    // Actualizar estado
    await pool.query(
      `UPDATE ventas 
       SET estado_pago = 'pagado' 
       WHERE id = $1`,
      [id]
    );

    const descripcion = `Pago recibido de venta ID ${id}`;

     await pool.query(
      `INSERT INTO movimientos (tipo, descripcion)
       VALUES ('pago', $1)`,
       [descripcion]
    );

    res.json({ message: 'Venta marcada como pagada' });

  } catch (error) {
    console.error(error);
    res.status(500).json({ error: 'Error en el servidor' });
  }
});


// Editar venta
router.put('/:id', async (req, res) => {
  try {
    const { id } = req.params;
    const { cantidad, tipo_venta, estado_pago, presentacion_id } = req.body;

    // 1. Venta original
    const ventaDB = await pool.query(
      'SELECT * FROM ventas WHERE id = $1',
      [id]
    );

    const venta = ventaDB.rows[0];

    if (!venta) {
      return res.status(404).json({ error: 'Venta no encontrada' });
    }

    // 2. Presentación original
    const presOld = await pool.query(
      'SELECT * FROM presentaciones WHERE id = $1',
      [venta.presentacion_id]
    );

    const presentacionOld = presOld.rows[0];

    // 3. Nueva presentación (si no se envía, usa la misma)
    const nuevaPresentacionId = presentacion_id || venta.presentacion_id;

    const presNew = await pool.query(
      'SELECT * FROM presentaciones WHERE id = $1',
      [nuevaPresentacionId]
    );

    const presentacionNew = presNew.rows[0];

    // 4. Revertir stock anterior
    await pool.query(
      `UPDATE presentaciones 
       SET stock_unidades = stock_unidades + $1 
       WHERE id = $2`,
      [venta.cantidad, venta.presentacion_id]
    );

    // 5. Nueva cantidad
    const nuevaCantidad = cantidad || venta.cantidad;

    // 6. Validar stock de nueva presentación
    if (presentacionNew.stock_unidades < nuevaCantidad) {
      return res.status(400).json({ error: 'Stock insuficiente' });
    }

    // 7. Tipo venta
    const tipo = tipo_venta || venta.tipo_venta || 'menudeo';

    let precio_unitario;

    if (tipo === 'mayoreo') {
      if (presentacionNew.peso_gramos === 250) {
        return res.status(400).json({
          error: '250g no aplica para mayoreo'
        });
      }

      precio_unitario = (presentacionNew.peso_gramos / 1000) * 260;
    } else {
      precio_unitario = presentacionNew.precio_venta;
    }

    // 8. Cálculos
    const total = precio_unitario * nuevaCantidad;

    const producto = await pool.query(
      'SELECT * FROM productos WHERE id = $1',
      [presentacionNew.producto_id]
    );

    const costo_por_kg = producto.rows[0].costo_por_kg;

    const peso_total_kg = (presentacionNew.peso_gramos * nuevaCantidad) / 1000;
    const costo_total = costo_por_kg * peso_total_kg;

    const ganancia = total - costo_total;

    const estado = estado_pago || venta.estado_pago;

    // 9. Aplicar nuevo stock
    await pool.query(
      `UPDATE presentaciones 
       SET stock_unidades = stock_unidades - $1 
       WHERE id = $2`,
      [nuevaCantidad, nuevaPresentacionId]
    );

    // 10. Actualizar venta
    await pool.query(
      `UPDATE ventas SET 
        presentacion_id = $1,
        cantidad = $2,
        precio_unitario = $3,
        total = $4,
        costo_total = $5,
        ganancia = $6,
        estado_pago = $7,
        tipo_venta = $8
       WHERE id = $9`,
      [
        nuevaPresentacionId,
        nuevaCantidad,
        precio_unitario,
        total,
        costo_total,
        ganancia,
        estado,
        tipo,
        id
      ]
    );

    res.json({ message: 'Venta actualizada correctamente' });

  } catch (error) {
    console.error(error);
    res.status(500).json({ error: 'Error en el servidor' });
  }
});

router.get('/', async (req, res) => {
  try {
    const result = await pool.query(`
      SELECT 
        v.*,
        p.nombre AS presentacion_nombre,
        c.nombre AS cliente_nombre
      FROM ventas v
      JOIN presentaciones p ON v.presentacion_id = p.id
      LEFT JOIN clientes c ON v.cliente_id = c.id
      ORDER BY v.id DESC
    `);

    res.json(result.rows);

  } catch (error) {
    console.error(error);
    res.status(500).json({ error: 'Error al obtener ventas' });
  }
});


module.exports = router;