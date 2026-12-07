const express = require('express');
const mongoose = require('mongoose');
const path = require('path');

const app = express();

app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use(express.static(path.join(__dirname)));

const MONGODB_URI = process.env.MONGODB_URI || 'mongodb://127.0.0.1:27017/Heladeria';

mongoose.connect(MONGODB_URI)
    .then(() => console.log('Conectado a MongoDB en la base Heladeria'))
    .catch(err => console.error('Error de conexión a MongoDB:', err));

const registroSchema = new mongoose.Schema({
    correo: { type: String, required: true },
    usuario: { type: String, required: true },
    fechaRegistro: { type: Date, default: Date.now }
});
const Registro = mongoose.model('Registro', registroSchema, 'Registro');

const pedidoSchema = new mongoose.Schema({
    productos: { type: Array, required: true },
    precioTotal: { type: Number, required: true },
    fechaPedido: { type: Date, default: Date.now }
});
const Pedido = mongoose.model('Pedido', pedidoSchema, 'Pedidos');

app.get('/', (req, res) => {
    res.sendFile(path.join(__dirname, 'Login.html'));
});

app.post('/procesar_registro', async (req, res) => {
    try {
        const { correo, usuario } = req.body;
        const nuevoRegistro = new Registro({ correo, usuario });
        await nuevoRegistro.save();
        res.redirect('/Helader%C3%ADa%20El%20Bocho.html');
    } catch (error) {
        console.error('Error al guardar registro:', error);
        res.status(500).send('Error al guardar el registro');
    }
});

app.post('/procesar_pedido', async (req, res) => {
    try {
        const { productos_json, precio_total } = req.body;

        let productos = [];
        if (typeof productos_json === 'string' && productos_json.trim() !== '') {
            productos = JSON.parse(productos_json);
        } else if (Array.isArray(req.body.productos)) {
            productos = req.body.productos;
        }

        const totalLimpio = parseFloat(
            String(precio_total ?? req.body.precioTotal ?? '0').replace(/[^0-9.]/g, '')
        ) || 0;

        const nuevoPedido = new Pedido({
            productos,
            precioTotal: totalLimpio
        });

        await nuevoPedido.save();
        res.status(201).json({ mensaje: 'Pedido guardado correctamente', pedido: nuevoPedido });
    } catch (error) {
        console.error('Error al guardar pedido:', error);
        res.status(500).json({ error: 'No se pudo guardar el pedido' });
    }
});

const PORT = process.env.PORT || 3000;
app.listen(PORT, () => {
    console.log(`Servidor activo en http://localhost:${PORT}`);
});