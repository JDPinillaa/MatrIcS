# Manual de Usuario — MatrIcS (MVP Parqueadero LPR)

**Audiencia:** Operadores de carril/caja y Administradores del parqueadero.  

---

## 1. Acceso al Sistema (Inicio de Sesión)

1. Abre el navegador web e ingresa a la URL del sistema (`http://localhost:5173` en entorno local).
2. En la pantalla **Iniciar sesión**, digita tu **Correo electrónico** y **Contraseña** asignados según tu rol (`OPERADOR` o `ADMINISTRADOR`).
3. Haz clic en **Ingresar**. Si tus credenciales son válidas, el sistema te redirige automáticamente al panel correspondiente a tu rol (**Carril de entrada/salida** para `OPERADOR`; **Administración de tarifas y cupos** para `ADMINISTRADOR`) y muestra en la barra de navegación superior únicamente los módulos autorizados para tu perfil.

![Pantalla de inicio de sesión de MatrIcS](capturas/01-login.png)

---

## 2. Guía de Uso Paso a Paso

### 2.1. Carril de Entrada (Ingreso por Placa, OCR y Control de Cupos)
1. En la barra de navegación superior, selecciona **Carril de entrada/salida**. En la esquina superior derecha verás en vivo los indicadores **Cupos carro** y **Cupos moto** (`ocupados/capacidad`).
2. Puedes ingresar una lectura de dos formas:
   - **Desde foto o video (OCR `FastALPR` / `HU-09`):** carga una imagen (`.jpg`, `.jfif`, `.png`, `.webp`) o video (`.mp4`, `.webm`, `.mov`) y haz clic en **Leer con OCR** para completar automáticamente la placa y el nivel de confianza.
   - **Desde el simulador:** digita directamente la placa y su porcentaje de confianza.
3. El sistema clasifica automáticamente el vehículo según el formato colombiano:
   - **CARRO:** 3 letras y 3 números (ej. `ABC123`).
   - **MOTO:** 3 letras, 2 números y 1 letra (ej. `XYZ45A`) o 3 letras y 2 números (ej. `MNP78`).
4. Verifica el indicador visual de la **Barrera Simulada**:
   - **ABIERTA (verde):** había cupo disponible, la placa no tenía un ingreso activo previo y la confianza fue suficiente. Se descontó 1 cupo, se registró el ingreso (y el cobro diario si aplica) y la barrera vuelve a cerrarse automáticamente tras `4,5 s`.
   - **LLENO (alerta):** no quedan cupos disponibles para ese tipo de vehículo. La barrera permanece cerrada y no se registra el ingreso.
   - **CERRADA (rojo):** la lectura requiere validación manual, la placa ya registra un ingreso activo (anti-passback) o fue rechazada.

![Carril de entrada con lectura OCR FastALPR (JNU540, 99.76%), cupos en vivo y barrera ABIERTA](capturas/02-carril-ocr-abierta.png)

### 2.2. Validación y Digitación Manual por Baja Confianza
1. Si la lectura llega con una confianza **inferior al umbral configurado** (por defecto `80%`), la barrera permanece **CERRADA** y se habilita el panel de validación manual.
2. Selecciona el **Movimiento a confirmar** (**Ingreso** o **Salida**), revisa o corrige la placa sugerida y elige una acción:
   - **Confirmar placa:** valida el formato, anti-passback/ingreso activo y cupo o pago, abre la barrera si corresponde y guarda el evento marcado como **`LECTURA_MANUAL`** con tu usuario autenticado.
   - **Descartar lectura:** cancela la operación si se trató de un falso positivo.

![Flujo de validación manual de placa con confianza inferior al umbral configurado (60% < 80%)](capturas/03-carril-validacion-manual.png)

### 2.3. Caja de Pagos (Efectivo, Datáfono, QR Bre-B y Pase Diario)
1. En la barra de navegación superior, abre **Caja de pagos**.
2. Digita la placa del vehículo (o haz clic directamente sobre un cobro **Pendiente** en la tabla *Cobros del turno*) para consultar su cobro **PENDIENTE** (incluyendo vehículos que hayan pernoctado tras las `06:00 AM`).
3. Elige el método de pago (**Efectivo**, **Datáfono** o **QR Bre-B**; en efectivo ingresa el valor recibido para calcular automáticamente el cambio) y haz clic en **Registrar pago**.
4. El cobro pasa a estado **PAGADO** y queda habilitado un **pase vigente hasta las `05:59:59`** del día operativo: el vehículo puede salir y volver a entrar en la misma sede sin generar un cobro nuevo.
5. Si presionas el botón de pago dos veces por error, el sistema es **idempotente**: no duplica el registro ni cobra dos veces.

![Módulo de Caja de Pagos con cálculo automático de cambio en efectivo](capturas/05-caja-cobro-pendiente.png)

![Comprobante de pago registrado en Caja con pase diario vigente hasta las 05:59:59](capturas/06-caja-comprobante-pago.png)

