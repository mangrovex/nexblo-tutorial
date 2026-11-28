# 7. Identidades, permisos y datos privados

Composer aplicaba permisos mediante `permissions.acl`. Fabric los divide en:

- MSP y certificados: quién pertenece a una organización.
- Políticas de canal y endorsement: quién debe aprobar cambios.
- Atributos de Fabric CA: qué rol de negocio tiene una identidad.
- Validaciones dentro del chaincode: qué función puede ejecutar ese rol.
- Colecciones privadas: qué organizaciones pueden ver un dato sensible.

Este laboratorio acepta identidades de Org1 y Org2 para concentrarse en el flujo.
Antes de producción, añade comprobaciones con `ctx.clientIdentity.getMSPID()` y
`getAttributeValue()`. Montos, condiciones financieras y evidencia de disputas son
buenos candidatos para colecciones privadas; no guardes secretos en el estado
público, porque todos los miembros del canal pueden leerlo.
