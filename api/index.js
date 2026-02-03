import express from 'express';
import cors from 'cors';
import dotenv from 'dotenv';
import crypto from 'crypto';
import axios from 'axios';
import { createClient } from '@supabase/supabase-js';

dotenv.config();

const app = express();
const PORT = process.env.PORT || 3001;

// Configuración de Supabase
const supabaseUrl = process.env.SUPABASE_URL;
const supabaseServiceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
const supabase = createClient(supabaseUrl, supabaseServiceKey);

// Middleware
app.use(cors());
app.use(express.json({ charset: 'utf-8' }));
app.use(express.urlencoded({ extended: true, charset: 'utf-8' }));

// Middleware para establecer encoding UTF-8 en todas las respuestas
app.use((req, res, next) => {
  res.setHeader('Content-Type', 'application/json; charset=utf-8');
  next();
});

// Endpoint de salud
app.get('/health', (req, res) => {
  res.json({ status: 'OK', timestamp: new Date().toISOString() });
});

// Los endpoints de órdenes de trabajo están implementados más abajo usando Supabase

// Contadores para IDs temporales (solo para casos especiales)
let nextOrdenId = 1;

// Rutas para clientes
// Buscar cliente por DNI (búsqueda híbrida: primero BD local, luego RENIEC)
app.get('/api/customers/dni/:dni', async (req, res) => {
  try {
    const { dni } = req.params;
    
    // Validar formato de DNI
    if (!/^\d{8}$/.test(dni)) {
      return res.status(400).json({
        success: false,
        error: 'DNI debe tener exactamente 8 dígitos'
      });
    }
    
    // PASO 1: Buscar primero en la base de datos local (Supabase)
    console.log(`🔍 Buscando DNI ${dni} en base de datos local...`);
    const { data: localCustomer, error: localError } = await supabase
      .from('clientes')
      .select('*')
      .eq('numero_documento', dni)
      .single();
    
    // Si se encuentra en la base de datos local, devolverlo inmediatamente
    if (localCustomer && !localError) {
      console.log(`✅ DNI ${dni} encontrado en base de datos local`);
      return res.json({
        success: true,
        source: 'local_database',
        data: {
          numero_documento: localCustomer.numero_documento,
          nombre_completo: localCustomer.nombre_completo,
          direccion: localCustomer.direccion || '',
          telefono: localCustomer.telefono || '',
          email: localCustomer.email || ''
        }
      });
    }
    
    // PASO 2: Si no existe en BD local, consultar API de RENIEC
    console.log(`🌐 DNI ${dni} no encontrado localmente, consultando RENIEC...`);
    try {
      // Usar la ruta interna de RENIEC que ya está configurada
      const reniecResponse = await axios.get(`http://localhost:${PORT}/api/reniec/dni/${dni}`);
      
      if (reniecResponse.data && reniecResponse.data.success) {
        const reniecData = reniecResponse.data.data;
        
        // PASO 3: Devolver SOLO los datos básicos de RENIEC (NO guardar automáticamente)
        console.log(`✅ Datos de RENIEC obtenidos para DNI ${dni} - Solo mostrando datos básicos`);
        return res.json({
          success: true,
          source: 'reniec_api',
          data: {
            numero_documento: reniecData.dni,
            nombre_completo: reniecData.nombre_completo
            // NO incluir direccion, telefono, correo - solo datos básicos de RENIEC
          }
        });
      }
    } catch (reniecError) {
      console.log(`❌ Error consultando RENIEC para DNI ${dni}:`, reniecError.message);
    }
    
    // Si no se encuentra en ningún lado
    console.log(`❌ DNI ${dni} no encontrado en BD local ni en RENIEC`);
    res.status(404).json({
      success: false,
      message: 'Cliente no encontrado en base de datos local ni en RENIEC'
    });
    
  } catch (error) {
    console.error('Error buscando cliente:', error);
    res.status(500).json({
      success: false,
      message: 'Error interno del servidor',
      details: error.message
    });
  }
});

