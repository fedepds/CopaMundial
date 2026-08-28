-- ============================================================
-- procedures.sql - Operaciones transaccionales
-- Comprar entradas, aceptar transferencia y validar entrada en
-- puerta son las tres operaciones que tocan varias tablas a la
-- vez. Cada procedimiento hace su propio START TRANSACTION /
-- COMMIT y, ante cualquier error, ROLLBACK + RESIGNAL (el caller
-- recibe el error original, nunca un estado a medias).
-- Re-ejecutable: cada CREATE PROCEDURE va precedido de su DROP.
-- ============================================================

USE obligatorio;

DELIMITER $$

-- ------------------------------------------------------------
-- sp_comprar_entradas
-- Reserva entradas libres de uno o varios sectores del mismo
-- partido y crea UNA sola Compra, con la comision aplicada sobre el
-- subtotal total. Los sectores llegan como JSON
--   [{"idSector":1,"cantidad":2},{"idSector":2,"cantidad":1}]
-- porque el front permite combinar sectores en una misma compra.
-- La reserva es un unico UPDATE: ROW_NUMBER() numera las entradas
-- libres dentro de cada sector y se toman las primeras `cantidad`
-- de cada uno. Eso es tambien lo que evita que dos compras
-- concurrentes se lleven la misma entrada: el subquery de un UPDATE
-- es una lectura con lock, asi que la segunda sesion queda
-- bloqueada hasta que la primera confirma o revierte, y al
-- reintentar ya no encuentra esas filas libres y se queda corta.
-- ------------------------------------------------------------
DROP PROCEDURE IF EXISTS sp_comprar_entradas$$
CREATE PROCEDURE sp_comprar_entradas(
    IN  p_mailCliente VARCHAR(150),
    IN  p_idPartido   INT,
    IN  p_idEstadio   INT,
    IN  p_sectores    JSON,
    OUT p_idCompra    INT,
    OUT p_subtotal    DECIMAL(10,2)
)
BEGIN
    DECLARE v_identidad   INT;
    DECLARE v_fechaHora   DATETIME;
    DECLARE v_pedidos     INT;   -- sectores distintos pedidos
    DECLARE v_habilitados INT;   -- de esos, cuantos existen en Partido_Habilitado_Sector
    DECLARE v_cantidad    INT;   -- total de entradas pedidas
    DECLARE v_reservadas  INT;

    DECLARE EXIT HANDLER FOR SQLEXCEPTION
    BEGIN
        ROLLBACK;
        RESIGNAL;
    END;

    START TRANSACTION;

    SELECT idEstadoIdentidad INTO v_identidad FROM Cliente WHERE mailUsuario = p_mailCliente;
    IF v_identidad IS NULL THEN
        SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'El cliente no existe';
    ELSEIF v_identidad <> 2 THEN
        SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'El cliente no tiene la identidad verificada';
    END IF;

    SELECT fecha_hora INTO v_fechaHora FROM Partido WHERE idPartido = p_idPartido;
    IF v_fechaHora IS NULL THEN
        SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'El partido no existe';
    ELSEIF v_fechaHora <= NOW() THEN
        SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'El partido ya se jugo, no se pueden comprar entradas';
    END IF;

    -- Una sola pasada saca las cuatro cosas que hacen falta: cuantos sectores
    -- distintos se pidieron, cuantas entradas en total, cuantos de esos sectores
    -- estan habilitados y el subtotal. El GROUP BY colapsa un mismo sector
    -- repetido en el JSON; el LEFT JOIN es lo que delata al no habilitado.
    SELECT COUNT(*), SUM(p.cantidad), COUNT(phs.idSector), SUM(phs.precio * p.cantidad)
      INTO v_pedidos, v_cantidad, v_habilitados, p_subtotal
    FROM (
        SELECT j.idSector, SUM(j.cantidad) AS cantidad
        FROM JSON_TABLE(p_sectores, '$[*]' COLUMNS (
                 idSector INT PATH '$.idSector',
                 cantidad INT PATH '$.cantidad'
             )) AS j
        WHERE j.cantidad > 0
        GROUP BY j.idSector
    ) AS p
    LEFT JOIN Partido_Habilitado_Sector phs
           ON phs.idPartido = p_idPartido
          AND phs.idEstadio = p_idEstadio
          AND phs.idSector  = p.idSector;

    -- El IS NULL importa: con JSON vacio o mal formado v_cantidad queda NULL y
    -- NOT BETWEEN sobre NULL no dispara por si solo.
    IF v_cantidad IS NULL OR v_cantidad NOT BETWEEN 1 AND 5 THEN
        SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'La cantidad debe ser entre 1 y 5 entradas por compra';
    END IF;

    IF v_habilitados < v_pedidos THEN
        SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'Alguno de los sectores no esta habilitado para este partido';
    END IF;

    -- Comision del 5% sobre el subtotal TOTAL, no por sector.
    INSERT INTO Compra (idEstadoCompra, fecha, mailCliente, montoTotal)
    VALUES (2, CURDATE(), p_mailCliente, ROUND(p_subtotal * 1.05, 2));

    SET p_idCompra = LAST_INSERT_ID();

    -- La window function fuerza la materializacion de la derivada, que es lo que
    -- permite leer Entrada dentro de un UPDATE sobre Entrada (si no, ERROR 1093).
    UPDATE Entrada
    SET mailCliente = p_mailCliente, idCompra = p_idCompra, idEstadoIdentidad = 2
    WHERE idPartido = p_idPartido
      AND idEstadio = p_idEstadio
      AND idEntrada IN (
        SELECT r.idEntrada
        FROM (
            SELECT e.idEntrada,
                   ROW_NUMBER() OVER (PARTITION BY e.idSector ORDER BY e.idEntrada) AS rn,
                   p.cantidad
            FROM Entrada e
            JOIN (
                SELECT j.idSector, SUM(j.cantidad) AS cantidad
                FROM JSON_TABLE(p_sectores, '$[*]' COLUMNS (
                         idSector INT PATH '$.idSector',
                         cantidad INT PATH '$.cantidad'
                     )) AS j
                WHERE j.cantidad > 0
                GROUP BY j.idSector
            ) AS p ON p.idSector = e.idSector
            WHERE e.idPartido   = p_idPartido
              AND e.idEstadio   = p_idEstadio
              AND e.mailCliente IS NULL
              AND e.idCompra    IS NULL
              AND e.consumido   = FALSE
        ) AS r
        WHERE r.rn <= r.cantidad
      );

    -- ROW_COUNT() se captura pegado al UPDATE: cualquier sentencia intermedia lo pisa.
    SET v_reservadas = ROW_COUNT();

    IF v_reservadas < v_cantidad THEN
        SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'No hay suficientes entradas disponibles en los sectores elegidos';
    END IF;

    COMMIT;
