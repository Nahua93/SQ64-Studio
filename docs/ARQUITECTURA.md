# Nota vigente de operación — 0.2.9

Las secciones históricas siguientes describen el direccionamiento de ROM
documentado y las versiones anteriores. La implementación actual lo desactiva
por la observación física del usuario: la memoria guardada manualmente no
coincide de forma fiable con la dirección seleccionada desde el editor.
No se afirma que el protocolo nunca pueda permitirlo; se evita ofrecer una
función no verificada en este equipo.

# SQ64 Studio — arquitectura propuesta y prototipo 0.2

## Objetivo
Una aplicación de escritorio para Windows que permita programar, organizar y
guardar patrones del SQ-64 sin grabarlos en tiempo real ni depender de una DAW.
La referencia funcional es el flujo de Arturia BeatStep Pro MIDI Control Center:
memoria de proyectos, selección de pistas/patrones, longitud, reloj, piano roll,
percusión, parámetros por evento y transferencia al dispositivo. Nuestra interfaz
es original y se adapta a las capacidades de Korg.

## Selección tecnológica
- Frontend propuesto: **TypeScript + React**, con CSS y una cuadrícula
  virtualizada (SVG/canvas o DOM según rendimiento). Modelos tipados de proyecto,
  patrón, paso, evento, deshacer/rehacer y cambios locales.
- Host: **C#/.NET LTS + WPF + WebView2**, con recursos web locales. Win32
  MIDI (WinMM) como adaptador base para MIDI 1.0 en Windows 10/11; considerar
  Windows MIDI Services como adaptador futuro según versión del SO y drivers.
- Backend local C#: motor SQ64.Core independiente de la interfaz, validador de
  binarios, empaquetado SysEx de 7 bits, máquina de estados, ACK/NAK, conexión,
  timeouts, lectura, respaldo, escritura y comprobación.
- API: IPC JSON por WebView2 (no REST remoto, no cuenta, no nube).
  El host valida cada comando y origen; no ofrece una API arbitraria para
  emitir SysEx desde contenido externo. Solo recursos locales.
- Persistencia: archivos versionados de proyecto .sq64studio.json más
  respaldos binarios completos y opcionalmente un índice local.
- Midi transport: interfaz IMidiTransport para intercambiar WinMM,
  simulación y una eventual implementación Windows MIDI Services.
  Midi 1.0 sobre USB según la documentación del SQ-64.
- Importación MIDI estándar (.mid) será una capa aparte que convierta
  eventos al rango de notas, pasos, gate, polifonía y límites reales del hardware.

Alternativas descartadas como primera elección: Python/Tkinter (rápido para
diagnóstico pero experiencia visual y empaquetado menos convenientes);
Electron/Node (frontend reutilizable pero tamaño mayor y necesidad de módulo
nativo MIDI); Rust/Tauri (buen tamaño de aplicación, mayor coste de integración
MIDI/FFI); C# puro WPF (válido si priorizamos simplicidad de despliegue, pero
requiere rehacer el editor visual existente).

La versión 0.2 incluida NO usa todavía esta arquitectura nativa: es HTML/CSS/
JavaScript, Web MIDI + un servidor local PowerShell. Sirve para comprobar la
experiencia y el protocolo antes de empaquetar la aplicación .exe.

## API de alto nivel propuesta (contrato futuro)
Comunicación mediante mensajes con {id, method, params} y respuestas con
{id, ok, result|error}; el backend también emite eventos progress/deviceChanged.

| Método | Parámetros | Resultado |
|---|---|---|
| midi.listPorts | ninguno | puertos de entrada y salida disponibles |
| device.identify | inputId, outputId | familia, canal, versión y estado |
| project.read | target: current o slot 0..63 | proyecto completo + patrones |
| project.backup | target | archivo de respaldo, identificador |
| project.write | target, project, backupId, confirmación | ACK + verificación |
| project.verify | target, project | diferencias de datos |
| project.importMidi | ruta autorizada, pista, cuantización | proyecto convertido + advertencias |
| transport.start/stop | dispositivo | reproducción solicitada (si habilitada) |

Toda escritura debe adquirir un bloqueo MIDI exclusivo de la sesión, hacer
respaldo, pedir confirmación, esperar ACK de cada paquete, finalizar y releer.
La última fase recupera datos para verificar, no garantiza por sí sola que
la unidad los preserve tras apagar y encender. Si falla una transferencia de
escritura, no se reintenta ciegamente ni se asume atomicidad.

