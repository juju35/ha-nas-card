#!/bin/sh
# DSM scheduled task. Run with the least privileges that can read the metadata.
# No argument prints the four version strings locally. One argument names a
# private curl config file containing only the HA webhook URL.
set -eu
export LC_ALL=C

field() {
    awk -F= -v key="$1" '$1==key {gsub(/["[:space:]\047]/,"",$2); print $2; exit}' "$2"
}

version() {
    case "$1" in
        ''|*[!v0-9.-]*) return 0 ;;
    esac
    if printf '%s\n' "$1" | grep -Eq '^v?[0-9]{1,8}\.[0-9]{1,8}\.[0-9]{1,8}(-[0-9]{1,8})?$'; then
        printf '%s' "$1"
    fi
}

published() {
    base="https://github.com/AuxXxilium/$1/releases"
    location=$(curl -q -fsSI --connect-timeout 5 --max-time 15 -o /dev/null \
        -w '%{redirect_url}' "$base/latest") || return 0
    prefix="$base/tag/$2"
    case "$location" in
        "$prefix"*) version "${location#"$prefix"}" ;;
    esac
}

installed=''
if [ -r /usr/arc/VERSION ]; then
    label=$(field LLABEL /usr/arc/VERSION | tr '[:upper:]' '[:lower:]')
    case "$label" in
        arc|'') installed=$(version "$(field LVERSION /usr/arc/VERSION)") ;;
        *) echo "Unsupported loader" >&2; exit 1 ;;
    esac
fi
cache=/tmp/arc-control-static.cache
if [ -z "$installed" ] && [ -f "$cache" ] && [ ! -L "$cache" ] && [ -r "$cache" ]; then
    boot=$(awk '$1=="btime"{print $2}' /proc/stat)
    cached=$(awk -F= -v boot="$boot" '
      $1=="cache_created"{stamp=$2}
      $1=="llabel"{loader=tolower($2)}
      $1=="lversion"{ver=$2}
      END{if (boot>0 && stamp+0>=boot && loader=="arc") print ver}
    ' "$cache")
    installed=$(version "$cached")
fi
package=''
for info in /var/packages/*/INFO; do
    [ -r "$info" ] || continue
    if grep -Eiq '^(package="arc[-_]?control"|displayname="Arc Control( \(DSM 7\.2\+\))?")$' "$info"; then
        package=$(version "$(field version "$info")")
        break
    fi
done
latest=$(published arc '')
control=$(published arc-control arc-control_x64_)
payload=$(printf '{"installed":"%s","latest":"%s","package_installed":"%s","package_latest":"%s"}' \
    "$installed" "$latest" "$package" "$control")
if [ "$#" -eq 0 ]; then
    printf '%s\n' "$payload"
    exit 0
fi
[ "$#" -eq 1 ] && [ -f "$1" ] && [ -r "$1" ] || exit 2
printf '%s' "$payload" | curl -q --config "$1" -fsS --proto '=https' --connect-timeout 5 --max-time 15 \
    -o /dev/null -H 'Content-Type: application/json' --data-binary @-
