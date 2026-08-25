-- ============================================================
-- seed.sql  -  Datos FIFA World Cup 2026
-- Inserts ordenados por dependencias de FK:
--   catalogos -> equipos -> estadios -> sectores -> partidos ->
--   habilitados -> usuarios -> subtipos -> compras -> entradas ->
--   transferencias -> validaciones.
-- ============================================================

USE obligatorio;

-- FK checks off solo para poder truncar tablas con dependencias circulares.
SET FOREIGN_KEY_CHECKS = 0;
TRUNCATE TABLE Funcionario_Valida_Entrada;
TRUNCATE TABLE Transferencia;
TRUNCATE TABLE Entrada;
TRUNCATE TABLE Compra;
TRUNCATE TABLE Cliente;
TRUNCATE TABLE Funcionario;
TRUNCATE TABLE Adm_Administra_Estadio;
TRUNCATE TABLE Administrador;
TRUNCATE TABLE Partido_Habilitado_Sector;
TRUNCATE TABLE Partido;
TRUNCATE TABLE Sector;
TRUNCATE TABLE TelefonosUsuario;
TRUNCATE TABLE Usuario;
TRUNCATE TABLE Estadio;
TRUNCATE TABLE Equipo;
TRUNCATE TABLE Estado_Transferencia;
TRUNCATE TABLE Estado_Identidad;
TRUNCATE TABLE Estado_Compra;
TRUNCATE TABLE TipoDocumento;

-- ponytail: la columna se crea desde el seed por pedido (no tocar schema/docker).
ALTER TABLE Usuario ADD COLUMN codigoPostal VARCHAR(10) NULL AFTER numeroDireccion;

-- ------------------------------------------------------------
-- 1. Catalogos
-- ------------------------------------------------------------

INSERT INTO TipoDocumento (tipo) VALUES
    ('Cedula de Identidad'),   -- id=1
    ('Pasaporte'),             -- id=2
    ('DNI');                   -- id=3

INSERT INTO Estado_Compra (estado) VALUES
    ('Pendiente'),  -- id=1
    ('Confirmada'),   -- id=2
    ('Cancelada');  -- id=3

INSERT INTO Estado_Identidad (estado) VALUES
    ('Pendiente'),   -- id=1
    ('Verificada'),  -- id=2
    ('Rechazada');   -- id=3

INSERT INTO Estado_Transferencia (estado) VALUES
    ('Pendiente'),   -- id=1
    ('Aceptada'),    -- id=2
    ('Rechazada'),   -- id=3
    ('Cancelada');   -- id=4 (la cancela el emisor, distinta de Rechazada que la hace el receptor)

-- ------------------------------------------------------------
-- 2. Equipos (selecciones clasificadas al Mundial 2026)
-- ------------------------------------------------------------

INSERT INTO Equipo (nombre) VALUES
    ('Argentina'),       -- idEquipo=1
    ('Brasil'),          -- idEquipo=2
    ('Uruguay'),         -- idEquipo=3
    ('Francia'),         -- idEquipo=4
    ('Espania'),         -- idEquipo=5
    ('Alemania'),        -- idEquipo=6
    ('Inglaterra'),      -- idEquipo=7
    ('Portugal'),        -- idEquipo=8
    ('Marruecos'),       -- idEquipo=9
    ('Japon'),           -- idEquipo=10
    ('Estados Unidos'),  -- idEquipo=11
    ('Mexico'),          -- idEquipo=12
    ('Canada'),
    ('Colombia'),
    ('Ecuador'),
    ('Paraguay'),
    ('Paises Bajos'),
    ('Belgica'),
    ('Croacia'),
    ('Italia'),
    ('Suiza'),
    ('Dinamarca'),
    ('Austria'),
    ('Polonia'),
    ('Serbia'),
    ('Escocia'),
    ('Noruega'),
    ('Turquia'),
    ('Senegal'),
    ('Nigeria'),
    ('Egipto'),
    ('Argelia'),
    ('Tunez'),
    ('Costa de Marfil'),
    ('Camerun'),
    ('Ghana'),
    ('Sudafrica'),
    ('Corea del Sur'),
    ('Iran'),
    ('Arabia Saudita'),
    ('Australia'),
    ('Qatar'),
    ('Uzbekistan'),
    ('Costa Rica'),
    ('Panama'),
    ('Jamaica'),
    ('Nueva Zelanda'),
    ('Gales');  -- idEquipo 13..48

-- ------------------------------------------------------------
-- 3. Estadios sede del Mundial 2026 (idEstadio 1..16)
-- ------------------------------------------------------------

INSERT INTO Estadio (nombre, pais, ciudad) VALUES
    ('MetLife Stadium',         'Estados Unidos', 'East Rutherford'),  -- idEstadio=1  (Final)
    ('SoFi Stadium',            'Estados Unidos', 'Los Angeles'),      -- idEstadio=2
    ('AT&T Stadium',            'Estados Unidos', 'Arlington'),        -- idEstadio=3
    ('Hard Rock Stadium',       'Estados Unidos', 'Miami'),            -- idEstadio=4
    ('Estadio Azteca',          'Mexico',         'Ciudad de Mexico'), -- idEstadio=5
    ('Estadio Akron',           'Mexico',         'Guadalajara'),      -- idEstadio=6
    ('BC Place',                'Canada',         'Vancouver'),        -- idEstadio=7
    ('Mercedes-Benz Stadium',   'Estados Unidos', 'Atlanta'),         -- idEstadio=8
    ('NRG Stadium',             'Estados Unidos', 'Houston'),         -- idEstadio=9
    ('Arrowhead Stadium',       'Estados Unidos', 'Kansas City'),     -- idEstadio=10
    ('Lincoln Financial Field', 'Estados Unidos', 'Philadelphia'),    -- idEstadio=11
    ('Levi''s Stadium',         'Estados Unidos', 'Santa Clara'),     -- idEstadio=12
    ('Lumen Field',             'Estados Unidos', 'Seattle'),         -- idEstadio=13
    ('Gillette Stadium',        'Estados Unidos', 'Foxborough'),      -- idEstadio=14
    ('Estadio BBVA',            'Mexico',         'Monterrey'),       -- idEstadio=15
    ('BMO Field',               'Canada',         'Toronto');         -- idEstadio=16

-- ------------------------------------------------------------
-- 4. Sectores por estadio
-- ------------------------------------------------------------

INSERT INTO Sector (idSector, idEstadio, nombre, capacidadMaxima) VALUES
    -- MetLife Stadium
    (1, 1, 'Sideline',    30000),
    (2, 1, 'End Zone',    22000),
    (3, 1, 'Club Level',   8000),
    -- SoFi Stadium
    (1, 2, 'Premium Club', 12000),
    (2, 2, 'Field Level',  28000),
    (3, 2, 'Upper Deck',   30000),
    -- AT&T Stadium
    (1, 3, 'Club',         10000),
    (2, 3, 'Field',        32000),
    (3, 3, 'Upper Bowl',   28000),
    -- Hard Rock Stadium
    (1, 4, 'Club Level',   10000),
    (2, 4, 'Field Level',  28000),
    (3, 4, 'Upper Deck',   26000),
    -- Estadio Azteca
    (1, 5, 'Preferente',   20000),
    (2, 5, 'General',      60000),
    (3, 5, 'VIP',           7000),
    -- Estadio Akron
    (1, 6, 'Preferente',   15000),
    (2, 6, 'General',      33000),
    -- BC Place
    (1, 7, 'Club',          8000),
    (2, 7, 'General',      46000),
    -- Estadios 8..16 (tres sectores estandar)
    (1, 8, 'Tribuna', 25000),
    (2, 8, 'General', 40000),
    (3, 8, 'VIP', 9000),
    (1, 9, 'Tribuna', 25000),
    (2, 9, 'General', 40000),
    (3, 9, 'VIP', 9000),
    (1, 10, 'Tribuna', 25000),
    (2, 10, 'General', 40000),
    (3, 10, 'VIP', 9000),
    (1, 11, 'Tribuna', 25000),
    (2, 11, 'General', 40000),
    (3, 11, 'VIP', 9000),
    (1, 12, 'Tribuna', 25000),
    (2, 12, 'General', 40000),
    (3, 12, 'VIP', 9000),
    (1, 13, 'Tribuna', 25000),
    (2, 13, 'General', 40000),
    (3, 13, 'VIP', 9000),
    (1, 14, 'Tribuna', 25000),
    (2, 14, 'General', 40000),
    (3, 14, 'VIP', 9000),
    (1, 15, 'Tribuna', 25000),
    (2, 15, 'General', 40000),
    (3, 15, 'VIP', 9000),
    (1, 16, 'Tribuna', 25000),
    (2, 16, 'General', 40000),
    (3, 16, 'VIP', 9000);

