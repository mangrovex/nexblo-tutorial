# 1. Conceptos y arquitectura

Hyperledger Fabric es una red de registro distribuido **permisionada**: cada actor
tiene una identidad verificable. Los peers validan y almacenan bloques; los
orderers ordenan transacciones; los canales aíslan un libro mayor; y el chaincode
implementa las reglas de negocio.

Una transacción sigue tres fases: la aplicación presenta una propuesta a los
peers, obtiene los endorsements exigidos y envía el resultado al servicio de
ordenamiento. Después, cada peer valida la política y el control de concurrencia
antes de confirmar el bloque. La respuesta de una propuesta no significa todavía
que la transacción esté confirmada: Gateway se encarga de esperar el commit.

En el laboratorio usamos dos organizaciones. En producción, las organizaciones,
CA, políticas, almacenamiento, observabilidad y copias de seguridad deben diseñarse
de acuerdo con el gobierno real del consorcio.
