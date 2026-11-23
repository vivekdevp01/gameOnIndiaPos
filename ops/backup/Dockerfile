ARG MYSQL_TAG=8.4
FROM mysql:${MYSQL_TAG}
USER root
RUN microdnf install -y python3 python3-pip gzip openssl util-linux findutils tar ca-certificates \
 && microdnf clean all \
 && pip3 install --no-cache-dir awscli
COPY ops/backup/install_rclone.py /tmp/install_rclone.py
RUN python3 /tmp/install_rclone.py && rm -f /tmp/install_rclone.py && rclone version | head -1
COPY ops/backup/ /opt/backup/
RUN sed -i 's/\r$//' /opt/backup/*.sh && chmod +x /opt/backup/*.sh
ENTRYPOINT ["/bin/bash"]
CMD ["/opt/backup/backup.sh"]