-- ------------------------------------------------------------
-- 5. Partidos fase de grupos (idPartido 9..80)
-- ------------------------------------------------------------

INSERT INTO Partido (idPartido, fecha_hora, idEquipoLocal, idEquipoVisitante) VALUES
    (9, '2026-06-11 13:00:00', 12, 19),  -- Grupo A: Mexico vs Croacia @ est1
    (10, '2026-06-11 16:00:00', 35, 43),  -- Grupo A: Camerun vs Uzbekistan @ est2
    (11, '2026-06-11 19:00:00', 12, 35),  -- Grupo A: Mexico vs Camerun @ est3
    (12, '2026-06-11 22:00:00', 19, 43),  -- Grupo A: Croacia vs Uzbekistan @ est4
    (13, '2026-06-12 13:00:00', 12, 43),  -- Grupo A: Mexico vs Uzbekistan @ est5
    (14, '2026-06-12 16:00:00', 19, 35),  -- Grupo A: Croacia vs Camerun @ est6
    (15, '2026-06-12 19:00:00', 13, 18),  -- Grupo B: Canada vs Belgica @ est7
    (16, '2026-06-12 22:00:00', 31, 42),  -- Grupo B: Egipto vs Qatar @ est8
    (17, '2026-06-13 13:00:00', 13, 31),  -- Grupo B: Canada vs Egipto @ est9
    (18, '2026-06-13 16:00:00', 18, 42),  -- Grupo B: Belgica vs Qatar @ est10
    (19, '2026-06-13 19:00:00', 13, 42),  -- Grupo B: Canada vs Qatar @ est11
    (20, '2026-06-13 22:00:00', 18, 31),  -- Grupo B: Belgica vs Egipto @ est12
    (21, '2026-06-14 13:00:00', 11, 21),  -- Grupo C: Estados Unidos vs Suiza @ est13
    (22, '2026-06-14 16:00:00', 30, 47),  -- Grupo C: Nigeria vs Nueva Zelanda @ est14
    (23, '2026-06-14 19:00:00', 11, 30),  -- Grupo C: Estados Unidos vs Nigeria @ est15
    (24, '2026-06-14 22:00:00', 21, 47),  -- Grupo C: Suiza vs Nueva Zelanda @ est16
    (25, '2026-06-15 13:00:00', 11, 47),  -- Grupo C: Estados Unidos vs Nueva Zelanda @ est1
    (26, '2026-06-15 16:00:00', 21, 30),  -- Grupo C: Suiza vs Nigeria @ est2
    (27, '2026-06-15 19:00:00', 1, 24),  -- Grupo D: Argentina vs Polonia @ est3
    (28, '2026-06-15 22:00:00', 32, 45),  -- Grupo D: Argelia vs Panama @ est4
    (29, '2026-06-16 13:00:00', 1, 32),  -- Grupo D: Argentina vs Argelia @ est5
    (30, '2026-06-16 16:00:00', 24, 45),  -- Grupo D: Polonia vs Panama @ est6
    (31, '2026-06-16 19:00:00', 1, 45),  -- Grupo D: Argentina vs Panama @ est7
    (32, '2026-06-16 22:00:00', 24, 32),  -- Grupo D: Polonia vs Argelia @ est8
    (33, '2026-06-17 13:00:00', 4, 22),  -- Grupo E: Francia vs Dinamarca @ est9
    (34, '2026-06-17 16:00:00', 29, 44),  -- Grupo E: Senegal vs Costa Rica @ est10
    (35, '2026-06-17 19:00:00', 4, 29),  -- Grupo E: Francia vs Senegal @ est11
    (36, '2026-06-17 22:00:00', 22, 44),  -- Grupo E: Dinamarca vs Costa Rica @ est12
    (37, '2026-06-18 13:00:00', 4, 44),  -- Grupo E: Francia vs Costa Rica @ est13
    (38, '2026-06-18 16:00:00', 22, 29),  -- Grupo E: Dinamarca vs Senegal @ est14
    (39, '2026-06-18 19:00:00', 2, 25),  -- Grupo F: Brasil vs Serbia @ est15
    (40, '2026-06-18 22:00:00', 33, 41),  -- Grupo F: Tunez vs Australia @ est16
    (41, '2026-06-19 13:00:00', 2, 33),  -- Grupo F: Brasil vs Tunez @ est1
    (42, '2026-06-19 16:00:00', 25, 41),  -- Grupo F: Serbia vs Australia @ est2
    (43, '2026-06-19 19:00:00', 2, 41),  -- Grupo F: Brasil vs Australia @ est3
    (44, '2026-06-19 22:00:00', 25, 33),  -- Grupo F: Serbia vs Tunez @ est4
    (45, '2026-06-20 13:00:00', 5, 26),  -- Grupo G: Espania vs Escocia @ est5
    (46, '2026-06-20 16:00:00', 34, 38),  -- Grupo G: Costa de Marfil vs Corea del Sur @ est6
    (47, '2026-06-20 19:00:00', 5, 34),  -- Grupo G: Espania vs Costa de Marfil @ est7
    (48, '2026-06-20 22:00:00', 26, 38),  -- Grupo G: Escocia vs Corea del Sur @ est8
    (49, '2026-06-21 13:00:00', 5, 38),  -- Grupo G: Espania vs Corea del Sur @ est9
    (50, '2026-06-21 16:00:00', 26, 34),  -- Grupo G: Escocia vs Costa de Marfil @ est10
    (51, '2026-06-21 19:00:00', 8, 23),  -- Grupo H: Portugal vs Austria @ est11
    (52, '2026-06-21 22:00:00', 36, 39),  -- Grupo H: Ghana vs Iran @ est12
    (53, '2026-06-22 13:00:00', 8, 36),  -- Grupo H: Portugal vs Ghana @ est13
    (54, '2026-06-22 16:00:00', 23, 39),  -- Grupo H: Austria vs Iran @ est14
    (55, '2026-06-22 19:00:00', 8, 39),  -- Grupo H: Portugal vs Iran @ est15
    (56, '2026-06-22 22:00:00', 23, 36),  -- Grupo H: Austria vs Ghana @ est16
    (57, '2026-06-23 13:00:00', 7, 17),  -- Grupo I: Inglaterra vs Paises Bajos @ est1
    (58, '2026-06-23 16:00:00', 37, 46),  -- Grupo I: Sudafrica vs Jamaica @ est2
    (59, '2026-06-23 19:00:00', 7, 37),  -- Grupo I: Inglaterra vs Sudafrica @ est3
    (60, '2026-06-23 22:00:00', 17, 46),  -- Grupo I: Paises Bajos vs Jamaica @ est4
    (61, '2026-06-24 13:00:00', 7, 46),  -- Grupo I: Inglaterra vs Jamaica @ est5
    (62, '2026-06-24 16:00:00', 17, 37),  -- Grupo I: Paises Bajos vs Sudafrica @ est6
    (63, '2026-06-24 19:00:00', 6, 27),  -- Grupo J: Alemania vs Noruega @ est7
    (64, '2026-06-24 22:00:00', 9, 40),  -- Grupo J: Marruecos vs Arabia Saudita @ est8
    (65, '2026-06-25 13:00:00', 6, 9),  -- Grupo J: Alemania vs Marruecos @ est9
    (66, '2026-06-25 16:00:00', 27, 40),  -- Grupo J: Noruega vs Arabia Saudita @ est10
    (67, '2026-06-25 19:00:00', 6, 40),  -- Grupo J: Alemania vs Arabia Saudita @ est11
    (68, '2026-06-25 22:00:00', 27, 9),  -- Grupo J: Noruega vs Marruecos @ est12
    (69, '2026-06-26 13:00:00', 3, 20),  -- Grupo K: Uruguay vs Italia @ est13
    (70, '2026-06-26 16:00:00', 14, 48),  -- Grupo K: Colombia vs Gales @ est14
    (71, '2026-06-26 19:00:00', 3, 14),  -- Grupo K: Uruguay vs Colombia @ est15
    (72, '2026-06-26 22:00:00', 20, 48),  -- Grupo K: Italia vs Gales @ est16
    (73, '2026-06-27 13:00:00', 3, 48),  -- Grupo K: Uruguay vs Gales @ est1
    (74, '2026-06-27 16:00:00', 20, 14),  -- Grupo K: Italia vs Colombia @ est2
    (75, '2026-06-27 19:00:00', 10, 28),  -- Grupo L: Japon vs Turquia @ est3
    (76, '2026-06-27 22:00:00', 15, 16),  -- Grupo L: Ecuador vs Paraguay @ est4
    (77, '2026-06-28 13:00:00', 10, 15),  -- Grupo L: Japon vs Ecuador @ est5
    (78, '2026-06-28 16:00:00', 28, 16),  -- Grupo L: Turquia vs Paraguay @ est6
    (79, '2026-06-28 19:00:00', 10, 16),  -- Grupo L: Japon vs Paraguay @ est7
    (80, '2026-06-28 22:00:00', 28, 15);  -- Grupo L: Turquia vs Ecuador @ est8

