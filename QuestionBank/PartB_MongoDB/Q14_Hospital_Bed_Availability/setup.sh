# setup.sh -- the lab runs this once, as `sh setup.sh`, before your app starts.
# Install the packages only if they are not there yet.
[ -d node_modules ] || npm install
