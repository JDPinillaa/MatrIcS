# Manual de Instalación — MatrIcS

**Versión del aplicativo:** `1.0.1`  
**Dirigido a:** Personas encargadas de poner en marcha el sistema (sin experiencia técnica previa) y personal de soporte o ingeniería que desee replicar el entorno completo.  
**Sistemas operativos compatibles:** Windows 10/11 (64 bits), macOS y Linux.

---

## 1. Forma más rápida de usar MatrIcS (Sin instalar nada)

Si el computador tiene conexión a internet, **no necesita instalar ningún programa**:
1. Abra **Google Chrome**, **Microsoft Edge** o **Firefox**.
2. Escriba en la barra de direcciones: **`https://matrics.vercel.app/`**
3. Espere unos segundos a que cargue la pantalla de inicio de sesión y entre con su correo y contraseña. *(Nota: si el sistema llevaba varios minutos sin uso en la nube gratuita, el primer inicio de sesión puede tardar alrededor de 20–30 segundos mientras se activa el servidor.)*

---

## 2. Cómo instalar y encender MatrIcS en su computador desde cero (Modo Local / Plan B)

Esta opción permite ejecutar todo el parqueadero en su propio PC usando la carpeta **`EJECUTABLE`** entregada con el proyecto, sin depender de internet después de la primera instalación.

### Paso 1: Instalar Docker Desktop (solo se hace una vez)
1. Ingrese a **https://www.docker.com/products/docker-desktop/** y haga clic en **Download for Windows** (o Mac).
2. Abra el archivo descargado y haga clic en **Next / Ok** hasta finalizar.
3. Reinicie el computador si el instalador se lo solicita y luego abra el programa **Docker Desktop** (espere hasta ver el ícono de la ballena verde en la esquina inferior derecha indicando que ya está listo).

### Paso 2: Encender MatrIcS con doble clic
1. Abra la carpeta **`PROYECTO MVP – MATRICS`** → **`EJECUTABLE`**.
2. Haga **doble clic** sobre el archivo **`INICIAR_MATRICS.bat`**.
3. Verá una ventana negra preparando automáticamente la base de datos, el servidor y la página web *(la primera vez tarda entre 2 y 5 minutos mientras descarga los componentes; las siguientes veces arranca en menos de 15 segundos)*.
4. Cuando termine, se abrirá automáticamente su navegador en **`http://localhost:5173`** listo para trabajar.

### Paso 3: Cómo apagar MatrIcS al finalizar
1. Cuando ya no necesite usar el programa, haga **doble clic** en **`DETENER_MATRICS.bat`** dentro de la misma carpeta `EJECUTABLE`.
2. Sus datos (vehículos, pagos, tarifas y cupos) quedan guardados de forma segura para la próxima vez que encienda el sistema.

---

## 3. Tabla de Herramientas y Tecnologías Utilizadas

Esta tabla resume exactamente las herramientas con las que se construyó **MatrIcS**, con su versión exacta y enlace directo de descarga oficial para cualquier equipo técnico que desee replicar el entorno de desarrollo:

| Logo | Herramienta / Lenguaje | Descripción | Versión exacta | Link de Descarga Oficial |
| :---: | :--- | :--- | :--- | :--- |
| `[Logo: nodejs]` | **Node.js** | Entorno de ejecución JavaScript/TypeScript para backend y frontend. | `24.21.0` (LTS ≥ 20) | https://nodejs.org/en/download |
| `[Logo: typescript]` | **TypeScript** | Lenguaje tipado usado tanto en el servidor como en la interfaz web. | `5.9.3` (BE) / `~7.0.2` (FE) | https://www.typescriptlang.org/download |
| `[Logo: nestjs]` | **NestJS** | Framework backend modular por capas con inyección de dependencias. | `11.2.10` | https://nestjs.com/ |
| `[Logo: react]` | **React** | Biblioteca para la interfaz visual de carriles, caja, administración y consultas. | `19.3.1` | https://react.dev/ |
| `[Logo: vite]` | **Vite** | Servidor de desarrollo y empaquetador rápido del frontend web. | `8.3.6` | https://vite.dev/ |
| `[Logo: tailwindcss]` | **Tailwind CSS** | Sistema de estilos visuales limpio y adaptable a distintos monitores. | `4.3.5` | https://tailwindcss.com/ |
| `[Logo: postgresql]` | **PostgreSQL** | Base de datos relacional que garantiza cobros únicos y pagos sin duplicados. | `16` | https://www.postgresql.org/download/ |
| `[Logo: docker]` | **Docker & Docker Compose** | Empaquetado reproducible de base de datos, backend, frontend y OCR. | Engine ≥ 24 / Compose v2 | https://www.docker.com/products/docker-desktop/ |
| `[Logo: swagger]` | **Swagger UI Express** | Documentación interactiva OpenAPI 3.0 de todos los endpoints en `/api/docs`. | `5.0.1` | https://swagger.io/tools/swagger-ui/ |
| `[Logo: jest]` | **Jest + Supertest** | Pruebas unitarias y de integración HTTP del backend (247 pruebas). | `29.7.0` / `7.0.0` | https://jestjs.io/ |
| `[Logo: vitest]` | **Vitest + Oxlint** | Pruebas unitarias (86 pruebas) y verificación estática del frontend. | `5.1.0` / `1.90.0` | https://vitest.dev/ |
| `[Logo: python]` | **Python + FastAPI + FastALPR** | Servicio opcional de lectura automática de placas desde fotos/videos (`YOLOv9 + ONNX`). | Python `3.11` / FastAPI `0.115.6` / FastALPR `0.4.0` | https://www.python.org/downloads/ |
| `[Logo: git]` | **Git** | Control de versiones distribuido bajo flujo GitFlow. | ≥ `2.40` | https://git-scm.com/downloads |
| `[Logo: vscode]` | **Visual Studio Code** | Editor de código utilizado para desarrollo, depuración y documentación. | Última estable | https://code.visualstudio.com/ |
| `[Logo: vercel]` | **Vercel + Render (Despliegue Web)** | Alojamiento gratuito del frontend (`matrics.vercel.app`) y backend (`matrics-backend.onrender.com`). | Servicio gestionado | https://vercel.com/ · https://render.com/ |

---

## 4. Guía Técnica de Configuración (Entorno de Desarrollo)

Si un desarrollador o soporte técnico desea instalar el proyecto manualmente desde el repositorio de GitHub:

### Paso 1: Descargar el código fuente
```bash
git clone https://github.com/JDPinillaa/MatrIcS.git
cd MatrIcS
git checkout main   # versión estable v1.0.1 (o develop para desarrollo)
```

### Paso 2: Configurar los archivos de variables de entorno (`.env`)
Por seguridad el repositorio **no incluye contraseñas reales**; solo plantillas `.env.example`.

1. **Archivo `.env` en la raíz del proyecto:**
   ```bash
   cp .env.example .env
   ```
   Ajuste contraseñas y clave de sesión en `.env`:
   ```dotenv
   POSTGRES_DB=parqueadero
   POSTGRES_USER=parqueadero_user
   POSTGRES_PASSWORD=cambiar_esta_clave
   POSTGRES_PORT=5432

   SEED_ADMIN_PASSWORD=cambiar_clave_admin
   SEED_OPERADOR_PASSWORD=cambiar_clave_operador

   BACKEND_PORT=3000
   JWT_SECRET=clave_aleatoria_de_al_menos_32_caracteres_para_firmar_sesiones
   JWT_EXPIRES_IN=28800

   LPR_MODE=simulator
   OCR_PORT=8000
   OCR_SERVICE_URL=http://lpr-service:8000
   FRONTEND_PORT=5173
   VITE_API_BASE_URL=http://localhost:3000
   ```