// Ruta para sección Clientes - Solo consulta base de datos local
app.get('/api/customers/local/dni/:dni', async (req, res) => {
  try {
    const { dni } = req.params;
    
    // Validar formato de DNI
    if (!/^\d{8}$/.test(dni)) {
      return res.status(400).json({
        error: 'DNI debe tener exactamente 8 dígitos'
      });
    }
    
    // Buscar en la base de datos Supabase
    const { data: customer, error } = await supabase
      .from('clientes')
      .select('*')
      .eq('numero_documento', dni)
      .single();
    
    if (error) {
      if (error.code === 'PGRST116') {
        return res.status(404).json({ error: 'Cliente no encontrado' });
      }
      throw error;
    }
    
    res.json({
      numero_documento: customer.numero_documento,
      nombre_completo: customer.nombre_completo,
      direccion: customer.direccion || '',
      telefono: customer.telefono || '',
      email: customer.email || ''
    });
    
  } catch (error) {
    console.error('Error buscando cliente local:', error);
    res.status(500).json({
      error: 'Error interno del servidor',
      details: error.message
    });
  }
});

// Crear nuevo cliente
app.post('/api/customers', async (req, res) => {
  try {
    const { dni, nombres, apellido_paterno, apellido_materno, direccion, telefono, correo } = req.body;
    
    // Validar datos requeridos
    if (!dni || !nombres || !apellido_paterno) {
      return res.status(400).json({ 
        error: 'DNI, nombres y apellido paterno son requeridos' 
      });
    }
    
    // Verificar si el cliente ya existe en Supabase
    const { data: existingCustomer, error: checkError } = await supabase
      .from('clientes')
      .select('id')
      .eq('dni', dni)
      .single();
    
    if (existingCustomer && !checkError) {
      return res.status(409).json({ 
        error: 'Ya existe un cliente con este DNI' 
      });
    }
    
    // Crear nuevo cliente en Supabase
    const { data: newCustomer, error: insertError } = await supabase
      .from('clientes')
      .insert({
        dni,
        nombres,
        apellido_paterno,
        apellido_materno,
        direccion: direccion || '',
        telefono: telefono || '',
        correo: correo || ''
      })
      .select()
      .single();
    
    if (insertError) {
      console.error('Error insertando cliente:', insertError);
      return res.status(500).json({ 
        error: 'Error al crear el cliente',
        details: insertError.message
      });
    }
    
    res.status(201).json(newCustomer);
    
  } catch (error) {
    console.error('Error creando cliente:', error);
    res.status(500).json({ 
      error: 'Error interno del servidor',
      details: error.message
    });
  }
});