-- ------------------------------------------------------------
-- 6. Sectores habilitados (precio por sector) por partido
-- ------------------------------------------------------------

INSERT INTO Partido_Habilitado_Sector (idPartido, idSector, idEstadio, precio) VALUES
    (9, 1, 1, 200.00),
    (9, 2, 1, 130.00),
    (9, 3, 1, 450.00),
    (10, 1, 2, 200.00),
    (10, 2, 2, 130.00),
    (10, 3, 2, 450.00),
    (11, 1, 3, 200.00),
    (11, 2, 3, 130.00),
    (11, 3, 3, 450.00),
    (12, 1, 4, 200.00),
    (12, 2, 4, 130.00),
    (12, 3, 4, 450.00),
    (13, 1, 5, 200.00),
    (13, 2, 5, 130.00),
    (13, 3, 5, 450.00),
    (14, 1, 6, 200.00),
    (14, 2, 6, 130.00),
    (15, 1, 7, 200.00),
    (15, 2, 7, 130.00),
    (16, 1, 8, 200.00),
    (16, 2, 8, 130.00),
    (16, 3, 8, 450.00),
    (17, 1, 9, 200.00),
    (17, 2, 9, 130.00),
    (17, 3, 9, 450.00),
    (18, 1, 10, 200.00),
    (18, 2, 10, 130.00),
    (18, 3, 10, 450.00),
    (19, 1, 11, 200.00),
    (19, 2, 11, 130.00),
    (19, 3, 11, 450.00),
    (20, 1, 12, 200.00),
    (20, 2, 12, 130.00),
    (20, 3, 12, 450.00),
    (21, 1, 13, 200.00),
    (21, 2, 13, 130.00),
    (21, 3, 13, 450.00),
    (22, 1, 14, 200.00),
    (22, 2, 14, 130.00),
    (22, 3, 14, 450.00),
    (23, 1, 15, 200.00),
    (23, 2, 15, 130.00),
    (23, 3, 15, 450.00),
    (24, 1, 16, 200.00),
    (24, 2, 16, 130.00),
    (24, 3, 16, 450.00),
    (25, 1, 1, 200.00),
    (25, 2, 1, 130.00),
    (25, 3, 1, 450.00),
    (26, 1, 2, 200.00),
    (26, 2, 2, 130.00),
    (26, 3, 2, 450.00),
    (27, 1, 3, 200.00),
    (27, 2, 3, 130.00),
    (27, 3, 3, 450.00),
    (28, 1, 4, 200.00),
    (28, 2, 4, 130.00),
    (28, 3, 4, 450.00),
    (29, 1, 5, 200.00),
    (29, 2, 5, 130.00),
    (29, 3, 5, 450.00),
    (30, 1, 6, 200.00),
    (30, 2, 6, 130.00),
    (31, 1, 7, 200.00),
    (31, 2, 7, 130.00),
    (32, 1, 8, 200.00),
    (32, 2, 8, 130.00),
    (32, 3, 8, 450.00),
    (33, 1, 9, 200.00),
    (33, 2, 9, 130.00),
    (33, 3, 9, 450.00),
    (34, 1, 10, 200.00),
    (34, 2, 10, 130.00),
    (34, 3, 10, 450.00),
    (35, 1, 11, 200.00),
    (35, 2, 11, 130.00),
    (35, 3, 11, 450.00),
    (36, 1, 12, 200.00),
    (36, 2, 12, 130.00),
    (36, 3, 12, 450.00),
    (37, 1, 13, 200.00),
    (37, 2, 13, 130.00),
    (37, 3, 13, 450.00),
    (38, 1, 14, 200.00),
    (38, 2, 14, 130.00),
    (38, 3, 14, 450.00),
    (39, 1, 15, 200.00),
    (39, 2, 15, 130.00),
    (39, 3, 15, 450.00),
    (40, 1, 16, 200.00),
    (40, 2, 16, 130.00),
    (40, 3, 16, 450.00),
    (41, 1, 1, 200.00),
    (41, 2, 1, 130.00),
    (41, 3, 1, 450.00),
    (42, 1, 2, 200.00),
    (42, 2, 2, 130.00),
    (42, 3, 2, 450.00),
    (43, 1, 3, 200.00),
    (43, 2, 3, 130.00),
    (43, 3, 3, 450.00),
    (44, 1, 4, 200.00),
    (44, 2, 4, 130.00),
    (44, 3, 4, 450.00),
    (45, 1, 5, 200.00),
    (45, 2, 5, 130.00),
    (45, 3, 5, 450.00),
    (46, 1, 6, 200.00),
    (46, 2, 6, 130.00),
    (47, 1, 7, 200.00),
    (47, 2, 7, 130.00),
    (48, 1, 8, 200.00),
    (48, 2, 8, 130.00),
    (48, 3, 8, 450.00),
    (49, 1, 9, 200.00),
    (49, 2, 9, 130.00),
    (49, 3, 9, 450.00),
    (50, 1, 10, 200.00),
    (50, 2, 10, 130.00),
    (50, 3, 10, 450.00),
    (51, 1, 11, 200.00),
    (51, 2, 11, 130.00),
    (51, 3, 11, 450.00),
    (52, 1, 12, 200.00),
    (52, 2, 12, 130.00),
    (52, 3, 12, 450.00),
    (53, 1, 13, 200.00),
    (53, 2, 13, 130.00),
    (53, 3, 13, 450.00),
    (54, 1, 14, 200.00),
    (54, 2, 14, 130.00),
    (54, 3, 14, 450.00),
    (55, 1, 15, 200.00),
    (55, 2, 15, 130.00),
    (55, 3, 15, 450.00),
    (56, 1, 16, 200.00),
    (56, 2, 16, 130.00),
    (56, 3, 16, 450.00),
    (57, 1, 1, 200.00),
    (57, 2, 1, 130.00),
    (57, 3, 1, 450.00),
    (58, 1, 2, 200.00),
    (58, 2, 2, 130.00),
    (58, 3, 2, 450.00),
    (59, 1, 3, 200.00),
    (59, 2, 3, 130.00),
    (59, 3, 3, 450.00),
    (60, 1, 4, 200.00),
    (60, 2, 4, 130.00),
    (60, 3, 4, 450.00),
    (61, 1, 5, 200.00),
    (61, 2, 5, 130.00),
    (61, 3, 5, 450.00),
    (62, 1, 6, 200.00),
    (62, 2, 6, 130.00),
    (63, 1, 7, 200.00),
    (63, 2, 7, 130.00),
    (64, 1, 8, 200.00),
    (64, 2, 8, 130.00),
    (64, 3, 8, 450.00),
    (65, 1, 9, 200.00),
    (65, 2, 9, 130.00),
    (65, 3, 9, 450.00),
    (66, 1, 10, 200.00),
    (66, 2, 10, 130.00),
    (66, 3, 10, 450.00),
    (67, 1, 11, 200.00),
    (67, 2, 11, 130.00),
    (67, 3, 11, 450.00),
    (68, 1, 12, 200.00),
    (68, 2, 12, 130.00),
    (68, 3, 12, 450.00),
    (69, 1, 13, 200.00),
    (69, 2, 13, 130.00),
    (69, 3, 13, 450.00),
    (70, 1, 14, 200.00),
    (70, 2, 14, 130.00),
    (70, 3, 14, 450.00),
    (71, 1, 15, 200.00),
    (71, 2, 15, 130.00),
    (71, 3, 15, 450.00),
    (72, 1, 16, 200.00),
    (72, 2, 16, 130.00),
    (72, 3, 16, 450.00),
    (73, 1, 1, 200.00),
    (73, 2, 1, 130.00),
    (73, 3, 1, 450.00),
    (74, 1, 2, 200.00),
    (74, 2, 2, 130.00),
    (74, 3, 2, 450.00),
    (75, 1, 3, 200.00),
    (75, 2, 3, 130.00),
    (75, 3, 3, 450.00),
    (76, 1, 4, 200.00),
    (76, 2, 4, 130.00),
    (76, 3, 4, 450.00),
    (77, 1, 5, 200.00),
    (77, 2, 5, 130.00),
    (77, 3, 5, 450.00),
    (78, 1, 6, 200.00),
    (78, 2, 6, 130.00),
    (79, 1, 7, 200.00),
    (79, 2, 7, 130.00),
    (80, 1, 8, 200.00),
    (80, 2, 8, 130.00),
    (80, 3, 8, 450.00);

