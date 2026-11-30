-- Tipos de cliente
INSERT IGNORE INTO tipo_cliente (id, nombre) VALUES (1, 'Regular');
INSERT IGNORE INTO tipo_cliente (id, nombre) VALUES (2, 'VIP');
INSERT IGNORE INTO tipo_cliente (id, nombre) VALUES (3, 'Premium');

-- Clientes de demo
-- password para 'admin123' con BCrypt: $2a$10$...
-- Se usa BCrypt generado previamente para facilitar la demo
-- admin@barberia.cl  / admin123   → rol ADMIN
-- cliente@barberia.cl / cliente123 → rol CLIENTE
INSERT IGNORE INTO cliente (id, run, nombres, apellidos, correo, telefono, password, rol, tipo_cliente_id)
VALUES
(1, '12345678-9', 'Admin', 'Sistema',  'admin@barberia.cl',   '+56912345678',
 '$2a$10$8K1p/a0dclxYKFPpTd5T2OC8h4c4qGBT0a7Q9Lk5PtZNm6oNqHbBy', 'ADMIN',   1),
(2, '98765432-1', 'Ana',   'Garcia',   'cliente@barberia.cl', '+56987654321',
 '$2a$10$rlefJNytKxPXHinLYbIpueBblpM3B1XmHDLYlIAsFpVPPqhUUEMne', 'CLIENTE', 1);
