# Manual de Usuario — MatrIcS

**Dirigido a:** Operadores de entrada/salida, cajeros y administradores del parqueadero.  
**No se requieren conocimientos de programación ni de ingeniería.** Siguiendo estos pasos sencillos podrá usar el sistema desde el primer día.

---

## 1. Cómo entrar al programa

Puede usar **MatrIcS** de dos formas:
- **Por internet (la más fácil):** abra Google Chrome, Microsoft Edge o cualquier navegador y escriba en la barra de direcciones: **`https://matrics.vercel.app/`**
- **En el computador del parqueadero (sin internet):** haga doble clic en el archivo **`INICIAR_MATRICS.bat`** dentro de la carpeta `EJECUTABLE` y el navegador abrirá automáticamente **`http://localhost:5173`**.

### Iniciar sesión paso a paso
1. Escriba su **Correo electrónico** (entregado por el administrador del parqueadero).
2. Escriba su **Contraseña** (puede tocar el ícono del ojito si desea ver lo que escribió).
3. Haga clic en el botón negro **Ingresar**.
4. El sistema lo llevará automáticamente a su pantalla de trabajo:
   - Si usted es **Operador / Cajero**, entrará directo al **Carril de entrada/salida** y verá arriba solo las pestañas que necesita (*Carril de entrada/salida*, *Caja de pagos* y *Consultas*).
   - Si usted es **Administrador**, entrará directo a **Administración de tarifas y cupos** y también tendrá acceso a *Consultas*.

![Pantalla de inicio de sesión de MatrIcS](capturas/01-login.png)

---

## 2. Cómo registrar la entrada de un vehículo

1. Haga clic en la pestaña **Carril de entrada/salida** (arriba a la izquierda).
2. En la esquina superior derecha siempre verá cuántos cupos están ocupados y cuántos caben en total (por ejemplo: **Cupos carro 2/50** y **Cupos moto 2/30**).
3. Para ingresar la placa tiene **dos opciones muy simples**:
   - **Opción A — Desde una foto o video:** haga clic en **Seleccionar archivo**, elija la foto del vehículo y presione **Leer con OCR**. El programa leerá la placa automáticamente y llenará la casilla por usted.
   - **Opción B — Escribiéndola manualmente:** digite la placa en el cuadro **Placa detectada** (sin espacios ni guiones, por ejemplo `JNU540` para carro o `XYZ45A` / `MNP78` para moto).
4. Haga clic en el botón negro **Registrar ingreso**.
5. Observe el dibujo de la **Barrera** a la izquierda:
   - **Verde (ABIERTA):** ¡Todo listo! El vehículo puede pasar. El sistema ya descontó 1 cupo, guardó el cobro del día (si aplica) y la barrera volverá a bajarse sola en pocos segundos.
   - **Aviso LLENO:** Ya no quedan cupos libres para ese tipo de vehículo (carro o moto). La barrera no se levanta hasta que salga otro vehículo.
   - **Rojo (CERRADA):** El vehículo ya figura dentro del parqueadero o la foto salió borrosa y requiere su confirmación (ver paso 3).

![Carril de entrada con lectura automática de placa JNU540, cupos en vivo y barrera abierta](capturas/02-carril-ocr-abierta.png)

> **¿Cómo sabe el programa si es carro o moto?** Lo hace solo mirando la placa colombiana: 3 letras y 3 números (`ABC123`) es **Carro**; 3 letras, 2 números y 1 letra (`XYZ45A`) o 3 letras y 2 números (`MNP78`) es **Moto**.

---

## 3. Qué hacer si la cámara lee la placa borrosa (Validación manual)

Cuando una placa está sucia, doblada o mal iluminada, el programa **no levanta la barrera por seguridad** y abre un cuadro naranja pidiéndole a usted que confirme los caracteres.

