-- Tablas sin dependencias externas

CREATE TABLE TipoDocumento (
    id   INT         PRIMARY KEY AUTO_INCREMENT,
    tipo VARCHAR(50) NOT NULL
);

CREATE TABLE Estado_Compra (
    id     INT         PRIMARY KEY AUTO_INCREMENT,
    estado VARCHAR(50) NOT NULL
);

CREATE TABLE Estado_Identidad (
    id     INT         PRIMARY KEY AUTO_INCREMENT,
    estado VARCHAR(50) NOT NULL
);

CREATE TABLE Estado_Transferencia (
    id     INT         PRIMARY KEY AUTO_INCREMENT,
    estado VARCHAR(50) NOT NULL
);

CREATE TABLE Equipo (
    idEquipo INT          PRIMARY KEY AUTO_INCREMENT,
    nombre   VARCHAR(100) NOT NULL
);

CREATE TABLE Estadio (
    idEstadio INT          PRIMARY KEY AUTO_INCREMENT,
    nombre    VARCHAR(100) NOT NULL,
    pais      VARCHAR(100) NOT NULL,
    ciudad    VARCHAR(100) NOT NULL
);

-- Usuario depende de TipoDocumento

CREATE TABLE Usuario (
    mail            VARCHAR(150) PRIMARY KEY,
    nombre          VARCHAR(100) NOT NULL,
    apellido        VARCHAR(100) NOT NULL,
    tipoDocumento   INT          NULL,
    numeroDocumento VARCHAR(50)  NULL,
    pais            VARCHAR(100) NULL,
    localidad       VARCHAR(100) NULL,
    calle           VARCHAR(150) NULL,
    numeroDireccion VARCHAR(20)  NULL,
    perfilCompleto  BOOLEAN      NOT NULL DEFAULT FALSE,
    CONSTRAINT fk_usuario_tipodoc FOREIGN KEY (tipoDocumento) REFERENCES TipoDocumento(id)
);

CREATE TABLE TelefonosUsuario (
    mailUsuario VARCHAR(150) NOT NULL,
    telefono    VARCHAR(30)  NOT NULL,
    PRIMARY KEY (mailUsuario, telefono),
    CONSTRAINT fk_tel_usuario FOREIGN KEY (mailUsuario) REFERENCES Usuario(mail)
);

-- Sector depende de Estadio

CREATE TABLE Sector (
    idSector        INT          NOT NULL,
    idEstadio       INT          NOT NULL,
    nombre          VARCHAR(100) NOT NULL,
    capacidadMaxima INT          NOT NULL,
    PRIMARY KEY (idSector, idEstadio),
    CONSTRAINT fk_sector_estadio FOREIGN KEY (idEstadio) REFERENCES Estadio(idEstadio)
);

-- Partido depende de Equipo

CREATE TABLE Partido (
    idPartido         INT      PRIMARY KEY AUTO_INCREMENT,
    fecha_hora        DATETIME NOT NULL,
    idEquipoLocal     INT      NOT NULL,
    idEquipoVisitante INT      NOT NULL,
    CONSTRAINT fk_partido_local     FOREIGN KEY (idEquipoLocal)     REFERENCES Equipo(idEquipo),
    CONSTRAINT fk_partido_visitante FOREIGN KEY (idEquipoVisitante) REFERENCES Equipo(idEquipo)
);

-- Partido_Habilitado_Sector depende de Partido y Sector

CREATE TABLE Partido_Habilitado_Sector (
    idPartido INT NOT NULL,
    idSector  INT NOT NULL,
    idEstadio INT NOT NULL,
    precio    DECIMAL(10,2)  NOT NULL,
    PRIMARY KEY (idPartido, idSector, idEstadio),
    CONSTRAINT fk_phs_partido FOREIGN KEY (idPartido)           REFERENCES Partido(idPartido),
    CONSTRAINT fk_phs_sector  FOREIGN KEY (idSector, idEstadio) REFERENCES Sector(idSector, idEstadio)
);

-- Subtipos de Usuario

CREATE TABLE Administrador (
    mailUsuario     VARCHAR(150) PRIMARY KEY,
    fechaAsignacion DATE         NOT NULL,
    CONSTRAINT fk_adm_usuario FOREIGN KEY (mailUsuario) REFERENCES Usuario(mail)
);

CREATE TABLE Adm_Administra_Estadio (
    mailAdministrador VARCHAR(150) NOT NULL,
    idEstadio         INT          NOT NULL,
    PRIMARY KEY (mailAdministrador, idEstadio),
    CONSTRAINT fk_admest_adm     FOREIGN KEY (mailAdministrador) REFERENCES Administrador(mailUsuario),
    CONSTRAINT fk_admest_estadio FOREIGN KEY (idEstadio)         REFERENCES Estadio(idEstadio)
);

CREATE TABLE Funcionario (
    mailUsuario VARCHAR(150) PRIMARY KEY,
    numLegajo   VARCHAR(50)  NOT NULL,
    CONSTRAINT fk_func_usuario FOREIGN KEY (mailUsuario) REFERENCES Usuario(mail)
);