END$$

-- ------------------------------------------------------------
-- sp_aceptar_transferencia
-- Cambia el dueno de la entrada solo si la transferencia sigue
-- pendiente, va dirigida a p_mailReceptor, la entrada no fue
-- consumida ni el partido ya se jugo, y no se supero el tope de
-- 3 transferencias aceptadas por entrada. El conteo se hace
-- despues de lockear la entrada para que dos aceptaciones
-- simultaneas no cuenten ambas por debajo del tope.
-- ------------------------------------------------------------
DROP PROCEDURE IF EXISTS sp_aceptar_transferencia$$
CREATE PROCEDURE sp_aceptar_transferencia(
    IN p_idTransferencia INT,
    IN p_mailReceptor    VARCHAR(150)
)
BEGIN
    DECLARE v_estado    INT;
    DECLARE v_recibe    VARCHAR(150);
    DECLARE v_idEntrada INT;
    DECLARE v_identidad INT;
    DECLARE v_consumido BOOLEAN;
    DECLARE v_idPartido INT;
    DECLARE v_fechaHora DATETIME;
    DECLARE v_aceptadas INT;

    DECLARE EXIT HANDLER FOR SQLEXCEPTION
    BEGIN
        ROLLBACK;
        RESIGNAL;
    END;

    START TRANSACTION;

    SELECT idEstadoTransferencia, mailClienteRecibe, idEntrada
      INTO v_estado, v_recibe, v_idEntrada
    FROM Transferencia
    WHERE id = p_idTransferencia
    FOR UPDATE;

    IF v_estado IS NULL THEN
        SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'La transferencia no existe';
    ELSEIF v_estado <> 1 THEN
        SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'La transferencia no esta pendiente';
    ELSEIF v_recibe <> p_mailReceptor THEN
        SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'Esta transferencia no fue dirigida a este cliente';
    END IF;

    SELECT idEstadoIdentidad INTO v_identidad FROM Cliente WHERE mailUsuario = p_mailReceptor;
    IF v_identidad IS NULL OR v_identidad <> 2 THEN
        SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'El receptor no tiene la identidad verificada';
    END IF;

    SELECT consumido, idPartido INTO v_consumido, v_idPartido
    FROM Entrada
    WHERE idEntrada = v_idEntrada
    FOR UPDATE;

    IF v_consumido THEN
        SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'La entrada ya fue consumida, no se puede transferir';
    END IF;

    SELECT fecha_hora INTO v_fechaHora FROM Partido WHERE idPartido = v_idPartido;
    IF v_fechaHora <= NOW() THEN
        SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'El partido ya se jugo, no se puede transferir la entrada';
    END IF;

    SELECT COUNT(*) INTO v_aceptadas
    FROM Transferencia
    WHERE idEntrada = v_idEntrada AND idEstadoTransferencia = 2;

    IF v_aceptadas >= 3 THEN
        SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'La entrada alcanzo el maximo de 3 transferencias aceptadas';
    END IF;

    UPDATE Transferencia SET idEstadoTransferencia = 2 WHERE id = p_idTransferencia;
    UPDATE Entrada SET mailCliente = p_mailReceptor WHERE idEntrada = v_idEntrada;

    COMMIT;
