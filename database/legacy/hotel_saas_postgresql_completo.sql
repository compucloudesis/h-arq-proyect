-- ============================================================================
-- SISTEMA HOTELERO EN LA NUBE - POSTGRESQL
-- Arquitectura SaaS Multitenant completa con tablas compartidas
-- PostgreSQL 14+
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
CREATE SCHEMA IF NOT EXISTS hotel_saas;
SET search_path TO hotel_saas, public;

-- ----------------------------------------------------------------------------
-- FUNCIONES GENERALES
-- ----------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION set_updated_at()
RETURNS TRIGGER
LANGUAGE plpgsql
AS $$
BEGIN
    NEW.updated_at = NOW();
    RETURN NEW;
END;
$$;

CREATE OR REPLACE FUNCTION current_tenant_id()
RETURNS UUID
LANGUAGE sql
STABLE
AS $$
    SELECT NULLIF(current_setting('app.tenant_id', true), '')::UUID;
$$;

CREATE OR REPLACE FUNCTION current_user_id()
RETURNS UUID
LANGUAGE sql
STABLE
AS $$
    SELECT NULLIF(current_setting('app.user_id', true), '')::UUID;
$$;

-- ----------------------------------------------------------------------------
-- ENUMS
-- ----------------------------------------------------------------------------
DO $$
BEGIN
    IF NOT EXISTS (SELECT 1 FROM pg_type WHERE typname = 'tenant_status') THEN
        CREATE TYPE tenant_status AS ENUM ('TRIAL', 'ACTIVE', 'SUSPENDED', 'CANCELLED');
    END IF;
    IF NOT EXISTS (SELECT 1 FROM pg_type WHERE typname = 'user_status') THEN
        CREATE TYPE user_status AS ENUM ('PENDING', 'ACTIVE', 'BLOCKED', 'INACTIVE');
    END IF;
    IF NOT EXISTS (SELECT 1 FROM pg_type WHERE typname = 'room_status') THEN
        CREATE TYPE room_status AS ENUM ('AVAILABLE', 'OCCUPIED', 'RESERVED', 'CLEANING', 'MAINTENANCE', 'OUT_OF_SERVICE');
    END IF;
    IF NOT EXISTS (SELECT 1 FROM pg_type WHERE typname = 'reservation_status') THEN
        CREATE TYPE reservation_status AS ENUM ('PENDING', 'CONFIRMED', 'CHECKED_IN', 'CHECKED_OUT', 'CANCELLED', 'NO_SHOW');
    END IF;
    IF NOT EXISTS (SELECT 1 FROM pg_type WHERE typname = 'payment_status') THEN
        CREATE TYPE payment_status AS ENUM ('PENDING', 'AUTHORIZED', 'PAID', 'FAILED', 'REFUNDED', 'PARTIALLY_REFUNDED', 'CANCELLED');
    END IF;
    IF NOT EXISTS (SELECT 1 FROM pg_type WHERE typname = 'payment_method_type') THEN
        CREATE TYPE payment_method_type AS ENUM ('CASH', 'CARD', 'BANK_TRANSFER', 'DIGITAL_WALLET', 'PAYMENT_GATEWAY', 'OTHER');
    END IF;
    IF NOT EXISTS (SELECT 1 FROM pg_type WHERE typname = 'task_status') THEN
        CREATE TYPE task_status AS ENUM ('PENDING', 'IN_PROGRESS', 'COMPLETED', 'CANCELLED');
    END IF;
    IF NOT EXISTS (SELECT 1 FROM pg_type WHERE typname = 'priority_level') THEN
        CREATE TYPE priority_level AS ENUM ('LOW', 'MEDIUM', 'HIGH', 'URGENT');
    END IF;
    IF NOT EXISTS (SELECT 1 FROM pg_type WHERE typname = 'maintenance_status') THEN
        CREATE TYPE maintenance_status AS ENUM ('REPORTED', 'ASSIGNED', 'IN_PROGRESS', 'RESOLVED', 'CANCELLED');
    END IF;
    IF NOT EXISTS (SELECT 1 FROM pg_type WHERE typname = 'cleaning_status') THEN
        CREATE TYPE cleaning_status AS ENUM ('PENDING', 'ASSIGNED', 'IN_PROGRESS', 'COMPLETED', 'INSPECTED');
    END IF;
    IF NOT EXISTS (SELECT 1 FROM pg_type WHERE typname = 'subscription_status') THEN
        CREATE TYPE subscription_status AS ENUM ('TRIAL', 'ACTIVE', 'PAST_DUE', 'SUSPENDED', 'CANCELLED', 'EXPIRED');
    END IF;
END $$;

