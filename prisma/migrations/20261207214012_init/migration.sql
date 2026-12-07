-- CreateTable
CREATE TABLE `usuarios` (
    `id` INTEGER NOT NULL AUTO_INCREMENT,
    `nombre` VARCHAR(120) NOT NULL,
    `email` VARCHAR(160) NOT NULL,
    `passwordHash` VARCHAR(255) NOT NULL,
    `rol` ENUM('ADMIN', 'VENDEDOR') NOT NULL DEFAULT 'VENDEDOR',
    `activo` BOOLEAN NOT NULL DEFAULT true,
    `ultimoLogin` DATETIME(3) NULL,
    `creadoEn` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `actualizadoEn` DATETIME(3) NOT NULL,

    UNIQUE INDEX `usuarios_email_key`(`email`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `marcas` (
    `id` INTEGER NOT NULL AUTO_INCREMENT,
    `nombre` VARCHAR(120) NOT NULL,
    `slug` VARCHAR(140) NOT NULL,

    UNIQUE INDEX `marcas_nombre_key`(`nombre`),
    UNIQUE INDEX `marcas_slug_key`(`slug`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `familias_olfativas` (
    `id` INTEGER NOT NULL AUTO_INCREMENT,
    `nombre` VARCHAR(80) NOT NULL,
    `slug` VARCHAR(100) NOT NULL,

    UNIQUE INDEX `familias_olfativas_nombre_key`(`nombre`),
    UNIQUE INDEX `familias_olfativas_slug_key`(`slug`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `productos` (
    `id` INTEGER NOT NULL AUTO_INCREMENT,
    `slug` VARCHAR(160) NOT NULL,
    `nombre` VARCHAR(160) NOT NULL,
    `marcaId` INTEGER NOT NULL,
    `familiaId` INTEGER NOT NULL,
    `genero` ENUM('HOMBRE', 'MUJER', 'UNISEX') NOT NULL,
    `categoria` ENUM('NICHO', 'DISENADOR', 'ARABE') NOT NULL,
    `descripcion` TEXT NULL,
    `etiqueta` VARCHAR(40) NULL,
    `acordes` VARCHAR(200) NULL,
    `proyeccion` TINYINT NULL,
    `duracionMinHoras` TINYINT NULL,
    `duracionMaxHoras` TINYINT NULL,
    `temporada` VARCHAR(120) NULL,
    `destacado` BOOLEAN NOT NULL DEFAULT false,
    `rankingVentas` INTEGER NULL,
    `activo` BOOLEAN NOT NULL DEFAULT true,
    `creadoEn` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `actualizadoEn` DATETIME(3) NOT NULL,

    UNIQUE INDEX `productos_slug_key`(`slug`),
    INDEX `productos_marcaId_idx`(`marcaId`),
    INDEX `productos_familiaId_idx`(`familiaId`),
    INDEX `productos_genero_idx`(`genero`),
    INDEX `productos_categoria_idx`(`categoria`),
    INDEX `productos_activo_destacado_idx`(`activo`, `destacado`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `producto_momentos` (
    `productoId` INTEGER NOT NULL,
    `momento` ENUM('DIA', 'NOCHE', 'EVENTOS') NOT NULL,

    PRIMARY KEY (`productoId`, `momento`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `producto_notas` (
    `id` INTEGER NOT NULL AUTO_INCREMENT,
    `productoId` INTEGER NOT NULL,
    `tipo` ENUM('SALIDA', 'CORAZON', 'FONDO') NOT NULL,
    `nombre` VARCHAR(120) NOT NULL,
    `descripcion` VARCHAR(300) NULL,
    `orden` SMALLINT NOT NULL DEFAULT 0,

    INDEX `producto_notas_productoId_tipo_idx`(`productoId`, `tipo`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `producto_imagenes` (
    `id` INTEGER NOT NULL AUTO_INCREMENT,
    `productoId` INTEGER NOT NULL,
    `url` VARCHAR(500) NOT NULL,
    `alt` VARCHAR(200) NOT NULL,
    `orden` SMALLINT NOT NULL DEFAULT 0,
    `principal` BOOLEAN NOT NULL DEFAULT false,

    INDEX `producto_imagenes_productoId_orden_idx`(`productoId`, `orden`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `presentaciones` (
    `id` INTEGER NOT NULL AUTO_INCREMENT,
    `productoId` INTEGER NOT NULL,
    `tipo` ENUM('FRASCO', 'DECANT') NOT NULL,
    `ml` SMALLINT NOT NULL,
    `nombre` VARCHAR(40) NOT NULL,
    `sku` VARCHAR(40) NOT NULL,
    `precio` DECIMAL(10, 2) NOT NULL,
    `activa` BOOLEAN NOT NULL DEFAULT true,

    UNIQUE INDEX `presentaciones_sku_key`(`sku`),
    INDEX `presentaciones_productoId_activa_idx`(`productoId`, `activa`),
    UNIQUE INDEX `presentaciones_productoId_tipo_ml_key`(`productoId`, `tipo`, `ml`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `lotes` (
    `id` INTEGER NOT NULL AUTO_INCREMENT,
    `productoId` INTEGER NOT NULL,
    `codigo` VARCHAR(40) NOT NULL,
    `mlPorFrasco` SMALLINT NOT NULL,
    `unidadesSelladas` INTEGER NOT NULL DEFAULT 0,
    `unidadesReservadas` INTEGER NOT NULL DEFAULT 0,
    `mlAbierto` INTEGER NOT NULL DEFAULT 0,
    `mlReservado` INTEGER NOT NULL DEFAULT 0,
    `costoPorFrasco` DECIMAL(10, 2) NULL,
    `fechaIngreso` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `activo` BOOLEAN NOT NULL DEFAULT true,

    UNIQUE INDEX `lotes_codigo_key`(`codigo`),
    INDEX `lotes_productoId_activo_idx`(`productoId`, `activo`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `movimientos_inventario` (
    `id` INTEGER NOT NULL AUTO_INCREMENT,
    `loteId` INTEGER NOT NULL,
    `tipo` ENUM('INGRESO', 'RESERVA', 'LIBERACION', 'VENTA', 'APERTURA_FRASCO', 'AJUSTE', 'MERMA') NOT NULL,
    `unidades` INTEGER NOT NULL DEFAULT 0,
    `ml` INTEGER NOT NULL DEFAULT 0,
    `motivo` VARCHAR(255) NULL,
    `pedidoId` INTEGER NULL,
    `usuarioId` INTEGER NULL,
    `creadoEn` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),

    INDEX `movimientos_inventario_loteId_creadoEn_idx`(`loteId`, `creadoEn`),
    INDEX `movimientos_inventario_pedidoId_idx`(`pedidoId`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `clientes` (
    `id` INTEGER NOT NULL AUTO_INCREMENT,
    `nombre` VARCHAR(160) NOT NULL,
    `telefono` VARCHAR(20) NOT NULL,
    `email` VARCHAR(160) NULL,
    `creadoEn` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),

    INDEX `clientes_telefono_idx`(`telefono`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `pedidos` (
    `id` INTEGER NOT NULL AUTO_INCREMENT,
    `codigo` VARCHAR(24) NOT NULL,
    `clienteId` INTEGER NOT NULL,
    `estado` ENUM('PENDIENTE', 'PAGO_ENVIADO', 'CONFIRMADO', 'PREPARANDO', 'ENTREGADO', 'EXPIRADO', 'CANCELADO') NOT NULL DEFAULT 'PENDIENTE',
    `clienteNombre` VARCHAR(160) NOT NULL,
    `clienteTelefono` VARCHAR(20) NOT NULL,
    `tipoEntrega` ENUM('RECOJO_CAJAMARCA', 'ENTREGA_LOCAL_CAJAMARCA', 'ENVIO_NACIONAL') NOT NULL,
    `direccion` VARCHAR(255) NULL,
    `referencia` VARCHAR(255) NULL,
    `ciudad` VARCHAR(100) NULL,
    `departamento` VARCHAR(100) NULL,
    `notaCliente` VARCHAR(500) NULL,
    `subtotal` DECIMAL(10, 2) NOT NULL,
    `costoEnvio` DECIMAL(10, 2) NOT NULL DEFAULT 0,
    `total` DECIMAL(10, 2) NOT NULL,
    `expiraEn` DATETIME(3) NOT NULL,
    `confirmadoEn` DATETIME(3) NULL,
    `confirmadoPorId` INTEGER NULL,
    `entregadoEn` DATETIME(3) NULL,
    `motivoCancelacion` VARCHAR(255) NULL,
    `creadoEn` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `actualizadoEn` DATETIME(3) NOT NULL,

    UNIQUE INDEX `pedidos_codigo_key`(`codigo`),
    INDEX `pedidos_estado_creadoEn_idx`(`estado`, `creadoEn`),
    INDEX `pedidos_estado_expiraEn_idx`(`estado`, `expiraEn`),
    INDEX `pedidos_clienteId_idx`(`clienteId`),
    INDEX `pedidos_clienteTelefono_idx`(`clienteTelefono`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `pedido_items` (
    `id` INTEGER NOT NULL AUTO_INCREMENT,
    `pedidoId` INTEGER NOT NULL,
    `presentacionId` INTEGER NOT NULL,
    `loteId` INTEGER NULL,
    `nombreProducto` VARCHAR(160) NOT NULL,
    `nombrePresentacion` VARCHAR(40) NOT NULL,
    `sku` VARCHAR(40) NOT NULL,
    `precioUnitario` DECIMAL(10, 2) NOT NULL,
    `cantidad` SMALLINT NOT NULL,
    `subtotal` DECIMAL(10, 2) NOT NULL,

    INDEX `pedido_items_pedidoId_idx`(`pedidoId`),
    INDEX `pedido_items_presentacionId_idx`(`presentacionId`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `pagos` (
    `id` INTEGER NOT NULL AUTO_INCREMENT,
    `pedidoId` INTEGER NOT NULL,
    `metodo` ENUM('YAPE', 'PLIN', 'TRANSFERENCIA', 'PASARELA') NOT NULL DEFAULT 'YAPE',
    `estado` ENUM('PENDIENTE', 'VERIFICADO', 'RECHAZADO') NOT NULL DEFAULT 'PENDIENTE',
    `monto` DECIMAL(10, 2) NOT NULL,
    `numeroOperacion` VARCHAR(40) NULL,
    `capturaUrl` VARCHAR(500) NULL,
    `referenciaExterna` VARCHAR(120) NULL,
    `notas` VARCHAR(255) NULL,
    `verificadoPorId` INTEGER NULL,
    `verificadoEn` DATETIME(3) NULL,
    `creadoEn` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),

    INDEX `pagos_pedidoId_idx`(`pedidoId`),
    INDEX `pagos_estado_idx`(`estado`),
    UNIQUE INDEX `pagos_metodo_numeroOperacion_key`(`metodo`, `numeroOperacion`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `pedido_eventos` (
    `id` INTEGER NOT NULL AUTO_INCREMENT,
    `pedidoId` INTEGER NOT NULL,
    `estadoAnterior` ENUM('PENDIENTE', 'PAGO_ENVIADO', 'CONFIRMADO', 'PREPARANDO', 'ENTREGADO', 'EXPIRADO', 'CANCELADO') NULL,
    `estadoNuevo` ENUM('PENDIENTE', 'PAGO_ENVIADO', 'CONFIRMADO', 'PREPARANDO', 'ENTREGADO', 'EXPIRADO', 'CANCELADO') NOT NULL,
    `usuarioId` INTEGER NULL,
    `nota` VARCHAR(255) NULL,
    `creadoEn` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),

    INDEX `pedido_eventos_pedidoId_creadoEn_idx`(`pedidoId`, `creadoEn`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `configuracion` (
    `clave` VARCHAR(80) NOT NULL,
    `valor` VARCHAR(500) NOT NULL,
    `actualizadoEn` DATETIME(3) NOT NULL,

    PRIMARY KEY (`clave`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `auditoria` (
    `id` INTEGER NOT NULL AUTO_INCREMENT,
    `usuarioId` INTEGER NULL,
    `accion` VARCHAR(80) NOT NULL,
    `entidad` VARCHAR(60) NOT NULL,
    `entidadId` VARCHAR(40) NULL,
    `detalle` JSON NULL,
    `ip` VARCHAR(45) NULL,
    `creadoEn` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),

    INDEX `auditoria_entidad_entidadId_idx`(`entidad`, `entidadId`),
    INDEX `auditoria_usuarioId_creadoEn_idx`(`usuarioId`, `creadoEn`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- AddForeignKey
ALTER TABLE `productos` ADD CONSTRAINT `productos_marcaId_fkey` FOREIGN KEY (`marcaId`) REFERENCES `marcas`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `productos` ADD CONSTRAINT `productos_familiaId_fkey` FOREIGN KEY (`familiaId`) REFERENCES `familias_olfativas`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `producto_momentos` ADD CONSTRAINT `producto_momentos_productoId_fkey` FOREIGN KEY (`productoId`) REFERENCES `productos`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `producto_notas` ADD CONSTRAINT `producto_notas_productoId_fkey` FOREIGN KEY (`productoId`) REFERENCES `productos`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `producto_imagenes` ADD CONSTRAINT `producto_imagenes_productoId_fkey` FOREIGN KEY (`productoId`) REFERENCES `productos`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `presentaciones` ADD CONSTRAINT `presentaciones_productoId_fkey` FOREIGN KEY (`productoId`) REFERENCES `productos`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `lotes` ADD CONSTRAINT `lotes_productoId_fkey` FOREIGN KEY (`productoId`) REFERENCES `productos`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `movimientos_inventario` ADD CONSTRAINT `movimientos_inventario_loteId_fkey` FOREIGN KEY (`loteId`) REFERENCES `lotes`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `movimientos_inventario` ADD CONSTRAINT `movimientos_inventario_pedidoId_fkey` FOREIGN KEY (`pedidoId`) REFERENCES `pedidos`(`id`) ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `movimientos_inventario` ADD CONSTRAINT `movimientos_inventario_usuarioId_fkey` FOREIGN KEY (`usuarioId`) REFERENCES `usuarios`(`id`) ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `pedidos` ADD CONSTRAINT `pedidos_clienteId_fkey` FOREIGN KEY (`clienteId`) REFERENCES `clientes`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `pedidos` ADD CONSTRAINT `pedidos_confirmadoPorId_fkey` FOREIGN KEY (`confirmadoPorId`) REFERENCES `usuarios`(`id`) ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `pedido_items` ADD CONSTRAINT `pedido_items_pedidoId_fkey` FOREIGN KEY (`pedidoId`) REFERENCES `pedidos`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `pedido_items` ADD CONSTRAINT `pedido_items_presentacionId_fkey` FOREIGN KEY (`presentacionId`) REFERENCES `presentaciones`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `pedido_items` ADD CONSTRAINT `pedido_items_loteId_fkey` FOREIGN KEY (`loteId`) REFERENCES `lotes`(`id`) ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `pagos` ADD CONSTRAINT `pagos_pedidoId_fkey` FOREIGN KEY (`pedidoId`) REFERENCES `pedidos`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `pagos` ADD CONSTRAINT `pagos_verificadoPorId_fkey` FOREIGN KEY (`verificadoPorId`) REFERENCES `usuarios`(`id`) ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `pedido_eventos` ADD CONSTRAINT `pedido_eventos_pedidoId_fkey` FOREIGN KEY (`pedidoId`) REFERENCES `pedidos`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `pedido_eventos` ADD CONSTRAINT `pedido_eventos_usuarioId_fkey` FOREIGN KEY (`usuarioId`) REFERENCES `usuarios`(`id`) ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `auditoria` ADD CONSTRAINT `auditoria_usuarioId_fkey` FOREIGN KEY (`usuarioId`) REFERENCES `usuarios`(`id`) ON DELETE SET NULL ON UPDATE CASCADE;