-- ------------------------------------------------------------
-- 7. Usuarios  (TODAS LAS PASSWORDS EN AUTH0 SON Testing.1--)
-- ------------------------------------------------------------

INSERT INTO Usuario (mail, nombre, apellido, tipoDocumento, numeroDocumento, pais, localidad, calle, numeroDireccion, codigoPostal, perfilCompleto) VALUES
    -- Funcionarios (validadores de entradas)
    ('func.metlife@fifa.com',     'Jordan',  'Smith',      2, 'US-F-001',   'Estados Unidos', 'East Rutherford', 'Stadium Plaza',         '1',    '07073',    TRUE),
    ('func.atandt@fifa.com',      'Maria',   'Garcia',     2, 'MX-F-002',   'Mexico',         'Arlington',       'AT&T Way',              '1',    '06000',    TRUE),
    ('func.azteca@fifa.com',      'Rafael',  'Moreno',     1, 'MX-F-003',   'Mexico',         'Ciudad de Mexico','Insurgentes',           '3425', '03100',    TRUE),
    -- Clientes / hinchas
    ('matias.garcia@gmail.com',   'Matias',  'Garcia',     1, '5.123.456-7','Uruguay',        'Montevideo',      'Dr. Prudencio de Pena', '123',  '11300',    TRUE),
    ('camila.rodriguez@gmail.com','Camila',  'Rodriguez',  1, '4.987.654-3','Argentina',      'Buenos Aires',    'Av. Corrientes',        '1500', '1425',     TRUE),
    ('joao.silva@gmail.com',      'Joao',    'Silva',      2, 'BRA-P-112',  'Brasil',         'Sao Paulo',       'Av. Paulista',          '900',  '01310',    TRUE),
    ('pierre.dupont@gmail.com',   'Pierre',  'Dupont',     2, 'FR-P-445',   'Francia',        'Paris',           'Rue de Rivoli',         '40',   '75001',    TRUE),
    ('liam.wilson@gmail.com',     'Liam',    'Wilson',     2, 'GB-P-882',   'Inglaterra',     'Londres',         'Baker Street',          '221',  '08001',    TRUE),
    ('yuki.tanaka@gmail.com',     'Yuki',    'Tanaka',     2, 'JPN-P-337',  'Japon',          'Tokyo',           'Shinjuku-dori',         '5',    '16002',    TRUE),
    -- Administradores: uno por pais anfitrion
    ('admin.usa@fifa.com',        'James',   'Miller',     2, 'US-ADM-100', 'Estados Unidos', 'New York',          'Park Avenue',         '1',    '10022',    TRUE),
    ('admin.mexico@fifa.com',     'Sofia',   'Hernandez',  1, 'MX-ADM-101', 'Mexico',         'Ciudad de Mexico',  'Reforma',             '1',    '06600',    TRUE),
    ('admin.canada@fifa.com',     'Olivia',  'Brown',      2, 'CA-ADM-102', 'Canada',         'Toronto',           'King Street',         '1',    '05408',    TRUE),
    -- 10 clientes nuevos
    ('lucas.fernandez@gmail.com', 'Lucas',   'Fernandez',  1, '5.222.333-1','Uruguay',        'Montevideo',       'Bvar. Artigas',        '1010', '11600',    TRUE),
    ('sophie.martin@gmail.com',   'Sophie',  'Martin',     2, 'FR-P-501',   'Francia',        'Lyon',             'Rue Garibaldi',        '12',   '69003',    TRUE),
    ('marco.rossi@gmail.com',     'Marco',   'Rossi',      2, 'IT-P-502',   'Italia',         'Roma',             'Via Veneto',           '7',    '00187',    TRUE),
    ('anna.schmidt@gmail.com',    'Anna',    'Schmidt',    2, 'DE-P-503',   'Alemania',       'Berlin',           'Unter den Linden',     '3',    '10117',    TRUE),
    ('david.jones@gmail.com',     'David',   'Jones',      2, 'GB-P-504',   'Inglaterra',     'Manchester',       'Oxford Road',          '88',   '13088',    TRUE),
    ('elena.popovic@gmail.com',   'Elena',   'Popovic',    2, 'RS-P-505',   'Serbia',         'Belgrado',         'Knez Mihailova',       '20',   '11000',    TRUE),
    ('carlos.mendoza@gmail.com',  'Carlos',  'Mendoza',    1, 'MX-P-506',   'Mexico',         'Monterrey',        'Av. Constitucion',     '450',  '64000',    TRUE),
    ('fatima.alvarez@gmail.com',  'Fatima',  'Alvarez',    2, 'ES-P-507',   'Espania',        'Sevilla',          'Calle Sierpes',        '15',   '41004',    TRUE),
    ('kenji.nakamura@gmail.com',  'Kenji',   'Nakamura',   2, 'JP-P-508',   'Japon',          'Osaka',            'Midosuji',             '9',    '54201',    TRUE),
    ('grace.okafor@gmail.com',    'Grace',   'Okafor',     2, 'NG-P-509',   'Nigeria',        'Lagos',            'Awolowo Road',         '33',   '10001',    TRUE),
    -- Usuarios de prueba
    ('admin@test.com',            'Admin',   'Test',       1, 'TEST-001',   'Uruguay',        'Montevideo',      'Test',                  '1',    '11000',    TRUE),
    ('funct@test.com',            'Funct',   'Test',       1, 'TEST-002',   'Uruguay',        'Montevideo',      'Test',                  '1',    '11000',    TRUE),
    ('client@test.com',           'Client',  'Test',       1, 'TEST-003',   'Uruguay',        'Montevideo',      'Test',                  '1',    '11000',    TRUE),
    ('emisor@test.com',           'Emisor',  'Test',       1, 'TEST-004',   'Uruguay',        'Montevideo',      'Test',                  '1',    '11000',    TRUE),
    ('receptor@test.com',         'Receptor','Test',       1, 'TEST-005',   'Uruguay',        'Montevideo',      'Test',                  '1',    '11000',    TRUE);

