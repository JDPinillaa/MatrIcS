# DOCUMENTO DE ANÁLISIS — SISTEMA DE PARQUEADERO AUTOMATIZADO POR LECTURA DE PLACAS (MatrIcS MVP)

**Institución:** Universidad Autónoma de Manizales (UAM) · Facultad de Ingeniería · Ingeniería de Software II  
**Aplicación web desplegada:** [https://matrics.vercel.app/](https://matrics.vercel.app/) · **API / Swagger:** [https://matrics-backend.onrender.com/api/docs](https://matrics-backend.onrender.com/api/docs)

---

## A. Definición del Proyecto

### A.1. Introducción

El control manual de ingreso, liquidación y salida en parqueaderos produce congestión en horas pico, errores de digitación en placas, inconsistencias de caja y falta de trazabilidad sobre el aforo real. **MatrIcS** es un Producto Mínimo Viable (MVP) que automatiza la operación integral de un parqueadero a partir de la lectura de placas (LPR), clasificando vehículos colombianos (`CARRO` / `MOTO`), controlando cupos en tiempo real, generando un cobro único por día operativo (`06:00` a `05:59`), registrando pagos en efectivo idempotentes con pase diario y condicionando la apertura de la barrera simulada al estado del cobro.

### A.2. Oportunidad de Negocio

Los parqueaderos urbanos e institucionales necesitan agilizar los carriles de acceso, impedir cobros duplicados o alteraciones de tarifa sobre transacciones pasadas y contar con auditoría de cada intervención manual. Construir un MVP funcional de costo cero —operativo 100% en entorno local y diseñado con principios SOLID y patrones de diseño— permite validar el flujo de punta a punta hoy y escalar limpiamente hacia múltiples sedes, OCR en tiempo real y pagos electrónicos en producción.

### A.3. Declaración de Visión

Construir una plataforma modular, confiable y auditable de gestión vehicular por lectura de placas capaz de operar sin costos de licenciamiento ni dependencia obligatoria de hardware físico (Plan B local garantizado), y estructurada arquitectónicamente para evolucionar sin reescrituras hacia una infraestructura cloud distribuida con múltiples sedes y cumplimiento normativo colombiano.

### A.4. Stakeholders (Partes Interesadas)


| Stakeholder                              | Rol / Interés en el Sistema                                                                                                               |
| :---------------------------------------- | :----------------------------------------------------------------------------------------------------------------------------------------- |
| **Operador de Carril y Caja**            | Controla ingresos y salidas, valida manualmente placas con baja confianza, cobra en efectivo de forma idempotente y consulta movimientos. |
| **Administrador del Parqueadero**        | Configura tarifas (diurna, nocturna, motos), franjas horarias, cupos y umbral de confianza; supervisa auditoría e historial.              |
| **Conductores (Usuarios finales)**       | Obtienen ingreso/salida ágil, un único cobro por día operativo y pase de reingreso vigente hasta las `05:59:59`.                          |
| **Equipo de Desarrollo / Docente (UAM)** | Responsables de la calidad de ingeniería (SOLID, patrones, Clean Code, pruebas unitarias, Scrum y GitFlow).                               |


---

## B. Alcance y Requisitos

### B.1. Visión General

1. **Ingreso y clasificación (`F-01`, `F-02`, `F-07`):** lectura de placa y confianza, clasificación colombiana (`AAA123` carro; `AAA12A` o `AAA12` moto), validación de cupos con reserva atómica y apertura de barrera simulada.
2. **Validación manual (`F-06`):** pausa automática cuando la confianza está por debajo del umbral configurado, dejando trazabilidad `LECTURA_MANUAL` y usuario responsable.
3. **Cobro por día operativo (`F-03`):** liquidación única por `(placa, sede, día operativo 06:00–05:59)` respaldada por restricción `UNIQUE` en PostgreSQL y tarifa histórica inmutable (`RN-07`).
4. **Caja y pago idempotente (`F-04`):** pago en efectivo protegido por llave única de idempotencia, habilitando pase diario vigente hasta `05:59:59` (`RN-03`).
5. **Control de salida (`F-05`):** validación de estado del cobro (`RN-06`) mediante patrón `State`, apertura o bloqueo explícito de barrera y liberación atómica de cupo.
6. **Administración, consultas y seguridad (`F-08`, `F-09`, `F-10`):** parametrización protegida por rol (`ADMINISTRADOR`/`OPERADOR`), filtros de historial y contrato opcional de reconocimiento OCR (`HU-09`).

### B.2. Beneficios

- Cero cobros duplicados por día operativo (`uq_cobros_placa_sede_dia`) y cero pagos duplicados (`uq_pagos_llave_idempotencia`, `uq_pagos_cobro`).
- Trazabilidad auditable de intervenciones manuales (`ck_eventos_manual_con_usuario`).
- Protección de ingresos históricos ante cambios posteriores de tarifas (`RN-07`).
- Despliegue reproducible de costo cero con Plan B 100% local.

### B.3. Alcance del MVP

- **Incluido en el MVP:** `F-01` a `F-10`, pruebas unitarias y de integración (`Jest` y `Vitest`), Swagger UI interactivo (`/api/docs`), pipeline CI en GitHub Actions, alerta anti-passback (impide doble ingreso activo y salida sin ingreso), adaptador opcional OCR real con `FastALPR` (`YOLOv9 + fast-plate-ocr` ONNX) y fallback Plan B (`HU-09`), e interfaz definida de facturación electrónica DIAN (`IElectronicInvoicingPort`).
- **Fuera del alcance ejecutable del MVP:** hardware físico de cámaras LPR/barreras reales, emisión tributaria productiva DIAN (solo interfaz), pasarela de pagos con dinero real y despliegue productivo multi-sede en vivo (cubierto en `docs/PROPUESTA_INFRAESTRUCTURA_PRODUCCION.md`).

### B.4. Restricciones

- **Costo cero** en el MVP y **Plan B local obligatorio** para la sustentación.
- **Hardware simulado** (lector de placas y barrera visual).
- **Calidad de ingeniería:** aplicación demostrable en código de los 5 principios SOLID, mínimo 3 patrones de diseño, Scrum, GitFlow estricto y pruebas unitarias.
- **Normativa:** protección de datos personales (Ley 1581 de 2012 de Colombia) y prohibición de uso de IA para generar diagramas UML/MER.

### B.5. Requisitos Funcionales (RF)


| ID        | Nombre                                     | Descripción resumida                                                                                                          | Trazabilidad             |
| :--------- | :------------------------------------------ | :----------------------------------------------------------------------------------------------------------------------------- | :------------------------ |
| **RF-01** | Autenticación y roles                      | Inicio de sesión con contraseñas cifradas (`bcrypt`) y control de acceso `OPERADOR` / `ADMINISTRADOR` (`401`/`403`).          | F-10 / HU-01             |
| **RF-02** | Administración de tarifas, franjas y cupos | Configuración de tarifas (`RN-01` moto `$0`, `RN-02` nocturna < diurna), franjas horarias, umbral y cupos `>= 0`.             | F-08 / HU-02             |
| **RF-03** | Ingreso, clasificación y cupos             | Lectura de placa + confianza, clasificación (`AAA123` carro; `AAA12A`/`AAA12` moto), reserva atómica de cupo o aviso `LLENO`. | F-01, F-02, F-07 / HU-03 |
| **RF-04** | Validación y digitación manual             | Pausa cuando `confianza < umbral` para confirmar, corregir o descartar lectura, marcando `LECTURA_MANUAL`.                    | F-06 / HU-04             |
| **RF-05** | Generación de cobro diario                 | Cobro único por `(placa, sede, día operativo 06:00–05:59)` guardando tarifa y franja históricas (`RN-07`).                    | F-03, S-02 / HU-05       |
| **RF-06** | Registro de pago idempotente               | Pago en efectivo en caja sin duplicaciones, emitiendo pase vigente hasta `05:59:59` (`RN-03`).                                | F-04, RN-03 / HU-06      |
| **RF-07** | Control de salida y barrera                | Apertura condicionada a cobro `PAGADO` o exento (`RN-06`), mensaje explícito y liberación atómica de cupo.                    | F-05, RN-06 / HU-07      |
| **RF-08** | Consulta e historial filtrado              | Listado de eventos y cobros con filtros por placa, fecha/día operativo y estado/tipo/modo.                                    | F-09 / HU-08             |
| **RF-09** | Reconocimiento LPR/OCR *(Opcional)*        | Extracción de placa y confianza desde imagen vía `FastApiOcrAdapter` intercambiable por simulador (`LprReaderFactory`).       | Opcional / HU-09         |


### B.6. Requisitos No Funcionales (RNF)


| ID         | Categoría              | Descripción                                                                                                                                       | Trazabilidad   |
| :---------- | :---------------------- | :------------------------------------------------------------------------------------------------------------------------------------------------- | :-------------- |
| **RNF-01** | Arquitectura en capas  | Separación en `domain`, `application`, `infrastructure` y `presentation`.                                                                         | TT-01, TT-03   |
| **RNF-02** | Integridad de datos    | PostgreSQL 16 con `uq_cobros_placa_sede_dia`, `uq_pagos_llave_idempotencia`, `ck_*` y `docker-compose.yml`.                                       | TT-02          |
| **RNF-03** | API y errores          | NestJS con Swagger UI (`/api/docs`), `/health` y `GlobalExceptionFilter` (`400/401/403/404/409/500`) con traducción segura de errores PostgreSQL. | TT-03          |
| **RNF-04** | Frontend y resiliencia | React + Vite + Tailwind con `BarrierIndicator`, cliente HTTP centralizado y manejo controlado de backend offline.                                 | TT-04          |
| **RNF-05** | Principios SOLID       | Aplicación verificable en código real de `S`, `O`, `L`, `I`, `D`.                                                                                 | Guía III Corte |
| **RNF-06** | Patrones de diseño     | Implementados en código: `Strategy`, `Chain of Responsibility`, `State`, `Adapter`, `Factory` y `Repository`.                                     | Guía III Corte |
| **RNF-07** | GitFlow y CI           | Ramas `main`, `develop`, `feature/*`, `release/1.0.0` (tag `v1.0.0`), PRs revisados y workflow `.github/workflows/ci.yml`.                        | Guía III Corte |
| **RNF-08** | Pruebas automatizadas  | Suites ejecutables por CLI en Jest (Backend) y Vitest (Frontend).                                                                                 | Guía III Corte |
| **RNF-09** | Seguridad y privacidad | Hash `bcrypt`, cero secretos versionados (`.env.example`) y alineación con Ley 1581 de 2012.                                                      | Guía III Corte |


### B.7. Reglas de Negocio y Supuestos

#### Reglas de Negocio (`RN-01` a `RN-07`)

- **RN-01 (Exención configurable para motocicletas):** Las motos tienen una tarifa por defecto de `$0` (exentas de cobro), aunque este valor es configurable por el administrador.
- **RN-02 (Jerarquía entre tarifa diurna y nocturna):** La tarifa nocturna debe ser estrictamente menor que la tarifa diurna para un mismo tipo de vehículo; el sistema debe rechazar configuraciones donde la tarifa nocturna sea mayor o igual a la diurna.
- **RN-03 (Vigencia de pase diario por pago):** Al registrar el pago de un cobro, el vehículo obtiene un pase vigente hasta el cierre del día operativo actual (`05:59:59`), permitiéndole salir y volver a ingresar durante esa misma jornada sin generar un nuevo cobro.
- **RN-04 (Liquidación por franja horaria de ingreso):** El valor del cobro para vehículos sujetos a tarifa (como carros) se determina como tarifa plana según la franja horaria (diurna o nocturna) vigente al momento del ingreso.
- **RN-05 (Cobro único por día operativo):** Solo se genera un único cobro por combinación de `(placa, sede, día operativo)`. Si un vehículo ya tiene un cobro generado o pagado en el día operativo en curso, un reingreso no crea una nueva obligación de pago.
- **RN-06 (Condición de apertura en salida):** La barrera del carril de salida se abre únicamente si el vehículo no tiene cobro exigible (por ejemplo, moto en `$0`) o si el cobro del día operativo actual se encuentra en estado `PAGADO`.
- **RN-07 (Inmutabilidad histórica de tarifas):** Cada cobro debe almacenar una copia del valor de la tarifa con la que fue liquidado en ese momento, garantizando que modificaciones futuras de precios por parte del administrador no alteren los cobros ya generados.

#### Supuestos Operativos (`S-01` a `S-07`)

- **S-01 (Alcance de tipos de vehículos e identificación por placa):** El sistema opera en el MVP con dos categorías principales de vehículos (`CARRO` y `MOTO`), clasificados determinísticamente según el formato de placa colombiana (`AAA123` para carro y `AAA12A` / formato antiguo `AAA12` para moto).
- **S-02 (Definición de día operativo):** El día operativo del parqueadero no sigue el día calendario (`00:00` a `23:59`), sino que inicia a las `06:00:00` de un día y finaliza a las `05:59:59` del día siguiente (`America/Bogota`).
- **S-03 (Modelado de cobro por jornada):** El esquema de cobro se basa en una tarifa única por día operativo (pase diario según franja de entrada) y no en liquidación por minutos, horas o fracciones de tiempo.
- **S-04 (Operación de una única sede en el MVP):** Aunque el modelo de datos contempla el identificador de sede para escalabilidad futura, el alcance obligatorio del MVP opera bajo una sede principal con un carril de entrada y un carril de salida.
- **S-05 (Umbral de confianza para lectura automática):** Se asume que todo sensor o motor LPR entrega un porcentaje de confianza junto con la placa; lecturas iguales o superiores al umbral configurado se procesan automáticamente, mientras que lecturas inferiores requieren validación o digitación manual del operador.
- **S-06 (Disponibilidad independiente de cupos):** La capacidad máxima y el control de ocupación del parqueadero se gestionan de forma independiente por tipo de vehículo (cupos exclusivos para carros y cupos exclusivos para motos).
- **S-07 (Simulación de dispositivos físicos y servicios externos):** Se asume que en el entorno del MVP los componentes físicos (cámara LPR y barrera electromecánica) y externos (pasarela de pagos y facturación electrónica) se reemplazan por simuladores o interfaces desacopladas sin afectar la lógica del dominio.

### B.8. Roles y Responsabilidades (Scrum)


| Integrante                        | Usuario GitHub               | Rol Scrum                          | Responsabilidades técnicas                                                                                                                      |
| :--------------------------------- | :---------------------------- | :--------------------------------- | :---------------------------------------------------------------------------------------------------------------------------------------------- |
| **Juan Diego Pinilla**            | `JDPinillaa`                 | Product Owner · Dev Frontend       | Gestión del Product Backlog e Issues, despliegue web (`Vercel`/`Render`), `TT-04` (Frontend base + Barrera), `HU-04` (Validación manual), `HU-08` (Consultas), diagramas UML. |
| **Johan Andrés Villada Valencia** | `VilladaV`                   | Scrum Master · Dev Backend / QA    | Facilitación Scrum/GitFlow, CI/CD, auditoría integral, `TT-03` (Backend, Swagger, Errores PG), `HU-03` (Ingreso/Cupos), `HU-07` (Salida), `HU-09` (OCR/LPR). |
| **María Camila Méndez Ramírez**   | `LaMendez006`                | Dev · Base de Datos y Caja         | `TT-02` (MER, SQL, Docker Compose), `HU-02` (Tarifas/Cupos), `HU-06` (Pago idempotente).                                                        |
| **María Paz Bustamante**          | `mariapazbustamante-commits` | Dev · Diseño, Auth y Cobros        | `TT-01` (Modelado UML y Mockups), `HU-01` (Auth/Roles), `HU-05` (Motor de Cobro).                                                               |


---

## C. Diseño y Modelado

### C.1. Estrategia de Desarrollo por Iteraciones (Casos de Uso)


| ID        | Caso de Uso                                          | Actor(es)               | Iteración I (Sprint 1) | Iteración II (Sprint 2) | Iteración III (Opcional / Prod) |
| :--------- | :---------------------------------------------------- | :----------------------- | :----------------------: | :-----------------------: | :-------------------------------: |
| **CU-01** | Iniciar sesión y validar rol                         | Operador, Administrador | X                      |                         |                                 |
| **CU-02** | Configurar tarifas, franjas, umbral y cupos          | Administrador           | X                      |                         |                                 |
| **CU-03** | Registrar ingreso por placa y control de cupos       | Operador, Lector LPR    | X                      |                         |                                 |
| **CU-04** | Validar o digitar placa manualmente                  | Operador                | X                      |                         |                                 |
| **CU-05** | Generar cobro único por día operativo                | Sistema (al ingresar)   |                        | X                       |                                 |
| **CU-06** | Registrar pago en efectivo idempotente y pase diario | Operador                |                        | X                       |                                 |
| **CU-07** | Controlar salida y apertura de barrera (`RN-06`)     | Operador, Lector LPR    |                        | X                       |                                 |
| **CU-08** | Consultar historial filtrado de eventos y cobros     | Operador, Administrador |                        | X                       |                                 |
| **CU-09** | Reconocer placa desde imagen vía OCR (`HU-09`)       | Operador, Servicio OCR  |                        | X                       |                                 |
| **CU-10** | Sincronizar Gateway offline y pasarela productiva    | Gateway Sede, Pasarela  |                        |                         | X                               |


### C.2. Artefactos Gráficos (Elaboración Manual — Sin IA)

- **Diagrama de Casos de Uso:** `docs/DiagramaCasosDeUso.png` (fuente editable `docs/DiagramaCasosDeUso.drawio`, 17 casos de uso reales con relaciones `«include»`/`«extend»` verificadas en `v1.0.1`).
- **Diagrama de Clases (SOLID + Patrones):** `docs/DiagramaClases.png` (fuente editable `docs/DiagramaClases.drawio`, arquitectura hexagonal en 4 capas con `Strategy`, `Chain of Responsibility`, `State`, `Adapter`, `Factory` y `Repository`).
- **Diagrama Entidad-Relación (MER):** `docs/DiagramaSoftwareParqueadero.png` (fuente editable `docs/DiagramaSoftwareParqueadero.drawio`, elaborado por María Camila Méndez Ramírez).
- **Mockups de Alta Fidelidad:** `docs/Mockups_MVP_Parqueadero.pdf` (pantallas alineadas al manual de marca institucional).

### C.3. Historias de Usuario

Las 4 Tareas Técnicas (`TT-01`–`TT-04`) y 9 Historias de Usuario (`HU-01`–`HU-09`) con sus criterios de aceptación (5–6 por historia), estimación en puntos Fibonacci, ramas GitFlow y casos de prueba de éxito/error se encuentran en `Backlog de Historias de Usuario y Requisitos - MVP Parqueadero.pdf` y en los Issues del repositorio.

---

## D. Gestión, Estimación y Entregables

- **Herramienta de Gestión (Tablero Scrum):** GitHub Projects — [https://github.com/users/JDPinillaa/projects/1](https://github.com/users/JDPinillaa/projects/1) y seguimiento de historias en [https://github.com/JDPinillaa/MatrIcS/issues](https://github.com/JDPinillaa/MatrIcS/issues)
- **Repositorio de Código:** [https://github.com/JDPinillaa/MatrIcS](https://github.com/JDPinillaa/MatrIcS) (releases `v1.0.0` y `v1.0.1` en `main`)
- **Aplicación Web Desplegada:** [https://matrics.vercel.app/](https://matrics.vercel.app/) (Backend API: [https://matrics-backend.onrender.com](https://matrics-backend.onrender.com))
- **Video de Funcionamiento:** 
- **Técnica de Estimación:** Planning Poker con escala Fibonacci (`3`, `5`, `8` puntos por historia; evidencia de votación en `docs/VOTO_PLANNING_POKER.md`).
- **Tabla de Iteraciones y Ceremonias Scrum (Sprints 1 y 2):**

| Sprint | Duración | Objetivo del Sprint | Sprint Backlog (Ítems) | Resumen de Sprint Review | Resumen de Sprint Retrospectiva |
| :---: | :--- | :--- | :--- | :--- | :--- |
| **Sprint 1** | Semana 1 | Construir la base arquitectónica (BD, API, UI, diagramas, CI) y el flujo de autenticación, administración, ingreso y validación manual. | `TT-01` a `TT-04`, `HU-01`, `HU-02`, `HU-03`, `HU-04` (21 pts) | Se validó el arranque local con PostgreSQL 16 + NestJS + React, login JWT con roles, guardado atómico de tarifas/franjas/cupos, clasificación `CARRO`/`MOTO` y pausa por umbral (`LECTURA_MANUAL`). | **Qué salió bien:** trabajo paralelo sin bloqueos gracias a `openapi.yaml` y puertos segregados. **A mejorar:** mantener sincronizadas las restricciones SQL con las reglas del dominio (`AAA12`) y alinear las rutas del frontend a cada rol. |
| **Sprint 2** | Semana 2 | Completar el ciclo financiero y operativo punta a punta (cobro diario, caja idempotente, salida, consultas, OCR `FastALPR`) y estabilizar el producto. | `HU-05`, `HU-06`, `HU-07`, `HU-08`, `HU-09` + auditoría integral (21 pts + opcionales) | Se demostraron los 8 escenarios mínimos de la guía, la lectura OCR real con `FastALPR` (`YOLOv9 + ONNX`), anti-passback, manejo de pernocta tras `06:00 AM` y 330+ pruebas automatizadas en verde. | **Qué salió bien:** la auditoría de vida real detectó bordes críticos (cruce de día operativo, doble ingreso y zona horaria en Consultas) antes de la entrega. **A mejorar:** actualizar diagramas UML en paralelo a cada refactorización mayor. |
- **Script de Creación de BD:** `database/init/01-schema.sql` y `database/init/02-seed.sql`.
- **Documentación de Endpoints (OpenAPI / Swagger):** `backend/openapi.yaml`, Swagger UI interactivo en `http://localhost:3000/api/docs` (JSON en `/api/docs-json`) y captura real en `docs/manuales/capturas/10-swagger-openapi.png`.
- **Propuesta de Infraestructura Productiva:** `docs/PROPUESTA_INFRAESTRUCTURA_PRODUCCION.md`.
- **Manuales (para carpeta `MANUALES/`):**
  - `docs/manuales/MANUAL_DE_INSTALACION.md`
  - `docs/manuales/MANUAL_DE_ADMINISTRACION.md`
  - `docs/manuales/MANUAL_DE_USUARIO.md`

### Estructura del ZIP de Entrega Final (`PROYECTO MVP – MATRICS.ZIP`)

```text
PROYECTO MVP – MATRICS/
├── DOCUMENTO ANÁLISIS/
│   └── DOCUMENTO_ANALISIS_MATRICS.pdf        # Incluye Propuesta de Infraestructura Productiva
├── MANUALES/
│   ├── MANUAL_DE_INSTALACION.pdf
│   ├── MANUAL_DE_ADMINISTRACION.pdf
│   └── MANUAL_DE_USUARIO.pdf
└── EJECUTABLE/
    ├── docker-compose.yml                    # Ejecutable completo del MVP
    ├── icono_matrics.png                     # Ícono de aplicación
    └── database/init/
        ├── 01-schema.sql
        └── 02-seed.sql
```

---

## Referencias (Normas APA 7.ª edición)

Congreso de la República de Colombia. (2012). *Ley 1581 de 2012: Por la cual se dictan disposiciones generales para la protección de datos personales*. Diario Oficial No. 48.587.

Gamma, E., Helm, R., Johnson, R., & Vlissides, J. (1994). *Design patterns: Elements of reusable object-oriented software*. Addison-Wesley.

Martin, R. C. (2008). *Clean code: A handbook of agile software craftsmanship*. Prentice Hall.

Martin, R. C. (2017). *Clean architecture: A craftsman's guide to software structure and design*. Prentice Hall.

Pressman, R. S., & Maxim, B. R. (2021). *Ingeniería del software: Un enfoque práctico* (9.ª ed.). McGraw-Hill.

Schwaber, K., & Sutherland, J. (2020). *La guía de Scrum: La guía definitiva de Scrum, las reglas del juego*. Scrum.org. [https://scrumguides.org/](https://scrumguides.org/)

Sommerville, I. (2011). *Ingeniería del software* (9.ª ed.). Pearson Educación.