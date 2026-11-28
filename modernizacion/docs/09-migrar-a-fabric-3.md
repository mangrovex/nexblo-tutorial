# 9. Compatibilidad y salto a Fabric 3

Fabric 3 elimina componentes heredados que el tutorial original utilizaba, entre
ellos el ciclo de vida 1.x y el system channel. Esta edición ya usa lifecycle 2.x,
Fabric Gateway y el Channel Participation API que emplea `test-network`; por eso
el chaincode y el cliente no necesitan rediseño para una red 3.x.

Para experimentar con Fabric 3:

1. En una copia separada, actualiza las versiones del instalador y de
   `scripts/aislar-red.js`, y selecciona una revisión compatible de los ejemplos.
2. Revisa las notas de ruptura de 3.0 y las versiones admitidas de Node y Go.
3. Regenera la red de laboratorio; no confundas esto con una actualización de una
   red productiva con datos.
4. Ejecuta las pruebas del contrato y el recorrido completo antes de promoverlo.

La actualización de una red existente requiere comprobar capabilities, orden de
actualización de orderers y peers, políticas, imágenes y estrategia de rollback.
No debe realizarse con los scripts destructivos del laboratorio.
