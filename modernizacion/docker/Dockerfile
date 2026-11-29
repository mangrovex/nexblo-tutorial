FROM node:22-bookworm-slim AS herramientas
ARG TARGETARCH
RUN apt-get update && apt-get install -y --no-install-recommends ca-certificates curl \
    && rm -rf /var/lib/apt/lists/*
RUN mkdir /fabric \
    && curl -fsSL --retry 3 "https://github.com/hyperledger/fabric/releases/download/v2.5.16/hyperledger-fabric-linux-${TARGETARCH}-2.5.16.tar.gz" -o /tmp/fabric.tgz \
    && tar xzf /tmp/fabric.tgz -C /fabric \
    && rm /tmp/fabric.tgz
ENV PATH="/fabric/bin:${PATH}" FABRIC_CFG_PATH="/fabric/config"
COPY docker/crypto-config.yaml docker/configtx.yaml docker/preparar.sh docker/desplegar.sh /laboratorio/

FROM node:22-bookworm-slim AS chaincode
WORKDIR /app
COPY chaincode/package.json chaincode/package-lock.json ./
RUN npm ci --omit=dev
COPY chaincode/lib ./lib
COPY chaincode/historia-index.js ./index.js
CMD ["sh", "-ec", "exec ./node_modules/.bin/fabric-chaincode-node server --chaincode-address=0.0.0.0:9999 --chaincode-id=\"$(cat /red/paquete.id)\""]

FROM node:22-bookworm-slim AS aplicacion
WORKDIR /app
COPY aplicacion/package.json aplicacion/package-lock.json ./
RUN npm ci --omit=dev
COPY aplicacion/src ./src
COPY aplicacion/web ./web
CMD ["node", "src/historia-web.js"]
