# 7. Identidades, permisos y datos privados

`cryptogen` genera identidades X.509 de demostración al levantar Docker. Las
claves quedan en un volumen local. Los roles de compradora, financiera y
expedidor usan certificados de Org1. Los de vendedor y proveedor usan Org2.
Org1 también tiene una identidad de administrador para consultar el historial.

El contrato comprueba el MSP y el nombre del titular del certificado autenticado
antes de permitir cada escritura. La política de endorsement requiere la
aprobación de ambos peers para que una transacción sea válida. Todos los roles
del laboratorio pueden leer el estado compartido del canal.

El selector de identidad es para practicar en un solo navegador. La aplicación
local custodia las claves y cualquiera con acceso a ella puede elegir una
identidad de demostración. En producción cada actor necesita autenticación y
custodia separada de su identidad. Usa datos ficticios en el canal del
laboratorio. Los documentos se representan por referencias de evidencia.
