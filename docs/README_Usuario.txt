SQ64 STUDIO 0.2.9
Editor de patrones para KORG SQ-64 | Windows portátil (64 bits)

Desarrollado por Oliver Velazquez
Contacto: lic.velazquezr1@gmail.com

════════════════════════════════════════════════════════════
1. INICIO RÁPIDO
════════════════════════════════════════════════════════════

Requisitos: Windows 10/11 de 64 bits, un navegador compatible
con Web MIDI y SysEx (Edge, Chrome o Brave), y un SQ-64 con
firmware actualizado. La versión 2.03 fue la usada en las
pruebas del usuario. Para editar y preescuchar no es necesario
conectar el SQ-64.

1. Si recibiste un ZIP, haz clic derecho y elige Extraer todo.
2. Abre SQ64_Studio.exe. No instala nada ni necesita los viejos
   archivos Iniciar.cmd, Servidor.ps1 o index.html.
3. Se abrirá el editor en tu navegador mediante una dirección
   local http://127.0.0.1:puerto/. Si no se abre, copia la URL
   que aparece en la ventana de consola y pégala en Edge o Chrome.
4. Mantén abierta la ventana de consola mientras uses el editor.
5. Conecta tu SQ-64 por USB. Detén su reproducción y cierra
   KORG KONTROL Editor y otros programas que ocupen sus puertos.
6. Pulsa Detectar puertos MIDI y permite el acceso MIDI y SysEx.
7. Elige los puertos SQ-64 1 SEQ de entrada y salida (el nombre
   puede variar según tu controlador) y pulsa Identificar SQ-64.

El editor es local; no requiere conexión a Internet para trabajar.
El ejecutable es portátil, sin certificado de firma digital.
La firma de Oliver Velazquez es el crédito de autor presentado
en la interfaz y en las propiedades del archivo ejecutable.

════════════════════════════════════════════════════════════
2. CREAR Y ESCUCHAR SECUENCIAS
════════════════════════════════════════════════════════════

• Nuevo proyecto vacío: parte de cuatro pistas con patrón 01.
• Pistas A, B y C: melódicas; pista D: 16 subpistas de percusión.
• Selecciona pista y patrón (01–16) en la matriz.
• Crea el patrón si está vacío. Haz clic en una celda del piano
  roll para añadir una nota; vuelve a hacer clic para quitarla.
• Ajusta el BPM, el número de pasos (1–64) y la división rítmica
  (1/32, 1/16, 1/8 o 1/4 experimental). Usa las páginas para
  editar los pasos 17–64. El clic derecho permite inspeccionar
  un evento y ajustar velocidad y gate.
• Pulsa Preescuchar para oír una vez el patrón seleccionado
  por el audio de tu computadora, sin transmitir MIDI.
  Detener corta el audio.
• Guarda archivo local crea un JSON que puedes volver a abrir
  y editar sin conectar el dispositivo.

La preescucha es una referencia sonora básica, no una emulación
de tu sintetizador. Usa tempo, división, tresillos, notas activas,
velocidad y gate nominal. No reproduce cadenas, swing, ties,
ratchet, probabilidad ni direcciones especiales.

════════════════════════════════════════════════════════════
3. IMPORTAR MIDI DESDE FL STUDIO U OTRO DAW
════════════════════════════════════════════════════════════

1. Exporta una secuencia como archivo MIDI (.mid o .midi).
   En FL Studio asegúrate de que el archivo exportado contiene
   notas. Si no, revisa la pista MIDI Out y la exportación.
2. Pulsa Importar MIDI (.mid) en Archivos de proyecto.
3. Elige la pista/canal de origen, la pista SQ-64 de destino y
   el patrón inicial.
4. Selecciona cuantización, máximo de pasos por patrón y, si
   quieres, usar el tempo inicial y preparar la cadena.
5. Revisa la vista previa: patrones que se sustituirán, notas,
   BPM, recortes y advertencias.
6. Pulsa Importar a copia local. Escucha y revisa las notas.
   Puedes deshacer la importación.

Acepta MIDI estándar tipo 0 y 1 con PPQ, hasta 8 MB. Importa
notas, posiciones cuantizadas, velocidad, gate y opcionalmente
el BPM inicial. No importa automatizaciones, cambios de tempo,
programas, pitch bend ni SysEx. Las notas largas se limitan a
un paso; no crea ties automáticamente. Si una secuencia supera
la longitud de un patrón, se reparte en varios. Verifica que
las subpistas de percusión coincidan con tus instrumentos.

════════════════════════════════════════════════════════════
4. LEER Y ENVIAR AL SQ-64
════════════════════════════════════════════════════════════

LEER
• En el SQ-64, carga manualmente el proyecto que deseas leer.
• Pulsa Leer proyecto activo. Una lectura exitosa reemplaza la
  copia local; guarda antes tus cambios si quieres conservarlos.