// Rutas para órdenes de trabajo
app.post('/api/ordenes-trabajo', async (req, res) => {
  try {
    const { 
      datos_reniec, 
      diagnostico_cliente, 
      es_ticket_inicial = false,
      recepcionista_id,
      organizacion_id
    } = req.body;

    // Validar datos requeridos
    if (!diagnostico_cliente) {
      return res.status(400).json({ 
        error: 'El diagnóstico del cliente es requerido' 
      });
    }

    if (es_ticket_inicial && !datos_reniec) {
      return res.status(400).json({ 
        error: 'Los datos de RENIEC son requeridos para tickets iniciales' 
      });
    }

    if (!recepcionista_id) {
      return res.status(400).json({ 
        error: 'El campo recepcionista_id es requerido' 
      });
    }

    if (!organizacion_id) {
      return res.status(400).json({ 
        error: 'El campo organizacion_id es requerido' 
      });
    }

    // Para tickets iniciales, crear cliente y vehículo temporales
    let cliente_id, vehiculo_id;
    const { placa } = req.body;
    
    if (es_ticket_inicial) {
      // Verificar si el cliente ya existe en Supabase
      const { data: existingClient, error: checkError } = await supabase
        .from('clientes')
        .select('id')
        .eq('numero_documento', datos_reniec.numero_documento)
        .single();
      
      if (existingClient && !checkError) {
        // Cliente ya existe, usar su ID
        cliente_id = existingClient.id;
        console.log(`✅ Cliente con DNI ${datos_reniec.numero_documento} ya existe, usando ID: ${cliente_id}`);
      } else {
        // Cliente no existe, crear uno nuevo
        const { data: clienteTemp, error: clienteError } = await supabase
          .from('clientes')
          .insert({
            numero_documento: datos_reniec.numero_documento,
            nombre_completo: datos_reniec.nombre_completo,
            organizacion_id: req.body.organizacion_id,
            direccion: datos_reniec.direccion || '',
            telefono: '',
            email: ''
          })
          .select()
          .single();
        
        if (clienteError) {
          console.error('Error creando cliente temporal:', clienteError);
          return res.status(500).json({ 
            error: 'Error al crear cliente temporal',
            details: clienteError.message
          });
        }
        
        cliente_id = clienteTemp.id;
        console.log(`✅ Cliente temporal creado con DNI ${datos_reniec.numero_documento}, ID: ${cliente_id}`);
      }

      // Buscar vehículo existente por placa si se proporciona
      if (placa) {
        console.log(`🔍 Buscando vehículo existente con placa: ${placa}`);
        
        const { data: vehiculoExistente, error: busquedaError } = await supabase
          .from('vehiculos')
          .select('id')
          .eq('placa', placa)
          .single();

        if (!busquedaError && vehiculoExistente) {
          console.log(`✅ Vehículo encontrado, reutilizando ID: ${vehiculoExistente.id}`);
          vehiculo_id = vehiculoExistente.id;
          
          // Asegurar que exista la relación vehiculo-cliente
          await supabase
            .from('vehiculo_clientes')
            .upsert({
              organizacion_id: req.body.organizacion_id,
              vehiculo_id: vehiculo_id,
              cliente_id: cliente_id,
              relacion: 'propietario',
              es_actual: true
            });
        } else {
          console.log(`❌ Vehículo con placa ${placa} no encontrado, creando temporal`);
          
          // Crear vehículo temporal en Supabase
          const { data: vehiculoTemp, error: vehiculoError } = await supabase
            .from('vehiculos')
            .insert({
              organizacion_id: req.body.organizacion_id,
              placa: placa,
              marca: 'POR DEFINIR',
              modelo: 'POR DEFINIR',
              anio: new Date().getFullYear(),
              color: 'POR DEFINIR'
            })
            .select()
            .single();
          
          if (vehiculoError) {
            console.error('Error creando vehículo temporal:', vehiculoError);
            return res.status(500).json({ 
              error: 'Error al crear vehículo temporal',
              details: vehiculoError.message
            });
          }
          
          vehiculo_id = vehiculoTemp.id;

          // Crear la relación vehiculo-cliente
          await supabase
            .from('vehiculo_clientes')
            .insert({
              organizacion_id: req.body.organizacion_id,
              vehiculo_id: vehiculo_id,
              cliente_id: cliente_id,
              relacion: 'propietario',
              es_actual: true
            });
        }
      } else {
        // Si no hay placa, crear vehículo temporal con placa generada
        const { data: vehiculoTemp, error: vehiculoError } = await supabase
          .from('vehiculos')
          .insert({
            organizacion_id: req.body.organizacion_id,
            placa: `TEMP-${Date.now()}`,
            marca: 'POR DEFINIR',
            modelo: 'POR DEFINIR',
            anio: new Date().getFullYear(),
            color: 'POR DEFINIR'
          })
          .select()
          .single();
        
        if (vehiculoError) {
          console.error('Error creando vehículo temporal:', vehiculoError);
          return res.status(500).json({ 
            error: 'Error al crear vehículo temporal',
            details: vehiculoError.message
          });
        }
        
        vehiculo_id = vehiculoTemp.id;

        // Crear la relación vehiculo-cliente
        await supabase
          .from('vehiculo_clientes')
          .insert({
            organizacion_id: req.body.organizacion_id,
            vehiculo_id: vehiculo_id,
            cliente_id: cliente_id,
            relacion: 'propietario',
            es_actual: true
          });
      }
    } else {
      // Para órdenes normales, usar los IDs proporcionados
      cliente_id = req.body.cliente_id;
      vehiculo_id = req.body.vehiculo_id;
      
      // Buscar vehículo existente por placa si se proporciona
      if (placa && !vehiculo_id) {
        console.log(`🔍 Buscando vehículo existente con placa: ${placa}`);
        
        const { data: vehiculoExistente, error: busquedaError } = await supabase
          .from('vehiculos')
          .select('id')
          .eq('placa', placa)
          .single();

        if (!busquedaError && vehiculoExistente) {
          console.log(`✅ Vehículo encontrado, reutilizando ID: ${vehiculoExistente.id}`);
          vehiculo_id = vehiculoExistente.id;
          
          // Si tenemos el cliente, asegurar relación
          if (cliente_id) {
            await supabase
              .from('vehiculo_clientes')
              .upsert({
                organizacion_id: req.body.organizacion_id,
                vehiculo_id: vehiculo_id,
                cliente_id: cliente_id,
                relacion: 'propietario',
                es_actual: true
              });
          }
        } else {
          console.log(`❌ Vehículo con placa ${placa} no encontrado, se debe crear primero`);
          return res.status(400).json({ 
            error: `No se encontró vehículo con placa ${placa}. Debe registrar el vehículo primero.`,
            code: 'VEHICLE_NOT_FOUND'
          });
        }
      } else {
        if (!cliente_id) {
          return res.status(400).json({ 
            error: 'cliente_id es requerido para órdenes normales' 
          });
        }
        
        // Si no se proporciona vehiculo_id válido, crear uno temporal
        if (!vehiculo_id || vehiculo_id.startsWith('temp_vehiculo_')) {
          console.log('Creando vehículo temporal para orden normal');
          
          // Crear vehículo temporal en Supabase
          const { data: vehiculoTemp, error: vehiculoError } = await supabase
            .from('vehiculos')
            .insert({
              organizacion_id: req.body.organizacion_id,
              placa: placa || `TEMP-${Date.now()}`,
              marca: 'POR DEFINIR',
              modelo: 'POR DEFINIR',
              anio: new Date().getFullYear(),
              color: 'POR DEFINIR'
            })
            .select()
            .single();
          
          if (vehiculoError) {
            console.error('Error creando vehículo temporal para orden normal:', vehiculoError);
            return res.status(500).json({ 
              error: 'Error al crear vehículo temporal',
              details: vehiculoError.message
            });
          }
          
          vehiculo_id = vehiculoTemp.id;

          // Crear la relación vehiculo-cliente
          await supabase
            .from('vehiculo_clientes')
            .insert({
              organizacion_id: req.body.organizacion_id,
              vehiculo_id: vehiculo_id,
              cliente_id: cliente_id,
              relacion: 'propietario',
              es_actual: true
            });
        }
      }
    }

    // Crear la orden de trabajo en Supabase
    const { data: newOrden, error: ordenError } = await supabase
      .from('ordenes_trabajo')
      .insert({
        organizacion_id: req.body.organizacion_id,
        cliente_id,
        vehiculo_id,
        recepcionista_id: req.body.recepcionista_id,
        estado: 'pendiente',
        diagnostico_cliente: req.body.diagnostico_cliente,
        kilometraje_ingreso: req.body.kilometraje_ingreso || 0
      })
      .select(`
        *,
        clientes:cliente_id(*),
        vehiculos:vehiculo_id(*)
      `)
      .single();
    
    if (ordenError) {
      console.error('Error creando orden de trabajo:', ordenError);
      return res.status(500).json({ 
        error: 'Error al crear orden de trabajo',
        details: ordenError.message
      });
    }
    
    // Respuesta con información completa
    const response = {
      ...newOrden,
      cliente: newOrden.clientes,
      vehiculo: newOrden.vehiculos
    };
    
    // Limpiar referencias duplicadas
    delete response.clientes;
    delete response.vehiculos;
    
    res.status(201).json(response);
    
  } catch (error) {
    console.error('Error creando orden de trabajo:', error);
    res.status(500).json({ 
      error: 'Error interno del servidor',
      details: error.message 
    });
  }
});