1. Mire el vehículo y revise la placa sugerida en pantalla.
2. Elija si el vehículo está haciendo un **Ingreso** o una **Salida**.
3. Si alguna letra o número quedó mal leído, corríjalo en la casilla **Placa a confirmar o corregir**.
4. Presione:
   - **Confirmar placa:** si la placa está correcta y desea dejar pasar el vehículo. Su nombre quedará guardado automáticamente como responsable de la confirmación.
   - **Descartar lectura:** si fue una lectura equivocada o una falsa alarma (no registra nada ni abre la barrera).

![Pantalla de validación manual cuando la lectura tiene baja confianza](capturas/03-carril-validacion-manual.png)

---

## 4. Cómo cobrar en Caja y entregar el pase del día

Antes de salir, los conductores de **carro** (y motos si tienen tarifa configurada) pagan en caja una tarifa única válida para toda la jornada operativa (hasta las **05:59 de la mañana del día siguiente**).

1. Haga clic en la pestaña **Caja de pagos**.
2. Busque el vehículo de cualquiera de estas dos maneras:
   - Escriba la placa en **Placa del vehículo** y haga clic en **Buscar cobro**, **o**
   - Haga clic directamente sobre la fila del vehículo en la tabla **Cobros del turno** (parte inferior).
3. Verá en pantalla el valor total a pagar (por ejemplo **$ 4.000**).
4. Seleccione cómo pagará el conductor: **Efectivo**, **Datáfono** o **QR Bre-B**.
   - Si paga en **Efectivo**, escriba cuánto dinero le entregó (por ejemplo `10000`) y el sistema le calcula automáticamente cuánto debe devolver de **Cambio** (`$ 6.000`).
5. Haga clic en el botón negro **Registrar pago**.

![Módulo de Caja de pagos con cobro pendiente y cálculo automático de cambio](capturas/05-caja-cobro-pendiente.png)

6. En pantalla aparecerá el **Comprobante de pago** con el número de recibo y la hora hasta la cual el pase es válido (**05:59:59**). Con ese pase el conductor puede salir y volver a entrar durante la misma jornada sin volver a pagar.

![Comprobante de pago registrado en Caja con pase diario vigente](capturas/06-caja-comprobante-pago.png)

> **Tranquilo si hace doble clic por error:** si presiona *Registrar pago* dos veces seguidas, el programa no cobra dos veces ni duplica el recibo.

---

## 5. Cómo registrar la salida de un vehículo

1. Vuelva a la pestaña **Carril de entrada/salida**.
2. Lea la placa con foto (**Leer con OCR**) o escríbala en **Placa detectada**.
3. Haga clic en el botón **Registrar salida** (el último botón de la columna derecha).
4. El programa revisa automáticamente si el vehículo puede salir:
   - **Si todavía NO ha pagado:** la barrera permanece **CERRADA** con el mensaje *"Cobro pendiente de pago"*. Pídale al conductor que se acerque primero a **Caja de pagos**.

![Barrera cerrada en salida porque el vehículo tiene un cobro pendiente](capturas/04-carril-salida-pendiente.png)

   - **Si YA pagó (o es una moto sin cobro):** la barrera sube a verde (**ABIERTA**) con el mensaje *"Pase diario vigente"* o *"Moto exenta de cobro"*, registra la salida y libera automáticamente 1 cupo en el parqueadero.

![Barrera abierta en salida al validar el pase diario vigente](capturas/07-carril-salida-abierta.png)

---

## 6. Cómo cambiar tarifas, horarios y cupos *(Solo Administrador)*

1. Ingrese con una cuenta de **Administrador** y abra la pestaña **Administración de tarifas y cupos**.
2. Allí puede modificar fácilmente:
   - **Tarifas por tipo de vehículo:** precio de día y de noche para Carros y Motos (si deja `$ 0` en ambas casillas de Moto, las motos quedan gratis).
   - **Franjas horarias:** a qué hora empieza el turno de día (por defecto `06:00 - 18:00`) y el de noche (`18:00 - 06:00`).
   - **Cupos por tipo de vehículo:** use los botones **`-`** y **`+`** para ajustar cuántos carros y motos caben en el parqueadero.
   - **Nivel mínimo de lectura automática:** porcentaje mínimo de seguridad para abrir la barrera sin preguntar al operador (por defecto `80%`).