INSERT INTO TelefonosUsuario (mailUsuario, telefono) VALUES
    ('func.metlife@fifa.com',     '+1 201 555 0101'),
    ('func.atandt@fifa.com',      '+1 817 555 0202'),
    ('func.azteca@fifa.com',      '+52 55 5555 0303'),
    ('matias.garcia@gmail.com',   '+598 99 111 222'),
    ('camila.rodriguez@gmail.com','+54 11 4444 5555'),
    ('joao.silva@gmail.com',      '+55 11 9 8765 4321'),
    ('pierre.dupont@gmail.com',   '+33 6 12 34 56 78'),
    ('liam.wilson@gmail.com',     '+44 7700 900123'),
    ('yuki.tanaka@gmail.com',     '+81 90 1234 5678'),
    ('admin.usa@fifa.com',        '+1 212 000 1000'),
    ('admin.mexico@fifa.com',     '+52 55 5555 1010'),
    ('admin.canada@fifa.com',     '+1 416 000 1020'),
    ('lucas.fernandez@gmail.com', '+598 99 333 444'),
    ('sophie.martin@gmail.com',   '+33 6 98 76 54 32'),
    ('marco.rossi@gmail.com',     '+39 06 1234 5678'),
    ('anna.schmidt@gmail.com',    '+49 30 1234 567'),
    ('david.jones@gmail.com',     '+44 7700 900456'),
    ('carlos.mendoza@gmail.com',  '+52 81 1234 5678');

-- ------------------------------------------------------------
-- 8. Subtipos de usuario
-- ------------------------------------------------------------

INSERT INTO Administrador (mailUsuario, fechaAsignacion) VALUES
    ('admin@test.com',        '2025-08-01'),
    ('admin.usa@fifa.com',    '2025-12-06'),
    ('admin.mexico@fifa.com', '2025-12-06'),
    ('admin.canada@fifa.com', '2025-12-06');

INSERT INTO Adm_Administra_Estadio (mailAdministrador, idEstadio) VALUES
    ('admin@test.com',        1),  -- MetLife
    ('admin@test.com',        2),  -- SoFi
    ('admin@test.com',        3),  -- AT&T
    ('admin.usa@fifa.com',    1),
    ('admin.usa@fifa.com',    2),
    ('admin.usa@fifa.com',    3),
    ('admin.usa@fifa.com',    4),
    ('admin.usa@fifa.com',    8),
    ('admin.usa@fifa.com',    9),
    ('admin.usa@fifa.com',    10),
    ('admin.usa@fifa.com',    11),
    ('admin.usa@fifa.com',    12),
    ('admin.usa@fifa.com',    13),
    ('admin.usa@fifa.com',    14),
    ('admin.mexico@fifa.com', 5),
    ('admin.mexico@fifa.com', 6),
    ('admin.mexico@fifa.com', 15),
    ('admin.canada@fifa.com', 7),
    ('admin.canada@fifa.com', 16);

INSERT INTO Funcionario (mailUsuario, numLegajo) VALUES
    ('func.metlife@fifa.com', 'FIFA-W26-001'),
    ('func.atandt@fifa.com',  'FIFA-W26-002'),
    ('func.azteca@fifa.com',  'FIFA-W26-003'),
    ('funct@test.com',        'TEST-001');

INSERT INTO Cliente (mailUsuario, idEstadoIdentidad, fechaRegistro) VALUES
    ('matias.garcia@gmail.com',    2, '2025-10-01'),  -- Verificada
    ('camila.rodriguez@gmail.com', 2, '2025-10-03'),  -- Verificada
    ('joao.silva@gmail.com',       2, '2025-10-05'),  -- Verificada
    ('pierre.dupont@gmail.com',    2, '2025-10-08'),  -- Verificada
    ('liam.wilson@gmail.com',      1, '2025-11-12'),  -- Pendiente
    ('yuki.tanaka@gmail.com',      2, '2025-11-15'),  -- Verificada
    ('client@test.com',            2, '2025-11-15'),  -- Verificada
    ('emisor@test.com',            2, '2025-11-15'),  -- Verificada (test)
    ('receptor@test.com',          2, '2025-11-15'),  -- Verificada (test)
    ('lucas.fernandez@gmail.com',  2, '2026-01-10'),
    ('sophie.martin@gmail.com',    2, '2026-01-12'),
    ('marco.rossi@gmail.com',      2, '2026-01-15'),
    ('anna.schmidt@gmail.com',     2, '2026-01-18'),
    ('david.jones@gmail.com',      2, '2026-02-01'),
    ('elena.popovic@gmail.com',    1, '2026-02-05'),  -- Pendiente
    ('carlos.mendoza@gmail.com',   2, '2026-02-10'),
    ('fatima.alvarez@gmail.com',   2, '2026-02-12'),
    ('kenji.nakamura@gmail.com',   2, '2026-02-15'),
    ('grace.okafor@gmail.com',     2, '2026-02-20');

-- ------------------------------------------------------------
-- 9. Compras
-- montoTotal = subtotal * (1 + COMISION_RATE) (la tasa vive en el backend).
-- Estados: 1=Pendiente, 2=Confirmada, 3=Cancelada
-- ------------------------------------------------------------

