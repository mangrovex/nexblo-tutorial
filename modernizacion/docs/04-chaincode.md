# 4. Construir el contrato inteligente

`chaincode/lib/historia-contract.js` contiene las reglas de la historia.
El contrato valida el rol mediante el MSP y el certificado que firmó la
propuesta, y rechaza transiciones que no respetan la secuencia del negocio.
Por ejemplo, exige el débito antes del envío directo y bloquea la liquidación
mientras haya una disputa abierta.

El precio y el ajuste se guardan en centavos. Cada artículo conserva las
cantidades solicitada, embarcada y entregada, y el contrato impide embarcar
más que lo solicitado o entregar más que lo embarcado. La evidencia usa
referencias ficticias, y el historial registra el identificador de cada
transacción. Las fechas provienen de la propuesta para producir el mismo
resultado en ambos peers.

Docker ejecuta el chaincode como servicio. El paquete de Fabric contiene el
endpoint interno del servicio, y ambos peers instalan y aprueban su definición.
El canal usa la política de endorsement mayoritaria de dos organizaciones.