## Mapeo musical a campos del documento técnico
- Longitud: 1–64 pasos, byte 20 de cada patrón.
- Tempo: proyecto, bytes 20–21 little-endian, 300–3000 = 30.0–300.0 BPM.
- División: bits 5–6 del byte 28 melódico / 24 percusión.
- Tresillo: bit 7 del mismo byte.
- Dirección: bits 0–4, valores 0–4.
- Polirritmia: bit 1 del byte 29 melódico / 25 percusión.
- Swing de pista: campo firmado a offset 192 + 16*pista + 10 del proyecto.
  Cero delega en el swing global.
- Nota: 8 eventos posibles de 5 bytes por paso; no confundir longitud con
  número de notas simultáneas. Velocidad/modulación tiene resolución 0.5.
- Percusión: 16 subpistas dentro del patrón D, 64 eventos de 6 bytes cada una.
- Las figuras 1/1, 1/2 y 1/64 NO están establecidas como divisiones de
  reproducción nativas por el manual del propietario. Una redonda o blanca
  puede representarse con duración/ties o silencios según el caso. Una
  subdivisión de 1/64 requiere evaluar ratchet/slice y no equivale a notas
  independientes de distinta altura por debajo de la resolución nativa.
- Discrepancia: la tabla PT3 del TXT pone el código 3 como 1/2, mientras el
  manual de usuario describe 1/4. El prototipo muestra 1/4* con advertencia y
  calcula duración nominal bajo ese supuesto. Debemos comprobarlo leyendo
  un patrón real tras seleccionar cada división en el panel del SQ-64.
- Con BPM 120 y 1/16, un paso dura 125 ms y 16 pasos duran 2 s (4/4).
  Un tresillo multiplica la duración nominal por 2/3.
- Si el reloj del hardware es externo, prevalece el reloj recibido. Editar
  BPM del proyecto no significa cambiar el Clock Source global.

## Protocolo documentado
Proyecto activo: solicitud 0x11 / bloque 0x41 (512 bytes de datos).
Memoria: solicitud 0x1D / bloque 0x4D; slot indexado 0–63.
Melodía: solicitud 0x18 / bloque 0x48 (3104 bytes); índice track*16+patrón.
Percusión: solicitud 0x19 / bloque 0x49 (6176 bytes); índice patrón.
Finalizar: 0x70. ACK: 0x23. Errores: 0x24, 0x25, 0x26, 0x30.
Los bloques se empaquetan a 7 bits, no se confunden con archivos SMF .mid.
Un proyecto puede contener 48 patrones melódicos y 16 patrones D. Se leen
los que declara la máscara de existencia y se envían todos los conservados
en la copia de trabajo: los no enviados pueden quedar vacíos.

## Pruebas y próximos pasos
1. Leer proyecto actual por USB sin modificarlo.
2. Verificar cuatro divisiones de tiempo desde el panel de hardware.
3. Editar patrón de prueba; guardar primero archivo local.
4. Transferir a una memoria de prueba con respaldo; desconectar USB y
   comprobar reproducción, notas, BPM y persistencia.
5. Validar el estado tras errores, desconexión y mensajes incompletos.
6. Migrar motor y UI al host nativo, construir instalador y probar en Windows.
7. Incorporar cuantización de MIDI, ties, slide, probabilidad y ratchet.

Fuentes:
- SQ64_MIDIImp.txt que compartió el usuario (2023-01-24).
- Manual de SQ-64, página 14: https://cdn.korg.com/us/support/download/files/96a33d861a29fb3508673178ace33951.pdf#page=14
- Arturia manual BeatStep Pro, sección 10, https://dl.arturia.net/products/beatstep-pro/manual/beatstep-pro_Manual_2_0_EN.pdf#page=100
- Microsoft WinMM SysEx: https://learn.microsoft.com/en-us/windows/win32/multimedia/sending-system-exclusive-messages
- Microsoft WPF/WebView2: https://learn.microsoft.com/es-es/microsoft-edge/webview2/get-started/wpf


## Actualización 0.2.3: respaldo de bloques no documentados

El SQ-64 del usuario está ejecutando firmware 2.03 y devolvió un bloque
melódico de 3104 bytes cuyo inicio es 4B 00 13 00, seguido por texto
aparente "Init Pattern". El documento de implementación exige "PATT".
El significado de esa firma no está demostrado. No se supone que sea
un bloque vacío, ni se sustituye su cabecera.

