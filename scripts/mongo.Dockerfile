FROM mongo@sha256:479e85ced54ffb8a40dade1dcde2da2a9ae858515b9415e9cc54bfb8f0575d01 AS source
FROM ubuntu:24.04
RUN apt-get update && DEBIAN_FRONTEND=noninteractive apt-get upgrade -y && \
    apt-get install -y --no-install-recommends libcurl4t64 libssl3t64 ca-certificates jq numactl && \
    groupadd -g 999 mongodb && useradd -u 999 -g mongodb -d /data/db mongodb && \
    mkdir -p /data/db /data/configdb /docker-entrypoint-initdb.d && chown -R mongodb:mongodb /data
COPY --from=source /usr/bin/mongod /usr/bin/mongosh /usr/bin/
COPY --from=source /usr/local/bin/docker-entrypoint.sh /usr/local/bin/
USER mongodb
ENTRYPOINT ["docker-entrypoint.sh"]
CMD ["mongod"]
