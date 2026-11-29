# 3. Preparar el entorno Docker

Comprueba Docker Engine y Docker Compose. El laboratorio usa imágenes Linux
para amd64 o arm64 y montajes de subdirectorios de volúmenes. Usa Engine 26
o posterior y Compose 2.35 o posterior.

```bash
docker version
docker compose version
cd modernizacion
docker compose config --quiet
```

El primer inicio descarga las imágenes de Fabric 2.5.16 y construye tres
imágenes. Una reúne las herramientas de Fabric, otra ejecuta el chaincode y
la tercera sirve la aplicación. Node.js, npm y los binarios de Fabric quedan
dentro de Docker. Los certificados de demostración se generan en un volumen al
iniciar. El host solo publica el puerto web en la interfaz local.