La lectura permite ese caso exacto sólo para pistas A–C y con tamaño
correcto, tras validar la trama SysEx, función y el índice solicitado.
El bloque se conserva como Uint8Array opaco, se exporta a base64 en el
JSON existente y se identifica de nuevo al importar. No se decodifica
su longitud interna ni eventos. Otros encabezados inválidos se rechazan.
Si falla la lectura, se intenta cerrar la sesión y se informa del fallo.

El modelo y la interfaz protegen dicho bloque contra ediciones.
La validación anterior a cualquier envío exige las firmas documentadas
para todos los patrones; además, se cancela la escritura si el respaldo
del destino contiene un bloque opaco que no se puede restaurar con esta
versión. Se conserva el flujo normal para proyectos compatibles.

Próximo paso: analizar una captura original y comparar cambios al editar
un patrón físicamente, antes de ampliar el soporte de escritura.


## Actualización 0.2.4: recuperación conservadora

Se analizó el archivo original exportado por el usuario: la cabecera PROJ
declara cinco patrones. A01, B01, C01 y D01 tienen cabeceras documentadas.
A02 tiene una cabecera inválida, una repetición fija entre offsets 20 y 479
y 2624 bytes FF consecutivos a partir de offset 480. Esta evidencia indica
datos ilegibles según el formato documentado; no identifica sin dudas la
causa (memoria, firmware, u otra parte de la lectura).

Solo se considera recuperable por omisión el caso exacto de esa firma,
nombre, tramo repetitivo y cola FF, cuando es el único bloque protegido
y no forma parte de la cadena ni es el patrón activo de su pista.
No se intenta inventar notas ni reconstruir el patrón.
Se comprueba el proyecto completo de origen contra el buffer actual,
se respalda, se pide confirmación explícita y se relee una segunda vez
para detectar cambios durante la confirmación. Se conserva cada patrón
válido exactamente y se reconstruye únicamente el bit de existencia del
patrón retirado. La implementación usa el comando de escritura de buffer
activo existente: por NOTE 3 los patrones omitidos quedan vacíos. Después
se exige coincidencia exacta de todos los patrones y cabecera.
Se mantiene el bloqueo normal de escritura hacia destinos con bloques
protegidos; la recuperación es un proceso separado y únicamente del buffer.

## Actualización 0.2.5: lectura y escritura independientes

La interfaz ofrece origen de lectura y destino de escritura separados.
La escritura normal valida el proyecto local y, con confirmación explícita,
permite enviar por SysEx sin solicitud de lectura previa. No exige que el
proyecto se originara en el dispositivo. Se incluye una plantilla local
vacía basada en los campos documentados. Los modos local, demo y device
se conservan en el JSON; los proyectos locales son aún experimentales en
hardware. El respaldo previo es una elección del usuario (desactivado por
defecto). Si se selecciona y falla, cancela esa transferencia; no cambia a
envío directo automáticamente.

Se guarda en memoria la copia exacta del último envío confirmado por ACK y
finalización. El botón Verificar último envío lee el destino registrado,
compara patrones y cabecera sin reemplazar el proyecto que se está editando
y separa los posibles errores de verificación del resultado de la escritura.

La captura de pantalla de una lectura de Memoria 02 presentó otra firma,
FF FF FF FF. Toda trama de patrón cuya función, índice y tamaño externo
sean correctos pero cuyos datos no cumplan las firmas documentadas o la
longitud interna válida se conserva como bloque opaco. No se interpreta ni
se envía. La resolución local permite descartar un bloque no referenciado
o reemplazar por un patrón vacío si está referenciado, con respaldo,
confirmación y posibilidad de deshacer. No escribe el dispositivo. El
asistente de recuperación del buffer sigue restringido a la huella
específica de corrupción conocida. Sin respaldo previo, una escritura
confirmada por el usuario puede reemplazar cualquier proyecto de destino.
Un cierre SysEx no confirmado obliga a volver a identificar el dispositivo.


## Actualización 0.2.6: buffer activo exclusivamente

