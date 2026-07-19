-- ============================================================================
-- SISTEMA HOTELERO SAAS - MVP EN ESPANOL
-- PostgreSQL 14+
-- Enfoque: SaaS multitenant + compatibilidad funcional con el frontend actual
-- Alcance: superadministrador, administrador_inquilino, usuario_final
-- ============================================================================

BEGIN;

-- ----------------------------------------------------------------------------
-- EXTENSIONES
-- ----------------------------------------------------------------------------
CREATE EXTENSION IF NOT EXISTS pgcrypto;
CREATE EXTENSION IF NOT EXISTS citext;

-- ----------------------------------------------------------------------------
-- ESQUEMA
-- ----------------------------------------------------------------------------
CREATE SCHEMA IF NOT EXISTS hotel_mvp;
SET search_path TO hotel_mvp, public;

-- ----------------------------------------------------------------------------
-- FUNCIONES GENERALES
-- ----------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION asignar_fecha_actualizacion()
RETURNS TRIGGER
LANGUAGE plpgsql
AS $$
BEGIN
    NEW.fecha_actualizacion = NOW();
    RETURN NEW;
END;
$$;

CREATE OR REPLACE FUNCTION inquilino_actual_id()
RETURNS UUID
LANGUAGE sql
STABLE
AS $$
    SELECT NULLIF(current_setting('app.inquilino_id', true), '')::UUID;
$$;

CREATE OR REPLACE FUNCTION usuario_actual_id()
RETURNS UUID
LANGUAGE sql
STABLE
AS $$
    SELECT NULLIF(current_setting('app.usuario_id', true), '')::UUID;
$$;

CREATE SEQUENCE IF NOT EXISTS secuencia_codigo_reserva START 1;
CREATE SEQUENCE IF NOT EXISTS secuencia_codigo_pago START 1;

CREATE OR REPLACE FUNCTION generar_codigo_reserva()
RETURNS TEXT
LANGUAGE plpgsql
AS $$
BEGIN
    RETURN 'RES-' || TO_CHAR(CURRENT_DATE, 'YYYY') || '-' || LPAD(nextval('secuencia_codigo_reserva')::TEXT, 6, '0');
END;
$$;

CREATE OR REPLACE FUNCTION generar_codigo_pago()
RETURNS TEXT
LANGUAGE plpgsql
AS $$
BEGIN
    RETURN 'PAG-' || TO_CHAR(CURRENT_DATE, 'YYYY') || '-' || LPAD(nextval('secuencia_codigo_pago')::TEXT, 6, '0');
END;
$$;

-- ----------------------------------------------------------------------------
-- ENUMS
-- ----------------------------------------------------------------------------
DO $$
BEGIN
    IF NOT EXISTS (SELECT 1 FROM pg_type WHERE typname = 'estado_inquilino') THEN
        CREATE TYPE estado_inquilino AS ENUM ('prueba', 'activo', 'suspendido', 'cancelado');
    END IF;
    IF NOT EXISTS (SELECT 1 FROM pg_type WHERE typname = 'estado_usuario') THEN
        CREATE TYPE estado_usuario AS ENUM ('pendiente', 'activo', 'bloqueado', 'inactivo');
    END IF;
    IF NOT EXISTS (SELECT 1 FROM pg_type WHERE typname = 'estado_suscripcion') THEN
        CREATE TYPE estado_suscripcion AS ENUM ('prueba', 'activa', 'vencida', 'suspendida', 'cancelada');
    END IF;
    IF NOT EXISTS (SELECT 1 FROM pg_type WHERE typname = 'estado_habitacion') THEN
        CREATE TYPE estado_habitacion AS ENUM ('disponible', 'ocupada', 'reservada', 'mantenimiento');
    END IF;
    IF NOT EXISTS (SELECT 1 FROM pg_type WHERE typname = 'estado_reserva') THEN
        CREATE TYPE estado_reserva AS ENUM ('pendiente', 'confirmada', 'en_curso', 'finalizada', 'cancelada');
    END IF;
    IF NOT EXISTS (SELECT 1 FROM pg_type WHERE typname = 'estado_pago') THEN
        CREATE TYPE estado_pago AS ENUM ('pendiente', 'completado', 'reembolsado');
    END IF;
    IF NOT EXISTS (SELECT 1 FROM pg_type WHERE typname = 'tipo_metodo_pago') THEN
        CREATE TYPE tipo_metodo_pago AS ENUM ('efectivo', 'tarjeta', 'transferencia', 'billetera_digital', 'otro');
    END IF;
