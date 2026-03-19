require('dotenv').config();

const express = require('express');
const cors = require('cors');

const app = express();

app.use(cors());
app.use(express.json());

// rutas
app.use('/ventas', require('./routes/ventas')); // ruta ventas
app.use('/stock', require('./routes/stock')); // ruta stock
app.use('/dashboard', require('./routes/dashboard')); //ruta dashboard
app.use('/presentaciones', require('./routes/presentaciones')); //ruta presentaciones
app.use('/clientes', require('./routes/clientes'));// ruta clientes
app.use('/compras', require('./routes/compras')); //ruta compras

app.listen(3000, () => {
  console.log('Servidor corriendo en puerto 3000');
});