END$$

-- ------------------------------------------------------------
-- sp_validar_entrada
-- Registra la validacion en puerta. El guard real contra la
-- doble validacion es el "consumido = TRUE" leido bajo lock: la
-- PK de Funcionario_Valida_Entrada permite que dos funcionarios
-- distintos validen la misma entrada, pero aca el segundo CALL
-- siempre encuentra la entrada ya consumida y falla.
-- ------------------------------------------------------------
DROP PROCEDURE IF EXISTS sp_validar_entrada$$
CREATE PROCEDURE sp_validar_entrada(
    IN p_mailFuncionario VARCHAR(150),
    IN p_idEntrada       INT,
    IN p_codigoValidado  VARCHAR(100),
    IN p_ventanaTiempo   BIGINT
)
BEGIN
    DECLARE v_consumido   BOOLEAN;
    DECLARE v_mailCliente VARCHAR(150);
    DECLARE v_idPartido   INT;
    DECLARE v_idSector    INT;
    DECLARE v_idEstadio   INT;

    DECLARE EXIT HANDLER FOR SQLEXCEPTION
    BEGIN
        ROLLBACK;
        RESIGNAL;
    END;

    START TRANSACTION;

    SELECT consumido, mailCliente, idPartido, idSector, idEstadio
      INTO v_consumido, v_mailCliente, v_idPartido, v_idSector, v_idEstadio
    FROM Entrada
    WHERE idEntrada = p_idEntrada
    FOR UPDATE;

    IF v_idPartido IS NULL THEN
        SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'La entrada no existe';
    ELSEIF v_consumido THEN
        SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'La entrada ya fue consumida';
    ELSEIF v_mailCliente IS NULL THEN
        SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'La entrada no tiene dueno, no se puede validar';
    END IF;

    -- Sin esto el error seria un 1452 de FK crudo cuando el claim del JWT y la
    -- base no coinciden, en vez de un mensaje que el funcionario pueda entender.
    IF NOT EXISTS (SELECT 1 FROM Funcionario WHERE mailUsuario = p_mailFuncionario) THEN
        SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'El usuario no existe como funcionario';
    END IF;

    -- Una entrada con transferencia pendiente no se valida: el dueno puede cambiar.
    -- Va aca, despues del SELECT ... FOR UPDATE sobre Entrada, para correr bajo el
    -- mismo lock que el chequeo de `consumido` y no dejar una ventana TOCTOU.
    IF EXISTS (SELECT 1 FROM Transferencia
               WHERE idEntrada = p_idEntrada AND idEstadoTransferencia = 1) THEN
        SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'La entrada tiene una transferencia pendiente';
    END IF;

    INSERT INTO Funcionario_Valida_Entrada
        (mailFuncionario, idEntrada, idPartido, idSector, idEstadio, codigoValidado, ventanaTiempo)
    VALUES
        (p_mailFuncionario, p_idEntrada, v_idPartido, v_idSector, v_idEstadio, p_codigoValidado, p_ventanaTiempo);

    UPDATE Entrada SET consumido = TRUE, mailFuncionario = p_mailFuncionario WHERE idEntrada = p_idEntrada;

    COMMIT;