3. Haga clic en **Guardar cambios** (esquina inferior derecha). Los nuevos precios aplican únicamente a vehículos que entren de ahí en adelante; nunca alteran cobros anteriores.

![Panel de Administración de tarifas, franjas horarias y cupos](capturas/08-administracion-tarifas-cupos.png)

---

## 7. Cómo consultar el historial de entradas, salidas y pagos

1. Haga clic en la pestaña **Consultas** (disponible para Operadores y Administradores).
2. En la parte superior derecha puede alternar entre **Accesos** (todas las entradas y salidas con hora de Colombia) y **Cobros** (todos los pagos pendientes, pagados o exentos).
3. Puede filtrar escribiendo la placa completa o solo una parte (por ejemplo `JNU`), eligiendo una fecha o seleccionando un estado, y luego hacer clic en **Buscar**.

![Pantalla de Consultas mostrando el historial de accesos](capturas/09-consultas-eventos.png)

![Pantalla de Consultas mostrando el historial de cobros del parqueadero](capturas/09b-consultas-cobros.png)

---

## 8. Cómo cerrar sesión al terminar su turno

Cuando termine su jornada, haga clic en el botón **Cerrar sesión** en la esquina superior derecha. Así ninguna otra persona podrá registrar movimientos con su usuario.

---

## 9. Preguntas frecuentes y solución rápida de problemas

| Situación o mensaje en pantalla | ¿Por qué ocurre? | ¿Cómo solucionarlo? |
| :--- | :--- | :--- |
| **"Formato de placa inválido"** | La placa tiene espacios, guiones o le faltan/sobran caracteres. | Escríbala sin guiones ni espacios: 3 letras + 3 números para carro (`ABC123`) o 3 letras + 2 números (+ letra opcional) para moto (`XYZ45A` o `MNP78`). |
| **La barrera de entrada dice "LLENO"** | Ya se ocuparon todos los cupos disponibles para carros o para motos. | Espere a que salga un vehículo del mismo tipo o avise al administrador si necesita ampliar la capacidad. |
| **La barrera de salida dice "Cobro pendiente de pago"** | El conductor intenta salir sin haber pagado todavía en caja. | Indíquele pasar por **Caja de pagos**, registre el pago y vuelva a presionar **Registrar salida**. |
| **La barrera dice que la placa ya ingresó** | Ese vehículo ya tiene una entrada activa sin salida registrada. | Verifique en **Consultas** si ya estaba dentro; si ya había salido antes, registre primero su salida. |
| **La barrera se detiene y abre el cuadro naranja** | La lectura de la placa tuvo poca claridad (debajo del porcentaje mínimo). | Verifique visualmente la placa, corríjala si es necesario y presione **Confirmar placa** (o **Descartar lectura** si fue un error). |
| **No me deja guardar una nueva tarifa nocturna** | Por regla del parqueadero, la tarifa de noche siempre debe ser más económica que la de día. | Ingrese un valor nocturno menor al diurno (o `$ 0` en ambos campos si desea dejar motos sin cobro). |
| **Aparece aviso "Sin conexión con el servidor"** | Se perdió temporalmente internet o el programa local está apagado. | Si usa la versión web espere unos segundos y toque **Reintentar**; si usa la versión local verifique que la ventana de `INICIAR_MATRICS.bat` esté abierta. |
| **No veo la pestaña de Administración** | Su cuenta tiene permiso de **Operador** (solo carril, caja y consultas). | Si necesita cambiar tarifas o cupos, cierre sesión e ingrese con una cuenta de **Administrador**. |
| **Presioné "Registrar pago" dos veces sin querer** | Doble clic accidental al cobrar en caja. | No ocurre ningún problema: el programa protege el cobro y nunca factura ni cobra dos veces. |
