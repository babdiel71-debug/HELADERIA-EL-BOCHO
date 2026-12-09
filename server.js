const express = require('express');
const mongoose = require('mongoose');
const cors = require('cors');
const path = require('path');

const app = express();

// --- 1. MIDDLEWARES ---
app.use(cors());
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Sirve tus archivos HTML, CSS e imágenes desde la carpeta raíz
app.use(express.static(__dirname));

// --- 2. CONEXIÓN A MONGODB ---
const MONGODB_URI = process.env.MONGODB_URI || 'mongodb://127.0.0.1:27017/Heladeria';

mongoose.connect(MONGODB_URI)
    .then(() => console.log('✅ Conectado exitosamente a MongoDB'))
    .catch(err => console.error('❌ Error al conectar a MongoDB:', err));

// --- 3. ESQUEMAS Y MODELOS ---
const registroSchema = new mongoose.Schema({
    correo: {
        type: String,
        required: true,
        unique: true,
        lowercase: true,
        trim: true
    },
    usuario: {
        type: String,
        required: true,
        trim: true
    },
    fechaRegistro: {
        type: Date,
        default: Date.now
    }
});
const Registro = mongoose.model('Registro', registroSchema, 'Registro');

const pedidoSchema = new mongoose.Schema({
    usuarioId: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'Registro',
        default: null
    },
    usuario: {
        type: String,
        required: true,
        trim: true
    },
    correo: {
        type: String,
        lowercase: true,
        trim: true,
        default: ''
    },
    productos: {
        type: Array,
        required: true
    },
    precioTotal: {
        type: Number,
        required: true
    },
    fechaPedido: {
        type: Date,
        default: Date.now
    }
});
const Pedido = mongoose.model('Pedido', pedidoSchema, 'Pedidos');

// --- 4. RUTAS DEL BACKEND ---
const regexCorreoValido = /^[a-zA-Z0-9._%+\-]+@[a-zA-Z0-9.\-]+\.[a-zA-Z]{2,}$/;

// Verificar si existe al menos una cuenta registrada en MongoDB
app.get('/verificar_cuenta', async (req, res) => {
    try {
        const totalUsuarios = await Registro.countDocuments();
        res.status(200).json({ tieneCuenta: totalUsuarios > 0 });
    } catch (error) {
        console.error('Error al verificar cuenta:', error);
        res.status(500).json({ error: 'Error al consultar la base de datos.' });
    }
});

// Ruta para recibir y validar los datos de Registro.html
app.post('/procesar_registro', async (req, res) => {
    try {
        const correoLimpio = (req.body.correo || '').trim().toLowerCase();
        const usuarioLimpio = (req.body.usuario || '').trim();

        if (!regexCorreoValido.test(correoLimpio)) {
            return res.status(400).json({
                error: 'Ingresa un correo electrónico válido (ejemplo: usuario@correo.com).'
            });
        }

        if (usuarioLimpio.length < 3) {
            return res.status(400).json({
                error: 'El nombre de usuario debe tener al menos 3 caracteres.'
            });
        }

        const correoExistente = await Registro.findOne({ correo: correoLimpio });
        if (correoExistente) {
            return res.status(409).json({
                error: 'Este correo ya está registrado.'
            });
        }

        const nuevoRegistro = new Registro({
            correo: correoLimpio,
            usuario: usuarioLimpio
        });

        await nuevoRegistro.save();
        console.log('📝 Nuevo usuario guardado en "Registro":', nuevoRegistro);

        return res.status(201).json({
            mensaje: 'Registro completado correctamente.',
            usuario: nuevoRegistro.usuario,
            correo: nuevoRegistro.correo
        });
    } catch (error) {
        if (error.code === 11000) {
            return res.status(409).json({ error: 'Este correo ya está registrado.' });
        }
        console.error('Error al registrar usuario:', error);
        return res.status(500).json({ error: 'Error al guardar el registro en la base de datos.' });
    }
});

// Ruta para validar correo y nombre de usuario al iniciar sesión
app.post('/iniciar_sesion', async (req, res) => {
    try {
        const correoLimpio = (req.body.correo || '').trim().toLowerCase();
        const usuarioLimpio = (req.body.usuario || '').trim();

        if (!regexCorreoValido.test(correoLimpio) || !usuarioLimpio) {
            return res.status(400).json({
                error: 'Ingresa un correo válido y tu nombre de usuario.'
            });
        }

        const totalCuentas = await Registro.countDocuments();
        if (totalCuentas === 0) {
            return res.status(404).json({
                sinCuenta: true,
                error: 'No tienes ninguna cuenta registrada. Regístrate primero.'
            });
        }

        const cuenta = await Registro.findOne({ correo: correoLimpio });
        if (!cuenta) {
            return res.status(401).json({
                error: 'El correo ingresado no está registrado.'
            });
        }

        if (cuenta.usuario.toLowerCase() !== usuarioLimpio.toLowerCase()) {
            return res.status(401).json({
                error: 'El nombre de usuario no coincide con este correo.'
            });
        }

        return res.status(200).json({
            mensaje: 'Inicio de sesión exitoso.',
            usuario: cuenta.usuario,
            correo: cuenta.correo
        });
    } catch (error) {
        console.error('Error al iniciar sesión:', error);
        return res.status(500).json({ error: 'Error al verificar las credenciales.' });
    }
});

// Ruta para recibir los datos de Pedidos.html y vincularlos con el usuario
app.post('/procesar_pedido', async (req, res) => {
    try {
        const { productos_json, precio_total, usuario, correo } = req.body;

        const productos = JSON.parse(productos_json || '[]');
        const precioTotalNum = parseFloat(String(precio_total || '').replace(/[^0-9.]/g, '')) || 0;
        const correoLimpio = (correo || '').trim().toLowerCase();
        const usuarioLimpio = (usuario || '').trim();

        if (!Array.isArray(productos) || productos.length === 0) {
            return res.status(400).json({ error: 'El pedido no contiene productos.' });
        }

        if (!usuarioLimpio || usuarioLimpio.toLowerCase() === 'invitado') {
            return res.status(401).json({ error: 'Debes iniciar sesión con una cuenta para realizar un pedido.' });
        }

        const usuarioRegistrado = correoLimpio
            ? await Registro.findOne({ correo: correoLimpio })
            : await Registro.findOne({ usuario: usuarioLimpio });

        const nuevoPedido = new Pedido({
            usuarioId: usuarioRegistrado ? usuarioRegistrado._id : null,
            usuario: usuarioRegistrado ? usuarioRegistrado.usuario : usuarioLimpio,
            correo: usuarioRegistrado ? usuarioRegistrado.correo : correoLimpio,
            productos,
            precioTotal: precioTotalNum
        });

        await nuevoPedido.save();
        console.log('🛒 Nuevo pedido guardado en "Pedidos":', nuevoPedido);

        return res.status(200).json({ mensaje: '¡Pedido guardado con éxito en MongoDB!' });
    } catch (error) {
        console.error('Error al procesar el pedido:', error);
        return res.status(500).json({ error: 'Error al procesar el pedido' });
    }
});

// --- 5. INICIAR EL SERVIDOR ---
const PORT = process.env.PORT || 3000;

app.listen(PORT, () => {
    console.log(`🚀 Servidor activo en el puerto ${PORT} — Abre /Login.html en tu URL del servidor`);
});