// GET /api/ordenes-trabajo - Obtener todas las órdenes de trabajo
app.get('/api/ordenes-trabajo', async (req, res) => {
  try {
    // Obtener órdenes con información de clientes y vehículos desde Supabase
    const { data: ordenes, error } = await supabase
      .from('ordenes_trabajo')
      .select(`
        *,
        clientes:cliente_id(*),
        vehiculos:vehiculo_id(*)
      `)
      .order('fecha_creacion', { ascending: false });
    
    if (error) {
      console.error('Error obteniendo órdenes de trabajo:', error);
      return res.status(500).json({ 
        error: 'Error al obtener órdenes de trabajo',
        details: error.message 
      });
    }
    
    // Formatear respuesta
    const ordenesFormateadas = ordenes.map(orden => ({
      ...orden,
      cliente: orden.clientes,
      vehiculo: orden.vehiculos
    }));
    
    // Limpiar referencias duplicadas
    ordenesFormateadas.forEach(orden => {
      delete orden.clientes;
      delete orden.vehiculos;
    });
    
    res.json({
      success: true,
      data: ordenesFormateadas,
      total: ordenesFormateadas.length
    });
    
  } catch (error) {
    console.error('Error obteniendo órdenes de trabajo:', error);
    res.status(500).json({ 
      error: 'Error interno del servidor',
      details: error.message 
    });
  }
});