INSERT INTO Compra (idCompra, idEstadoCompra, fecha, mailCliente, montoTotal) VALUES
    (1, 2, '2025-12-01', 'matias.garcia@gmail.com',    1050.00),  -- Confirmada (Uru-Fra y Uru-Esp QF)
    (2, 2, '2025-12-05', 'camila.rodriguez@gmail.com',  945.00),  -- Confirmada (Arg-Mex)
    (3, 2, '2025-12-10', 'joao.silva@gmail.com',        315.00),  -- Confirmada (Bra-Ale)
    (4, 2, '2025-12-12', 'pierre.dupont@gmail.com',     262.50),  -- Confirmada (Uru-Fra)
    (5, 2, '2026-01-15', 'liam.wilson@gmail.com',       210.00),  -- Confirmada (Ing-Jap, entrada transferida a yuki)
    (6, 2, '2026-01-20', 'camila.rodriguez@gmail.com',  630.00),  -- Confirmada (Arg-Bra QF)
    (7, 3, '2026-02-01', 'yuki.tanaka@gmail.com',         0.00),  -- Cancelada
    (8, 2, '2026-03-01', 'client@test.com',             262.50),  -- Confirmada
    (9, 2, '2026-03-05', 'client@test.com',             315.00),  -- Confirmada
    (10, 2, '2026-05-01', 'lucas.fernandez@gmail.com',  819.00),  -- 3 entradas partido 9 (jugado)
    (11, 2, '2026-05-03', 'sophie.martin@gmail.com',   1165.50),  -- 5 entradas partido 11 (jugado) - MAX por compra
    (12, 2, '2026-05-05', 'marco.rossi@gmail.com',      346.50),  -- 2 entradas partido 13 (jugado)
    (13, 2, '2026-05-10', 'anna.schmidt@gmail.com',     346.50),  -- 2 entradas partido 70 (futuro)
    (14, 2, '2026-05-12', 'lucas.fernandez@gmail.com',  472.50),  -- entrada que se transfiere en cadena (->anna)
    (15, 2, '2026-05-15', 'david.jones@gmail.com',      346.50),  -- 2 entradas partido 72 (1 con transfer pendiente)
    (16, 2, '2026-05-18', 'carlos.mendoza@gmail.com',   210.00),  -- entrada con transfer rechazada
    (17, 2, '2026-05-20', 'grace.okafor@gmail.com',     136.50);  -- 1 entrada partido 20 (jugado)

-- ------------------------------------------------------------
-- 10. Entradas
-- PK: (idEntrada, idPartido, idSector, idEstadio)
-- codigoGenerado: secreto/semilla del QR dinamico (server-side; HMAC + ventana 30s).
-- ------------------------------------------------------------

-- Vendidas y consumidas (con cliente, compra y, si aplica, funcionario validador)
INSERT INTO Entrada (idEntrada, idPartido, idSector, idEstadio, mailCliente, idEstadoIdentidad, idCompra, codigoGenerado, consumido, mailFuncionario) VALUES
    -- Partido 2: Uruguay vs Francia en Hard Rock (estadio=4)
    (1, 76, 1, 4, 'matias.garcia@gmail.com',    2, 1, 'WC26-URU-FRA-001', TRUE,  'func.metlife@fifa.com'),
    (2, 76, 2, 4, 'pierre.dupont@gmail.com',     2, 4, 'WC26-URU-FRA-002', FALSE, NULL),
    -- Partido 1: Argentina vs Mexico en AT&T (estadio=3)
    (3, 75, 1, 3, 'camila.rodriguez@gmail.com',  2, 2, 'WC26-ARG-MEX-001', FALSE, NULL),
    (4, 75, 3, 3, 'camila.rodriguez@gmail.com',  2, 2, 'WC26-ARG-MEX-002', FALSE, NULL),
    -- Partido 3: Brasil vs Alemania en MetLife (estadio=1)
    (5, 73, 1, 1, 'joao.silva@gmail.com',        2, 3, 'WC26-BRA-ALE-001', FALSE, NULL),
    -- Partido 5: Inglaterra vs Japon en BC Place (estadio=7) - comprada por liam, transferida y aceptada por yuki
    (6, 79, 1, 7, 'yuki.tanaka@gmail.com',       1, 5, 'WC26-ENG-JPN-001', FALSE, NULL),
    -- Partido 7: Argentina vs Brasil QF en MetLife (estadio=1)
    (7, 73, 1, 1, 'camila.rodriguez@gmail.com',  2, 6, 'WC26-ARG-BRA-QF1', FALSE, NULL),
    -- Partido 8: Uruguay vs Espania QF en AT&T (estadio=3)
    (8, 75, 2, 3, 'matias.garcia@gmail.com',     2, 1, 'WC26-URU-ESP-QF1', FALSE, NULL),
    -- client@test.com: Argentina vs Mexico + Brasil vs Alemania
    (9,  75, 2, 3, 'client@test.com', 2, 8, 'WC26-TEST-001', FALSE, NULL),
    (10, 73, 2, 1, 'client@test.com', 2, 9, 'WC26-TEST-002', FALSE, NULL),
    -- Consumidas (partidos ya jugados) - validadas por funcionario
    (64,  9, 1, 1, 'lucas.fernandez@gmail.com', 2, 10, 'WC26-P9-S1-64',   TRUE, 'func.metlife@fifa.com'),
    (65,  9, 2, 1, 'lucas.fernandez@gmail.com', 2, 10, 'WC26-P9-S2-65',   TRUE, 'func.metlife@fifa.com'),
    (66,  9, 3, 1, 'lucas.fernandez@gmail.com', 2, 10, 'WC26-P9-S3-66',   TRUE, 'func.metlife@fifa.com'),
    (67, 11, 1, 3, 'sophie.martin@gmail.com',   2, 11, 'WC26-P11-S1-67',  TRUE, 'func.atandt@fifa.com'),
    (68, 11, 1, 3, 'sophie.martin@gmail.com',   2, 11, 'WC26-P11-S1-68',  TRUE, 'func.atandt@fifa.com'),
    (69, 11, 2, 3, 'sophie.martin@gmail.com',   2, 11, 'WC26-P11-S2-69',  TRUE, 'func.atandt@fifa.com'),
    (70, 11, 2, 3, 'sophie.martin@gmail.com',   2, 11, 'WC26-P11-S2-70',  TRUE, 'func.atandt@fifa.com'),
    (71, 11, 3, 3, 'sophie.martin@gmail.com',   2, 11, 'WC26-P11-S3-71',  TRUE, 'func.atandt@fifa.com'),
    (72, 13, 1, 5, 'marco.rossi@gmail.com',     2, 12, 'WC26-P13-S1-72',  TRUE, 'func.azteca@fifa.com'),
    (73, 13, 2, 5, 'marco.rossi@gmail.com',     2, 12, 'WC26-P13-S2-73',  TRUE, 'func.azteca@fifa.com'),
    (80, 20, 2, 12,'grace.okafor@gmail.com',    2, 17, 'WC26-P20-S2-80',  TRUE, 'func.metlife@fifa.com');

-- Entradas de partidos futuros (no consumidas), algunas transferidas
INSERT INTO Entrada (idEntrada, idPartido, idSector, idEstadio, mailCliente, idEstadoIdentidad, idCompra, codigoGenerado, consumido) VALUES
    (74, 70, 1, 14, 'anna.schmidt@gmail.com',    2, 13, 'WC26-P70-S1-74', FALSE),
    (75, 70, 2, 14, 'anna.schmidt@gmail.com',    2, 13, 'WC26-P70-S2-75', FALSE),
    -- entrada 76: comprada por lucas, transferida en cadena hasta anna (3 transferencias = maximo)
    (76, 71, 3, 15, 'anna.schmidt@gmail.com',    2, 14, 'WC26-P71-S3-76', FALSE),
    -- entrada 77: david, con transferencia PENDIENTE a elena (sigue siendo de david)
    (77, 72, 1, 16, 'david.jones@gmail.com',     2, 15, 'WC26-P72-S1-77', FALSE),
    (78, 72, 2, 16, 'david.jones@gmail.com',     2, 15, 'WC26-P72-S2-78', FALSE),
    -- entrada 79: carlos, transferencia RECHAZADA por fatima (sigue siendo de carlos)
    (79, 73, 1, 1,  'carlos.mendoza@gmail.com',  2, 16, 'WC26-P73-S1-79', FALSE);

