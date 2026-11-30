# Manual de Administración — MatrIcS

**Dirigido a:** Administradores del parqueadero y personal encargado del soporte y mantenimiento del sistema.

---

## 1. Perfiles de usuario y permisos (Qué puede hacer cada rol)

**MatrIcS** separa claramente las funciones diarias de operación y las funciones administrativas para proteger los ingresos y la configuración del parqueadero:

| Acción en el sistema | Operador de Carril y Caja (`OPERADOR`) | Administrador (`ADMINISTRADOR`) |
| :--- | :---: | :---: |
| Iniciar sesión y ver su perfil | Sí | Sí |
| Registrar entradas y salidas de vehículos en el carril | **Sí** | No |
| Confirmar o corregir una placa leída borrosa | **Sí** | No |
| Leer placas automáticamente desde foto o video (OCR) | **Sí** | No |
| Consultar cupos disponibles en tiempo real | Sí | Sí |
| Cobrar en Caja (Efectivo, Datáfono o QR Bre-B) y emitir comprobante | **Sí** | No |
| Consultar historial de accesos y cobros | Sí | Sí |
| Cambiar tarifas de Carros y Motos | No | **Sí** |
| Cambiar horarios de franja Diurna y Nocturna | No | **Sí** |
| Cambiar la capacidad máxima de cupos por tipo de vehículo | No | **Sí** |
| Ajustar el porcentaje mínimo de confianza de lectura automática | No | **Sí** |

### Cuentas iniciales del sistema
Al instalar la base de datos se crean dos cuentas iniciales con contraseñas protegidas (cifradas con `bcrypt`, nunca visibles en texto plano):
- **Administrador:** `admin@parqueadero.local`
- **Operador:** `operador@parqueadero.local`

> **Recomendación de seguridad:** cambie las contraseñas iniciales antes de operar con público real y asigne una cuenta individual a cada operador para saber siempre quién realizó cada cobro o confirmación manual.

---

## 2. Cómo configurar tarifas, horarios y cupos en pantalla

Desde la pestaña **Administración de tarifas y cupos** (solo visible para cuentas con rol `ADMINISTRADOR`), usted controla las reglas comerciales de la sede en una sola pantalla:

1. **Tarifas de carros y motos:**
   - La tarifa **nocturna** siempre debe ser **menor** que la tarifa **diurna**; si ingresa un valor mayor o igual, el sistema lo avisa en rojo y bloquea el botón *Guardar cambios*.
   - Si desea que las **motos ingresen y salgan gratis**, deje `$ 0` tanto en la tarifa diurna como en la nocturna.
   - **Protección de cobros anteriores:** cambiar una tarifa hoy **nunca modifica** los cobros que ya se generaron antes del cambio.
2. **Franjas horarias:** definen qué tarifa se aplica al momento en que entra el vehículo. El **día operativo** corre de `06:00:00` a `05:59:59` del día siguiente (hora oficial de Colombia).
3. **Capacidad de cupos:** use los botones **`-`** y **`+`** para ajustar el total de cupos de carros y motos. Por seguridad, el sistema no permite fijar una capacidad menor al número de vehículos que ya están adentro en ese momento.
4. **Umbral de lectura automática:** porcentaje mínimo (entre `0%` y `100%`, por defecto `80%`) para que la barrera abra sola. Cualquier lectura por debajo de ese porcentaje exige confirmación manual del operador.
5. **Guardado seguro todo-o-nada:** al presionar **Guardar cambios**, todos los ajustes se guardan juntos; si alguna regla falla, no se guarda nada a medias.

![Panel de Administración de Tarifas, Franjas Horarias y Cupos](capturas/08-administracion-tarifas-cupos.png)

---

## 3. Mantenimiento del sistema (Soporte técnico)

### ¿Dónde se escriben los comandos de esta sección?
En esta sección aparecen dos tipos de instrucciones: **comandos de consola** (respaldos, restauración y logs) y **consultas SQL** (auditoría y gestión de usuarios).

