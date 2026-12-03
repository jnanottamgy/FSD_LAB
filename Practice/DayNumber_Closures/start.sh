# start.sh -- the command that starts your work and keeps it running. setup.sh has always run before it: do not build here.
# The lab runs it as `sh start.sh` from this folder before every check, with the port to listen on in HOSTABLE_PORT_1.
# Your work keeps running in this file, not in the background: the lab stops it after the checks.
exec python3 -m http.server "${HOSTABLE_PORT_1:-8000}"