-- Libres (disponibles para compra)
INSERT INTO Entrada (idEntrada, idPartido, idSector, idEstadio, codigoGenerado, consumido) VALUES
    -- Partido 1: Argentina vs Mexico, AT&T (estadio=3) — sectores 1,2,3
    (11, 75, 1, 3, 'LIBRE-P1S1-01', FALSE),
    (12, 75, 1, 3, 'LIBRE-P1S1-02', FALSE),
    (13, 75, 1, 3, 'LIBRE-P1S1-03', FALSE),
    (14, 75, 1, 3, 'LIBRE-P1S1-04', FALSE),
    (15, 75, 1, 3, 'LIBRE-P1S1-05', FALSE),
    (16, 75, 2, 3, 'LIBRE-P1S2-01', FALSE),
    (17, 75, 2, 3, 'LIBRE-P1S2-02', FALSE),
    (18, 75, 2, 3, 'LIBRE-P1S2-03', FALSE),
    (19, 75, 2, 3, 'LIBRE-P1S2-04', FALSE),
    (20, 75, 2, 3, 'LIBRE-P1S2-05', FALSE),
    (21, 75, 3, 3, 'LIBRE-P1S3-01', FALSE),
    (22, 75, 3, 3, 'LIBRE-P1S3-02', FALSE),
    (23, 75, 3, 3, 'LIBRE-P1S3-03', FALSE),
    -- Partido 2: Uruguay vs Francia, Hard Rock (estadio=4) — sectores 1,2,3
    (24, 76, 1, 4, 'LIBRE-P2S1-01', FALSE),
    (25, 76, 1, 4, 'LIBRE-P2S1-02', FALSE),
    (26, 76, 1, 4, 'LIBRE-P2S1-03', FALSE),
    (27, 76, 2, 4, 'LIBRE-P2S2-01', FALSE),
    (28, 76, 2, 4, 'LIBRE-P2S2-02', FALSE),
    (29, 76, 2, 4, 'LIBRE-P2S2-03', FALSE),
    (30, 76, 3, 4, 'LIBRE-P2S3-01', FALSE),
    (31, 76, 3, 4, 'LIBRE-P2S3-02', FALSE),
    -- Partido 3: Brasil vs Alemania, MetLife (estadio=1) — sectores 1,2,3
    (32, 73, 1, 1, 'LIBRE-P3S1-01', FALSE),
    (33, 73, 1, 1, 'LIBRE-P3S1-02', FALSE),
    (34, 73, 1, 1, 'LIBRE-P3S1-03', FALSE),
    (35, 73, 2, 1, 'LIBRE-P3S2-01', FALSE),
    (36, 73, 2, 1, 'LIBRE-P3S2-02', FALSE),
    (37, 73, 3, 1, 'LIBRE-P3S3-01', FALSE),
    (38, 73, 3, 1, 'LIBRE-P3S3-02', FALSE),
    -- Partido 4: Espania vs Marruecos, SoFi (estadio=2) — sectores 1,2,3
    (39, 74, 1, 2, 'LIBRE-P4S1-01', FALSE),
    (40, 74, 1, 2, 'LIBRE-P4S1-02', FALSE),
    (41, 74, 2, 2, 'LIBRE-P4S2-01', FALSE),
    (42, 74, 2, 2, 'LIBRE-P4S2-02', FALSE),
    (43, 74, 3, 2, 'LIBRE-P4S3-01', FALSE),
    (44, 74, 3, 2, 'LIBRE-P4S3-02', FALSE),
    -- Partido 5: Inglaterra vs Japon, BC Place (estadio=7) — sectores 1,2
    (45, 79, 1, 7, 'LIBRE-P5S1-01', FALSE),
    (46, 79, 1, 7, 'LIBRE-P5S1-02', FALSE),
    (47, 79, 2, 7, 'LIBRE-P5S2-01', FALSE),
    (48, 79, 2, 7, 'LIBRE-P5S2-02', FALSE),
    -- Partido 6: Portugal vs EE.UU., Azteca (estadio=5) — sectores 1,2,3
    (49, 77, 1, 5, 'LIBRE-P6S1-01', FALSE),
    (50, 77, 1, 5, 'LIBRE-P6S1-02', FALSE),
    (51, 77, 2, 5, 'LIBRE-P6S2-01', FALSE),
    (52, 77, 2, 5, 'LIBRE-P6S2-02', FALSE),
    (53, 77, 3, 5, 'LIBRE-P6S3-01', FALSE),
    -- Partido 7: Argentina vs Brasil QF, MetLife (estadio=1) — sectores 1,2,3
    (54, 73, 1, 1, 'LIBRE-P7S1-01', FALSE),
    (55, 73, 1, 1, 'LIBRE-P7S1-02', FALSE),
    (56, 73, 2, 1, 'LIBRE-P7S2-01', FALSE),
    (57, 73, 2, 1, 'LIBRE-P7S2-02', FALSE),
    (58, 73, 3, 1, 'LIBRE-P7S3-01', FALSE),
    -- Partido 8: Uruguay vs Espania QF, AT&T (estadio=3) — sectores 1,2,3
    (59, 75, 1, 3, 'LIBRE-P8S1-01', FALSE),
    (60, 75, 1, 3, 'LIBRE-P8S1-02', FALSE),
    (61, 75, 2, 3, 'LIBRE-P8S2-01', FALSE),
    (62, 75, 2, 3, 'LIBRE-P8S2-02', FALSE),
    (63, 75, 3, 3, 'LIBRE-P8S3-01', FALSE);

-- ------------------------------------------------------------
-- 11. Transferencias
--   - liam -> yuki (entrada 6) ya aceptada (cambio de propietario)
--   - matias -> camila (entrada 8) pendiente de aceptacion
--   - cadena sobre entrada 76 (3 aceptadas = tope), pendiente (77), rechazada (79)
-- Estados: 1=Pendiente, 2=Aceptada, 3=Rechazada
-- ------------------------------------------------------------

INSERT INTO Transferencia (mailClienteRealiza, mailClienteRecibe, idEntrada, idEstadoTransferencia, fecha) VALUES
    ('liam.wilson@gmail.com',     'yuki.tanaka@gmail.com',     6, 2, '2026-02-10 12:00:00'),  -- Aceptada
    ('matias.garcia@gmail.com',   'camila.rodriguez@gmail.com',8, 1, '2026-03-15 10:00:00'),  -- Pendiente
    ('lucas.fernandez@gmail.com', 'sophie.martin@gmail.com',  76, 2, '2026-05-20 10:00:00'),
    ('sophie.martin@gmail.com',   'marco.rossi@gmail.com',    76, 2, '2026-05-22 11:00:00'),
    ('marco.rossi@gmail.com',     'anna.schmidt@gmail.com',   76, 2, '2026-05-24 12:00:00'),
    ('david.jones@gmail.com',     'elena.popovic@gmail.com',  77, 1, '2026-06-01 09:00:00'),  -- Pendiente
    ('carlos.mendoza@gmail.com',  'fatima.alvarez@gmail.com', 79, 3, '2026-06-02 09:00:00');  -- Rechazada

-- ------------------------------------------------------------
-- 12. Funcionario valida entrada consumida
-- ------------------------------------------------------------