2. **Backend (`backend/.env`):** copiar desde `backend/.env.example` (`DB_HOST`, `DB_PORT`, `DB_USER`, `DB_PASSWORD`, `DB_NAME`, `DB_SSL`, `LPR_MODE`, `OCR_SERVICE_URL`).
3. **Frontend (`frontend/.env.local`):** copiar desde `frontend/.env.example` (`VITE_API_BASE_URL=http://localhost:3000`).

### Resumen de puertos locales
| Servicio | Puerto | Dirección local |
| :--- | :---: | :--- |
| Base de datos PostgreSQL 16 | `5432` | `localhost:5432` |
| Servidor Backend NestJS y Swagger | `3000` | `http://localhost:3000` · `http://localhost:3000/api/docs` |
| Aplicación Web Frontend | `5173` | `http://localhost:5173` |
| Lector automático OCR (Opcional) | `8000` | `http://localhost:8000/health` |

---

## 5. Despliegue y Verificación de la Base de Datos

### Opción A — Automática con Docker Compose (Recomendada)
Desde la raíz del proyecto:
```bash
# Enciende PostgreSQL 16 + Backend + Frontend:
docker compose up -d --build

# Opcional: incluir también el servicio de lectura OCR por imagen/video:
docker compose --profile ocr up -d --build
```
Al iniciar sobre un volumen nuevo, PostgreSQL ejecuta automáticamente en orden:
1. **`database/init/01-schema.sql`:** crea la función de día operativo `fn_dia_operativo`, las 10 tablas principales (`roles`, `usuarios`, `sedes`, `tipos_vehiculo`, `franjas_horarias`, `tarifas`, `cupos`, `eventos_acceso`, `cobros`, `pagos`), restricciones e índices.
2. **`database/init/02-seed.sql`:** inserta los roles, tipos de vehículo (`CARRO`, `MOTO`), la `Sede Principal`, horarios (`06:00–18:00` y `18:00–06:00`), tarifas iniciales (`$4.000` / `$2.500` / `$0`), cupos (`50` carros / `30` motos) y las cuentas iniciales cifradas con `bcrypt`.

Para verificar que las tablas y usuarios quedaron creados correctamente:
```bash
docker exec -it parqueadero-db psql -U parqueadero_user -d parqueadero -c "\dt"
docker exec -it parqueadero-db psql -U parqueadero_user -d parqueadero -c "SELECT email, activo FROM usuarios;"
```

### Opción B — PostgreSQL instalado directamente en Windows/Linux (sin Docker)
> Use la consola **`psql`** (versión 15 o superior), porque `02-seed.sql` lee las contraseñas iniciales desde las variables del sistema mediante `\getenv` sin guardar claves en el archivo SQL.

```powershell
$env:SEED_ADMIN_PASSWORD="cambiar_clave_admin"
$env:SEED_OPERADOR_PASSWORD="cambiar_clave_operador"
psql -U postgres -c "CREATE DATABASE parqueadero;"
psql -U postgres -d parqueadero -f database/init/01-schema.sql
psql -U postgres -d parqueadero -f database/init/02-seed.sql
```

---

## 6. Arranque Manual de Backend, Frontend y Pruebas (Desarrollo)

```bash
# 1) Backend NestJS (terminal 1):
cd backend
npm ci
npm run typecheck
npm test
npm run start:dev

# 2) Frontend React + Vite (terminal 2):
cd frontend
npm ci
npm run typecheck
npm run lint
npm test
npm run dev

# 3) Servicio OCR opcional con Python + FastALPR (terminal 3):
cd lpr-service
python -m venv .venv
.\.venv\Scripts\Activate.ps1
pip install -r requirements.txt
uvicorn app.main:app --host 127.0.0.1 --port 8000
```

**Verificación final de funcionamiento:**
- Al abrir **`http://localhost:3000/health`** debe ver `"status": "ok"` y `"database": "connected"`.
- Al abrir **`http://localhost:3000/api/docs`** se despliega la documentación interactiva **Swagger UI**.
- Al abrir **`http://localhost:5173`** aparece la pantalla de inicio de sesión de **MatrIcS**.
