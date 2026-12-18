# SQ64 Studio

**Editor independiente de patrones compatible con el KORG SQ-64 — v0.2.9**

Desarrollado por **Oliver Velazquez** · lic.velazquezr1@gmail.com y asistido con IA

SQ64 Studio permite crear, editar y organizar secuencias del SQ-64 desde una computadora con Windows, importar archivos MIDI y enviarlos al proyecto activo del hardware. Es un proyecto de la comunidad, gratuito y de código abierto.

> **Versión beta.** No es un producto oficial de KORG. No está afiliado, patrocinado ni respaldado por KORG Inc. El guardado permanente se hace manualmente en el dispositivo. Realiza copias de seguridad y usa primero un proyecto de prueba.

## Descarga e inicio

1. En la sección **Releases** de este repositorio, descarga el paquete ZIP de Windows v0.2.9.
2. Extrae el ZIP y abre `SQ64_Studio.exe`. No necesita instalación.
3. El ejecutable abre el editor local en un navegador compatible con MIDI/SysEx (Edge, Chrome o Brave). Mantén abierta la ventana de consola mientras trabajas.
4. Conecta el SQ-64 por USB y detén la reproducción. Cierra otros editores o programas MIDI que utilicen sus puertos.
5. Selecciona los puertos **SEQ** de entrada y salida, detecta los puertos MIDI e identifica tu equipo.

La edición y preescucha también funcionan sin conectar el hardware. El software se ha probado físicamente en el SQ-64 con firmware 2.03 por el usuario durante el desarrollo de la versión web; el nuevo ejecutable portátil se comprobó mediante pruebas automatizadas y un entorno simulado de APIs de Windows. Su uso en otras configuraciones debe verificarse.

## Funciones

- Pistas A, B y C melódicas y pista D de percusión, con hasta 16 patrones por pista.
- Piano roll de 1 a 64 pasos, tempo, división, tresillos, velocidad y gate.
- Importación de archivos MIDI estándar tipo 0 y 1 con PPQ y cuantización.
- Preescucha del patrón seleccionado con sonido local básico.
- Lectura y envío independientes al **proyecto activo** del SQ-64.
- Verificación opcional del buffer, respaldos y archivos de proyecto JSON.

El envío reemplaza el proyecto activo; no es una operación parcial sobre la pista seleccionada. **Guarda físicamente desde el SQ-64 usando ACTION SAVE después de verificar el resultado**. El software no direcciona memorias permanentes por su cuenta. La preescucha es aproximada y no emula el sonido del sintetizador ni todas las opciones de interpretación.

Consulta el [manual de usuario](docs/README_Usuario.txt) para instrucciones de importación, transferencia y solución de problemas.

## Privacidad y seguridad

- El ejecutable contiene la interfaz completa y utiliza un servidor HTTP local que escucha únicamente en `127.0.0.1` (loopback). No se publica en Internet ni en la red local.
- El editor no realiza solicitudes externas, no incluye telemetría ni servicios en la nube y procesa los archivos seleccionados localmente.
- No requiere conexión a Internet, extensiones del navegador, instalación de Node.js/Python ni privilegios de administrador para usarlo. Requiere navegador compatible y controlador USB/MIDI disponible.
- El navegador solicita permiso MIDI/SysEx para enviar y recibir mensajes al dispositivo. El usuario inicia la transferencia de forma explícita.
- El ejecutable no tiene firma digital Authenticode. Su atribución de autoría no sustituye un certificado de firma de código. Comprueba el SHA-256 del archivo descargado y usa tus herramientas de seguridad normales. No desactives las protecciones del sistema.
- Que el software sea local y tenga código fuente disponible no garantiza que esté libre de fallos o vulnerabilidades.

**SHA-256 del ejecutable portátil v0.2.9 publicado:**

`a700580f8a122711c429ae575dfb327e4978a6b2ae0226ae17db56fbc8cb16f6`

En Windows puedes comprobarlo con `Get-FileHash .\SQ64_Studio.exe -Algorithm SHA256` en PowerShell. Compara el resultado con el valor anterior.

## Código fuente y compilación

Toda la interfaz y lógica MIDI de la versión portátil están en [app/index.html](app/index.html). El lanzador nativo se implementa en C, con el HTML incrustado. Las herramientas de compilación generan el ejecutable Windows x64 sin depender de PowerShell durante su uso.

- [Instrucciones de compilación y pruebas](docs/COMPILAR.md).
- [Arquitectura y referencias técnicas](docs/ARQUITECTURA.md).
- `app/pruebas/`: pruebas de regresión de los módulos.
- `app/ejemplos/`: ejemplo MIDI original de prueba.

## Licencia

Copyright (C) 2026 Oliver Velazquez.

Este proyecto se distribuye bajo la **GNU General Public License, versión 3 (GPL-3.0-only)**. Consulta el texto completo en [LICENSE](LICENSE). Se distribuye sin garantías en los términos de dicha licencia y de la legislación aplicable. La licencia cubre el código propio del proyecto; no otorga derechos sobre las marcas, controladores, firmware ni software de terceros.

KORG y SQ-64 se mencionan exclusivamente para identificar el hardware compatible. Las referencias técnicas enlazan documentación publicada por sus titulares; no se incluyen sus manuales ni su software.

---

## English summary

SQ64 Studio is a free and open-source, independent Windows editor for the KORG SQ-64 sequencer. It uses a local browser interface and the Web MIDI API. Edit up to 64 steps, import standard MIDI files, audition individual patterns and transfer projects to the active device buffer.

Download the Windows portable ZIP from Releases. Extract it, run the executable, and keep its console open. It does not require Internet access, browser extensions, Python or Node.js. A compatible browser and MIDI driver are required. Back up device projects before sending new data, then save manually on the SQ-64.

This beta is not affiliated with or endorsed by KORG. It is provided without warranty as set out in GPL-3.0-only and applicable law. The executable is not digitally signed.

Developed by Oliver Velazquez · lic.velazquezr1@gmail.com
