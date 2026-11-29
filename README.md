# IEP Frontend

Interfaz web de la API de gestión de la iglesia (`../backend`). **El backend manda**: cada pantalla
corresponde a un endpoint de `/api/v1`, y el menú y los botones se muestran según los permisos que
devuelve `GET /login/perfil`.

**Stack:** React 17 · MUI 5 · React Router 6 · Axios

## Puesta en marcha

```bash
npm install                 # .npmrc ya activa legacy-peer-deps
cp .env.example .env        # opcional: URL de la API
npm start                   # http://localhost:3000
```

| Variable | Por defecto | Descripción |
|---|---|---|
| `REACT_APP_API_URL` | `http://localhost:9000/api/v1` | URL base de la API. |

En el backend, `CORS_ORIGINS` debe incluir el origen del frontend (`http://localhost:3000`).

## Cómo está organizado

```
src/
├── api/cliente.js          Axios con el token JWT, cierre de sesión en 401 y mensajes de error del backend
├── contexts/AuthContext.js Login, perfil, cambio de contraseña y `puede(modulo, accion)`
├── config/
│   ├── recursos.js         Cada recurso CRUD: URL, columnas, campos (según los esquemas Joi), filtros,
│   │                       acciones (anular, restaurar, programa...) y listas anidadas (integrantes...)
│   ├── consultas.js        Reportes y consultas de solo lectura (padrón, reportes financieros, calendario...)
│   └── opciones.js         Valores permitidos (enums) copiados de los modelos del backend
├── components/crud/        Página CRUD genérica, formulario, tabla, sublistas y vista de resultados
├── layouts/dashboard/      Menú lateral (filtrado por permisos) y barra superior
└── pages/                  Login, Inicio, Recurso (/dashboard/r/:clave), Consulta (/dashboard/c/:clave)
```

### Rutas

| Ruta | Qué muestra |
|---|---|
| `/login` | Inicio de sesión (`POST /login`). |
| `/dashboard/contrasena` | Cambio de contraseña; obligatorio si `login_inicial` es `true`. |
| `/dashboard/inicio` | Indicadores según los permisos del usuario. |
| `/dashboard/r/<clave>` | CRUD de un recurso de `config/recursos.js`. |
| `/dashboard/c/<clave>` | Consulta o reporte de `config/consultas.js`. |

### Agregar o cambiar algo cuando cambia el backend

1. **Campo nuevo en un recurso:** agrégalo a `campos` (y a `columnas` si se debe ver) en `config/recursos.js`.
2. **Valor nuevo de un enum:** agrégalo en `config/opciones.js`.
3. **Endpoint CRUD nuevo:** una entrada en `RECURSOS` con su `modulo` de permisos, y su enlace en
   `layouts/dashboard/SidebarConfig.js`.
4. **Reporte nuevo:** una entrada en `CONSULTAS` y su enlace en el menú.

Convenciones que respeta el frontend:

- Las fechas se envían en hora de Perú (`AAAA-MM-DDT00:00:00-05:00`); los filtros `desde`/`hasta` van como `AAAA-MM-DD`.
- Al editar solo se envían los campos que cambiaron (los esquemas de actualización del backend son parciales).
- Actas y movimientos financieros no se borran: se **anulan** con motivo.
- El estado de un miembro cambia con su **historial de membresía**, no se edita a mano.