### 2.4. Carril de Salida (Verificación de Ingreso Activo, Cobro y Apertura)
1. En el carril de salida, ingresa o captura con OCR la placa del vehículo que desea retirarse y haz clic en **Registrar salida**.
2. El sistema verifica primero que el vehículo tenga un ingreso activo en la sede y luego revisa el estado de su cobro (del día operativo en curso o de pernocta pendiente):
   - **Moto exenta (`$0`) o vehículo sin cobro pendiente:** la barrera cambia a **ABIERTA** (*"Barrera Abierta: Moto exenta de cobro"*), registra la salida y libera 1 cupo.
   - **Carro con cobro `PAGADO`:** la barrera cambia a **ABIERTA** (*"Barrera Abierta: Pase diario vigente"*), registra la salida y libera 1 cupo.
   - **Carro con cobro `PENDIENTE`:** la barrera permanece **CERRADA** (*"Barrera Cerrada: Cobro pendiente de pago"*), no registra salida y no libera cupo hasta que pague en caja.
   - **Vehículo sin ingreso activo:** la barrera permanece **CERRADA** informando que la placa no figura dentro de la sede.

![Carril de salida con barrera CERRADA por cobro pendiente de pago](capturas/04-carril-salida-pendiente.png)

![Carril de salida con barrera ABIERTA al validar pase diario vigente](capturas/07-carril-salida-abierta.png)

### 2.5. Administración de Tarifas, Franjas y Cupos *(Solo Administrador)*
1. Ingresa con rol **ADMINISTRADOR** y selecciona **Administración de tarifas y cupos**.
2. Modifica las tarifas diurna y nocturna de carros, la tarifa de motos (`$0` para exención o valor positivo), los horarios de franja, el umbral de confianza o los cupos máximos.
3. Haz clic en **Guardar**. El sistema impedirá guardar si la tarifa nocturna es mayor o igual que la diurna (para tarifas positivas) o si ingresas cupos negativos.

![Panel de Administración de tarifas, franjas horarias y cupos por sede](capturas/08-administracion-tarifas-cupos.png)

### 2.6. Consultas e Historial
1. Selecciona **Consultas** en el menú principal.
2. Alterna entre la pestaña **Eventos de acceso** y **Cobros generados**.
3. Filtra por **placa** (búsqueda total o parcial), **fecha / día operativo** y **estado** (`PENDIENTE`, `PAGADO`, `EXENTO`) o **modo de captura** (`AUTOMATICA`, `LECTURA_MANUAL`).

![Pantalla de Consultas — Historial de eventos de acceso con hora local de Colombia](capturas/09-consultas-eventos.png)

![Pantalla de Consultas — Historial de cobros generados por día operativo](capturas/09b-consultas-cobros.png)

---

## 3. Solución de Problemas (Preguntas Frecuentes)

| Problema / Mensaje en pantalla | Causa probable | Cómo resolverlo |
| :--- | :--- | :--- |
| **"Formato de placa inválido"** | La placa tiene espacios, guiones o no cumple `AAA123`, `AAA12A` ni `AAA12`. | Verifica que tenga 3 letras seguidas de 3 dígitos (carro) o 3 letras + 2 dígitos (+ letra opcional) para moto, sin guiones. |
| **La barrera de entrada muestra "LLENO"** | Los cupos disponibles para ese tipo de vehículo (`CARRO` o `MOTO`) llegaron a `0`. | Espera a que salga un vehículo del mismo tipo o solicita al administrador ajustar la capacidad en Administración. |
| **La barrera de salida no abre ("Cobro pendiente de pago")** | El vehículo tiene un cobro en estado `PENDIENTE` para el día operativo en curso. | Dirige al conductor a **Caja de pagos**, registra el pago en efectivo y vuelve a leer la placa en salida. |
| **La barrera se queda cerrada pidiendo validación manual** | La confianza de la lectura LPR fue inferior al umbral configurado (ej. `60% < 80%`). | Revisa la placa en pantalla, corrígela si es necesario y haz clic en **Confirmar** (o **Descartar** si fue un falso positivo). |
| **"La tarifa nocturna debe ser menor que la diurna"** | La tarifa nocturna ingresada es mayor o igual que la diurna: el campo se marca en rojo, el botón **Guardar** se deshabilita y la barra inferior muestra "Revisa las tarifas marcadas". | Ingresa un valor nocturno menor al diurno (o `$0` en ambas solo para motos exentas). |
| **Aviso superior "Backend sin conexión"** | El servidor API (`localhost:3000`) está apagado o la red local se interrumpió. | Verifica que el backend esté corriendo (`npm run start:dev`) y haz clic en **Reintentar**. |
| **"Acceso denegado (403 Forbidden)"** | Intentaste acceder a una función exclusiva de `ADMINISTRADOR` usando una cuenta de `OPERADOR`. | Cierra sesión e ingresa con una cuenta con rol `ADMINISTRADOR`. |
| **Presioné "Registrar pago" dos veces por accidente** | Doble clic o reintento de red sobre el mismo cobro. | No te preocupes: el pago es **idempotente** y el sistema solo registra una transacción y devuelve el recibo vigente. |
