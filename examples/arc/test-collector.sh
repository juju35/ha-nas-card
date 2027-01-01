#!/bin/sh
# Offline fixture. Run from the repository root with sh. No DSM or network.
set -eu
root=$(mktemp -d)
trap 'rm -f "$root/collect" "$root/INFO" "$root/VERSION" "$root/cache" "$root/stat" "$root/curl"; rmdir "$root"' EXIT
sed -e 's|curl -q|sh ./curl -q|g' -e 's|/usr/arc/VERSION|./VERSION|g' -e 's|/tmp/arc-control-static.cache|./cache|g' \
    -e 's|/proc/stat|./stat|g' -e 's|/var/packages/\*/INFO|./INFO|g' examples/arc/collect.sh > "$root/collect"
cd "$root"
cat > curl <<'EOF'
#!/bin/sh
case "$*" in
    *arc-control/releases/latest) echo https://github.com/AuxXxilium/arc-control/releases/tag/arc-control_x64_5.1.2-10 ;;
    *arc/releases/latest) echo https://github.com/AuxXxilium/arc/releases/tag/4.1.10 ;;
    *) exit 1 ;;
esac
EOF
printf 'LLABEL="Arc"\nLVERSION="4.1.9"\n' > VERSION
printf 'package="ArcControl"\nversion="5.1.2-9"\n' > INFO
expected='{"installed":"4.1.9","latest":"4.1.10","package_installed":"5.1.2-9","package_latest":"5.1.2-10"}'
[ "$(sh collect)" = "$expected" ]
printf 'LLABEL="Arx"\n' > VERSION
if sh collect 2>/dev/null; then exit 1; fi
: > VERSION
echo 'btime 100' > stat
printf 'llabel=arc\nlversion=4.1.9\ncache_created=101\n' > cache
[ "$(sh collect)" = "$expected" ]
echo 'cache_created=99' >> cache
printf 'package="ArcControl"\nversion="bad-data"\n' > INFO
[ "$(sh collect)" = '{"installed":"","latest":"4.1.10","package_installed":"","package_latest":"5.1.2-10"}' ]
echo 'exit 1' > curl
[ "$(sh collect)" = '{"installed":"","latest":"","package_installed":"","package_latest":""}' ]
echo "Arc collector fixtures passed"