// GET /api/ordenes-trabajo/:id - Obtener una orden de trabajo por ID
app.get('/api/ordenes-trabajo/:id', async (req, res) => {
  try {
    const { id } = req.params;
    
    // Obtener orden con información de cliente y vehículo desde Supabase
    const { data: orden, error } = await supabase
      .from('ordenes_trabajo')
      .select(`
        *,
        clientes:cliente_id(*),
        vehiculos:vehiculo_id(*)
      `)
      .eq('id', id)
      .single();
    
    if (error || !orden) {
      return res.status(404).json({
        success: false,
        error: 'Orden de trabajo no encontrada'
      });
    }
    // Formatear respuesta
    const ordenCompleta = {
      ...orden,
      cliente: orden.clientes,
      vehiculo: orden.vehiculos
    };
    
    // Limpiar referencias duplicadas
    delete ordenCompleta.clientes;
    delete ordenCompleta.vehiculos;
    
    res.json({
      success: true,
      data: ordenCompleta
    });
    
  } catch (error) {
    console.error('Error obteniendo orden de trabajo:', error);
    res.status(500).json({ 
      error: 'Error interno del servidor',
      details: error.message 
    });
  }
});

// CRUD para usuarios
// Crear nuevo usuario
app.post('/api/usuarios', async (req, res) => {
  try {
    const { correo, nombres, apellido_paterno, apellido_materno, dni, rol } = req.body;
    
    // Validar datos requeridos
    if (!correo || !nombres || !apellido_paterno || !dni) {
      return res.status(400).json({ 
        error: 'Correo, nombres, apellido paterno y DNI son requeridos' 
      });
    }
    
    // Verificar si el usuario ya existe
    const { data: existingUser, error: checkError } = await supabase
      .from('perfiles')
      .select('id')
      .eq('dni', dni)
      .single();
    
    if (existingUser) {
      return res.status(409).json({ 
        error: 'Ya existe un usuario con este DNI' 
      });
    }
    
    // Crear usuario en Supabase
    const { data: newUser, error } = await supabase
      .from('perfiles')
      .insert({
        id: crypto.randomUUID(),
        nombre_completo: nombres + ' ' + apellido_paterno + (apellido_materno ? ' ' + apellido_materno : ''),
        dni,
        rol: rol || 'mecanico'
      })
      .select()
      .single();
    
    if (error) {
      console.error('Error creando usuario:', error);
      return res.status(500).json({ 
        error: 'Error al crear usuario',
        details: error.message 
      });
    }
    
    res.status(201).json({
      success: true,
      data: newUser
    });
    
  } catch (error) {
    console.error('Error en POST /api/usuarios:', error);
    res.status(500).json({ 
      error: 'Error interno del servidor',
      details: error.message 
    });
  }
});

// Obtener todos los usuarios
app.get('/api/usuarios', async (req, res) => {
  try {
    const { data: usuarios, error } = await supabase
      .from('perfiles')
      .select('*')
      .order('created_at', { ascending: false });
    
    if (error) {
      console.error('Error obteniendo usuarios:', error);
      return res.status(500).json({ 
        error: 'Error al obtener usuarios',
        details: error.message 
      });
    }
    
    res.json({
      success: true,
      data: usuarios
    });
    
  } catch (error) {
    console.error('Error en GET /api/usuarios:', error);
    res.status(500).json({ 
      error: 'Error interno del servidor',
      details: error.message 
    });
  }
});

// Endpoint directo para RENIEC (usado por el frontend)
app.get('/api/reniec/:dni', async (req, res) => {
  // Redirigir al endpoint de proxy real
  res.redirect(`/api/reniec/dni/${req.params.dni}`);
});

