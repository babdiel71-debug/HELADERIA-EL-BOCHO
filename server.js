const express = require('express');
const mongoose = require('mongoose');
const cors = require('cors');
const path = require('path');

const app = express();
const PORT = 3000; // 👈 El servidor web debe correr en el puerto 3000

// --- 1. MIDDLEWARES ---
app.use(cors());
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Permite que Express lea tus archivos HTML, CSS e imágenes de la carpeta raíz
app.use(express.static(__dirname));
app.get('/', (req, res) => {
    res.sendFile(path.join(__dirname, 'Login.html'));
});
// --- 2. CONEXIÓN A MONGODB ---
const MONGODB_URI = process.env.MONGODB_URI || "mongodb://127.0.0.1:27017/Heladeria";
mongoose.connect(MONGODB_URI);
.then(() => console.log("Conectado a MongoDB"))
.catch(err => console.error("Error al conectar a MongoDB:", err));

mongoose.connect(GIT ADD .ADD);
    .then(() => console.log('✅ Conectado exitosamente a la base de datos: Heladeria'))
    .catch(err => console.error('❌ Error al conectar a MongoDB:', err));

// --- 3. ESQUEMAS Y MODELOS (Vinculados a tus colecciones exactas) ---
const registroSchema = new mongoose.Schema({
    correo: { type: String, required: true },
    usuario: { type: String, required: true },
    fechaRegistro: { type: Date, default: Date.now }
});
// El tercer parámetro 'Registros' asegura que se guarde en esa colección exacta
const Registro = mongoose.model('Registro', registroSchema, 'Registros');

const pedidoSchema = new mongoose.Schema({
    productos: { type: Array, required: true },
    precioTotal: { type: Number, required: true },
    fechaPedido: { type: Date, default: Date.now }
});
// El tercer parámetro 'Pedidos' asegura que se guarde en esa colección exacta
const Pedido = mongoose.model('Pedido', pedidoSchema, 'Pedidos');

// --- 4. RUTAS DEL BACKEND (EL PUENTE) ---

// Ruta para recibir los datos de Registro.html
app.post('/procesar_registro', async (req, res) => {
    try {
        const { correo, usuario } = req.body;
        
        const nuevoRegistro = new Registro({ correo, usuario });
        await nuevoRegistro.save(); // 👈 Guardamos correctamente una sola vez
        
        console.log('📝 Nuevo usuario guardado en "Registros":', nuevoRegistro);
        
        // Redirige de vuelta al Login de tu aplicación
        res.redirect('/Login.html');
    } catch (error) {
        console.error('Error al registrar usuario:', error);
        res.status(500).send('Error al guardar el registro en la base de datos.');
    }
});

// Ruta para recibir los datos de Pedidos.html
app.post('/procesar_pedido', async (req, res) => {
    try {
        const { productos_json, precio_total } = req.body;
        
        const productos = JSON.parse(productos_json || '[]');
        const precioTotalNum = parseFloat((precio_total || '').replace('$', '')) || 0;

        const nuevoPedido = new Pedido({
            productos,
            precioTotal: precioTotalNum
        });

        await nuevoPedido.save();
        console.log('🛒 Nuevo pedido guardado en "Pedidos":', nuevoPedido);

        res.status(200).json({ mensaje: '¡Pedido guardado con éxito en MongoDB!' });
    } catch (error) {
        console.error('Error al procesar el pedido:', error);
        res.status(500).json({ error: 'Error al procesar el pedido' });
    }
});

// --- 5. INICIAR EL SERVIDOR ---
app.listen(PORT, () => {
    console.log(`🚀 Servidor activo y listo en: http://localhost:${PORT}/Login.html`);
});