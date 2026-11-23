# ops/backup/Dockerfile  (Railway cron service, runs inside the private network)
# MYSQL_TAG = same major version as your Railway MySQL  (SELECT VERSION();)
ARG MYSQL_TAG=8.4
FROM mysql:${MYSQL_TAG}
USER root
RUN microdnf install -y python3 python3-pip gzip openssl util-linux findutils tar ca-certificates \
 && microdnf clean all \
 && pip3 install --no-cache-dir awscli \
 && python3 -c "import urllib.request,zipfile;urllib.request.urlretrieve('https://downloads.rclone.org/rclone-current-linux-amd64.zip','/tmp/r.zip');zipfile.ZipFile('/tmp/r.zip').extractall('/tmp/r')" \
 && cp /tmp/r/*/rclone /usr/local/bin/rclone && chmod +x /usr/local/bin/rclone && rm -rf /tmp/r /tmp/r.zip
COPY ops/backup/ /opt/backup/
RUN sed -i 's/\r$//' /opt/backup/*.sh && chmod +x /opt/backup/*.sh
# Default = DB backup. File-bucket copy = 2nd cron service from the SAME Dockerfile,
# Start Command: /bin/bash /opt/backup/bucket-sync.sh
ENTRYPOINT ["/bin/bash"]
CMD ["/opt/backup/backup.sh"]