• La lectura no es obligatoria para poder crear o enviar.

ENVIAR Y GUARDAR
1. Haz una copia de tu trabajo local. En el SQ-64, carga el
   proyecto o banco que quieras usar; primero prueba con uno vacío.
2. Si quieres que suene una secuencia concreta, selecciona el
   patrón y pulsa Preparar [dirección] para reproducir. Esto
   configura el patrón activo y su cadena en la copia local;
   no escribe nada al equipo todavía.
3. Pulsa Enviar al SQ-64. Revisa el destino y los patrones.
   El envío reemplaza el proyecto activo completo, no solo la
   pista que estás editando. Puedes pedir un respaldo previo,
   pero es opcional. Los patrones no incluidos quedan vacíos.
4. Si el dispositivo acepta el envío, prueba la reproducción.
   Verificar buffer activo permite comprobar el contenido
   recibido sin sustituir la copia local.
5. IMPORTANTE: para guardar permanentemente, hazlo desde el
   SQ-64. En PROJECTS, selecciona ACTION SAVE, elige la memoria
   deseada y confirma. No cambies de proyecto antes de guardar.
6. Carga de nuevo la memoria guardada y prueba que se conserva.
   El software no selecciona memorias permanentes ni confirma
   por sí solo la persistencia.

════════════════════════════════════════════════════════════
5. SI ALGO NO FUNCIONA
════════════════════════════════════════════════════════════

• Permiso Web MIDI denegado: concede MIDI/SysEx en el navegador
  para la dirección local. Vuelve a Detectar puertos MIDI.
• No identifica el equipo: comprueba el cable USB, el firmware,
  el controlador y los puertos SEQ. Cierra otras apps MIDI.
• Bloque PATT/PATR protegido: guarda el JSON original para
  conservar los datos. No se escriben bloques no reconocidos.
  Revisa las opciones de descarte/recuperación local; no recuperan
  las notas de un bloque corrupto.
• No escuchas la preescucha: comprueba volumen, salida de audio
  del sistema y que el patrón tenga notas activas.
• Si no abre el navegador: usa la URL de la consola en Edge,
  Chrome o Brave. Si cierras la consola, vuelve a abrir el EXE.
• Si Windows muestra una advertencia por firma desconocida,
  recuerda que este programa no tiene certificado Authenticode.
  No desactives las protecciones del sistema.
• Diagnóstico MIDI: copia el registro para investigar errores.

════════════════════════════════════════════════════════════
6. ACERCA DE ESTA VERSIÓN
════════════════════════════════════════════════════════════

SQ64 Studio es un editor independiente, no un producto oficial
de KORG. KORG y SQ-64 se mencionan solo para identificar el
dispositivo compatible.

Este ejecutable integra la interfaz v0.2.9 sin modificar su
lógica MIDI, guardado, importación o preescucha. Se verificaron
las pruebas automatizadas existentes y el servidor local del
binario con APIs del sistema simuladas. Queda probar el nuevo
EXE directamente en Windows y con el dispositivo físico.

Desarrollado por Oliver Velazquez
lic.velazquezr1@gmail.com


════════════════════════════════════════════════════════════
7. SEGURIDAD, PRIVACIDAD Y LICENCIA
════════════════════════════════════════════════════════════

El navegador es el entorno de interfaz, audio y comunicación
MIDI. El ejecutable sirve la interfaz desde la dirección de
bucle local 127.0.0.1 en un puerto dinámico, sin publicarla
en la red local ni en Internet. El código del editor no contiene
solicitudes externas, telemetría ni servicios en la nube.
No requiere extensiones del navegador, instalación de Python
o Node.js ni privilegios de administrador para utilizarlo.
El controlador USB/MIDI del sistema debe estar disponible.
Permite MIDI/SysEx a la dirección local solo mientras uses
el programa. Esa autorización permite transmitir comandos
al hardware, por lo que conviene guardar copias de seguridad
y confirmar los envíos al proyecto activo.

No implica una garantía de seguridad absoluta. Descarga las
versiones desde el repositorio del autor y comprueba el SHA-256
publicado. No desactives el antivirus ni SmartScreen. No cuenta
con certificado Authenticode; la firma visible es de autoría.

Licencia: GNU General Public License, versión 3 (GPL-3.0-only).
Consulta LICENSE para las condiciones completas. Se autoriza
el uso, estudio, modificación y redistribución conforme a ella.
Las versiones derivadas distribuidas deben cumplir la GPL v3,
incluida la disponibilidad del código fuente correspondiente.
La licencia se aplica al código propio, no a las marcas,
documentación, firmware, controladores o software de terceros.
No se ofrece garantía; los límites de responsabilidad están
sujetos a la legislación aplicable. Haz respaldos antes de
transferir proyectos.

KORG y SQ-64 identifican el hardware compatible; este programa
no está afiliado, patrocinado ni respaldado por KORG Inc.