// Proxy para la API de RENIEC (endpoint completo)
app.get('/api/reniec/dni/:dni', async (req, res) => {
  try {
    const { dni } = req.params;
    
    // Validar formato de DNI
    if (!/^\d{8}$/.test(dni)) {
      return res.status(400).json({
        success: false,
        error: 'DNI debe tener exactamente 8 dígitos'
      });
    }

    const RENIEC_API_URL = process.env.RENIEC_API_URL || 'https://api.decolecta.com/v1/reniec/dni';
    const RENIEC_API_TOKEN = process.env.RENIEC_API_TOKEN;

    if (!RENIEC_API_TOKEN || RENIEC_API_TOKEN === 'your_reniec_token_here' || RENIEC_API_TOKEN === 'test_token_for_development') {
      // Retornar error indicando que se necesita configurar el token
      console.log(`❌ Token de RENIEC no configurado. DNI solicitado: ${dni}`);
      console.log(`📝 Para obtener datos reales, configure RENIEC_API_TOKEN en el archivo .env`);
      console.log(`🌐 Obtenga su token en: https://api.decolecta.com`);
      
      return res.status(503).json({
        success: false,
        error: 'Servicio RENIEC no configurado',
        message: 'Para obtener datos reales de RENIEC, configure el token de API en el archivo .env del backend',
        instructions: {
          step1: 'Visite https://api.decolecta.com para obtener un token de API',
          step2: 'Reemplace "your_reniec_token_here" en api/.env con su token real',
          step3: 'Reinicie el servidor backend'
        },
        source: 'configuration_error'
      });
    }

    // Realizar petición a la API real de RENIEC (decolecta.com)
    const response = await fetch(`${RENIEC_API_URL}?numero=${dni}`, {
      method: 'GET',
      headers: {
        'Authorization': `Bearer ${RENIEC_API_TOKEN}`,
        'Content-Type': 'application/json',
        'User-Agent': 'TallerMecanico/1.0'
      },
      timeout: 10000 // 10 segundos de timeout
    });

    if (!response.ok) {
      if (response.status === 429) {
        return res.status(429).json({
          success: false,
          error: 'Demasiadas solicitudes. Intente nuevamente en unos minutos.',
          retryAfter: response.headers.get('retry-after') || 60
        });
      }
      
      throw new Error(`HTTP ${response.status}: ${response.statusText}`);
    }

    const data = await response.json();
    
    // Normalizar la respuesta según la documentación de decolecta.com
    // La API SOLO devuelve: first_name, first_last_name, second_last_name, document_number
    const normalizedData = {
      success: true,
      data: {
        dni: data.document_number || dni,
        nombres: data.first_name || '',
        apellido_paterno: data.first_last_name || '',
        apellido_materno: data.second_last_name || '',
        nombre_completo: data.full_name || `${data.first_last_name || ''} ${data.second_last_name || ''} ${data.first_name || ''}`.trim()
      },
      source: 'reniec_api'
    };

    res.json(normalizedData);
    
  } catch (error) {
    console.error('Error en proxy RENIEC:', error.message);
    
    // En caso de error, retornar datos mock SOLO con los 4 campos que proporciona RENIEC
    const mockData = {
      success: true,
      data: {
        dni: req.params.dni,
        nombres: 'DATOS',
        apellido_paterno: 'NO',
        apellido_materno: 'DISPONIBLES'
        // NO incluir fecha_nacimiento, ubigeo, direccion - RENIEC solo proporciona 4 campos
      },
      source: 'mock_fallback',
      error: error.message
    };
    
    res.json(mockData);
  }
});

// Manejo de errores global
app.use((err, req, res, next) => {
  console.error('Error no manejado:', err);
  res.status(500).json({
    success: false,
    error: 'Error interno del servidor'
  });
});

// Manejo de rutas no encontradas
app.use('*', (req, res) => {
  res.status(404).json({
    success: false,
    error: 'Endpoint no encontrado'
  });
});

app.listen(PORT, () => {
  console.log(`🚀 Servidor backend ejecutándose en puerto ${PORT}`);
  console.log(`📋 Health check: http://localhost:${PORT}/health`);
  console.log(`🔍 API RENIEC: http://localhost:${PORT}/api/reniec/dni/{dni}`);
});