INSERT INTO Funcionario_Valida_Entrada (mailFuncionario, idEntrada, idPartido, idSector, idEstadio, codigoValidado, ventanaTiempo) VALUES
    ('func.metlife@fifa.com', 1, 76, 1, 4, 'SEED-VALIDACION', 0),
    ('func.metlife@fifa.com', 64,  9, 1, 1, 'WC26-P9-S1-64',  59376961),
    ('func.metlife@fifa.com', 65,  9, 2, 1, 'WC26-P9-S2-65',  59376962),
    ('func.metlife@fifa.com', 66,  9, 3, 1, 'WC26-P9-S3-66',  59376963),
    ('func.atandt@fifa.com',  67, 11, 1, 3, 'WC26-P11-S1-67', 59376964),
    ('func.atandt@fifa.com',  68, 11, 1, 3, 'WC26-P11-S1-68', 59376965),
    ('func.atandt@fifa.com',  69, 11, 2, 3, 'WC26-P11-S2-69', 59376966),
    ('func.atandt@fifa.com',  70, 11, 2, 3, 'WC26-P11-S2-70', 59376967),
    ('func.atandt@fifa.com',  71, 11, 3, 3, 'WC26-P11-S3-71', 59376968),
    ('func.azteca@fifa.com',  72, 13, 1, 5, 'WC26-P13-S1-72', 59380000),
    ('func.azteca@fifa.com',  73, 13, 2, 5, 'WC26-P13-S2-73', 59380001),
    ('func.metlife@fifa.com', 80, 20, 2, 12,'WC26-P20-S2-80', 59383000);

-- ------------------------------------------------------------
-- 13. Partidos de la ventana actual (hoy + 20 dias)
-- Fechas relativas a CURDATE() para que el seed nunca quede
-- desactualizado, sin importar cuando se corra.
-- ------------------------------------------------------------

INSERT INTO Partido (idPartido, fecha_hora, idEquipoLocal, idEquipoVisitante) VALUES
    (81, DATE_ADD(CURDATE(), INTERVAL '0 13' DAY_HOUR),   3,  1),  -- hoy 13:00: Uruguay vs Argentina @ est1
    (82, DATE_ADD(CURDATE(), INTERVAL '0 17' DAY_HOUR),   2,  4),  -- hoy 17:00: Brasil vs Francia @ est3
    (83, DATE_ADD(CURDATE(), INTERVAL '0 21' DAY_HOUR),  12,  5),  -- hoy 21:00: Mexico vs Espania @ est5
    (84, DATE_ADD(CURDATE(), INTERVAL '2 16' DAY_HOUR),   6,  7),  -- +2d: Alemania vs Inglaterra @ est2
    (85, DATE_ADD(CURDATE(), INTERVAL '5 20' DAY_HOUR),   8, 10),  -- +5d: Portugal vs Japon @ est4
    (86, DATE_ADD(CURDATE(), INTERVAL '8 16' DAY_HOUR),  11,  9),  -- +8d: Estados Unidos vs Marruecos @ est8
    (87, DATE_ADD(CURDATE(), INTERVAL '11 20' DAY_HOUR),  1,  2),  -- +11d: Argentina vs Brasil @ est9
    (88, DATE_ADD(CURDATE(), INTERVAL '14 16' DAY_HOUR), 20, 19),  -- +14d: Italia vs Croacia @ est11
    (89, DATE_ADD(CURDATE(), INTERVAL '17 20' DAY_HOUR), 14, 15),  -- +17d: Colombia vs Ecuador @ est13
    (90, DATE_ADD(CURDATE(), INTERVAL '20 16' DAY_HOUR), 17, 18);  -- +20d: Paises Bajos vs Belgica @ est16

-- Sectores habilitados: mismo patron de precio que el resto del seed
-- (sector 1=200, 2=130, 3=450). El ORDER BY fija el orden de insercion
-- para que los ids de Entrada de abajo sean deterministicos.
INSERT INTO Partido_Habilitado_Sector (idPartido, idSector, idEstadio, precio)
SELECT m.idPartido, s.idSector, s.idEstadio,
       CASE s.idSector WHEN 1 THEN 200.00 WHEN 2 THEN 130.00 ELSE 450.00 END
FROM (
    SELECT 81 AS idPartido, 1 AS idEstadio UNION ALL
    SELECT 82, 3 UNION ALL
    SELECT 83, 5 UNION ALL
    SELECT 84, 2 UNION ALL
    SELECT 85, 4 UNION ALL
    SELECT 86, 8 UNION ALL
    SELECT 87, 9 UNION ALL
    SELECT 88, 11 UNION ALL
    SELECT 89, 13 UNION ALL
    SELECT 90, 16
) m
JOIN Sector s ON s.idEstadio = m.idEstadio
ORDER BY m.idPartido, s.idSector;

-- 6 entradas libres por sector habilitado (180 en total, ids 81..260)
INSERT INTO Entrada (idPartido, idSector, idEstadio, codigoGenerado, consumido)
SELECT phs.idPartido, phs.idSector, phs.idEstadio,
       CONCAT('LIBRE-P', phs.idPartido, 'S', phs.idSector, '-', n.i), FALSE
FROM Partido_Habilitado_Sector phs
JOIN (SELECT 1 AS i UNION ALL SELECT 2 UNION ALL SELECT 3 UNION ALL SELECT 4 UNION ALL SELECT 5 UNION ALL SELECT 6) n
WHERE phs.idPartido BETWEEN 81 AND 90
ORDER BY phs.idPartido, phs.idSector, n.i;

-- Compras de demo sobre los partidos nuevos. Los ids de Entrada son
-- deterministicos por el ORDER BY de arriba: partido 81 sector1 = 81..86,
-- partido 83 sector1 = 117..122, partido 86 sector1 = 171..176.
INSERT INTO Compra (idCompra, idEstadoCompra, fecha, mailCliente, montoTotal) VALUES
    (18, 2, CURDATE(), 'client@test.com',           420.00),  -- 2 entradas partido 81 (hoy 13:00)
    (19, 2, CURDATE(), 'emisor@test.com',            210.00),  -- 1 entrada partido 86 (+8d), transferencia pendiente
    (20, 2, CURDATE(), 'kenji.nakamura@gmail.com',   420.00);  -- 2 entradas partido 83 (hoy 21:00)

UPDATE Entrada SET mailCliente = 'client@test.com',         idEstadoIdentidad = 2, idCompra = 18 WHERE idEntrada IN (81, 82);
UPDATE Entrada SET mailCliente = 'emisor@test.com',          idEstadoIdentidad = 2, idCompra = 19 WHERE idEntrada = 171;
UPDATE Entrada SET mailCliente = 'kenji.nakamura@gmail.com', idEstadoIdentidad = 2, idCompra = 20 WHERE idEntrada IN (117, 118);

-- Entrada 81: consumida y validada hoy mismo (demo de puerta).
-- Entrada 82: sin consumir, para escanear el QR en vivo.
UPDATE Entrada SET consumido = TRUE, mailFuncionario = 'funct@test.com' WHERE idEntrada = 81;
INSERT INTO Funcionario_Valida_Entrada (mailFuncionario, idEntrada, idPartido, idSector, idEstadio, codigoValidado, ventanaTiempo) VALUES
    ('funct@test.com', 81, 81, 1, 1, 'WC26-P81-S1-81', FLOOR(UNIX_TIMESTAMP() / 30));

-- Transferencia pendiente sobre la entrada del partido 86 (demo de sp_aceptar_transferencia)
INSERT INTO Transferencia (mailClienteRealiza, mailClienteRecibe, idEntrada, idEstadoTransferencia, fecha) VALUES
    ('emisor@test.com', 'receptor@test.com', 171, 1, NOW());

SET FOREIGN_KEY_CHECKS = 1;
