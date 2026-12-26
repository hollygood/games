# Used by the .command files (zsh). Windows opened by double-click do not load your usual
# shell setup, and a Mac can hold several copies of Node.js, so look in the common places.
export PATH="$HOME/.local/bin:/opt/homebrew/bin:/usr/local/bin:$PATH"

need() { command -v "$1" >/dev/null || { echo "$2"; exit 1; }; }

# use_node 22.19.0: put the newest Node.js on this computer first, and stop if it is too old.
use_node() {
  autoload -Uz is-at-least
  local min=$1 candidate version best="" best_version=0
  for candidate in \
    ${(f)"$(whence -ap node)"} \
    /opt/homebrew/opt/node*/bin/node(N) /usr/local/opt/node*/bin/node(N) \
    ${NVM_DIR:-$HOME/.nvm}/versions/node/*/bin/node(N) \
    $HOME/.volta/bin/node(N) \
    $HOME/{.local/share,"Library/Application Support"}/fnm/node-versions/*/installation/bin/node(N); do
    version=$("$candidate" --version 2>/dev/null) || continue
    version=${version#v}
    if [[ -z $best ]] || { [[ $version != $best_version ]] && is-at-least "$best_version" "$version"; }; then
      best=$candidate best_version=$version
    fi
  done
  if [[ -z $best ]]; then
    echo "Node.js is not installed. This needs version $min or newer."
  elif ! is-at-least "$min" "$best_version"; then
    echo "Your Node.js is too old. This needs version $min or newer."
    echo "The newest one on this computer is $best_version ($best)."
  else
    export PATH="${best:h}:$PATH"
    hash -r
    return
  fi
  echo
  echo "1. Open https://nodejs.org and install the version marked LTS."
  echo "   If you use nvm, run this instead: nvm install 22"
  echo "2. Close this window and double-click the file again."
  exit 1
}
