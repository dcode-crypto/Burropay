-- ============================================
-- Script SQLite equivalente a Tablas_Extras_SqlServer.sql
-- Base de datos: BurroPey
-- ============================================

PRAGMA foreign_keys = ON;

-- ---------- ESTATUS ----------
CREATE TABLE ESTATUS (
    Estatus_Id INTEGER PRIMARY KEY AUTOINCREMENT,
    Estatus VARCHAR(50)
);

-- ---------- ROL ----------
CREATE TABLE ROL (
    Rol_Id INTEGER PRIMARY KEY AUTOINCREMENT,
    Rol VARCHAR(50),
    Estatus_Id INTEGER,
    CONSTRAINT FK_Estatus_Rol FOREIGN KEY (Estatus_Id)
        REFERENCES ESTATUS(Estatus_Id)
);

-- ---------- EMPLEADO ----------
CREATE TABLE EMPLEADO (
    Empleado_Id INTEGER PRIMARY KEY AUTOINCREMENT,
    Nombre VARCHAR(50),
    Apellido_Paterno VARCHAR(50),
    Apellido_Materno VARCHAR(50),
    Correo VARCHAR(50),
    Telefono VARCHAR(30),
    Rol_Id INTEGER,
    Estatus_Id INTEGER,
    Usuario VARCHAR(50),
    Contrasenia VARCHAR(50),
    Fecha_Alta DATETIME DEFAULT CURRENT_TIMESTAMP,
    Fecha_Baja DATETIME NULL,
    CONSTRAINT FK_Empleado_Rol FOREIGN KEY (Rol_Id)
        REFERENCES ROL(Rol_Id),
    CONSTRAINT FK_Empleado_Estatus FOREIGN KEY (Estatus_Id)
        REFERENCES ESTATUS(Estatus_Id)
);

-- ---------- TIPO_MOVIMIENTO ----------
CREATE TABLE TIPO_MOVIMIENTO (
    Tipo_Movimiento_Id INTEGER PRIMARY KEY AUTOINCREMENT,
    Tipo_Movimiento VARCHAR(50),
    Estatus_Id INTEGER,
    CONSTRAINT FK_Tipo_Movimiento_Estatus FOREIGN KEY (Estatus_Id)
        REFERENCES ESTATUS(Estatus_Id)
);

-- ---------- MOVIMIENTOS ----------
CREATE TABLE MOVIMIENTOS (
    Movimiento_Id INTEGER PRIMARY KEY AUTOINCREMENT,
    Empleado_Id INTEGER,
    Tipo_Movimiento_Id INTEGER,
    Estatus_Id INTEGER,
    Cantidad INTEGER,
    Fecha_Movimiento DATETIME DEFAULT CURRENT_TIMESTAMP,
    Observaciones VARCHAR(500),
    CONSTRAINT FK_Movimiento_Empleado FOREIGN KEY (Empleado_Id)
        REFERENCES EMPLEADO(Empleado_Id),
    CONSTRAINT FK_Movimiento_Tipo_Movimiento FOREIGN KEY (Tipo_Movimiento_Id)
        REFERENCES TIPO_MOVIMIENTO(Tipo_Movimiento_Id),
    CONSTRAINT FK_Movimiento_Estatus FOREIGN KEY (Estatus_Id)
        REFERENCES ESTATUS(Estatus_Id)
);

-- ---------- MOVIMIENTO_DETALLE ----------
CREATE TABLE MOVIMIENTO_DETALLE (
    Movimiento_Detalle_Id INTEGER PRIMARY KEY AUTOINCREMENT,
    Movimiento_Id INTEGER,
    Producto_Id INTEGER,
    Cantidad INTEGER,
    Precio_Unitario DECIMAL,
    Precio_Total DECIMAL,
    CONSTRAINT FK_Detalle_Movimiento FOREIGN KEY (Movimiento_Id)
        REFERENCES MOVIMIENTOS(Movimiento_Id)
    -- NOTA: Producto_Id referencia a `productos(id)` de tu BD existente.
    -- Descomenta la siguiente línea si quieres integridad referencial:
    -- , CONSTRAINT FK_Detalle_Producto FOREIGN KEY (Producto_Id)
    --     REFERENCES productos(id)
);