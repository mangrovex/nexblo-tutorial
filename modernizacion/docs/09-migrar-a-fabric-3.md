# 9. Compatibilidad y salto a Fabric 3

El laboratorio fija Fabric 2.5.16 y usa el ciclo de vida 2.x, Fabric Gateway,
un chaincode como servicio y la API de participación de canales.

Para experimentar en una copia separada, actualiza juntas las imágenes de
peer y orderer en `compose.yaml` y las herramientas Linux de Fabric en
`docker/Dockerfile`. Revisa las notas de versión, la compatibilidad de las
capabilities del canal y el builder de chaincode. Levanta el experimento con
un nombre de proyecto Docker distinto y usa volúmenes nuevos. Ejecuta la
demostración completa antes de dar por válida la actualización.

Una actualización de producción requiere un plan de respaldo, de migración
de canales y de recuperación si se interrumpe.
