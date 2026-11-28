# 3. Preparar el entorno

Comprueba las herramientas:

```bash
docker version
docker compose version
node --version
npm --version
git --version
jq --version
```

Desde `modernizacion`, descarga de forma reproducible Fabric Samples y los
binarios de Fabric 2.5:

```bash
./scripts/instalar-fabric.sh
```

El script crea `modernizacion/fabric-samples`, que está ignorado por Git.
Fija la revisión de los ejemplos compatible con Fabric 2.5.16 porque el
repositorio de ejemplos carece de una etiqueta para esa versión. El instalador
descarga los binarios y las imágenes versionadas que utiliza el laboratorio.
Si ya tienes otra revisión de los ejemplos, revisa sus cambios locales
antes de seleccionar el commit que indica el instalador.

Esta edición fija Fabric 2.5.16 y Fabric CA 1.5.17. Para ensayar otra versión
usa una copia aparte del laboratorio y actualiza el instalador y las imágenes
de la configuración Docker en conjunto.
