-- ============================================================================
-- DATOS DEMO PARA HOTEL_MVP
-- Compatible con el frontend actual y el backend PostgreSQL del MVP
-- ============================================================================

BEGIN;

SET search_path TO hotel_mvp, public;

DO $$
DECLARE
    v_plan_id UUID;
    v_plan_basico_id UUID;
    v_inquilino_id UUID;
    v_inquilino_x_id UUID;
    v_sede_id UUID;
    v_sede_x_id UUID;
    v_superadmin_rol UUID;
    v_admin_rol UUID;
    v_recepcionista_rol UUID;
    v_usuario_final_rol UUID;
    v_superadmin_id UUID;
    v_admin_id UUID;
    v_admin_x_id UUID;
    v_recepcionista_id UUID;
    v_maria_id UUID;
    v_rodrigo_id UUID;
    v_carlos_cliente UUID;
    v_maria_cliente UUID;
    v_rodrigo_cliente UUID;
    v_tipo_101 UUID;
    v_tipo_102 UUID;
    v_tipo_201 UUID;
    v_tipo_202 UUID;
    v_tipo_301 UUID;
    v_tipo_401 UUID;
    v_hab_101 UUID;
    v_hab_102 UUID;
    v_hab_201 UUID;
    v_hab_202 UUID;
    v_hab_301 UUID;
    v_hab_401 UUID;
    v_metodo_visa UUID;
    v_metodo_yape UUID;
    v_reserva_1 UUID;
    v_reserva_2 UUID;
