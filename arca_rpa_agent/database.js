// database.js
const mongoose = require('mongoose');

// Se conectará a una base de datos local llamada "arca_erp_db" en MONGODB
mongoose.connect('mongodb://127.0.0.1:27017/arca_erp_db')
    .then(() => console.log('🟢 Conectado exitosamente a la base de datos de Arca ERP'))
    .catch(err => console.error('🔴 Error al conectar a MongoDB:', err));

// Este esquema refleja los IDs del Frontend
const ordenCompraSchema = new mongoose.Schema({
    cliente_id_erp: {
        type: String,
        required: true,
        trim: true
    },
    apellido_comprador: { type: String, trim: true },
    entidad_corp: { type: String, trim: true },
    domicilio_primario: { type: String, trim: true },
    urbe_destino: { type: String, trim: true },
    region_estado: { type: String, trim: true },
    zip_postal: { type: String, trim: true },
    contacto_tel: { type: String, trim: true },
    desc_articulo: { type: String, trim: true },
    total_factura_mxn: { type: String, trim: true },

    // Campo automático para auditoría
    fecha_ingesta: {
        type: Date,
        default: Date.now
    },
    origen_datos: {
        type: String,
        default: 'IA_Agent_EDI_Agil'
    }
});

// CREACIÓN Y EXPORTACIÓN DEL MODELO
const OrdenCompra = mongoose.model('OrdenCompra', ordenCompraSchema);

module.exports = OrdenCompra;