-- ----------------------------------------------------------------------------
-- GESTION SAAS
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS plans (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    code VARCHAR(50) NOT NULL UNIQUE,
    name VARCHAR(100) NOT NULL,
    description TEXT,
    monthly_price NUMERIC(12,2) NOT NULL DEFAULT 0 CHECK (monthly_price >= 0),
    annual_price NUMERIC(12,2) NOT NULL DEFAULT 0 CHECK (annual_price >= 0),
    max_properties INTEGER CHECK (max_properties IS NULL OR max_properties > 0),
    max_users INTEGER CHECK (max_users IS NULL OR max_users > 0),
    max_rooms INTEGER CHECK (max_rooms IS NULL OR max_rooms > 0),
    features JSONB NOT NULL DEFAULT '{}'::JSONB,
    is_active BOOLEAN NOT NULL DEFAULT TRUE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS tenants (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    plan_id UUID REFERENCES plans(id),
    code VARCHAR(40) NOT NULL UNIQUE,
    business_name VARCHAR(180) NOT NULL,
    trade_name VARCHAR(180),
    tax_id VARCHAR(30),
    email CITEXT NOT NULL,
    phone VARCHAR(30),
    country_code CHAR(2) NOT NULL DEFAULT 'PE',
    timezone VARCHAR(60) NOT NULL DEFAULT 'America/Lima',
    currency_code CHAR(3) NOT NULL DEFAULT 'PEN',
    status tenant_status NOT NULL DEFAULT 'TRIAL',
    trial_ends_at TIMESTAMPTZ,
    settings JSONB NOT NULL DEFAULT '{}'::JSONB,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    deleted_at TIMESTAMPTZ,
    UNIQUE (tax_id)
);

CREATE TABLE IF NOT EXISTS subscriptions (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    tenant_id UUID NOT NULL REFERENCES tenants(id) ON DELETE CASCADE,
    plan_id UUID NOT NULL REFERENCES plans(id),
    status subscription_status NOT NULL DEFAULT 'TRIAL',
    billing_cycle VARCHAR(20) NOT NULL CHECK (billing_cycle IN ('MONTHLY', 'ANNUAL')),
    starts_at TIMESTAMPTZ NOT NULL,
    ends_at TIMESTAMPTZ,
    next_billing_at TIMESTAMPTZ,
    amount NUMERIC(12,2) NOT NULL CHECK (amount >= 0),
    external_subscription_id VARCHAR(150),
    metadata JSONB NOT NULL DEFAULT '{}'::JSONB,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- ----------------------------------------------------------------------------
-- HOTELES / SEDES
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS properties (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    tenant_id UUID NOT NULL REFERENCES tenants(id) ON DELETE CASCADE,
    code VARCHAR(40) NOT NULL,
    name VARCHAR(180) NOT NULL,
    description TEXT,
    email CITEXT,
    phone VARCHAR(30),
    address_line1 VARCHAR(220),
    address_line2 VARCHAR(220),
    city VARCHAR(100),
    state_region VARCHAR(100),
    postal_code VARCHAR(20),
    country_code CHAR(2) NOT NULL DEFAULT 'PE',
    latitude NUMERIC(9,6),
    longitude NUMERIC(9,6),
    check_in_time TIME NOT NULL DEFAULT '14:00',
    check_out_time TIME NOT NULL DEFAULT '12:00',
    is_active BOOLEAN NOT NULL DEFAULT TRUE,
    settings JSONB NOT NULL DEFAULT '{}'::JSONB,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    deleted_at TIMESTAMPTZ,
    UNIQUE (tenant_id, code)
);

-- ----------------------------------------------------------------------------
-- SEGURIDAD, USUARIOS, ROLES Y EMPLEADOS
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS users (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    tenant_id UUID REFERENCES tenants(id) ON DELETE CASCADE,
    email CITEXT NOT NULL,
    password_hash TEXT NOT NULL,
    first_name VARCHAR(100) NOT NULL,
    last_name VARCHAR(100) NOT NULL,
    phone VARCHAR(30),
    document_type VARCHAR(30),
    document_number VARCHAR(40),
    status user_status NOT NULL DEFAULT 'PENDING',
    is_platform_admin BOOLEAN NOT NULL DEFAULT FALSE,
    email_verified_at TIMESTAMPTZ,
    last_login_at TIMESTAMPTZ,
    failed_login_attempts INTEGER NOT NULL DEFAULT 0 CHECK (failed_login_attempts >= 0),
    locked_until TIMESTAMPTZ,
    preferences JSONB NOT NULL DEFAULT '{}'::JSONB,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    deleted_at TIMESTAMPTZ,
    UNIQUE (tenant_id, email)
);

CREATE TABLE IF NOT EXISTS roles (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    tenant_id UUID REFERENCES tenants(id) ON DELETE CASCADE,
    code VARCHAR(50) NOT NULL,
    name VARCHAR(100) NOT NULL,
    description TEXT,
    is_system BOOLEAN NOT NULL DEFAULT FALSE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    UNIQUE (tenant_id, code)
);

CREATE TABLE IF NOT EXISTS permissions (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    code VARCHAR(100) NOT NULL UNIQUE,
    name VARCHAR(150) NOT NULL,
    description TEXT,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS user_roles (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    tenant_id UUID NOT NULL REFERENCES tenants(id) ON DELETE CASCADE,
    user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    role_id UUID NOT NULL REFERENCES roles(id) ON DELETE CASCADE,
    property_id UUID REFERENCES properties(id) ON DELETE CASCADE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE UNIQUE INDEX IF NOT EXISTS uq_user_roles_scope
ON user_roles (user_id, role_id, COALESCE(property_id, '00000000-0000-0000-0000-000000000000'::UUID));

CREATE TABLE IF NOT EXISTS role_permissions (
    role_id UUID NOT NULL REFERENCES roles(id) ON DELETE CASCADE,
    permission_id UUID NOT NULL REFERENCES permissions(id) ON DELETE CASCADE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    PRIMARY KEY (role_id, permission_id)
);

CREATE TABLE IF NOT EXISTS employees (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    tenant_id UUID NOT NULL REFERENCES tenants(id) ON DELETE CASCADE,
    property_id UUID NOT NULL REFERENCES properties(id) ON DELETE CASCADE,
    user_id UUID UNIQUE REFERENCES users(id) ON DELETE SET NULL,
    employee_code VARCHAR(40) NOT NULL,
    job_title VARCHAR(100),
    department VARCHAR(100),
    hire_date DATE,
    salary NUMERIC(12,2) CHECK (salary IS NULL OR salary >= 0),
    is_active BOOLEAN NOT NULL DEFAULT TRUE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    UNIQUE (tenant_id, employee_code)
);

CREATE TABLE IF NOT EXISTS employee_shifts (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    tenant_id UUID NOT NULL REFERENCES tenants(id) ON DELETE CASCADE,
    property_id UUID NOT NULL REFERENCES properties(id) ON DELETE CASCADE,
    employee_id UUID NOT NULL REFERENCES employees(id) ON DELETE CASCADE,
    shift_date DATE NOT NULL,
    starts_at TIME NOT NULL,
    ends_at TIME NOT NULL,
    notes TEXT,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    CHECK (starts_at <> ends_at)
);

-- ----------------------------------------------------------------------------
-- CLIENTES Y HUESPEDES
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS customers (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    tenant_id UUID NOT NULL REFERENCES tenants(id) ON DELETE CASCADE,
    user_id UUID REFERENCES users(id) ON DELETE SET NULL,
    first_name VARCHAR(100) NOT NULL,
    last_name VARCHAR(100) NOT NULL,
    email CITEXT,
    phone VARCHAR(30),
    document_type VARCHAR(30),
    document_number VARCHAR(40),
    birth_date DATE,
    nationality VARCHAR(80),
    address TEXT,
    notes TEXT,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    deleted_at TIMESTAMPTZ,
    UNIQUE (tenant_id, document_type, document_number)
);

-- ----------------------------------------------------------------------------
-- HABITACIONES, TARIFAS Y DISPONIBILIDAD
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS room_types (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    tenant_id UUID NOT NULL REFERENCES tenants(id) ON DELETE CASCADE,
    property_id UUID NOT NULL REFERENCES properties(id) ON DELETE CASCADE,
    code VARCHAR(40) NOT NULL,
    name VARCHAR(120) NOT NULL,
    description TEXT,
    capacity_adults INTEGER NOT NULL DEFAULT 1 CHECK (capacity_adults > 0),
    capacity_children INTEGER NOT NULL DEFAULT 0 CHECK (capacity_children >= 0),
    base_price NUMERIC(12,2) NOT NULL CHECK (base_price >= 0),
    bed_configuration JSONB NOT NULL DEFAULT '[]'::JSONB,
    amenities JSONB NOT NULL DEFAULT '[]'::JSONB,
    is_active BOOLEAN NOT NULL DEFAULT TRUE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    UNIQUE (tenant_id, property_id, code)
);

CREATE TABLE IF NOT EXISTS rooms (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    tenant_id UUID NOT NULL REFERENCES tenants(id) ON DELETE CASCADE,
    property_id UUID NOT NULL REFERENCES properties(id) ON DELETE CASCADE,
    room_type_id UUID NOT NULL REFERENCES room_types(id),
    room_number VARCHAR(20) NOT NULL,
    floor VARCHAR(20),
    status room_status NOT NULL DEFAULT 'AVAILABLE',
    notes TEXT,
    is_active BOOLEAN NOT NULL DEFAULT TRUE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    UNIQUE (tenant_id, property_id, room_number)
);

CREATE TABLE IF NOT EXISTS seasons (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    tenant_id UUID NOT NULL REFERENCES tenants(id) ON DELETE CASCADE,
    property_id UUID NOT NULL REFERENCES properties(id) ON DELETE CASCADE,
    name VARCHAR(100) NOT NULL,
    starts_on DATE NOT NULL,
    ends_on DATE NOT NULL,
    price_multiplier NUMERIC(6,3) NOT NULL DEFAULT 1 CHECK (price_multiplier > 0),
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    CHECK (ends_on >= starts_on)
);

CREATE TABLE IF NOT EXISTS rate_plans (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    tenant_id UUID NOT NULL REFERENCES tenants(id) ON DELETE CASCADE,
    property_id UUID NOT NULL REFERENCES properties(id) ON DELETE CASCADE,
    room_type_id UUID NOT NULL REFERENCES room_types(id) ON DELETE CASCADE,
    name VARCHAR(120) NOT NULL,
    description TEXT,
    nightly_rate NUMERIC(12,2) NOT NULL CHECK (nightly_rate >= 0),
    refundable BOOLEAN NOT NULL DEFAULT TRUE,
    meal_plan VARCHAR(50),
    min_nights INTEGER NOT NULL DEFAULT 1 CHECK (min_nights > 0),
    max_nights INTEGER CHECK (max_nights IS NULL OR max_nights >= min_nights),
    valid_from DATE,
    valid_to DATE,
    is_active BOOLEAN NOT NULL DEFAULT TRUE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    CHECK (valid_to IS NULL OR valid_from IS NULL OR valid_to >= valid_from)
);

-- ----------------------------------------------------------------------------
-- SERVICIOS Y PROMOCIONES
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS services (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    tenant_id UUID NOT NULL REFERENCES tenants(id) ON DELETE CASCADE,
    property_id UUID NOT NULL REFERENCES properties(id) ON DELETE CASCADE,
    code VARCHAR(40) NOT NULL,
    name VARCHAR(120) NOT NULL,
    description TEXT,
    price NUMERIC(12,2) NOT NULL DEFAULT 0 CHECK (price >= 0),
    charge_type VARCHAR(30) NOT NULL DEFAULT 'PER_UNIT' CHECK (charge_type IN ('PER_UNIT','PER_PERSON','PER_NIGHT','FIXED')),
    is_active BOOLEAN NOT NULL DEFAULT TRUE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    UNIQUE (tenant_id, property_id, code)
);

CREATE TABLE IF NOT EXISTS promotions (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    tenant_id UUID NOT NULL REFERENCES tenants(id) ON DELETE CASCADE,
    property_id UUID NOT NULL REFERENCES properties(id) ON DELETE CASCADE,
    code VARCHAR(50) NOT NULL,
    name VARCHAR(120) NOT NULL,
    description TEXT,
    discount_type VARCHAR(20) NOT NULL CHECK (discount_type IN ('PERCENTAGE','FIXED')),
    discount_value NUMERIC(12,2) NOT NULL CHECK (discount_value > 0),
    starts_at TIMESTAMPTZ NOT NULL,
    ends_at TIMESTAMPTZ NOT NULL,
    min_nights INTEGER NOT NULL DEFAULT 1 CHECK (min_nights > 0),
    usage_limit INTEGER CHECK (usage_limit IS NULL OR usage_limit > 0),
    usage_count INTEGER NOT NULL DEFAULT 0 CHECK (usage_count >= 0),
    is_active BOOLEAN NOT NULL DEFAULT TRUE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    CHECK (ends_at > starts_at),
    UNIQUE (tenant_id, property_id, code)
);

-- ----------------------------------------------------------------------------
-- RESERVAS
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS reservations (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    tenant_id UUID NOT NULL REFERENCES tenants(id) ON DELETE CASCADE,
    property_id UUID NOT NULL REFERENCES properties(id) ON DELETE CASCADE,
    customer_id UUID NOT NULL REFERENCES customers(id),
    promotion_id UUID REFERENCES promotions(id),
    reservation_code VARCHAR(30) NOT NULL,
    status reservation_status NOT NULL DEFAULT 'PENDING',
    source VARCHAR(40) NOT NULL DEFAULT 'WEB',
    check_in_date DATE NOT NULL,
    check_out_date DATE NOT NULL,
    adults INTEGER NOT NULL DEFAULT 1 CHECK (adults > 0),
    children INTEGER NOT NULL DEFAULT 0 CHECK (children >= 0),
    subtotal NUMERIC(12,2) NOT NULL DEFAULT 0 CHECK (subtotal >= 0),
    discount_amount NUMERIC(12,2) NOT NULL DEFAULT 0 CHECK (discount_amount >= 0),
    tax_amount NUMERIC(12,2) NOT NULL DEFAULT 0 CHECK (tax_amount >= 0),
    total_amount NUMERIC(12,2) NOT NULL DEFAULT 0 CHECK (total_amount >= 0),
    currency_code CHAR(3) NOT NULL DEFAULT 'PEN',
    special_requests TEXT,
    cancellation_reason TEXT,
    confirmed_at TIMESTAMPTZ,
    checked_in_at TIMESTAMPTZ,
    checked_out_at TIMESTAMPTZ,
    cancelled_at TIMESTAMPTZ,
    created_by UUID REFERENCES users(id),
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    CHECK (check_out_date > check_in_date),
    CHECK (discount_amount <= subtotal + tax_amount),
    UNIQUE (tenant_id, reservation_code)
);

CREATE TABLE IF NOT EXISTS reservation_rooms (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    tenant_id UUID NOT NULL REFERENCES tenants(id) ON DELETE CASCADE,
    reservation_id UUID NOT NULL REFERENCES reservations(id) ON DELETE CASCADE,
    room_id UUID REFERENCES rooms(id),
    room_type_id UUID NOT NULL REFERENCES room_types(id),
    rate_plan_id UUID REFERENCES rate_plans(id),
    nightly_rate NUMERIC(12,2) NOT NULL CHECK (nightly_rate >= 0),
    nights INTEGER NOT NULL CHECK (nights > 0),
    adults INTEGER NOT NULL DEFAULT 1 CHECK (adults > 0),
    children INTEGER NOT NULL DEFAULT 0 CHECK (children >= 0),
    subtotal NUMERIC(12,2) NOT NULL CHECK (subtotal >= 0),
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS reservation_guests (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    tenant_id UUID NOT NULL REFERENCES tenants(id) ON DELETE CASCADE,
    reservation_id UUID NOT NULL REFERENCES reservations(id) ON DELETE CASCADE,
    reservation_room_id UUID REFERENCES reservation_rooms(id) ON DELETE CASCADE,
    first_name VARCHAR(100) NOT NULL,
    last_name VARCHAR(100) NOT NULL,
    document_type VARCHAR(30),
    document_number VARCHAR(40),
    nationality VARCHAR(80),
    birth_date DATE,
    is_primary BOOLEAN NOT NULL DEFAULT FALSE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS reservation_services (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    tenant_id UUID NOT NULL REFERENCES tenants(id) ON DELETE CASCADE,
    reservation_id UUID NOT NULL REFERENCES reservations(id) ON DELETE CASCADE,
    service_id UUID NOT NULL REFERENCES services(id),
    quantity NUMERIC(10,2) NOT NULL DEFAULT 1 CHECK (quantity > 0),
    unit_price NUMERIC(12,2) NOT NULL CHECK (unit_price >= 0),
    total_price NUMERIC(12,2) NOT NULL CHECK (total_price >= 0),
    service_date DATE,
    notes TEXT,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS reservation_status_history (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    tenant_id UUID NOT NULL REFERENCES tenants(id) ON DELETE CASCADE,
    reservation_id UUID NOT NULL REFERENCES reservations(id) ON DELETE CASCADE,
    previous_status reservation_status,
    new_status reservation_status NOT NULL,
    changed_by UUID REFERENCES users(id),
    reason TEXT,
    changed_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Impide asignar una misma habitación a reservas superpuestas activas.
-- Se controla mediante función/trigger porque el estado vive en reservations.
CREATE OR REPLACE FUNCTION prevent_room_overlap()
RETURNS TRIGGER
LANGUAGE plpgsql
AS $$
DECLARE
    v_check_in DATE;
    v_check_out DATE;
    v_status reservation_status;
BEGIN
    IF NEW.room_id IS NULL THEN
        RETURN NEW;
    END IF;

    SELECT check_in_date, check_out_date, status
      INTO v_check_in, v_check_out, v_status
      FROM reservations
     WHERE id = NEW.reservation_id;

    IF v_status IN ('CANCELLED', 'NO_SHOW', 'CHECKED_OUT') THEN
        RETURN NEW;
    END IF;

    IF EXISTS (
        SELECT 1
          FROM reservation_rooms rr
          JOIN reservations r ON r.id = rr.reservation_id
         WHERE rr.room_id = NEW.room_id
           AND rr.id <> COALESCE(NEW.id, gen_random_uuid())
           AND r.status NOT IN ('CANCELLED', 'NO_SHOW', 'CHECKED_OUT')
           AND daterange(r.check_in_date, r.check_out_date, '[)') && daterange(v_check_in, v_check_out, '[)')
    ) THEN
        RAISE EXCEPTION 'La habitación % ya está reservada en el rango solicitado', NEW.room_id;
    END IF;

    RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_prevent_room_overlap ON reservation_rooms;
CREATE TRIGGER trg_prevent_room_overlap
BEFORE INSERT OR UPDATE OF room_id, reservation_id ON reservation_rooms
FOR EACH ROW EXECUTE FUNCTION prevent_room_overlap();

-- ----------------------------------------------------------------------------
-- PAGOS, TRANSACCIONES Y COMPROBANTES
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS payment_methods (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    tenant_id UUID NOT NULL REFERENCES tenants(id) ON DELETE CASCADE,
    property_id UUID REFERENCES properties(id) ON DELETE CASCADE,
    code VARCHAR(40) NOT NULL,
    name VARCHAR(100) NOT NULL,
    type payment_method_type NOT NULL,
    provider VARCHAR(100),
    configuration JSONB NOT NULL DEFAULT '{}'::JSONB,
    is_active BOOLEAN NOT NULL DEFAULT TRUE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    UNIQUE (tenant_id, code)
);

CREATE TABLE IF NOT EXISTS payments (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    tenant_id UUID NOT NULL REFERENCES tenants(id) ON DELETE CASCADE,
    property_id UUID NOT NULL REFERENCES properties(id) ON DELETE CASCADE,
    reservation_id UUID NOT NULL REFERENCES reservations(id) ON DELETE CASCADE,
    payment_method_id UUID REFERENCES payment_methods(id),
    status payment_status NOT NULL DEFAULT 'PENDING',
    amount NUMERIC(12,2) NOT NULL CHECK (amount > 0),
    currency_code CHAR(3) NOT NULL DEFAULT 'PEN',
    external_reference VARCHAR(150),
    paid_at TIMESTAMPTZ,
    notes TEXT,
    created_by UUID REFERENCES users(id),
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS payment_transactions (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    tenant_id UUID NOT NULL REFERENCES tenants(id) ON DELETE CASCADE,
    payment_id UUID NOT NULL REFERENCES payments(id) ON DELETE CASCADE,
    transaction_type VARCHAR(30) NOT NULL CHECK (transaction_type IN ('AUTHORIZE','CAPTURE','SALE','REFUND','VOID','FAILURE')),
    status payment_status NOT NULL,
    amount NUMERIC(12,2) NOT NULL CHECK (amount > 0),
    gateway_transaction_id VARCHAR(180),
    gateway_response JSONB NOT NULL DEFAULT '{}'::JSONB,
    processed_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS refunds (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    tenant_id UUID NOT NULL REFERENCES tenants(id) ON DELETE CASCADE,
    payment_id UUID NOT NULL REFERENCES payments(id) ON DELETE CASCADE,
    amount NUMERIC(12,2) NOT NULL CHECK (amount > 0),
    reason TEXT NOT NULL,
    status payment_status NOT NULL DEFAULT 'PENDING',
    external_reference VARCHAR(150),
    processed_by UUID REFERENCES users(id),
    processed_at TIMESTAMPTZ,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS invoices (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    tenant_id UUID NOT NULL REFERENCES tenants(id) ON DELETE CASCADE,
    property_id UUID NOT NULL REFERENCES properties(id) ON DELETE CASCADE,
    reservation_id UUID REFERENCES reservations(id),
    customer_id UUID NOT NULL REFERENCES customers(id),
    invoice_type VARCHAR(20) NOT NULL CHECK (invoice_type IN ('BOLETA','FACTURA','RECIBO')),
    series VARCHAR(10) NOT NULL,
    number BIGINT NOT NULL,
    issue_date DATE NOT NULL DEFAULT CURRENT_DATE,
    subtotal NUMERIC(12,2) NOT NULL CHECK (subtotal >= 0),
    tax_amount NUMERIC(12,2) NOT NULL CHECK (tax_amount >= 0),
    total_amount NUMERIC(12,2) NOT NULL CHECK (total_amount >= 0),
    currency_code CHAR(3) NOT NULL DEFAULT 'PEN',
    customer_tax_id VARCHAR(30),
    customer_name VARCHAR(180) NOT NULL,
    status VARCHAR(20) NOT NULL DEFAULT 'ISSUED' CHECK (status IN ('DRAFT','ISSUED','VOIDED')),
    external_reference VARCHAR(180),
    metadata JSONB NOT NULL DEFAULT '{}'::JSONB,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    UNIQUE (tenant_id, series, number)
);

-- ----------------------------------------------------------------------------
-- OPERACIONES INTERNAS
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS tasks (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    tenant_id UUID NOT NULL REFERENCES tenants(id) ON DELETE CASCADE,
    property_id UUID NOT NULL REFERENCES properties(id) ON DELETE CASCADE,
    assigned_to UUID REFERENCES employees(id) ON DELETE SET NULL,
    created_by UUID REFERENCES users(id),
    title VARCHAR(180) NOT NULL,
    description TEXT,
    status task_status NOT NULL DEFAULT 'PENDING',
    priority priority_level NOT NULL DEFAULT 'MEDIUM',
    due_at TIMESTAMPTZ,
    completed_at TIMESTAMPTZ,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS maintenance_requests (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    tenant_id UUID NOT NULL REFERENCES tenants(id) ON DELETE CASCADE,
    property_id UUID NOT NULL REFERENCES properties(id) ON DELETE CASCADE,
    room_id UUID REFERENCES rooms(id) ON DELETE SET NULL,
    reported_by UUID REFERENCES users(id),
    assigned_to UUID REFERENCES employees(id) ON DELETE SET NULL,
    title VARCHAR(180) NOT NULL,
    description TEXT NOT NULL,
    status maintenance_status NOT NULL DEFAULT 'REPORTED',
    priority priority_level NOT NULL DEFAULT 'MEDIUM',
    reported_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    resolved_at TIMESTAMPTZ,
    cost NUMERIC(12,2) CHECK (cost IS NULL OR cost >= 0),
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS housekeeping_tasks (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    tenant_id UUID NOT NULL REFERENCES tenants(id) ON DELETE CASCADE,
    property_id UUID NOT NULL REFERENCES properties(id) ON DELETE CASCADE,
    room_id UUID NOT NULL REFERENCES rooms(id) ON DELETE CASCADE,
    assigned_to UUID REFERENCES employees(id) ON DELETE SET NULL,
    status cleaning_status NOT NULL DEFAULT 'PENDING',
    scheduled_date DATE NOT NULL DEFAULT CURRENT_DATE,
    started_at TIMESTAMPTZ,
    completed_at TIMESTAMPTZ,
    inspected_by UUID REFERENCES employees(id) ON DELETE SET NULL,
    notes TEXT,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS incidents (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    tenant_id UUID NOT NULL REFERENCES tenants(id) ON DELETE CASCADE,
    property_id UUID NOT NULL REFERENCES properties(id) ON DELETE CASCADE,
    room_id UUID REFERENCES rooms(id) ON DELETE SET NULL,
    reservation_id UUID REFERENCES reservations(id) ON DELETE SET NULL,
    reported_by UUID REFERENCES users(id),
    title VARCHAR(180) NOT NULL,
    description TEXT NOT NULL,
    priority priority_level NOT NULL DEFAULT 'MEDIUM',
    status task_status NOT NULL DEFAULT 'PENDING',
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- ----------------------------------------------------------------------------
-- NOTIFICACIONES Y AUDITORIA
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS notifications (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    tenant_id UUID NOT NULL REFERENCES tenants(id) ON DELETE CASCADE,
    user_id UUID REFERENCES users(id) ON DELETE CASCADE,
    channel VARCHAR(20) NOT NULL CHECK (channel IN ('IN_APP','EMAIL','SMS','PUSH')),
    title VARCHAR(180) NOT NULL,
    message TEXT NOT NULL,
    status VARCHAR(20) NOT NULL DEFAULT 'PENDING' CHECK (status IN ('PENDING','SENT','FAILED','READ')),
    payload JSONB NOT NULL DEFAULT '{}'::JSONB,
    sent_at TIMESTAMPTZ,
    read_at TIMESTAMPTZ,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS audit_logs (
    id BIGSERIAL PRIMARY KEY,
    tenant_id UUID REFERENCES tenants(id) ON DELETE SET NULL,
    user_id UUID REFERENCES users(id) ON DELETE SET NULL,
    action VARCHAR(100) NOT NULL,
    entity_name VARCHAR(100) NOT NULL,
    entity_id UUID,
    old_values JSONB,
    new_values JSONB,
    ip_address INET,
    user_agent TEXT,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);


-- ----------------------------------------------------------------------------
-- EXTENSION MULTITENANT Y MODULOS COMPLEMENTARIOS
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS plan_limits (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    plan_id UUID NOT NULL REFERENCES plans(id) ON DELETE CASCADE,
    resource_code VARCHAR(60) NOT NULL,
    limit_value INTEGER CHECK (limit_value IS NULL OR limit_value >= 0),
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    UNIQUE (plan_id, resource_code)
);

CREATE TABLE IF NOT EXISTS tenant_settings (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    tenant_id UUID NOT NULL REFERENCES tenants(id) ON DELETE CASCADE,
    setting_key VARCHAR(100) NOT NULL,
    setting_value JSONB NOT NULL DEFAULT '{}'::JSONB,
    is_secret BOOLEAN NOT NULL DEFAULT FALSE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    UNIQUE (tenant_id, setting_key)
);

CREATE TABLE IF NOT EXISTS tenant_domains (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    tenant_id UUID NOT NULL REFERENCES tenants(id) ON DELETE CASCADE,
    domain CITEXT NOT NULL UNIQUE,
    domain_type VARCHAR(20) NOT NULL DEFAULT 'SUBDOMAIN' CHECK (domain_type IN ('SUBDOMAIN','CUSTOM')),
    is_primary BOOLEAN NOT NULL DEFAULT FALSE,
    verification_status VARCHAR(20) NOT NULL DEFAULT 'PENDING' CHECK (verification_status IN ('PENDING','VERIFIED','FAILED')),
    verified_at TIMESTAMPTZ,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE UNIQUE INDEX IF NOT EXISTS uq_tenant_primary_domain
ON tenant_domains (tenant_id) WHERE is_primary;

-- Permite que un usuario global pueda pertenecer a varios tenants.
CREATE TABLE IF NOT EXISTS user_tenants (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    tenant_id UUID NOT NULL REFERENCES tenants(id) ON DELETE CASCADE,
    user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    default_property_id UUID REFERENCES properties(id) ON DELETE SET NULL,
    status user_status NOT NULL DEFAULT 'ACTIVE',
    joined_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    last_access_at TIMESTAMPTZ,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    UNIQUE (tenant_id, user_id)
);

CREATE TABLE IF NOT EXISTS user_sessions (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    tenant_id UUID NOT NULL REFERENCES tenants(id) ON DELETE CASCADE,
    user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    refresh_token_hash TEXT NOT NULL UNIQUE,
    ip_address INET,
    user_agent TEXT,
    expires_at TIMESTAMPTZ NOT NULL,
    revoked_at TIMESTAMPTZ,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS password_reset_tokens (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    tenant_id UUID REFERENCES tenants(id) ON DELETE CASCADE,
    user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    token_hash TEXT NOT NULL UNIQUE,
    expires_at TIMESTAMPTZ NOT NULL,
    used_at TIMESTAMPTZ,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS property_areas (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    tenant_id UUID NOT NULL REFERENCES tenants(id) ON DELETE CASCADE,
    property_id UUID NOT NULL REFERENCES properties(id) ON DELETE CASCADE,
    code VARCHAR(40) NOT NULL,
    name VARCHAR(120) NOT NULL,
    description TEXT,
    is_active BOOLEAN NOT NULL DEFAULT TRUE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    UNIQUE (tenant_id, property_id, code)
);

CREATE TABLE IF NOT EXISTS room_features (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    tenant_id UUID NOT NULL REFERENCES tenants(id) ON DELETE CASCADE,
    code VARCHAR(50) NOT NULL,
    name VARCHAR(100) NOT NULL,
    description TEXT,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    UNIQUE (tenant_id, code)
);

CREATE TABLE IF NOT EXISTS room_feature_assignments (
    tenant_id UUID NOT NULL REFERENCES tenants(id) ON DELETE CASCADE,
    room_id UUID NOT NULL REFERENCES rooms(id) ON DELETE CASCADE,
    feature_id UUID NOT NULL REFERENCES room_features(id) ON DELETE CASCADE,
    value_text VARCHAR(200),
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    PRIMARY KEY (room_id, feature_id)
);

CREATE TABLE IF NOT EXISTS room_images (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    tenant_id UUID NOT NULL REFERENCES tenants(id) ON DELETE CASCADE,
    room_type_id UUID REFERENCES room_types(id) ON DELETE CASCADE,
    room_id UUID REFERENCES rooms(id) ON DELETE CASCADE,
    image_url TEXT NOT NULL,
    alt_text VARCHAR(180),
    display_order INTEGER NOT NULL DEFAULT 0,
    is_primary BOOLEAN NOT NULL DEFAULT FALSE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    CHECK (room_type_id IS NOT NULL OR room_id IS NOT NULL)
);

CREATE TABLE IF NOT EXISTS room_blocks (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    tenant_id UUID NOT NULL REFERENCES tenants(id) ON DELETE CASCADE,
    property_id UUID NOT NULL REFERENCES properties(id) ON DELETE CASCADE,
    room_id UUID NOT NULL REFERENCES rooms(id) ON DELETE CASCADE,
    reason VARCHAR(180) NOT NULL,
    starts_at TIMESTAMPTZ NOT NULL,
    ends_at TIMESTAMPTZ NOT NULL,
    status VARCHAR(20) NOT NULL DEFAULT 'ACTIVE' CHECK (status IN ('ACTIVE','RELEASED','EXPIRED')),
    created_by UUID REFERENCES users(id) ON DELETE SET NULL,
    released_by UUID REFERENCES users(id) ON DELETE SET NULL,
    released_at TIMESTAMPTZ,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    CHECK (ends_at > starts_at)
);

CREATE TABLE IF NOT EXISTS check_ins (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    tenant_id UUID NOT NULL REFERENCES tenants(id) ON DELETE CASCADE,
    reservation_id UUID NOT NULL UNIQUE REFERENCES reservations(id) ON DELETE CASCADE,
    performed_by UUID REFERENCES users(id) ON DELETE SET NULL,
    checked_in_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    deposit_amount NUMERIC(12,2) NOT NULL DEFAULT 0 CHECK (deposit_amount >= 0),
    notes TEXT,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS check_outs (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    tenant_id UUID NOT NULL REFERENCES tenants(id) ON DELETE CASCADE,
    reservation_id UUID NOT NULL UNIQUE REFERENCES reservations(id) ON DELETE CASCADE,
    performed_by UUID REFERENCES users(id) ON DELETE SET NULL,
    checked_out_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    final_amount NUMERIC(12,2) NOT NULL DEFAULT 0 CHECK (final_amount >= 0),
    balance_amount NUMERIC(12,2) NOT NULL DEFAULT 0,
    notes TEXT,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS reservation_cancellations (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    tenant_id UUID NOT NULL REFERENCES tenants(id) ON DELETE CASCADE,
    reservation_id UUID NOT NULL UNIQUE REFERENCES reservations(id) ON DELETE CASCADE,
    cancelled_by UUID REFERENCES users(id) ON DELETE SET NULL,
    reason TEXT NOT NULL,
    penalty_amount NUMERIC(12,2) NOT NULL DEFAULT 0 CHECK (penalty_amount >= 0),
    cancelled_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS promotion_room_types (
    tenant_id UUID NOT NULL REFERENCES tenants(id) ON DELETE CASCADE,
    promotion_id UUID NOT NULL REFERENCES promotions(id) ON DELETE CASCADE,
    room_type_id UUID NOT NULL REFERENCES room_types(id) ON DELETE CASCADE,
    PRIMARY KEY (promotion_id, room_type_id)
);

CREATE TABLE IF NOT EXISTS promotion_properties (
    tenant_id UUID NOT NULL REFERENCES tenants(id) ON DELETE CASCADE,
    promotion_id UUID NOT NULL REFERENCES promotions(id) ON DELETE CASCADE,
    property_id UUID NOT NULL REFERENCES properties(id) ON DELETE CASCADE,
    PRIMARY KEY (promotion_id, property_id)
);

CREATE TABLE IF NOT EXISTS promotion_usages (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    tenant_id UUID NOT NULL REFERENCES tenants(id) ON DELETE CASCADE,
    promotion_id UUID NOT NULL REFERENCES promotions(id) ON DELETE CASCADE,
    reservation_id UUID NOT NULL REFERENCES reservations(id) ON DELETE CASCADE,
    customer_id UUID REFERENCES customers(id) ON DELETE SET NULL,
    discount_amount NUMERIC(12,2) NOT NULL DEFAULT 0 CHECK (discount_amount >= 0),
    used_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    UNIQUE (promotion_id, reservation_id)
);

CREATE TABLE IF NOT EXISTS invoice_items (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    tenant_id UUID NOT NULL REFERENCES tenants(id) ON DELETE CASCADE,
    invoice_id UUID NOT NULL REFERENCES invoices(id) ON DELETE CASCADE,
    item_type VARCHAR(30) NOT NULL DEFAULT 'OTHER',
    description VARCHAR(220) NOT NULL,
    quantity NUMERIC(12,3) NOT NULL DEFAULT 1 CHECK (quantity > 0),
    unit_price NUMERIC(12,2) NOT NULL CHECK (unit_price >= 0),
    tax_amount NUMERIC(12,2) NOT NULL DEFAULT 0 CHECK (tax_amount >= 0),
    total_amount NUMERIC(12,2) NOT NULL CHECK (total_amount >= 0),
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS employee_attendance (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    tenant_id UUID NOT NULL REFERENCES tenants(id) ON DELETE CASCADE,
    property_id UUID NOT NULL REFERENCES properties(id) ON DELETE CASCADE,
    employee_id UUID NOT NULL REFERENCES employees(id) ON DELETE CASCADE,
    shift_id UUID REFERENCES employee_shifts(id) ON DELETE SET NULL,
    check_in_at TIMESTAMPTZ,
    check_out_at TIMESTAMPTZ,
    status VARCHAR(20) NOT NULL DEFAULT 'PRESENT' CHECK (status IN ('PRESENT','LATE','ABSENT','JUSTIFIED')),
    notes TEXT,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    CHECK (check_out_at IS NULL OR check_in_at IS NULL OR check_out_at >= check_in_at)
);

CREATE TABLE IF NOT EXISTS task_assignments (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    tenant_id UUID NOT NULL REFERENCES tenants(id) ON DELETE CASCADE,
    task_id UUID NOT NULL REFERENCES tasks(id) ON DELETE CASCADE,
    employee_id UUID NOT NULL REFERENCES employees(id) ON DELETE CASCADE,
    assigned_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    accepted_at TIMESTAMPTZ,
    completed_at TIMESTAMPTZ,
    notes TEXT,
    UNIQUE (task_id, employee_id)
);

CREATE TABLE IF NOT EXISTS notification_templates (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    tenant_id UUID NOT NULL REFERENCES tenants(id) ON DELETE CASCADE,
    code VARCHAR(60) NOT NULL,
    channel VARCHAR(20) NOT NULL CHECK (channel IN ('IN_APP','EMAIL','SMS','PUSH')),
    subject_template VARCHAR(200),
    body_template TEXT NOT NULL,
    is_active BOOLEAN NOT NULL DEFAULT TRUE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    UNIQUE (tenant_id, code, channel)
);

CREATE TABLE IF NOT EXISTS notification_deliveries (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    tenant_id UUID NOT NULL REFERENCES tenants(id) ON DELETE CASCADE,
    notification_id UUID NOT NULL REFERENCES notifications(id) ON DELETE CASCADE,
    provider VARCHAR(60),
    provider_message_id VARCHAR(180),
    status VARCHAR(20) NOT NULL DEFAULT 'PENDING' CHECK (status IN ('PENDING','SENT','DELIVERED','FAILED')),
    error_message TEXT,
    attempted_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    delivered_at TIMESTAMPTZ
);

CREATE TABLE IF NOT EXISTS login_attempts (
    id BIGSERIAL PRIMARY KEY,
    tenant_id UUID REFERENCES tenants(id) ON DELETE CASCADE,
    user_id UUID REFERENCES users(id) ON DELETE SET NULL,
    email CITEXT,
    success BOOLEAN NOT NULL,
    ip_address INET,
    user_agent TEXT,
    failure_reason VARCHAR(120),
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- ----------------------------------------------------------------------------
-- INDICES
-- ----------------------------------------------------------------------------
CREATE INDEX IF NOT EXISTS idx_properties_tenant ON properties(tenant_id);
CREATE INDEX IF NOT EXISTS idx_users_tenant ON users(tenant_id);
CREATE INDEX IF NOT EXISTS idx_users_email ON users(email);
CREATE INDEX IF NOT EXISTS idx_roles_tenant ON roles(tenant_id);
CREATE INDEX IF NOT EXISTS idx_customers_tenant ON customers(tenant_id);
CREATE INDEX IF NOT EXISTS idx_customers_email ON customers(tenant_id, email);
CREATE INDEX IF NOT EXISTS idx_rooms_property_status ON rooms(tenant_id, property_id, status);
CREATE INDEX IF NOT EXISTS idx_room_types_property ON room_types(tenant_id, property_id);
CREATE INDEX IF NOT EXISTS idx_reservations_tenant_dates ON reservations(tenant_id, property_id, check_in_date, check_out_date);
CREATE INDEX IF NOT EXISTS idx_reservations_status ON reservations(tenant_id, property_id, status);
CREATE INDEX IF NOT EXISTS idx_reservation_rooms_room ON reservation_rooms(room_id);
CREATE INDEX IF NOT EXISTS idx_payments_reservation ON payments(tenant_id, reservation_id);
CREATE INDEX IF NOT EXISTS idx_payments_status ON payments(tenant_id, status);
CREATE INDEX IF NOT EXISTS idx_tasks_assigned_status ON tasks(tenant_id, assigned_to, status);
CREATE INDEX IF NOT EXISTS idx_maintenance_room_status ON maintenance_requests(tenant_id, room_id, status);
CREATE INDEX IF NOT EXISTS idx_housekeeping_room_date ON housekeeping_tasks(tenant_id, room_id, scheduled_date);
CREATE INDEX IF NOT EXISTS idx_audit_tenant_created ON audit_logs(tenant_id, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_notifications_user_status ON notifications(tenant_id, user_id, status);


CREATE INDEX IF NOT EXISTS idx_tenant_settings_tenant ON tenant_settings(tenant_id);
CREATE INDEX IF NOT EXISTS idx_user_tenants_user ON user_tenants(user_id, tenant_id);
CREATE INDEX IF NOT EXISTS idx_user_sessions_active ON user_sessions(tenant_id, user_id, expires_at) WHERE revoked_at IS NULL;
CREATE INDEX IF NOT EXISTS idx_room_blocks_period ON room_blocks(tenant_id, property_id, room_id, starts_at, ends_at);
CREATE INDEX IF NOT EXISTS idx_promotion_usages_customer ON promotion_usages(tenant_id, customer_id, used_at DESC);
CREATE INDEX IF NOT EXISTS idx_employee_attendance_date ON employee_attendance(tenant_id, property_id, employee_id, check_in_at);
CREATE INDEX IF NOT EXISTS idx_notification_deliveries_status ON notification_deliveries(tenant_id, status, attempted_at);
CREATE INDEX IF NOT EXISTS idx_login_attempts_email_date ON login_attempts(tenant_id, email, created_at DESC);

-- ----------------------------------------------------------------------------
-- TRIGGERS updated_at
-- ----------------------------------------------------------------------------
DO $$
DECLARE
    t TEXT;
BEGIN
    FOREACH t IN ARRAY ARRAY[
        'plans','tenants','subscriptions','properties','users','roles','employees',
        'customers','room_types','rooms','seasons','rate_plans','services','promotions',
        'reservations','payment_methods','payments','tasks','maintenance_requests',
        'housekeeping_tasks','incidents','plan_limits','tenant_settings','tenant_domains',
        'user_tenants','property_areas','room_features','room_blocks','employee_attendance',
        'notification_templates'
    ]
    LOOP
        EXECUTE format('DROP TRIGGER IF EXISTS %I ON %I', 'trg_' || t || '_updated_at', t);
        EXECUTE format(
            'CREATE TRIGGER %I BEFORE UPDATE ON %I FOR EACH ROW EXECUTE FUNCTION set_updated_at()',
            'trg_' || t || '_updated_at', t
        );
    END LOOP;
END $$;

-- ----------------------------------------------------------------------------
-- ROW LEVEL SECURITY (RLS)
-- El backend debe ejecutar por conexión/transacción:
--   SET LOCAL app.tenant_id = 'uuid-del-tenant';
--   SET LOCAL app.user_id   = 'uuid-del-usuario';
-- ----------------------------------------------------------------------------
DO $$
DECLARE
    t TEXT;
BEGIN
    FOREACH t IN ARRAY ARRAY[
        'subscriptions','properties','users','roles','user_roles','employees','employee_shifts',
        'customers','room_types','rooms','seasons','rate_plans','services','promotions',
        'reservations','reservation_rooms','reservation_guests','reservation_services',
        'reservation_status_history','payment_methods','payments','payment_transactions',
        'refunds','invoices','tasks','maintenance_requests','housekeeping_tasks','incidents',
        'notifications','audit_logs','tenant_settings','tenant_domains','user_tenants','user_sessions',
        'password_reset_tokens','property_areas','room_features','room_feature_assignments','room_images',
        'room_blocks','check_ins','check_outs','reservation_cancellations','promotion_room_types',
        'promotion_properties','promotion_usages','invoice_items','employee_attendance','task_assignments',
        'notification_templates','notification_deliveries','login_attempts'
    ]
    LOOP
        EXECUTE format('ALTER TABLE %I ENABLE ROW LEVEL SECURITY', t);
        EXECUTE format('DROP POLICY IF EXISTS tenant_isolation ON %I', t);
        EXECUTE format(
            'CREATE POLICY tenant_isolation ON %I USING (tenant_id = current_tenant_id()) WITH CHECK (tenant_id = current_tenant_id())',
            t
        );
    END LOOP;
END $$;

-- Permite al superadministrador de plataforma operar sin tenant solo si la conexión
-- usa un rol con BYPASSRLS. No conceder BYPASSRLS al usuario normal de la API.

-- ----------------------------------------------------------------------------
-- DATOS BASE
-- ----------------------------------------------------------------------------
INSERT INTO plans (code, name, description, monthly_price, annual_price, max_properties, max_users, max_rooms, features)
VALUES
    ('BASIC', 'Básico', 'Plan inicial para hoteles pequeños', 99.00, 990.00, 1, 10, 50,
     '{"reservations": true, "payments": true, "housekeeping": true}'::JSONB),
    ('PRO', 'Profesional', 'Plan para hoteles en crecimiento', 249.00, 2490.00, 3, 50, 250,
     '{"reservations": true, "payments": true, "housekeeping": true, "reports": true, "promotions": true}'::JSONB),
    ('ENTERPRISE', 'Empresarial', 'Plan avanzado con límites personalizados', 0.00, 0.00, NULL, NULL, NULL,
     '{"custom_limits": true, "priority_support": true, "dedicated_database_option": true}'::JSONB)
ON CONFLICT (code) DO NOTHING;

INSERT INTO permissions (code, name, description)
VALUES
    ('DASHBOARD_VIEW', 'Ver panel', 'Acceder al panel principal'),
    ('USERS_MANAGE', 'Gestionar usuarios', 'Crear, editar y desactivar usuarios'),
    ('ROLES_MANAGE', 'Gestionar roles', 'Administrar roles y permisos'),
    ('ROOMS_VIEW', 'Ver habitaciones', 'Consultar habitaciones y estados'),
    ('ROOMS_MANAGE', 'Gestionar habitaciones', 'Crear y actualizar habitaciones'),
    ('RESERVATIONS_VIEW', 'Ver reservas', 'Consultar reservas'),
    ('RESERVATIONS_CREATE', 'Crear reservas', 'Registrar nuevas reservas'),
    ('RESERVATIONS_UPDATE', 'Actualizar reservas', 'Modificar reservas existentes'),
    ('RESERVATIONS_CANCEL', 'Cancelar reservas', 'Cancelar reservas'),
    ('CHECKIN_MANAGE', 'Gestionar check-in', 'Registrar ingreso de huéspedes'),
    ('CHECKOUT_MANAGE', 'Gestionar check-out', 'Registrar salida de huéspedes'),
    ('PAYMENTS_VIEW', 'Ver pagos', 'Consultar pagos'),
    ('PAYMENTS_MANAGE', 'Gestionar pagos', 'Registrar pagos y reembolsos'),
    ('CUSTOMERS_MANAGE', 'Gestionar clientes', 'Crear y actualizar clientes'),
    ('EMPLOYEES_MANAGE', 'Gestionar empleados', 'Administrar empleados y turnos'),
    ('HOUSEKEEPING_MANAGE', 'Gestionar limpieza', 'Administrar tareas de limpieza'),
    ('MAINTENANCE_MANAGE', 'Gestionar mantenimiento', 'Administrar solicitudes de mantenimiento'),
    ('SERVICES_MANAGE', 'Gestionar servicios', 'Administrar servicios adicionales'),
    ('PROMOTIONS_MANAGE', 'Gestionar promociones', 'Administrar promociones'),
    ('REPORTS_VIEW', 'Ver reportes', 'Consultar reportes operativos y financieros'),
    ('AUDIT_VIEW', 'Ver auditoría', 'Consultar registros de auditoría')
ON CONFLICT (code) DO NOTHING;

-- ----------------------------------------------------------------------------
-- FUNCION AUXILIAR PARA CREAR ROLES BASE POR TENANT
-- ----------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION create_default_roles_for_tenant(p_tenant_id UUID)
RETURNS VOID
LANGUAGE plpgsql
AS $$
DECLARE
    v_admin UUID;
    v_reception UUID;
    v_employee UUID;
    v_customer UUID;
BEGIN
    INSERT INTO roles (tenant_id, code, name, description, is_system)
    VALUES (p_tenant_id, 'ADMIN', 'Administrador', 'Control total del hotel', TRUE)
    ON CONFLICT (tenant_id, code) DO UPDATE SET name = EXCLUDED.name
    RETURNING id INTO v_admin;

    INSERT INTO roles (tenant_id, code, name, description, is_system)
    VALUES (p_tenant_id, 'RECEPTIONIST', 'Recepcionista', 'Gestión de reservas, clientes, check-in y pagos', TRUE)
    ON CONFLICT (tenant_id, code) DO UPDATE SET name = EXCLUDED.name
    RETURNING id INTO v_reception;

    INSERT INTO roles (tenant_id, code, name, description, is_system)
    VALUES (p_tenant_id, 'EMPLOYEE', 'Empleado', 'Tareas operativas asignadas', TRUE)
    ON CONFLICT (tenant_id, code) DO UPDATE SET name = EXCLUDED.name
    RETURNING id INTO v_employee;

    INSERT INTO roles (tenant_id, code, name, description, is_system)
    VALUES (p_tenant_id, 'CUSTOMER', 'Cliente', 'Acceso a sus reservas y pagos', TRUE)
    ON CONFLICT (tenant_id, code) DO UPDATE SET name = EXCLUDED.name
    RETURNING id INTO v_customer;

    INSERT INTO role_permissions (role_id, permission_id)
    SELECT v_admin, id FROM permissions
    ON CONFLICT DO NOTHING;

    INSERT INTO role_permissions (role_id, permission_id)
    SELECT v_reception, id FROM permissions
    WHERE code IN (
        'DASHBOARD_VIEW','ROOMS_VIEW','RESERVATIONS_VIEW','RESERVATIONS_CREATE',
        'RESERVATIONS_UPDATE','RESERVATIONS_CANCEL','CHECKIN_MANAGE','CHECKOUT_MANAGE',
        'PAYMENTS_VIEW','PAYMENTS_MANAGE','CUSTOMERS_MANAGE','SERVICES_MANAGE'
    )
    ON CONFLICT DO NOTHING;

    INSERT INTO role_permissions (role_id, permission_id)
    SELECT v_employee, id FROM permissions
    WHERE code IN ('DASHBOARD_VIEW','ROOMS_VIEW','HOUSEKEEPING_MANAGE','MAINTENANCE_MANAGE')
    ON CONFLICT DO NOTHING;

    INSERT INTO role_permissions (role_id, permission_id)
    SELECT v_customer, id FROM permissions
    WHERE code IN ('RESERVATIONS_VIEW','PAYMENTS_VIEW')
    ON CONFLICT DO NOTHING;
END;
$$;

-- ----------------------------------------------------------------------------
-- VISTAS UTILES
-- ----------------------------------------------------------------------------
CREATE OR REPLACE VIEW reservation_payment_summary AS
SELECT
    r.tenant_id,
    r.id AS reservation_id,
    r.reservation_code,
    r.total_amount,
    COALESCE(SUM(p.amount) FILTER (WHERE p.status = 'PAID'), 0) AS paid_amount,
    GREATEST(r.total_amount - COALESCE(SUM(p.amount) FILTER (WHERE p.status = 'PAID'), 0), 0) AS balance_due
FROM reservations r
LEFT JOIN payments p ON p.reservation_id = r.id
GROUP BY r.tenant_id, r.id, r.reservation_code, r.total_amount;

CREATE OR REPLACE VIEW room_occupancy_today AS
SELECT
    rm.tenant_id,
    rm.property_id,
    rm.id AS room_id,
    rm.room_number,
    rm.status,
    r.id AS reservation_id,
    r.reservation_code,
    r.check_in_date,
    r.check_out_date
FROM rooms rm
LEFT JOIN reservation_rooms rr ON rr.room_id = rm.id
LEFT JOIN reservations r
       ON r.id = rr.reservation_id
      AND CURRENT_DATE >= r.check_in_date
      AND CURRENT_DATE < r.check_out_date
      AND r.status IN ('CONFIRMED','CHECKED_IN');

COMMIT;

-- ============================================================================
-- EJEMPLO DE INICIALIZACION DE UN TENANT (EJECUTAR DESPUES DEL SCRIPT)
-- ============================================================================
-- INSERT INTO hotel_saas.tenants (plan_id, code, business_name, trade_name, tax_id, email, status)
-- SELECT id, 'HOTEL-DEMO', 'Hotel Demo S.A.C.', 'Hotel Demo', '20123456789', 'admin@hoteldemo.com', 'ACTIVE'
-- FROM hotel_saas.plans WHERE code = 'PRO'
-- RETURNING id;
--
-- SELECT hotel_saas.create_default_roles_for_tenant('UUID_DEL_TENANT');
--
-- En cada transacción del backend:
-- BEGIN;
-- SET LOCAL app.tenant_id = 'UUID_DEL_TENANT';
-- SET LOCAL app.user_id = 'UUID_DEL_USUARIO';
-- -- consultas SQL
-- COMMIT;