BEGIN
    SELECT id INTO v_plan_id FROM planes WHERE codigo = 'PRO';
    SELECT id INTO v_plan_basico_id FROM planes WHERE codigo = 'BASICO';

    INSERT INTO inquilinos (
        plan_id, codigo, nombre_legal, nombre_comercial, documento_fiscal,
        correo, telefono, pais_codigo, zona_horaria, moneda_codigo, estado, fin_prueba_en, configuracion
    )
    VALUES (
        v_plan_id, 'HOTEL-DEMO', 'Hotel Premier S.A.C.', 'Hotel Premier', '20123456789',
        'admin@premier.pe', '+51 952 111 222', 'PE', 'America/Lima', 'PEN', 'activo', NOW() + INTERVAL '30 days',
        jsonb_build_object(
            'branding', jsonb_build_object(
                'nombre_publico', 'Hotel Premier',
                'ubicacion_corta', 'Tacna, Perú',
                'hero_titulo', 'Disfruta una experiencia inolvidable en Premier',
                'hero_subtitulo', 'Reserva habitaciones cómodas, modernas y totalmente equipadas en el corazón de Tacna.',
                'descripcion_corta', 'Hotel moderno en el corazón de Tacna, Perú. Ofrecemos una experiencia inolvidable con las mejores comodidades.',
                'direccion_publica', 'Av. Bolognesi 125, Tacna, Perú',
                'telefono_contacto', '+51 052 123 456',
                'correo_contacto', 'reservas@hotelpremier.pe',
                'footer_texto', '© 2025 Hotel Premier. Todos los derechos reservados.',
                'logo_letra', 'P',
                'logo_texto', 'Premier',
                'color_primario', '#355C7D',
                'color_secundario', '#C06C84',
                'ventajas', jsonb_build_array(
                    jsonb_build_object('titulo','WiFi Gratuito','descripcion','Conexión de alta velocidad en todas las áreas del hotel','icono','wifi'),
                    jsonb_build_object('titulo','Cocina Equipada','descripcion','Habitaciones con cocina completa disponibles','icono','kitchen'),
                    jsonb_build_object('titulo','Recepción 24h','descripcion','Personal disponible las 24 horas para asistirte','icono','clock'),
                    jsonb_build_object('titulo','Estacionamiento','descripcion','Amplio estacionamiento gratuito para huéspedes','icono','car'),
                    jsonb_build_object('titulo','Lavandería','descripcion','Servicio de lavandería y planchado disponible','icono','shield'),
                    jsonb_build_object('titulo','Excelente Ubicación','descripcion','En el corazón de Tacna, cerca de todo','icono','mappin')
                ),
                'galeria', jsonb_build_array(
                    jsonb_build_object('url','https://images.unsplash.com/photo-1571003123894-1f0594d2b5d9?w=600&h=400&fit=crop&auto=format','alt','Piscina del hotel','tall',false),
                    jsonb_build_object('url','https://images.unsplash.com/photo-1445019980597-93fa8acb246c?w=600&h=400&fit=crop&auto=format','alt','Restaurante del hotel','tall',false),
                    jsonb_build_object('url','https://images.unsplash.com/photo-1540555700478-4be289fbecef?w=600&h=800&fit=crop&auto=format','alt','Área de spa','tall',true)
                ),
                'testimonios', jsonb_build_array(
                    jsonb_build_object('nombre','María González','ciudad','Lima, Perú','rating',5,'comentario','Excelente hotel, las habitaciones son muy cómodas y el personal es sumamente atento.','iniciales','MG','fecha','Diciembre 2024'),
                    jsonb_build_object('nombre','Carlos Rodríguez','ciudad','Arequipa, Perú','rating',5,'comentario','Una experiencia increíble. La Suite Premium superó todas mis expectativas.','iniciales','CR','fecha','Noviembre 2024')
                ),
                'ubicacion_titulo', '¿Dónde estamos?',
                'ubicacion_descripcion', 'En el centro de la ciudad',
                'imagenes_home', jsonb_build_array(
                    'https://images.unsplash.com/photo-1566073771259-6a8506099945?w=1920&h=1080&fit=crop&auto=format',
                    'https://images.unsplash.com/photo-1551882547-ff40c63fe5fa?w=1920&h=1080&fit=crop&auto=format',
                    'https://images.unsplash.com/photo-1564501049412-61c2a3083791?w=1920&h=1080&fit=crop&auto=format'
                )
            )
        )
    )
    ON CONFLICT (codigo) DO UPDATE
    SET nombre_legal = EXCLUDED.nombre_legal,
        nombre_comercial = EXCLUDED.nombre_comercial,
        correo = EXCLUDED.correo,
        telefono = EXCLUDED.telefono,
        estado = EXCLUDED.estado,
        configuracion = jsonb_build_object(
            'branding', jsonb_build_object(
                'nombre_publico', 'Hotel Premier',
                'ubicacion_corta', 'Tacna, Perú',
                'hero_titulo', 'Disfruta una experiencia inolvidable en Premier',
                'hero_subtitulo', 'Reserva habitaciones cómodas, modernas y totalmente equipadas en el corazón de Tacna.',
                'descripcion_corta', 'Hotel moderno en el corazón de Tacna, Perú. Ofrecemos una experiencia inolvidable con las mejores comodidades.',
                'direccion_publica', 'Av. Bolognesi 125, Tacna, Perú',
                'telefono_contacto', '+51 052 123 456',
                'correo_contacto', 'reservas@hotelpremier.pe',
                'footer_texto', '© 2025 Hotel Premier. Todos los derechos reservados.',
                'logo_letra', 'P',
                'logo_texto', 'Premier',
                'color_primario', '#355C7D',
                'color_secundario', '#C06C84',
                'imagenes_home', jsonb_build_array(
                    'https://images.unsplash.com/photo-1566073771259-6a8506099945?w=1920&h=1080&fit=crop&auto=format',
                    'https://images.unsplash.com/photo-1551882547-ff40c63fe5fa?w=1920&h=1080&fit=crop&auto=format',
                    'https://images.unsplash.com/photo-1564501049412-61c2a3083791?w=1920&h=1080&fit=crop&auto=format'
                )
            )
        )
    RETURNING id INTO v_inquilino_id;

    INSERT INTO inquilinos (
        plan_id, codigo, nombre_legal, nombre_comercial, documento_fiscal,
        correo, telefono, pais_codigo, zona_horaria, moneda_codigo, estado, fin_prueba_en, configuracion
    )
    VALUES (
        v_plan_basico_id, 'HOTEL-X', 'Hotel X S.A.C.', 'Hotel X', '20999888777',
        'info@hotelx.pe', '+51 900 000 001', 'PE', 'America/Lima', 'PEN', 'activo', NOW() + INTERVAL '15 days',
        jsonb_build_object(
            'branding', jsonb_build_object(
                'nombre_publico', 'Hotel X',
                'ubicacion_corta', 'Lima, Perú',
                'hero_titulo', 'Descubre la experiencia urbana de Hotel X',
                'hero_subtitulo', 'Una misma plataforma, una identidad distinta para cada hotel.',
                'descripcion_corta', 'Hotel X combina diseño contemporáneo, ubicación estratégica y una experiencia digital ágil para sus huéspedes.',
                'direccion_publica', 'Av. Javier Prado 450, Lima, Perú',
                'telefono_contacto', '+51 01 456 7890',
                'correo_contacto', 'reservas@hotelx.pe',
                'footer_texto', '© 2025 Hotel X. Todos los derechos reservados.',
                'logo_letra', 'X',
                'logo_texto', 'Hotel X',
                'color_primario', '#0F766E',
                'color_secundario', '#F59E0B',
                'ventajas', jsonb_build_array(
                    jsonb_build_object('titulo','Check-in Ágil','descripcion','Ingreso rápido pensado para viajes ejecutivos y urbanos','icono','clock'),
                    jsonb_build_object('titulo','Suites Modernas','descripcion','Habitaciones con diseño contemporáneo y foco en productividad','icono','kitchen'),
                    jsonb_build_object('titulo','Ubicación Estratégica','descripcion','Muy cerca de centros corporativos y puntos clave de la ciudad','icono','mappin'),
                    jsonb_build_object('titulo','Conectividad Total','descripcion','WiFi estable y espacios cómodos para trabajo remoto','icono','wifi')
                ),
                'galeria', jsonb_build_array(
                    jsonb_build_object('url','https://images.unsplash.com/photo-1522798514-97ceb8c4f1c8?w=600&h=400&fit=crop&auto=format','alt','Suite ejecutiva','tall',false),
                    jsonb_build_object('url','https://images.unsplash.com/photo-1505693416388-ac5ce068fe85?w=600&h=400&fit=crop&auto=format','alt','Habitación urbana','tall',false),
                    jsonb_build_object('url','https://images.unsplash.com/photo-1445019980597-93fa8acb246c?w=600&h=800&fit=crop&auto=format','alt','Lounge gastronómico','tall',true)
                ),
                'testimonios', jsonb_build_array(
                    jsonb_build_object('nombre','Laura Méndez','ciudad','Lima, Perú','rating',5,'comentario','La experiencia fue moderna y práctica, ideal para una estadía de trabajo.','iniciales','LM','fecha','Febrero 2025'),
                    jsonb_build_object('nombre','Diego Paredes','ciudad','Cusco, Perú','rating',4,'comentario','Muy buena ubicación y habitaciones cómodas para viajes cortos.','iniciales','DP','fecha','Marzo 2025')
                ),
                'ubicacion_titulo', 'Ubicación estratégica',
                'ubicacion_descripcion', 'Con acceso rápido a la zona financiera y comercial',
                'imagenes_home', jsonb_build_array(
                    'https://images.unsplash.com/photo-1522798514-97ceb8c4f1c8?w=1920&h=1080&fit=crop&auto=format',
                    'https://images.unsplash.com/photo-1505693416388-ac5ce068fe85?w=1920&h=1080&fit=crop&auto=format',
                    'https://images.unsplash.com/photo-1445019980597-93fa8acb246c?w=1920&h=1080&fit=crop&auto=format'
                )
            )
        )
    )
    ON CONFLICT (codigo) DO UPDATE
    SET nombre_legal = EXCLUDED.nombre_legal,
        nombre_comercial = EXCLUDED.nombre_comercial,
        correo = EXCLUDED.correo,
        telefono = EXCLUDED.telefono,
        estado = EXCLUDED.estado,
        configuracion = EXCLUDED.configuracion
    RETURNING id INTO v_inquilino_x_id;

    INSERT INTO suscripciones (
        inquilino_id, plan_id, estado, ciclo_facturacion,
        fecha_inicio, fecha_siguiente_cobro, monto
    )
    VALUES (
        v_inquilino_id, v_plan_id, 'activa', 'mensual',
        NOW(), NOW() + INTERVAL '30 days', 249.00
    )
    ON CONFLICT DO NOTHING;

    INSERT INTO suscripciones (
        inquilino_id, plan_id, estado, ciclo_facturacion,
        fecha_inicio, fecha_siguiente_cobro, monto
    )
    VALUES (
        v_inquilino_x_id, v_plan_basico_id, 'activa', 'mensual',
        NOW(), NOW() + INTERVAL '30 days', 99.00
    )
    ON CONFLICT DO NOTHING;

    INSERT INTO sedes (
        inquilino_id, codigo, nombre, descripcion, correo, telefono,
        direccion_linea1, ciudad, region, pais_codigo, es_principal, activa
    )
    VALUES (
        v_inquilino_id, 'PRINCIPAL', 'Sede Principal', 'Hotel urbano para reservas demo',
        'reservas@premier.pe', '+51 952 111 222', 'Av. Principal 123', 'Tacna', 'Tacna', 'PE', TRUE, TRUE
    )
    ON CONFLICT (inquilino_id, codigo) DO UPDATE
    SET nombre = EXCLUDED.nombre,
        descripcion = EXCLUDED.descripcion,
        correo = EXCLUDED.correo,
        telefono = EXCLUDED.telefono,
        es_principal = TRUE,
        activa = TRUE
    RETURNING id INTO v_sede_id;

    INSERT INTO sedes (
        inquilino_id, codigo, nombre, descripcion, correo, telefono,
        direccion_linea1, ciudad, region, pais_codigo, es_principal, activa
    )
    VALUES (
        v_inquilino_x_id, 'PRINCIPAL', 'Sede Principal X', 'Hotel urbano para demo multitenant',
        'reservas@hotelx.pe', '+51 900 000 001', 'Av. Javier Prado 450', 'Lima', 'Lima', 'PE', TRUE, TRUE
    )
    ON CONFLICT (inquilino_id, codigo) DO UPDATE
    SET nombre = EXCLUDED.nombre,
        descripcion = EXCLUDED.descripcion,
        correo = EXCLUDED.correo,
        telefono = EXCLUDED.telefono,
        es_principal = TRUE,
        activa = TRUE
    RETURNING id INTO v_sede_x_id;

    SELECT id INTO v_superadmin_rol FROM roles WHERE codigo = 'SUPERADMINISTRADOR';
    SELECT id INTO v_admin_rol FROM roles WHERE codigo = 'ADMINISTRADOR_INQUILINO';
    SELECT id INTO v_usuario_final_rol FROM roles WHERE codigo = 'USUARIO_FINAL';

    INSERT INTO roles (codigo, nombre, descripcion, es_base)
    VALUES ('RECEPCIONISTA', 'Recepcionista', 'Gestiona reservas, huespedes y pagos', TRUE)
    ON CONFLICT (codigo) DO UPDATE
    SET nombre = EXCLUDED.nombre,
        descripcion = EXCLUDED.descripcion
    RETURNING id INTO v_recepcionista_rol;

    INSERT INTO usuarios (
        correo, hash_contrasena, nombres, apellidos, telefono,
        tipo_documento, numero_documento, estado, es_superadministrador, correo_verificado_en
    )
    VALUES (
        'admin@saashotel.pe',
        '9b6d30fa4f4d9a2e5b9bb84cf4c98f92:4d4894c0cebe67be9ffd9f4a7f69d65a349a2bd4d72380c01f586a925cda0276e03bdcc686eced75639282b4189cb94c62a1ce86ba7f818f7673adc4b1f0795e',
        'Paula', 'Suarez', '+51 900 111 222', 'DNI', '99999991', 'activo', TRUE, NOW()
    )
    ON CONFLICT (tipo_documento, numero_documento) DO UPDATE
    SET nombres = EXCLUDED.nombres,
        correo = EXCLUDED.correo,
        apellidos = EXCLUDED.apellidos,
        telefono = EXCLUDED.telefono,
        estado = EXCLUDED.estado,
        es_superadministrador = TRUE
    RETURNING id INTO v_superadmin_id;

    INSERT INTO usuarios (
        correo, hash_contrasena, nombres, apellidos, telefono,
        tipo_documento, numero_documento, estado, correo_verificado_en
    )
    VALUES (
        'admin@premier.pe',
        '989075d756717558b913af6fa5657646:baeaefcf5dcca3b26d31aed0c65c0165080b668901b02748356215342c104c075ece75540a9541ebbd3ff798f379a07644e616046a6483a086a570836e953835',
        'Roberto', 'Mamani', '+51 952 111 222', 'DNI', '12345678', 'activo', NOW()
    )
    ON CONFLICT (tipo_documento, numero_documento) DO UPDATE
    SET nombres = EXCLUDED.nombres,
        correo = EXCLUDED.correo,
        apellidos = EXCLUDED.apellidos,
        telefono = EXCLUDED.telefono,
        estado = EXCLUDED.estado
    RETURNING id INTO v_admin_id;

    INSERT INTO usuarios (
        correo, hash_contrasena, nombres, apellidos, telefono,
        tipo_documento, numero_documento, estado, correo_verificado_en
    )
    VALUES (
        'admin@hotelx.pe',
        '989075d756717558b913af6fa5657646:baeaefcf5dcca3b26d31aed0c65c0165080b668901b02748356215342c104c075ece75540a9541ebbd3ff798f379a07644e616046a6483a086a570836e953835',
        'Ximena', 'Rios', '+51 900 000 002', 'DNI', '55667788', 'activo', NOW()
    )
    ON CONFLICT (tipo_documento, numero_documento) DO UPDATE
    SET nombres = EXCLUDED.nombres,
        correo = EXCLUDED.correo,
        apellidos = EXCLUDED.apellidos,
        telefono = EXCLUDED.telefono,
        estado = EXCLUDED.estado
    RETURNING id INTO v_admin_x_id;

    INSERT INTO usuarios (
        correo, hash_contrasena, nombres, apellidos, telefono,
        tipo_documento, numero_documento, estado, correo_verificado_en
    )
    VALUES (
        'recepcion@premier.pe',
        '61fa11f5f420289da0bb9eecf48dc5a8:e90871dd51897cbc0137d09ef803a0252dc4645647d8fbf64d8e8055e90e1a76a06a2945f4c7eb70529d44d975d7663b91066a62cb095088abd9f5ffadf6be3f',
        'Lucia', 'Torres', '+51 953 333 444', 'DNI', '23456789', 'activo', NOW()
    )
    ON CONFLICT (tipo_documento, numero_documento) DO UPDATE
    SET nombres = EXCLUDED.nombres,
        correo = EXCLUDED.correo,
        apellidos = EXCLUDED.apellidos,
        telefono = EXCLUDED.telefono,
        estado = EXCLUDED.estado
    RETURNING id INTO v_recepcionista_id;

    INSERT INTO usuarios (
        correo, hash_contrasena, nombres, apellidos, telefono,
        tipo_documento, numero_documento, estado, correo_verificado_en
    )
    VALUES (
        'maria@example.com',
        '00ec4fe5357d2aad2ff41fa74f3515cf:61c875b97a70a0c32470fb126c9c45aad6b4d3cf917d1476a9dea97f21c36c635442cdc04944fd99754a3433cccb3409078ac8b8d66a9aa6f152ba0681f1c05b',
        'Maria', 'Gonzalez', '+51 999 123 456', 'DNI', '87654321', 'activo', NOW()
    )
    ON CONFLICT (tipo_documento, numero_documento) DO UPDATE
    SET nombres = EXCLUDED.nombres,
        correo = EXCLUDED.correo,
        apellidos = EXCLUDED.apellidos,
        telefono = EXCLUDED.telefono,
        estado = EXCLUDED.estado
    RETURNING id INTO v_maria_id;

    INSERT INTO usuarios (
        correo, hash_contrasena, nombres, apellidos, telefono,
        tipo_documento, numero_documento, estado, correo_verificado_en
    )
    VALUES (
        'ninarodrigo7@gmail.com',
        'f0475c22a432aaee502c1395303b3b86:4a165af97bb558328ff8fad2f8644b6900b2d91bd05c63c13a56acbcb263134e7e6e9afa03ea17c9fd2631ce9f281e7a68561223a33f172411ee95612a7d1a30',
        'Rodrigo', 'Nina', '999999999', 'DNI', '77777777', 'activo', NOW()
    )
    ON CONFLICT (tipo_documento, numero_documento) DO UPDATE
    SET nombres = EXCLUDED.nombres,
        correo = EXCLUDED.correo,
        apellidos = EXCLUDED.apellidos,
        telefono = EXCLUDED.telefono,
        estado = EXCLUDED.estado
    RETURNING id INTO v_rodrigo_id;

    INSERT INTO usuarios_inquilino (inquilino_id, usuario_id, sede_principal_id, estado)
    VALUES
        (v_inquilino_id, v_admin_id, v_sede_id, 'activo'),
        (v_inquilino_x_id, v_admin_x_id, v_sede_x_id, 'activo'),
        (v_inquilino_id, v_recepcionista_id, v_sede_id, 'activo'),
        (v_inquilino_id, v_maria_id, v_sede_id, 'activo'),
        (v_inquilino_id, v_rodrigo_id, v_sede_id, 'activo')
    ON CONFLICT (inquilino_id, usuario_id) DO UPDATE
    SET sede_principal_id = EXCLUDED.sede_principal_id,
        estado = EXCLUDED.estado;

    INSERT INTO usuario_roles (inquilino_id, usuario_id, rol_id, sede_id)
    VALUES
        (v_inquilino_id, v_admin_id, v_admin_rol, v_sede_id),
        (v_inquilino_x_id, v_admin_x_id, v_admin_rol, v_sede_x_id),
        (v_inquilino_id, v_recepcionista_id, v_recepcionista_rol, v_sede_id),
        (v_inquilino_id, v_maria_id, v_usuario_final_rol, v_sede_id),
        (v_inquilino_id, v_rodrigo_id, v_usuario_final_rol, v_sede_id),
        (NULL, v_superadmin_id, v_superadmin_rol, NULL)
    ON CONFLICT DO NOTHING;

    INSERT INTO clientes (
        inquilino_id, usuario_id, nombres, apellidos, correo, telefono,
        tipo_documento, numero_documento, nacionalidad, estado, fecha_creacion
    )
    VALUES
        (v_inquilino_id, v_maria_id, 'Maria', 'Gonzalez', 'maria@example.com', '+51 999 123 456', 'DNI', '87654321', 'Peruana', 'activo', '2024-03-10T00:00:00Z'),
        (v_inquilino_id, NULL, 'Carlos', 'Rodriguez', 'carlos@example.com', '+51 988 234 567', 'DNI', '76543210', 'Peruano', 'activo', '2024-06-22T00:00:00Z'),
        (v_inquilino_id, v_rodrigo_id, 'Rodrigo', 'Nina', 'ninarodrigo7@gmail.com', '999999999', 'DNI', '77777777', 'Peruana', 'activo', '2026-07-09T19:40:05.447Z')
    ON CONFLICT (inquilino_id, tipo_documento, numero_documento) DO UPDATE
    SET usuario_id = EXCLUDED.usuario_id,
        nombres = EXCLUDED.nombres,
        apellidos = EXCLUDED.apellidos,
        correo = EXCLUDED.correo,
        telefono = EXCLUDED.telefono,
        nacionalidad = EXCLUDED.nacionalidad,
        estado = EXCLUDED.estado;

    SELECT id INTO v_maria_cliente FROM clientes WHERE inquilino_id = v_inquilino_id AND numero_documento = '87654321';
    SELECT id INTO v_carlos_cliente FROM clientes WHERE inquilino_id = v_inquilino_id AND numero_documento = '76543210';
    SELECT id INTO v_rodrigo_cliente FROM clientes WHERE inquilino_id = v_inquilino_id AND numero_documento = '77777777';

    INSERT INTO tipos_habitacion (
        inquilino_id, sede_id, codigo, nombre, tipo, descripcion,
        capacidad, precio_base, amenidades, imagen_principal_url, imagenes, activo
    )
    VALUES
        (v_inquilino_id, v_sede_id, 'TIPO-101', 'Habitacion Individual', 'individual', 'Habitacion acogedora para el viajero solitario.', 1, 90, '["wifi","tv","bath","ac"]'::jsonb, 'https://images.unsplash.com/photo-1631049307264-da0ec9d70304?w=600&h=400&fit=crop&auto=format', '["https://images.unsplash.com/photo-1631049307264-da0ec9d70304?w=600&h=400&fit=crop&auto=format"]'::jsonb, TRUE),
        (v_inquilino_id, v_sede_id, 'TIPO-102', 'Habitacion Individual Plus', 'individual', 'Individual con vistas a la ciudad y escritorio amplio.', 1, 100, '["wifi","tv","bath","ac"]'::jsonb, 'https://images.unsplash.com/photo-1595526114035-0d45ed16cfbf?w=600&h=400&fit=crop&auto=format', '["https://images.unsplash.com/photo-1595526114035-0d45ed16cfbf?w=600&h=400&fit=crop&auto=format"]'::jsonb, TRUE),
        (v_inquilino_id, v_sede_id, 'TIPO-201', 'Habitacion Doble', 'doble', 'Dos camas individuales, perfecta para companeros de viaje.', 2, 140, '["wifi","tv","bath","ac"]'::jsonb, 'https://images.unsplash.com/photo-1590490360182-c33d57733427?w=600&h=400&fit=crop&auto=format', '["https://images.unsplash.com/photo-1590490360182-c33d57733427?w=600&h=400&fit=crop&auto=format"]'::jsonb, TRUE),
        (v_inquilino_id, v_sede_id, 'TIPO-202', 'Habitacion Matrimonial', 'matrimonial', 'Cama king size con cocina equipada.', 2, 170, '["wifi","tv","bath","ac","kitchen"]'::jsonb, 'https://images.unsplash.com/photo-1505693314120-0d443867891c?w=600&h=400&fit=crop&auto=format', '["https://images.unsplash.com/photo-1505693314120-0d443867891c?w=600&h=400&fit=crop&auto=format"]'::jsonb, TRUE),
        (v_inquilino_id, v_sede_id, 'TIPO-301', 'Suite Familiar', 'familiar', 'Amplia suite con sala de estar y cocina completa.', 4, 280, '["wifi","tv","bath","ac","kitchen","parking"]'::jsonb, 'https://images.unsplash.com/photo-1611892440504-42a792e24d32?w=600&h=400&fit=crop&auto=format', '["https://images.unsplash.com/photo-1611892440504-42a792e24d32?w=600&h=400&fit=crop&auto=format"]'::jsonb, TRUE),
        (v_inquilino_id, v_sede_id, 'TIPO-401', 'Suite Premium', 'suite', 'Suite de lujo con jacuzzi y terraza panoramica.', 2, 420, '["wifi","tv","bath","ac","kitchen","parking"]'::jsonb, 'https://images.unsplash.com/photo-1582719478250-c89cae4dc85b?w=600&h=400&fit=crop&auto=format', '["https://images.unsplash.com/photo-1582719478250-c89cae4dc85b?w=600&h=400&fit=crop&auto=format"]'::jsonb, TRUE)
    ON CONFLICT (inquilino_id, sede_id, codigo) DO UPDATE
    SET nombre = EXCLUDED.nombre,
        tipo = EXCLUDED.tipo,
        descripcion = EXCLUDED.descripcion,
        capacidad = EXCLUDED.capacidad,
        precio_base = EXCLUDED.precio_base,
        amenidades = EXCLUDED.amenidades,
        imagen_principal_url = EXCLUDED.imagen_principal_url,
        imagenes = EXCLUDED.imagenes,
        activo = TRUE;

    SELECT id INTO v_tipo_101 FROM tipos_habitacion WHERE inquilino_id = v_inquilino_id AND codigo = 'TIPO-101';
    SELECT id INTO v_tipo_102 FROM tipos_habitacion WHERE inquilino_id = v_inquilino_id AND codigo = 'TIPO-102';
    SELECT id INTO v_tipo_201 FROM tipos_habitacion WHERE inquilino_id = v_inquilino_id AND codigo = 'TIPO-201';
    SELECT id INTO v_tipo_202 FROM tipos_habitacion WHERE inquilino_id = v_inquilino_id AND codigo = 'TIPO-202';
    SELECT id INTO v_tipo_301 FROM tipos_habitacion WHERE inquilino_id = v_inquilino_id AND codigo = 'TIPO-301';
    SELECT id INTO v_tipo_401 FROM tipos_habitacion WHERE inquilino_id = v_inquilino_id AND codigo = 'TIPO-401';

    INSERT INTO habitaciones (inquilino_id, sede_id, tipo_habitacion_id, numero, piso, estado, activa)
    VALUES
        (v_inquilino_id, v_sede_id, v_tipo_101, '101', '1', 'disponible', TRUE),
        (v_inquilino_id, v_sede_id, v_tipo_102, '102', '1', 'disponible', TRUE),
        (v_inquilino_id, v_sede_id, v_tipo_201, '201', '2', 'ocupada', TRUE),
        (v_inquilino_id, v_sede_id, v_tipo_202, '202', '2', 'reservada', TRUE),
        (v_inquilino_id, v_sede_id, v_tipo_301, '301', '3', 'disponible', TRUE),
        (v_inquilino_id, v_sede_id, v_tipo_401, '401', '4', 'mantenimiento', TRUE)
    ON CONFLICT (inquilino_id, sede_id, numero) DO UPDATE
    SET tipo_habitacion_id = EXCLUDED.tipo_habitacion_id,
        piso = EXCLUDED.piso,
        estado = EXCLUDED.estado,
        activa = TRUE;

    SELECT id INTO v_hab_101 FROM habitaciones WHERE inquilino_id = v_inquilino_id AND numero = '101';
    SELECT id INTO v_hab_102 FROM habitaciones WHERE inquilino_id = v_inquilino_id AND numero = '102';
    SELECT id INTO v_hab_201 FROM habitaciones WHERE inquilino_id = v_inquilino_id AND numero = '201';
    SELECT id INTO v_hab_202 FROM habitaciones WHERE inquilino_id = v_inquilino_id AND numero = '202';
    SELECT id INTO v_hab_301 FROM habitaciones WHERE inquilino_id = v_inquilino_id AND numero = '301';
    SELECT id INTO v_hab_401 FROM habitaciones WHERE inquilino_id = v_inquilino_id AND numero = '401';

    INSERT INTO metodos_pago (inquilino_id, sede_id, codigo, nombre, tipo, activo)
    VALUES
        (v_inquilino_id, v_sede_id, 'visa', 'Visa', 'tarjeta', TRUE),
        (v_inquilino_id, v_sede_id, 'yape', 'Yape', 'billetera_digital', TRUE),
        (v_inquilino_id, v_sede_id, 'efectivo', 'Efectivo', 'efectivo', TRUE),
        (v_inquilino_id, v_sede_id, 'transferencia', 'Transferencia', 'transferencia', TRUE)
    ON CONFLICT (inquilino_id, codigo) DO UPDATE
    SET nombre = EXCLUDED.nombre,
        tipo = EXCLUDED.tipo,
        activo = TRUE;

    SELECT id INTO v_metodo_visa FROM metodos_pago WHERE inquilino_id = v_inquilino_id AND codigo = 'visa';
    SELECT id INTO v_metodo_yape FROM metodos_pago WHERE inquilino_id = v_inquilino_id AND codigo = 'yape';

    INSERT INTO tipos_habitacion (
        inquilino_id, sede_id, codigo, nombre, tipo, descripcion,
        capacidad, precio_base, amenidades, imagen_principal_url, imagenes, activo
    )
    VALUES
        (v_inquilino_x_id, v_sede_x_id, 'TIPO-X101', 'Habitacion Urbana', 'individual', 'Habitación compacta con diseño contemporáneo para estadías ejecutivas.', 1, 120, '["wifi","tv","bath","ac"]'::jsonb, 'https://images.unsplash.com/photo-1505693416388-ac5ce068fe85?w=600&h=400&fit=crop&auto=format', '["https://images.unsplash.com/photo-1505693416388-ac5ce068fe85?w=600&h=400&fit=crop&auto=format"]'::jsonb, TRUE),
        (v_inquilino_x_id, v_sede_x_id, 'TIPO-X201', 'Suite Ejecutiva X', 'suite', 'Suite moderna con sala privada, escritorio premium y vista urbana.', 2, 260, '["wifi","tv","bath","ac","kitchen"]'::jsonb, 'https://images.unsplash.com/photo-1522798514-97ceb8c4f1c8?w=600&h=400&fit=crop&auto=format', '["https://images.unsplash.com/photo-1522798514-97ceb8c4f1c8?w=600&h=400&fit=crop&auto=format"]'::jsonb, TRUE)
    ON CONFLICT (inquilino_id, sede_id, codigo) DO UPDATE
    SET nombre = EXCLUDED.nombre,
        tipo = EXCLUDED.tipo,
        descripcion = EXCLUDED.descripcion,
        capacidad = EXCLUDED.capacidad,
        precio_base = EXCLUDED.precio_base,
        amenidades = EXCLUDED.amenidades,
        imagen_principal_url = EXCLUDED.imagen_principal_url,
        imagenes = EXCLUDED.imagenes,
        activo = TRUE;

    INSERT INTO habitaciones (inquilino_id, sede_id, tipo_habitacion_id, numero, piso, estado, activa)
    VALUES
        (v_inquilino_x_id, v_sede_x_id, (SELECT id FROM tipos_habitacion WHERE inquilino_id = v_inquilino_x_id AND codigo = 'TIPO-X101'), '101', '1', 'disponible', TRUE),
        (v_inquilino_x_id, v_sede_x_id, (SELECT id FROM tipos_habitacion WHERE inquilino_id = v_inquilino_x_id AND codigo = 'TIPO-X201'), '201', '2', 'disponible', TRUE)
    ON CONFLICT (inquilino_id, sede_id, numero) DO UPDATE
    SET tipo_habitacion_id = EXCLUDED.tipo_habitacion_id,
        piso = EXCLUDED.piso,
        estado = EXCLUDED.estado,
        activa = TRUE;

    INSERT INTO metodos_pago (inquilino_id, sede_id, codigo, nombre, tipo, activo)
    VALUES
        (v_inquilino_x_id, v_sede_x_id, 'visa', 'Visa', 'tarjeta', TRUE),
        (v_inquilino_x_id, v_sede_x_id, 'efectivo', 'Efectivo', 'efectivo', TRUE)
    ON CONFLICT (inquilino_id, codigo) DO UPDATE
    SET nombre = EXCLUDED.nombre,
        tipo = EXCLUDED.tipo,
        activo = TRUE;

    DELETE FROM pagos WHERE reserva_id IN (
        SELECT id FROM reservas WHERE codigo_reserva IN ('PRE-2026-001', 'PRE-2026-002')
    );
    DELETE FROM reserva_habitaciones WHERE reserva_id IN (
        SELECT id FROM reservas WHERE codigo_reserva IN ('PRE-2026-001', 'PRE-2026-002')
    );
    DELETE FROM reservas WHERE codigo_reserva IN ('PRE-2026-001', 'PRE-2026-002');

    INSERT INTO reservas (
        inquilino_id, sede_id, cliente_id, codigo_reserva, estado, origen,
        fecha_entrada, fecha_salida, cantidad_huespedes, subtotal, impuestos, total,
        servicios_extra, creada_por, fecha_creacion, confirmada_en
    )
    VALUES (
        v_inquilino_id, v_sede_id, v_maria_cliente, 'PRE-2026-001', 'confirmada', 'web',
        DATE '2026-07-10', DATE '2026-07-13', 2, 510.17, 91.83, 602.00,
        '{}'::jsonb, v_admin_id, '2026-07-09T00:00:00Z', '2026-07-09T00:00:00Z'
    )
    RETURNING id INTO v_reserva_1;

    INSERT INTO reserva_habitaciones (
        inquilino_id, reserva_id, habitacion_id, tipo_habitacion_id,
        tarifa_noche, noches, cantidad_huespedes, subtotal, fecha_creacion
    )
    VALUES (
        v_inquilino_id, v_reserva_1, v_hab_202, v_tipo_202,
        170.00, 3, 2, 510.00, '2026-07-09T00:00:00Z'
    );

    INSERT INTO reservas (
        inquilino_id, sede_id, cliente_id, codigo_reserva, estado, origen,
        fecha_entrada, fecha_salida, cantidad_huespedes, subtotal, impuestos, total,
        servicios_extra, creada_por, fecha_creacion
    )
    VALUES (
        v_inquilino_id, v_sede_id, v_carlos_cliente, 'PRE-2026-002', 'pendiente', 'web',
        DATE '2026-07-12', DATE '2026-07-14', 2, 280.51, 50.49, 331.00,
        '{}'::jsonb, v_recepcionista_id, '2026-07-09T00:00:00Z'
    )
    RETURNING id INTO v_reserva_2;

    INSERT INTO reserva_habitaciones (
        inquilino_id, reserva_id, habitacion_id, tipo_habitacion_id,
        tarifa_noche, noches, cantidad_huespedes, subtotal, fecha_creacion
    )
    VALUES (
        v_inquilino_id, v_reserva_2, v_hab_201, v_tipo_201,
        140.00, 2, 2, 280.00, '2026-07-09T00:00:00Z'
    );

    INSERT INTO pagos (
        inquilino_id, sede_id, reserva_id, metodo_pago_id, codigo_pago,
        estado, monto, detalle_metodo, pagado_en, creado_por, fecha_creacion
    )
    VALUES (
        v_inquilino_id, v_sede_id, v_reserva_1, v_metodo_visa, 'PAG-2026-001',
        'completado', 602.00, 'Visa ****4321', '2026-07-09T00:00:00Z', v_admin_id, '2026-07-09T00:00:00Z'
    )
    ON CONFLICT (inquilino_id, codigo_pago) DO UPDATE
    SET metodo_pago_id = EXCLUDED.metodo_pago_id,
        estado = EXCLUDED.estado,
        monto = EXCLUDED.monto,
        detalle_metodo = EXCLUDED.detalle_metodo,
        pagado_en = EXCLUDED.pagado_en;
END $$;

COMMIT;