END $$;

-- ----------------------------------------------------------------------------
-- CATALOGO SAAS
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS planes (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    codigo VARCHAR(50) NOT NULL UNIQUE,
    nombre VARCHAR(100) NOT NULL,
    descripcion TEXT,
    precio_mensual NUMERIC(12,2) NOT NULL DEFAULT 0 CHECK (precio_mensual >= 0),
    precio_anual NUMERIC(12,2) NOT NULL DEFAULT 0 CHECK (precio_anual >= 0),
    max_sedes INTEGER CHECK (max_sedes IS NULL OR max_sedes > 0),
    max_usuarios INTEGER CHECK (max_usuarios IS NULL OR max_usuarios > 0),
    max_habitaciones INTEGER CHECK (max_habitaciones IS NULL OR max_habitaciones > 0),
    funcionalidades JSONB NOT NULL DEFAULT '{}'::JSONB,
    activo BOOLEAN NOT NULL DEFAULT TRUE,
    fecha_creacion TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    fecha_actualizacion TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS inquilinos (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    plan_id UUID REFERENCES planes(id),
    codigo VARCHAR(40) NOT NULL UNIQUE,
    nombre_legal VARCHAR(180) NOT NULL,
    nombre_comercial VARCHAR(180),
    documento_fiscal VARCHAR(30),
    correo CITEXT NOT NULL,
    telefono VARCHAR(30),
    pais_codigo CHAR(2) NOT NULL DEFAULT 'PE',
    zona_horaria VARCHAR(60) NOT NULL DEFAULT 'America/Lima',
    moneda_codigo CHAR(3) NOT NULL DEFAULT 'PEN',
    estado estado_inquilino NOT NULL DEFAULT 'prueba',
    fin_prueba_en TIMESTAMPTZ,
    configuracion JSONB NOT NULL DEFAULT '{}'::JSONB,
    fecha_creacion TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    fecha_actualizacion TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    fecha_eliminacion TIMESTAMPTZ,
    UNIQUE (documento_fiscal)
);

CREATE TABLE IF NOT EXISTS suscripciones (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    inquilino_id UUID NOT NULL REFERENCES inquilinos(id) ON DELETE CASCADE,
    plan_id UUID NOT NULL REFERENCES planes(id),
    estado estado_suscripcion NOT NULL DEFAULT 'prueba',
    ciclo_facturacion VARCHAR(20) NOT NULL CHECK (ciclo_facturacion IN ('mensual', 'anual')),
    fecha_inicio TIMESTAMPTZ NOT NULL,
    fecha_fin TIMESTAMPTZ,
    fecha_siguiente_cobro TIMESTAMPTZ,
    monto NUMERIC(12,2) NOT NULL CHECK (monto >= 0),
    referencia_externa VARCHAR(150),
    metadatos JSONB NOT NULL DEFAULT '{}'::JSONB,
    fecha_creacion TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    fecha_actualizacion TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS sedes (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    inquilino_id UUID NOT NULL REFERENCES inquilinos(id) ON DELETE CASCADE,
    codigo VARCHAR(40) NOT NULL,
    nombre VARCHAR(180) NOT NULL,
    descripcion TEXT,
    correo CITEXT,
    telefono VARCHAR(30),
    direccion_linea1 VARCHAR(220),
    direccion_linea2 VARCHAR(220),
    ciudad VARCHAR(100),
    region VARCHAR(100),
    codigo_postal VARCHAR(20),
    pais_codigo CHAR(2) NOT NULL DEFAULT 'PE',
    hora_entrada TIME NOT NULL DEFAULT '14:00',
    hora_salida TIME NOT NULL DEFAULT '12:00',
    es_principal BOOLEAN NOT NULL DEFAULT FALSE,
    activa BOOLEAN NOT NULL DEFAULT TRUE,
    configuracion JSONB NOT NULL DEFAULT '{}'::JSONB,
    fecha_creacion TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    fecha_actualizacion TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    fecha_eliminacion TIMESTAMPTZ,
    UNIQUE (inquilino_id, codigo)
);

CREATE UNIQUE INDEX IF NOT EXISTS uq_sedes_principal_por_inquilino
ON sedes (inquilino_id) WHERE es_principal;

-- ----------------------------------------------------------------------------
-- IDENTIDAD, ROLES Y ACCESO
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS usuarios (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    correo CITEXT NOT NULL,
    hash_contrasena TEXT NOT NULL,
    nombres VARCHAR(100) NOT NULL,
    apellidos VARCHAR(100) NOT NULL,
    telefono VARCHAR(30),
    tipo_documento VARCHAR(30),
    numero_documento VARCHAR(40),
    estado estado_usuario NOT NULL DEFAULT 'pendiente',
    es_superadministrador BOOLEAN NOT NULL DEFAULT FALSE,
    correo_verificado_en TIMESTAMPTZ,
    ultimo_acceso_en TIMESTAMPTZ,
    intentos_fallidos INTEGER NOT NULL DEFAULT 0 CHECK (intentos_fallidos >= 0),
    bloqueado_hasta TIMESTAMPTZ,
    preferencias JSONB NOT NULL DEFAULT '{}'::JSONB,
    fecha_creacion TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    fecha_actualizacion TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    fecha_eliminacion TIMESTAMPTZ,
    UNIQUE (tipo_documento, numero_documento)
);

CREATE TABLE IF NOT EXISTS usuarios_inquilino (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    inquilino_id UUID NOT NULL REFERENCES inquilinos(id) ON DELETE CASCADE,
    usuario_id UUID NOT NULL REFERENCES usuarios(id) ON DELETE CASCADE,
    sede_principal_id UUID REFERENCES sedes(id) ON DELETE SET NULL,
    estado estado_usuario NOT NULL DEFAULT 'activo',
    fecha_union TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    ultimo_acceso_en TIMESTAMPTZ,
    fecha_creacion TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    fecha_actualizacion TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    UNIQUE (inquilino_id, usuario_id)
);

CREATE TABLE IF NOT EXISTS roles (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    codigo VARCHAR(50) NOT NULL UNIQUE,
    nombre VARCHAR(100) NOT NULL,
    descripcion TEXT,
    es_base BOOLEAN NOT NULL DEFAULT TRUE,
    fecha_creacion TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    fecha_actualizacion TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS permisos (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    codigo VARCHAR(100) NOT NULL UNIQUE,
    nombre VARCHAR(150) NOT NULL,
    descripcion TEXT,
    fecha_creacion TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS rol_permisos (
    rol_id UUID NOT NULL REFERENCES roles(id) ON DELETE CASCADE,
    permiso_id UUID NOT NULL REFERENCES permisos(id) ON DELETE CASCADE,
    fecha_creacion TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    PRIMARY KEY (rol_id, permiso_id)
);

CREATE TABLE IF NOT EXISTS usuario_roles (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    inquilino_id UUID REFERENCES inquilinos(id) ON DELETE CASCADE,
    usuario_id UUID NOT NULL REFERENCES usuarios(id) ON DELETE CASCADE,
    rol_id UUID NOT NULL REFERENCES roles(id) ON DELETE CASCADE,
    sede_id UUID REFERENCES sedes(id) ON DELETE CASCADE,
    fecha_creacion TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE UNIQUE INDEX IF NOT EXISTS uq_usuario_roles_ambito
ON usuario_roles (
    usuario_id,
    rol_id,
    COALESCE(inquilino_id, '00000000-0000-0000-0000-000000000000'::UUID),
    COALESCE(sede_id, '00000000-0000-0000-0000-000000000000'::UUID)
);

-- ----------------------------------------------------------------------------
-- CLIENTES Y CATALOGO HOTELERO
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS clientes (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    inquilino_id UUID NOT NULL REFERENCES inquilinos(id) ON DELETE CASCADE,
    usuario_id UUID REFERENCES usuarios(id) ON DELETE SET NULL,
    nombres VARCHAR(100) NOT NULL,
    apellidos VARCHAR(100) NOT NULL,
    correo CITEXT,
    telefono VARCHAR(30),
    tipo_documento VARCHAR(30),
    numero_documento VARCHAR(40),
    fecha_nacimiento DATE,
    nacionalidad VARCHAR(80),
    direccion TEXT,
    notas TEXT,
    estado VARCHAR(20) NOT NULL DEFAULT 'activo' CHECK (estado IN ('activo', 'inactivo')),
    fecha_creacion TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    fecha_actualizacion TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    fecha_eliminacion TIMESTAMPTZ,
    UNIQUE (inquilino_id, tipo_documento, numero_documento)
);

CREATE TABLE IF NOT EXISTS tipos_habitacion (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    inquilino_id UUID NOT NULL REFERENCES inquilinos(id) ON DELETE CASCADE,
    sede_id UUID NOT NULL REFERENCES sedes(id) ON DELETE CASCADE,
    codigo VARCHAR(40) NOT NULL,
    nombre VARCHAR(120) NOT NULL,
    tipo VARCHAR(40) NOT NULL,
    descripcion TEXT,
    capacidad INTEGER NOT NULL DEFAULT 1 CHECK (capacidad > 0),
    precio_base NUMERIC(12,2) NOT NULL CHECK (precio_base >= 0),
    amenidades JSONB NOT NULL DEFAULT '[]'::JSONB,
    imagen_principal_url TEXT,
    imagenes JSONB NOT NULL DEFAULT '[]'::JSONB,
    activo BOOLEAN NOT NULL DEFAULT TRUE,
    fecha_creacion TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    fecha_actualizacion TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    UNIQUE (inquilino_id, sede_id, codigo)
);

CREATE TABLE IF NOT EXISTS habitaciones (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    inquilino_id UUID NOT NULL REFERENCES inquilinos(id) ON DELETE CASCADE,
    sede_id UUID NOT NULL REFERENCES sedes(id) ON DELETE CASCADE,
    tipo_habitacion_id UUID NOT NULL REFERENCES tipos_habitacion(id),
    numero VARCHAR(20) NOT NULL,
    piso VARCHAR(20),
    estado estado_habitacion NOT NULL DEFAULT 'disponible',
    notas TEXT,
    activa BOOLEAN NOT NULL DEFAULT TRUE,
    fecha_creacion TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    fecha_actualizacion TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    UNIQUE (inquilino_id, sede_id, numero)
);

CREATE TABLE IF NOT EXISTS metodos_pago (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    inquilino_id UUID NOT NULL REFERENCES inquilinos(id) ON DELETE CASCADE,
    sede_id UUID REFERENCES sedes(id) ON DELETE CASCADE,
    codigo VARCHAR(40) NOT NULL,
    nombre VARCHAR(100) NOT NULL,
    tipo tipo_metodo_pago NOT NULL,
    proveedor VARCHAR(100),
    configuracion JSONB NOT NULL DEFAULT '{}'::JSONB,
    activo BOOLEAN NOT NULL DEFAULT TRUE,
    fecha_creacion TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    fecha_actualizacion TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    UNIQUE (inquilino_id, codigo)
);

-- ----------------------------------------------------------------------------
-- RESERVAS Y PAGOS
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS reservas (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    inquilino_id UUID NOT NULL REFERENCES inquilinos(id) ON DELETE CASCADE,
    sede_id UUID NOT NULL REFERENCES sedes(id) ON DELETE CASCADE,
    cliente_id UUID NOT NULL REFERENCES clientes(id),
    codigo_reserva VARCHAR(30) NOT NULL DEFAULT generar_codigo_reserva(),
    estado estado_reserva NOT NULL DEFAULT 'pendiente',
    origen VARCHAR(40) NOT NULL DEFAULT 'web',
    fecha_entrada DATE NOT NULL,
    fecha_salida DATE NOT NULL,
    cantidad_huespedes INTEGER NOT NULL DEFAULT 1 CHECK (cantidad_huespedes > 0),
    subtotal NUMERIC(12,2) NOT NULL DEFAULT 0 CHECK (subtotal >= 0),
    impuestos NUMERIC(12,2) NOT NULL DEFAULT 0 CHECK (impuestos >= 0),
    total NUMERIC(12,2) NOT NULL DEFAULT 0 CHECK (total >= 0),
    moneda_codigo CHAR(3) NOT NULL DEFAULT 'PEN',
    servicios_extra JSONB NOT NULL DEFAULT '{}'::JSONB,
    observaciones TEXT,
    motivo_cancelacion TEXT,
    confirmada_en TIMESTAMPTZ,
    inicio_estadia_en TIMESTAMPTZ,
    fin_estadia_en TIMESTAMPTZ,
    cancelada_en TIMESTAMPTZ,
    creada_por UUID REFERENCES usuarios(id),
    fecha_creacion TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    fecha_actualizacion TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    CHECK (fecha_salida > fecha_entrada),
    UNIQUE (inquilino_id, codigo_reserva)
);

CREATE TABLE IF NOT EXISTS reserva_habitaciones (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    inquilino_id UUID NOT NULL REFERENCES inquilinos(id) ON DELETE CASCADE,
    reserva_id UUID NOT NULL REFERENCES reservas(id) ON DELETE CASCADE,
    habitacion_id UUID NOT NULL REFERENCES habitaciones(id),
    tipo_habitacion_id UUID NOT NULL REFERENCES tipos_habitacion(id),
    tarifa_noche NUMERIC(12,2) NOT NULL CHECK (tarifa_noche >= 0),
    noches INTEGER NOT NULL CHECK (noches > 0),
    cantidad_huespedes INTEGER NOT NULL DEFAULT 1 CHECK (cantidad_huespedes > 0),
    subtotal NUMERIC(12,2) NOT NULL CHECK (subtotal >= 0),
    fecha_creacion TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    UNIQUE (reserva_id)
);

CREATE TABLE IF NOT EXISTS pagos (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    inquilino_id UUID NOT NULL REFERENCES inquilinos(id) ON DELETE CASCADE,
    sede_id UUID NOT NULL REFERENCES sedes(id) ON DELETE CASCADE,
    reserva_id UUID NOT NULL REFERENCES reservas(id) ON DELETE CASCADE,
    metodo_pago_id UUID REFERENCES metodos_pago(id),
    codigo_pago VARCHAR(30) NOT NULL DEFAULT generar_codigo_pago(),
    estado estado_pago NOT NULL DEFAULT 'pendiente',
    monto NUMERIC(12,2) NOT NULL CHECK (monto > 0),
    moneda_codigo CHAR(3) NOT NULL DEFAULT 'PEN',
    referencia_externa VARCHAR(150),
    detalle_metodo VARCHAR(120),
    pagado_en TIMESTAMPTZ,
    notas TEXT,
    creado_por UUID REFERENCES usuarios(id),
    fecha_creacion TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    fecha_actualizacion TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    UNIQUE (inquilino_id, codigo_pago)
);

-- ----------------------------------------------------------------------------
-- REGLAS DE NEGOCIO DEL MVP
-- ----------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION impedir_solapamiento_habitacion()
RETURNS TRIGGER
LANGUAGE plpgsql
AS $$
DECLARE
    v_fecha_entrada DATE;
    v_fecha_salida DATE;
    v_estado estado_reserva;
BEGIN
    SELECT fecha_entrada, fecha_salida, estado
      INTO v_fecha_entrada, v_fecha_salida, v_estado
      FROM reservas
     WHERE id = NEW.reserva_id;

    IF v_estado = 'cancelada' THEN
        RETURN NEW;
    END IF;

    IF EXISTS (
        SELECT 1
          FROM reserva_habitaciones rh
          JOIN reservas r ON r.id = rh.reserva_id
         WHERE rh.habitacion_id = NEW.habitacion_id
           AND rh.id <> COALESCE(NEW.id, gen_random_uuid())
           AND r.estado IN ('pendiente', 'confirmada', 'en_curso')
           AND daterange(r.fecha_entrada, r.fecha_salida, '[)') && daterange(v_fecha_entrada, v_fecha_salida, '[)')
    ) THEN
        RAISE EXCEPTION 'La habitacion ya se encuentra reservada en el rango solicitado';
    END IF;

    RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_impedir_solapamiento_habitacion ON reserva_habitaciones;
CREATE TRIGGER trg_impedir_solapamiento_habitacion
BEFORE INSERT OR UPDATE OF habitacion_id, reserva_id ON reserva_habitaciones
FOR EACH ROW EXECUTE FUNCTION impedir_solapamiento_habitacion();

-- ----------------------------------------------------------------------------
-- INDICES
-- ----------------------------------------------------------------------------
CREATE INDEX IF NOT EXISTS idx_sedes_inquilino ON sedes(inquilino_id);
CREATE INDEX IF NOT EXISTS idx_usuarios_correo ON usuarios(correo);
CREATE INDEX IF NOT EXISTS idx_usuarios_inquilino_inquilino ON usuarios_inquilino(inquilino_id, usuario_id);
CREATE INDEX IF NOT EXISTS idx_clientes_inquilino ON clientes(inquilino_id);
CREATE INDEX IF NOT EXISTS idx_clientes_correo ON clientes(inquilino_id, correo);
CREATE INDEX IF NOT EXISTS idx_tipos_habitacion_sede ON tipos_habitacion(inquilino_id, sede_id);
CREATE INDEX IF NOT EXISTS idx_habitaciones_estado ON habitaciones(inquilino_id, sede_id, estado);
CREATE INDEX IF NOT EXISTS idx_reservas_fechas ON reservas(inquilino_id, sede_id, fecha_entrada, fecha_salida);
CREATE INDEX IF NOT EXISTS idx_reservas_estado ON reservas(inquilino_id, sede_id, estado);
CREATE INDEX IF NOT EXISTS idx_reserva_habitaciones_habitacion ON reserva_habitaciones(habitacion_id);
CREATE INDEX IF NOT EXISTS idx_pagos_reserva ON pagos(inquilino_id, reserva_id);
CREATE INDEX IF NOT EXISTS idx_pagos_estado ON pagos(inquilino_id, estado);

-- ----------------------------------------------------------------------------
-- TRIGGERS DE FECHA_ACTUALIZACION
-- ----------------------------------------------------------------------------
DO $$
DECLARE
    t TEXT;
BEGIN
    FOREACH t IN ARRAY ARRAY[
        'planes','inquilinos','suscripciones','sedes','usuarios','usuarios_inquilino',
        'roles','clientes','tipos_habitacion','habitaciones','metodos_pago','reservas','pagos'
    ]
    LOOP
        EXECUTE format('DROP TRIGGER IF EXISTS %I ON %I', 'trg_' || t || '_fecha_actualizacion', t);
        EXECUTE format(
            'CREATE TRIGGER %I BEFORE UPDATE ON %I FOR EACH ROW EXECUTE FUNCTION asignar_fecha_actualizacion()',
            'trg_' || t || '_fecha_actualizacion', t
        );
    END LOOP;
END $$;

-- ----------------------------------------------------------------------------
-- ROW LEVEL SECURITY
-- El backend debe ejecutar por transaccion:
--   SET LOCAL app.inquilino_id = ''uuid-del-inquilino'';
--   SET LOCAL app.usuario_id   = ''uuid-del-usuario'';
-- ----------------------------------------------------------------------------
DO $$
DECLARE
    t TEXT;
BEGIN
    FOREACH t IN ARRAY ARRAY[
        'suscripciones','sedes','usuarios_inquilino','clientes','tipos_habitacion','habitaciones',
        'metodos_pago','reservas','reserva_habitaciones','pagos'
    ]
    LOOP
        EXECUTE format('ALTER TABLE %I ENABLE ROW LEVEL SECURITY', t);
        EXECUTE format('DROP POLICY IF EXISTS aislamiento_inquilino ON %I', t);
        EXECUTE format(
            'CREATE POLICY aislamiento_inquilino ON %I USING (inquilino_id = inquilino_actual_id()) WITH CHECK (inquilino_id = inquilino_actual_id())',
            t
        );
    END LOOP;
END $$;

-- ----------------------------------------------------------------------------
-- VISTAS DE APOYO PARA INTEGRACION DEL BACKEND
-- Estas vistas no reemplazan la API, pero facilitan mapear el modelo del MVP
-- al formato consumido por el frontend actual.
-- ----------------------------------------------------------------------------
CREATE OR REPLACE VIEW resumen_habitaciones AS
SELECT
    h.id,
    h.inquilino_id,
    h.sede_id,
    h.numero,
    th.nombre,
    th.tipo,
    th.capacidad,
    th.precio_base AS precio,
    h.piso,
    h.estado,
    th.amenidades,
    COALESCE(th.imagen_principal_url, '') AS imagen,
    COALESCE(th.descripcion, '') AS descripcion
FROM habitaciones h
JOIN tipos_habitacion th ON th.id = h.tipo_habitacion_id;

CREATE OR REPLACE VIEW resumen_clientes AS
SELECT
    c.id,
    c.inquilino_id,
    TRIM(c.nombres || ' ' || c.apellidos) AS nombre_completo,
    c.nombres,
    c.apellidos,
    c.correo,
    c.telefono,
    c.tipo_documento,
    c.numero_documento,
    c.nacionalidad,
    c.estado,
    c.fecha_creacion,
    COUNT(r.id) AS cantidad_reservas,
    COALESCE(SUM(r.total), 0) AS total_gastado
FROM clientes c
LEFT JOIN reservas r ON r.cliente_id = c.id
GROUP BY c.id;

CREATE OR REPLACE VIEW resumen_reservas AS
SELECT
    r.id,
    r.inquilino_id,
    r.sede_id,
    r.codigo_reserva,
    r.estado,
    r.fecha_entrada,
    r.fecha_salida,
    r.cantidad_huespedes,
    r.total,
    r.servicios_extra,
    r.observaciones,
    c.id AS cliente_id,
    TRIM(c.nombres || ' ' || c.apellidos) AS cliente,
    h.id AS habitacion_id,
    th.nombre AS nombre_habitacion,
    h.numero AS numero_habitacion,
    rh.noches,
    p.detalle_metodo AS metodo_pago
FROM reservas r
JOIN clientes c ON c.id = r.cliente_id
JOIN reserva_habitaciones rh ON rh.reserva_id = r.id
JOIN habitaciones h ON h.id = rh.habitacion_id
JOIN tipos_habitacion th ON th.id = rh.tipo_habitacion_id
LEFT JOIN LATERAL (
    SELECT detalle_metodo
    FROM pagos px
    WHERE px.reserva_id = r.id
    ORDER BY px.fecha_creacion DESC
    LIMIT 1
) p ON TRUE;

CREATE OR REPLACE VIEW resumen_pagos AS
SELECT
    p.id,
    p.inquilino_id,
    p.sede_id,
    p.codigo_pago,
    p.reserva_id,
    r.codigo_reserva,
    TRIM(c.nombres || ' ' || c.apellidos) AS cliente,
    p.monto,
    p.detalle_metodo,
    p.estado,
    COALESCE(p.pagado_en::DATE, p.fecha_creacion::DATE) AS fecha_operacion
FROM pagos p
JOIN reservas r ON r.id = p.reserva_id
JOIN clientes c ON c.id = r.cliente_id;

-- ----------------------------------------------------------------------------
-- DATOS BASE DEL MVP
-- ----------------------------------------------------------------------------
INSERT INTO planes (codigo, nombre, descripcion, precio_mensual, precio_anual, max_sedes, max_usuarios, max_habitaciones, funcionalidades)
VALUES
    ('BASICO', 'Basico', 'Plan inicial para hoteles pequenos', 99.00, 990.00, 1, 10, 50,
     '{"reservas": true, "pagos": true, "panel": true}'::JSONB),
    ('PRO', 'Profesional', 'Plan para hoteles en crecimiento', 249.00, 2490.00, 3, 50, 250,
     '{"reservas": true, "pagos": true, "panel": true, "reportes": true}'::JSONB),
    ('EMPRESARIAL', 'Empresarial', 'Plan con limites personalizados', 0.00, 0.00, NULL, NULL, NULL,
     '{"reservas": true, "pagos": true, "panel": true, "personalizacion": true}'::JSONB)
ON CONFLICT (codigo) DO UPDATE SET
    nombre = EXCLUDED.nombre,
    descripcion = EXCLUDED.descripcion,
    precio_mensual = EXCLUDED.precio_mensual,
    precio_anual = EXCLUDED.precio_anual,
    max_sedes = EXCLUDED.max_sedes,
    max_usuarios = EXCLUDED.max_usuarios,
    max_habitaciones = EXCLUDED.max_habitaciones,
    funcionalidades = EXCLUDED.funcionalidades,
    activo = TRUE;

INSERT INTO roles (codigo, nombre, descripcion, es_base)
VALUES
    ('SUPERADMINISTRADOR', 'Superadministrador', 'Administra la plataforma SaaS y crea inquilinos', TRUE),
    ('ADMINISTRADOR_INQUILINO', 'Administrador de inquilino', 'Administra sedes, habitaciones, clientes, reservas y pagos', TRUE),
    ('USUARIO_FINAL', 'Usuario final', 'Cliente final del inquilino con acceso a sus reservas y pagos', TRUE)
ON CONFLICT (codigo) DO NOTHING;

INSERT INTO permisos (codigo, nombre, descripcion)
VALUES
    ('PLATAFORMA_INQUILINOS_GESTIONAR', 'Gestionar inquilinos', 'Crear y administrar inquilinos desde la plataforma'),
    ('PLATAFORMA_PLANES_VER', 'Ver planes', 'Consultar planes y suscripciones'),
    ('SEDES_GESTIONAR', 'Gestionar sedes', 'Crear y editar sedes del inquilino'),
    ('HABITACIONES_VER', 'Ver habitaciones', 'Consultar habitaciones y estados'),
    ('HABITACIONES_GESTIONAR', 'Gestionar habitaciones', 'Crear, editar y desactivar habitaciones'),
    ('CLIENTES_GESTIONAR', 'Gestionar clientes', 'Crear y actualizar clientes'),
    ('RESERVAS_VER', 'Ver reservas', 'Consultar reservas del inquilino'),
    ('RESERVAS_CREAR', 'Crear reservas', 'Registrar nuevas reservas'),
    ('RESERVAS_ACTUALIZAR', 'Actualizar reservas', 'Modificar estado y datos de reservas'),
    ('PAGOS_VER', 'Ver pagos', 'Consultar pagos del inquilino'),
    ('PAGOS_GESTIONAR', 'Gestionar pagos', 'Registrar y actualizar pagos'),
    ('MIS_RESERVAS_VER', 'Ver mis reservas', 'Consultar reservas propias como usuario final')
ON CONFLICT (codigo) DO NOTHING;

INSERT INTO rol_permisos (rol_id, permiso_id)
SELECT r.id, p.id
FROM roles r
JOIN permisos p ON p.codigo IN (
    'PLATAFORMA_INQUILINOS_GESTIONAR',
    'PLATAFORMA_PLANES_VER',
    'SEDES_GESTIONAR',
    'HABITACIONES_VER',
    'HABITACIONES_GESTIONAR',
    'CLIENTES_GESTIONAR',
    'RESERVAS_VER',
    'RESERVAS_CREAR',
    'RESERVAS_ACTUALIZAR',
    'PAGOS_VER',
    'PAGOS_GESTIONAR',
    'MIS_RESERVAS_VER'
)
WHERE r.codigo = 'SUPERADMINISTRADOR'
ON CONFLICT DO NOTHING;

INSERT INTO rol_permisos (rol_id, permiso_id)
SELECT r.id, p.id
FROM roles r
JOIN permisos p ON p.codigo IN (
    'SEDES_GESTIONAR',
    'HABITACIONES_VER',
    'HABITACIONES_GESTIONAR',
    'CLIENTES_GESTIONAR',
    'RESERVAS_VER',
    'RESERVAS_CREAR',
    'RESERVAS_ACTUALIZAR',
    'PAGOS_VER',
    'PAGOS_GESTIONAR'
)
WHERE r.codigo = 'ADMINISTRADOR_INQUILINO'
ON CONFLICT DO NOTHING;

INSERT INTO rol_permisos (rol_id, permiso_id)
SELECT r.id, p.id
FROM roles r
JOIN permisos p ON p.codigo IN ('MIS_RESERVAS_VER')
WHERE r.codigo = 'USUARIO_FINAL'
ON CONFLICT DO NOTHING;

COMMIT;

-- ============================================================================
-- EJEMPLO DE ALTA MANUAL DE INQUILINO POR SUPERADMINISTRADOR
-- ============================================================================
-- 1) Crear inquilino
-- INSERT INTO hotel_mvp.inquilinos (plan_id, codigo, nombre_legal, nombre_comercial, documento_fiscal, correo, estado)
-- SELECT id, 'HOTEL-DEMO', 'Hotel Demo S.A.C.', 'Hotel Demo', '20123456789', 'admin@hoteldemo.com', 'activo'
-- FROM hotel_mvp.planes WHERE codigo = 'PRO'
-- RETURNING id;
--
-- 2) Crear sede principal
-- INSERT INTO hotel_mvp.sedes (inquilino_id, codigo, nombre, ciudad, es_principal)
-- VALUES ('UUID_INQUILINO', 'PRINCIPAL', 'Sede Principal', 'Tacna', TRUE)
-- RETURNING id;
--
-- 3) Crear usuario administrador del inquilino
-- INSERT INTO hotel_mvp.usuarios (correo, hash_contrasena, nombres, apellidos, estado)
-- VALUES ('admin@hoteldemo.com', 'HASH_AQUI', 'Admin', 'Demo', 'activo')
-- RETURNING id;
--
-- 4) Vincular usuario con el inquilino y asignar rol
-- INSERT INTO hotel_mvp.usuarios_inquilino (inquilino_id, usuario_id, sede_principal_id, estado)
-- VALUES ('UUID_INQUILINO', 'UUID_USUARIO', 'UUID_SEDE', 'activo');
--
-- INSERT INTO hotel_mvp.usuario_roles (inquilino_id, usuario_id, rol_id, sede_id)
-- SELECT 'UUID_INQUILINO', 'UUID_USUARIO', id, 'UUID_SEDE'
-- FROM hotel_mvp.roles
-- WHERE codigo = 'ADMINISTRADOR_INQUILINO';
--
-- En cada transaccion del backend:
-- BEGIN;
-- SET LOCAL app.inquilino_id = 'UUID_INQUILINO';
-- SET LOCAL app.usuario_id = 'UUID_USUARIO';
-- -- consultas SQL
-- COMMIT;