- **Para ejecutar comandos de consola (`docker ...`):**
  1. Abra la carpeta **`EJECUTABLE`** del proyecto en el Explorador de Windows.
  2. Haga clic en la barra superior de direcciones de la carpeta, escriba **`powershell`** y presione **Enter** *(se abrirá la consola ya ubicada dentro del proyecto)*.
  3. Pegue el comando correspondiente y presione **Enter**.
- **Para ejecutar consultas SQL (`SELECT`, `INSERT`, `UPDATE`):**
  1. En esa misma ventana de **PowerShell**, abra la consola de PostgreSQL ejecutando:
     ```bash
     docker exec -it parqueadero-db psql -U parqueadero_user -d parqueadero
     ```
  2. Cuando aparezca el indicador **`parqueadero=#`**, pegue la consulta SQL (terminada en `;`) y presione **Enter**. Para salir de la base de datos escriba `\q` y presione **Enter**.
  3. *(Alternativa visual)* También puede abrir **pgAdmin** o **DBeaver**, conectarse a `localhost:5432` (base `parqueadero`) y ejecutar las mismas consultas en la pestaña *Query Tool*.

### 3.1. Cómo hacer una copia de seguridad (Backup) de los datos
Se recomienda realizar un respaldo diario o semanal de la base de datos PostgreSQL para evitar pérdida de información contable o histórica:

```bash
mkdir -p backups
docker exec parqueadero-db pg_dump -U parqueadero_user -d parqueadero -F c -f /tmp/matrics_backup.dump
docker cp parqueadero-db:/tmp/matrics_backup.dump ./backups/matrics_$(date +%Y%m%d_%H%M).dump
```

### 3.2. Cómo restaurar una copia de seguridad
Para recuperar los datos desde un respaldo previo (se recomienda probar la restauración una vez al mes en un equipo de pruebas):

```bash
docker cp ./backups/matrics_YYYYMMDD_HHMM.dump parqueadero-db:/tmp/restore.dump
docker exec parqueadero-db pg_restore -U parqueadero_user -d parqueadero --clean --if-exists /tmp/restore.dump
```

### 3.3. Reinicio limpio en entorno de pruebas
Si desea dejar la base de datos exactamente como recién instalada *(advertencia: borra todos los registros de prueba)*:

```bash
docker compose down -v
docker compose up -d
```

### 3.4. Revisión de registros (Logs) y auditoría de aperturas manuales
- **Revisar registros de funcionamiento:** `docker compose logs --tail=200 backend db`. En servidores productivos se activa rotación automática de archivos (`max-size: 10m`, `max-file: 5`) para evitar llenar el disco.
- **Auditar qué operador confirmó lecturas manuales:**
  ```sql
  SELECT e.fecha_hora, e.placa, e.tipo_evento, e.confianza_lectura, u.email AS operador, e.motivo
  FROM eventos_acceso e
  JOIN usuarios u ON u.id = e.usuario_id
  WHERE e.lectura_manual = TRUE
  ORDER BY e.fecha_hora DESC
  LIMIT 50;
  ```

### 3.5. Crear o desactivar cuentas de usuarios
- **Crear un nuevo operador:**
  ```sql
  INSERT INTO usuarios (rol_id, nombre_completo, email, password_hash)
  SELECT r.id, 'Nombre del Operador', lower('nuevo.operador@parqueadero.local'), crypt('ClaveSegura123*', gen_salt('bf', 10))
  FROM roles r
  WHERE r.nombre = 'OPERADOR';
  ```
- **Desactivar una cuenta sin borrar su historial de turnos:**
  ```sql
  UPDATE usuarios SET activo = FALSE WHERE email = 'nuevo.operador@parqueadero.local';
  ```

### 3.6. Verificación de salud y documentación de servicios (API)
- **Estado del sistema (local):** `GET http://localhost:3000/health` (en la nube: `https://matrics-backend.onrender.com/health`). Debe responder `"status": "ok"` y `"database": "connected"`.
- **Panel técnico de servicios (Swagger / OpenAPI 3.0):** disponible en `http://localhost:3000/api/docs` (y en `https://matrics-backend.onrender.com/api/docs`).

![Documentación interactiva Swagger / OpenAPI de MatrIcS](capturas/10-swagger-openapi.png)