END$$

-- ------------------------------------------------------------
-- sp_cancelar_compra
-- Deshace una compra confirmada: devuelve las entradas al stock y
-- marca la compra como Cancelada. "Devolver al stock" es literal
-- porque el stock no es un contador: una Entrada esta disponible
-- cuando mailCliente e idCompra son NULL (asi la cuentan
-- get_proximos_partidos y get_partido), asi que soltar esas dos
-- columnas revierte exactamente lo que hizo sp_comprar_entradas.
--
-- Las entradas se lockean con FOR UPDATE antes de decidir sobre
-- ellas: transferir_entrada y sp_validar_entrada toman el mismo
-- lock sobre Entrada, asi que cancelar se serializa contra las dos
-- y no queda ventana TOCTOU entre el chequeo y la liberacion.
-- ------------------------------------------------------------
DROP PROCEDURE IF EXISTS sp_cancelar_compra$$
CREATE PROCEDURE sp_cancelar_compra(
    IN  p_idCompra         INT,
    IN  p_mailCliente      VARCHAR(150),
    OUT p_montoReembolsado DECIMAL(10,2)
)
BEGIN
    DECLARE v_mailCompra VARCHAR(150);
    DECLARE v_estado     INT;
    DECLARE v_entradas   INT;
    DECLARE v_consumidas INT;
    DECLARE v_ajenas     INT;

    DECLARE EXIT HANDLER FOR SQLEXCEPTION
    BEGIN
        ROLLBACK;
        RESIGNAL;
    END;

    START TRANSACTION;

    SELECT mailCliente, idEstadoCompra, montoTotal
      INTO v_mailCompra, v_estado, p_montoReembolsado
    FROM Compra
    WHERE idCompra = p_idCompra
    FOR UPDATE;

    IF v_estado IS NULL THEN
        SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'La compra no existe';
    ELSEIF v_mailCompra <> p_mailCliente THEN
        SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'La compra no te pertenece';
    ELSEIF v_estado <> 2 THEN
        SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'Solo se pueden cancelar compras confirmadas';
    END IF;

    -- Una sola pasada lockeada saca las tres cosas que hacen falta. El IS NULL en
    -- v_ajenas es defensivo: una entrada de una compra confirmada siempre tiene dueno,
    -- y si no lo tiene la compra esta en un estado que no corresponde revertir a ciegas.
    SELECT COUNT(*),
           SUM(consumido),
           SUM(mailCliente IS NULL OR mailCliente <> p_mailCliente)
      INTO v_entradas, v_consumidas, v_ajenas
    FROM Entrada
    WHERE idCompra = p_idCompra
    FOR UPDATE;

    IF v_entradas = 0 THEN
        SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'La compra no tiene entradas para devolver';
    END IF;

    IF v_consumidas > 0 THEN
        SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'La compra tiene entradas ya consumidas, no se puede cancelar';
    END IF;

    -- Una entrada aceptada en una transferencia sigue apuntando a esta compra pero ya
    -- es de otro cliente: soltarla se la sacaria a un tercero.
    IF v_ajenas > 0 THEN
        SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'Alguna entrada ya fue transferida a otro cliente';
    END IF;

    IF EXISTS (
        SELECT 1
        FROM Entrada e
        JOIN Partido p ON p.idPartido = e.idPartido
        WHERE e.idCompra = p_idCompra AND p.fecha_hora <= NOW()
    ) THEN
        SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'El partido ya se jugo, no se puede cancelar la compra';
    END IF;

    -- Sin esto la transferencia pendiente quedaria apuntando a una entrada sin dueno,
    -- lista para que el receptor la acepte y se quede con una entrada ya reembolsada.
    IF EXISTS (
        SELECT 1
        FROM Transferencia t
        JOIN Entrada e ON e.idEntrada = t.idEntrada
        WHERE e.idCompra = p_idCompra AND t.idEstadoTransferencia = 1
    ) THEN
        SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'Hay una transferencia pendiente sobre alguna entrada de esta compra';
    END IF;

    UPDATE Entrada
    SET mailCliente = NULL, idCompra = NULL, idEstadoIdentidad = NULL
    WHERE idCompra = p_idCompra;

    UPDATE Compra SET idEstadoCompra = 3 WHERE idCompra = p_idCompra;

    COMMIT;
END$$

DELIMITER ;