CREATE TABLE Cliente (
    mailUsuario       VARCHAR(150) PRIMARY KEY,
    idEstadoIdentidad INT          NOT NULL,
    fechaRegistro     DATE         NOT NULL,
    CONSTRAINT fk_cli_usuario  FOREIGN KEY (mailUsuario)       REFERENCES Usuario(mail),
    CONSTRAINT fk_cli_estadoid FOREIGN KEY (idEstadoIdentidad) REFERENCES Estado_Identidad(id)
);

-- Compra depende de Estado_Compra y Cliente.
-- El estado es mutable (pendiente -> confirmada -> paga), por eso NO forma parte de la PK.

CREATE TABLE Compra (
    idCompra       INT          NOT NULL AUTO_INCREMENT,
    idEstadoCompra INT          NOT NULL,
    fecha          DATE         NOT NULL,
    mailCliente    VARCHAR(150) NOT NULL,
    montoTotal     DECIMAL(10,2) NOT NULL DEFAULT 0,
    PRIMARY KEY (idCompra),
    CONSTRAINT fk_compra_estado  FOREIGN KEY (idEstadoCompra) REFERENCES Estado_Compra(id),
    CONSTRAINT fk_compra_cliente FOREIGN KEY (mailCliente)    REFERENCES Cliente(mailUsuario)
);

-- Entrada depende de Partido_Habilitado_Sector, Cliente, Estado_Identidad, Compra y Funcionario

CREATE TABLE Entrada (
    idEntrada         INT          NOT NULL AUTO_INCREMENT,
    idPartido         INT          NOT NULL,
    idSector          INT          NOT NULL,
    idEstadio         INT          NOT NULL,
    mailCliente       VARCHAR(150) NULL,
    idEstadoIdentidad INT          NULL,
    idCompra          INT          NULL,
    codigoGenerado    VARCHAR(100) NOT NULL,
    consumido         BOOLEAN      NOT NULL DEFAULT FALSE,
    mailFuncionario   VARCHAR(150),
    PRIMARY KEY (idEntrada, idPartido, idSector, idEstadio),
    CONSTRAINT fk_entrada_phs         FOREIGN KEY (idPartido, idSector, idEstadio)           REFERENCES Partido_Habilitado_Sector(idPartido, idSector, idEstadio),
    CONSTRAINT fk_entrada_cliente     FOREIGN KEY (mailCliente)                              REFERENCES Cliente(mailUsuario),
    CONSTRAINT fk_entrada_estadoid    FOREIGN KEY (idEstadoIdentidad)                        REFERENCES Estado_Identidad(id),
    CONSTRAINT fk_entrada_compra      FOREIGN KEY (idCompra)                                 REFERENCES Compra(idCompra),
    CONSTRAINT fk_entrada_funcionario FOREIGN KEY (mailFuncionario)                          REFERENCES Funcionario(mailUsuario)
);

-- Transferencia depende de Cliente, Entrada y Estado_Transferencia.
-- idEstadoTransferencia modela el flujo de aceptación en dos pasos;
-- fecha permite reconstruir el historial.

CREATE TABLE Transferencia (
    id                    INT          PRIMARY KEY AUTO_INCREMENT,
    mailClienteRealiza    VARCHAR(150) NOT NULL,
    mailClienteRecibe     VARCHAR(150) NOT NULL,
    idEntrada             INT          NOT NULL,
    idEstadoTransferencia INT          NOT NULL,
    fecha                 TIMESTAMP    NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT fk_trans_realiza FOREIGN KEY (mailClienteRealiza)    REFERENCES Cliente(mailUsuario),
    CONSTRAINT fk_trans_recibe  FOREIGN KEY (mailClienteRecibe)     REFERENCES Cliente(mailUsuario),
    CONSTRAINT fk_trans_estado  FOREIGN KEY (idEstadoTransferencia) REFERENCES Estado_Transferencia(id)
);

-- idEntrada no tiene FK (Entrada tiene PK compuesta) y por lo tanto tampoco
-- indice. Los procedures filtran por esa columna en cada aceptacion y en cada
-- validacion, asi que sin esto son full scans de la tabla.
CREATE INDEX idx_transferencia_entrada ON Transferencia (idEntrada);

-- Funcionario_Valida_Entrada depende de Funcionario y Entrada

CREATE TABLE Funcionario_Valida_Entrada (
    mailFuncionario VARCHAR(150) NOT NULL,
    idEntrada       INT          NOT NULL,
    idPartido       INT          NOT NULL,
    idSector        INT          NOT NULL,
    idEstadio       INT          NOT NULL,
    codigoValidado  VARCHAR(100) NOT NULL,            -- el token QR exacto que se aceptó en puerta
    ventanaTiempo   BIGINT       NOT NULL,            -- floor(epoch/30) de la ventana aceptada
    fechaHora       DATETIME     NOT NULL DEFAULT CURRENT_TIMESTAMP,
    PRIMARY KEY (mailFuncionario, idEntrada, idPartido, idSector, idEstadio),
    CONSTRAINT fk_fve_funcionario FOREIGN KEY (mailFuncionario)                             REFERENCES Funcionario(mailUsuario),
    CONSTRAINT fk_fve_entrada     FOREIGN KEY (idEntrada, idPartido, idSector, idEstadio)   REFERENCES Entrada(idEntrada, idPartido, idSector, idEstadio)
);
