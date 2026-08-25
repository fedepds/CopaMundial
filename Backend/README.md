# Backend — Obligatorio BDD2

API REST en Python + Flask conectada a MySQL, con autenticación via Auth0 y JWT.

## Requisitos

- Python 3.11+
- MySQL 8+

## Instalación

```bash
python -m venv .venv
source .venv/bin/activate       # Windows: .venv\Scripts\activate
pip install -r requirements.txt
```

## Configuración

```bash
cp .env.example .env
```

Variables requeridas en `.env`:

| Variable | Descripción |
|---|---|
| `DB_HOST` | Host de MySQL (ej. `localhost`) |
| `DB_PORT` | Puerto de MySQL (default `3306`) |
| `DB_USER` | Usuario de MySQL |
| `DB_PASSWORD` | Contraseña de MySQL |
| `DB_NAME` | Nombre de la base de datos |
| `JWT_SECRET_KEY` | Clave secreta para firmar los JWT |
| `AUTH0_DOMAIN` | Dominio de tu tenant en Auth0 |
| `AUTH0_CLIENT_ID` | Client ID de la app en Auth0 |
| `AUTH0_CLIENT_SECRET` | Client Secret de la app en Auth0 |
| `AUTH0_SECRET` | Clave para cifrar las cookies de sesión |
| `APP_BASE_URL` | URL base del backend (ej. `http://localhost:5000`) |
| `FRONTEND_URL` | URL del frontend (ej. `http://localhost:5173`) |

## Correr el servidor

```bash
python app.py
```

Queda disponible en `http://localhost:5000`.

## Tests

**Unitarios** (sin base de datos):
```bash
pytest tests/unit/
```

**Integración** (requieren MySQL corriendo con la base de datos de test):
```bash
pytest tests/integration/
```

**Todos:**
```bash
pytest
```

Por defecto los tests de integración usan una base de datos llamada `obligatorio_test`. Se puede cambiar con la variable de entorno `TEST_DB_NAME`.

---

## Endpoints

### Auth — `/auth`

| Método | Ruta | Descripción | Auth |
|---|---|---|---|
| `GET` | `/login` | Inicia el flujo OAuth con Auth0 | — |
| `GET` | `/callback` | Callback OAuth, emite JWT | — |
| `GET` | `/logout` | Cierra sesión en Auth0 | — |
| `GET` | `/auth/perfil` | Devuelve el perfil del usuario | JWT |
| `PUT` | `/auth/perfil` | Completa el perfil del cliente | JWT (cliente) |
| `GET` | `/auth/tipos-documento` | Lista los tipos de documento | — |

### Partidos — `/partidos`

| Método | Ruta | Descripción | Auth |
|---|---|---|---|
| `GET` | `/partidos/` | Lista los próximos partidos con entradas disponibles | — |
| `GET` | `/partidos/<id>` | Detalle de un partido y sus sectores | — |

### Entradas — `/entradas`

| Método | Ruta | Descripción | Auth |
|---|---|---|---|
| `GET` | `/entradas/` | Entradas del cliente autenticado | JWT (cliente) |
| `GET` | `/entradas/compras` | Historial de compras | JWT (cliente) |
| `POST` | `/entradas/comprar` | Compra entradas para un partido | JWT (cliente) |
| `GET` | `/entradas/transferencias` | Transferencias del cliente | JWT (cliente) |
| `GET` | `/entradas/transferencias/pendientes` | Transferencias pendientes de aceptar | JWT (cliente) |
| `POST` | `/entradas/transferir` | Inicia una transferencia | JWT (cliente) |
| `POST` | `/entradas/transferencias/<id>/aceptar` | Acepta una transferencia recibida | JWT (cliente) |
| `POST` | `/entradas/transferencias/<id>/rechazar` | Rechaza una transferencia recibida | JWT (cliente) |
| `POST` | `/entradas/validar` | Valida una entrada en la puerta | JWT (funcionario) |

### Admin — `/admin`

| Método | Ruta | Descripción | Auth |
|---|---|---|---|
| `GET` | `/admin/estadios` | Estadios asignados al administrador | JWT (admin) |
| `GET` | `/admin/estadios/<id>/sectores` | Sectores de un estadio | JWT (admin) |
| `PUT` | `/admin/estadios/<id>/sectores/<id>` | Modifica capacidad de un sector | JWT (admin) |
| `GET` | `/admin/equipos` | Lista todos los equipos | JWT (admin) |
| `GET` | `/admin/partidos` | Partidos de los estadios del admin | JWT (admin) |
| `GET` | `/admin/partidos/<id>` | Detalle de un partido | JWT (admin) |
| `POST` | `/admin/partidos` | Crea un partido con sectores y entradas | JWT (admin) |
| `PUT` | `/admin/partidos/<id>` | Modifica fecha, equipos o precios | JWT (admin) |
| `DELETE` | `/admin/partidos/<id>` | Elimina un partido sin entradas vendidas | JWT (admin) |

### Estadísticas — `/estadisticas`

| Método | Ruta | Descripción | Auth |
|---|---|---|---|
| `GET` | `/estadisticas/mayores-compradores` | Clientes con más compras | JWT (admin) |
| `GET` | `/estadisticas/eventos-mas-vendidos` | Partidos con más entradas vendidas | JWT (admin) |
| `GET` | `/estadisticas/recaudacion-eventos` | Recaudación por partido | JWT (admin) |
