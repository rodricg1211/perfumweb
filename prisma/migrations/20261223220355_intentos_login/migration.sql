-- CreateTable
CREATE TABLE `intentos_login` (
    `id` INTEGER NOT NULL AUTO_INCREMENT,
    `clave` VARCHAR(64) NOT NULL,
    `creadoEn` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),

    INDEX `intentos_login_clave_creadoEn_idx`(`clave`, `creadoEn`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
