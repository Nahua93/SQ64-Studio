# Compilación y pruebas

El ejecutable v0.2.9 se construyó en Linux x86-64 con GCC 14.2 y GNU Binutils 2.44, verificando el binario PE resultante con herramientas de inspección y una prueba de las llamadas del sistema simuladas. La siguiente receta usa la misma técnica y las mismas fuentes. No se requiere descargar bibliotecas externas.

## Requisitos para desarrollar (no para ejecutar la app)
- Linux x86-64 o WSL2 con herramientas compatibles; este procedimiento no se ha probado en WSL.
- GCC (con ABI x64 de Microsoft), binutils con emulación `i386pep` (`ld -V`), Python 3.
- Node.js para ejecutar las pruebas del editor.

En la raíz del repositorio:

```sh
python3 build-tools/build.py
```

Se genera `dist/SQ64_Studio.exe`, binario PE32+ de Windows de 64 bits. El proceso prepara el archivo HTML incrustado, compila el lanzador, genera bibliotecas de importación a partir de símbolos de API del sistema y aplica los recursos de versión. Los DLL temporales generados para construir las importaciones *no* se distribuyen; el ejecutable usa las bibliotecas del propio Windows. El resultado no necesita PowerShell ni archivos auxiliares al abrirlo.

El binario distribuido originalmente contiene la misma lógica y HTML. Los detalles binarios pueden variar por marcas de tiempo del enlazador, versiones de compilador y metadatos; no se afirma reproducibilidad bit a bit.

## Pruebas

Pruebas de la interfaz, protocolo simulado, importación y audio local:

```sh
for f in app/pruebas/test-*.cjs; do node "$f" || exit; done
```

Prueba del servidor en Linux y del código de máquina del ejecutable PE con APIs de Windows simuladas:

```sh
python3 build-tools/build.py --test
```

Las pruebas simuladas no reemplazan pruebas del ejecutable en Windows ni del firmware y controlador MIDI reales. Antes de publicar nuevas versiones, comprueba en Windows la apertura, identificación, transferencia, verificación, guardado manual, importación y preescucha utilizando memorias de prueba.