La interfaz ya no presenta selectores de memorias numeradas. Antes de leer
o transferir, el usuario carga el proyecto en el aparato. readProject
solo solicita el proyecto activo (0x11); writeProject solo inicia el envío
del proyecto activo (0x41). Un argumento diferente de current se rechaza
antes de emitir cualquier mensaje. Los comandos de memoria ROM 0x1D/0x4D
no se emiten desde el editor. Se mantiene la transferencia sin lectura
anterior, el respaldo opcional y la verificación posterior independiente.

Un ACK y el cierre SysEx indican aceptación de la transferencia, no
persistencia. La verificación posterior compara la copia enviada con el
buffer que esté activo en ese momento. No identifica la memoria física
en que se guardó; si se carga otro proyecto después de la transferencia,
el buffer puede cambiar. La interfaz instruye no cargar otro proyecto
antes de guardar manualmente en el SQ-64. Se conserva la recuperación
protegida de bloques dañados en el buffer.


## Actualización 0.2.7: patrón editado, reproducción y dirección real

El editor muestra un mapa 4 x 16 de los bloques del proyecto local.
El cursor de edición no cambia la reproducción ni la memoria física.
El patrón activo previsto se obtiene de header[196+16*t]. La cadena se
obtiene de header[24+t] (longitud) y header[64+16*t:80+16*t] (posiciones).
Preparar el patrón ajusta en una única pista su patrón activo, la
longitud de cadena a uno y la primera posición. Si la cadena original
tiene más de una posición o su longitud es inválida, la interfaz pide
confirmación antes; los datos de todos los patrones permanecen intactos.
Las demás pistas y entradas de cadena fuera de la longitud efectiva se
conservan. Se puede deshacer entrando en el historial local.

El comando de envío de un patrón de melodía conserva el índice
(t << 4) | p; A02 corresponde a 0x01 y C08 a 0x27. Para D se usa
la función de percusión y su índice de patrón. La vista previa lista
las direcciones y patrones activos que contiene el proyecto transmitido.
Se registra cada dirección enviada en el diagnóstico MIDI. El flujo
de buffer completo de la versión 0.2.6 se mantiene sin direccionar
memorias permanentes ni hacer obligatoria una lectura.

La verificación posterior analiza los patrones por clave y bytes:
coincidentes, faltantes, diferentes y adicionales. Informa de diferencias
en el patrón activo y cadena por separado y de discrepancias de cabecera.
Se muestra la última selección observada al leer; no se afirma que
sea una selección física en tiempo real. Esto permite separar un fallo
real de dirección de un mero cambio de selección o reproducción.


## Actualización 0.2.8: importación Standard MIDI File

El importador interpreta SMF tipo 0/1 con PPQ localmente (incluidos
running status, delta VLQ, eventos Note On/Off y tempo de metaevento).
Los eventos de nota se agrupan por pista y canal. Se cuantiza la
posición de cada nota a la división elegida; la duración se convierte
en porcentaje de gate de un paso, con advertencia para notas largas
limitadas a 100%. No se implementan ties, bend, sustain ni automatización.
Los eventos repetidos se combinan por paso y pitch. Los eventos melódicos
que excedan ocho por paso se omiten por orden de menor velocidad.
En D el mapeo de pitches distintos es ascendente, de D1 a D16.

El plan de importación se construye sobre una copia del proyecto.
Genera patrones PATT/PATR nuevos según la cuantización, divide la línea
temporal en bloques consecutivos de hasta 16/32/64 pasos, respeta los
límites de ranuras disponibles y no reemplaza bloques opacos. La
interfaz muestra destino, reemplazos, recortes y otras pérdidas antes
de confirmar. La cadena opcional afecta únicamente a la pista elegida.
Se puede importar el BPM inicial. La importación modifica solo la
copia local y el historial permite deshacerla; no se emite MIDI.
Las pruebas usan archivos SMF binarios sintéticos y verifican la
integridad del resto del proyecto, el parser y las conversiones.


## Actualización 0.2.9: preescucha local

Un único botón alterna reproducción de un patrón y parada. Web Audio
reproduce notas activas con osciladores a partir de una planificación local
de los bytes de patrón, con tempo, división, tresillos, velocidad y gate
nominal. No se usa MIDI, no se modifica el proyecto y no se depende del SQ-64.
Las características expresivas adicionales, las cadenas y el sonido real del
sintetizador no se emulan. Al editar, seleccionar otro patrón o iniciar una
operación MIDI se libera el contexto de audio. La v0.2.8 mantiene intactos
sus protocolos, importador y formato de archivos.
