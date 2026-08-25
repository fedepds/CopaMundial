TipoDocumento(<u>id</u>, tipo)

Estado_Compra(<u>id</u>, estado)

Estado_Identidad(<u>id</u>, estado)

Estado_Transferencia(<u>id</u>, estado)

Equipo(<u>idEquipo</u>, nombre)

Estadio(<u>idEstadio</u>, nombre, pais, ciudad)

Usuario(<u>mail</u>, nombre, apellido, FK_tipoDocumento, numeroDocumento, pais, localidad, calle, numeroDireccion, perfilCompleto)

TelefonosUsuario(<b><u>mailUsuario</u></b>, <u>telefono</u>)

Sector(<u>idSector</u>, <b><u>idEstadio</u></b>, nombre, capacidadMaxima)

Partido(<u>idPartido</u>, fecha_hora, FK_idEquipoLocal, FK_idEquipoVisitante)

Partido_Habilitado_Sector(<b><u>idPartido</u></b>, <b><u>idSector</u></b>, <b><u>idEstadio</u></b>, precio)

Administrador(<b><u>mailUsuario</u></b>, fechaAsignacion)

Adm_Administra_Estadio(<b><u>mailAdministrador</u></b>, <b><u>idEstadio</u></b>)

Funcionario(<b><u>mailUsuario</u></b>, numLegajo)

Cliente(<b><u>mailUsuario</u></b>, FK_idEstadoIdentidad, fechaRegistro)

Compra(<u>idCompra</u>, FK_idEstadoCompra, fecha, FK_mailCliente, montoTotal)

Entrada(<u>idEntrada</u>, <b><u>idPartido</u></b>, <b><u>idSector</u></b>, <b><u>idEstadio</u></b>, FK_mailCliente, FK_idEstadoIdentidad, FK_idCompra, codigoGenerado, consumido, FK_mailFuncionario)

Transferencia(<u>id</u>, FK_mailClienteRealiza, FK_mailClienteRecibe, FK_idEntrada, FK_idEstadoTransferencia, fecha)

Funcionario_Valida_Entrada(<b><u>mailFuncionario</u></b>, <b><u>idEntrada</u></b>, <b><u>idPartido</u></b>, <b><u>idSector</u></b>, <b><u>idEstadio</u></b>)