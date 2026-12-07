#!/usr/bin/env bash
# Installs the pentest toolbox into the Codespace (zero installation for students:
# everything lands here automatically when the codespace is created).
set -e
sudo apt-get update -qq
sudo apt-get install -y -qq nmap dirb nikto python3-pip curl >/dev/null

# sqlmap + semgrep (pip)
python3 -m pip install --quiet --break-system-packages sqlmap semgrep

# gobuster (single binary)
curl -sSL -o /tmp/gobuster.tgz https://github.com/OJ/gobuster/releases/download/v3.6.0/gobuster_3.6.0_linux_amd64.tar.gz
tar xzf /tmp/gobuster.tgz -C /tmp gobuster
sudo mv /tmp/gobuster /usr/local/bin/gobuster && chmod +x /usr/local/bin/gobuster

# gitleaks (single binary)
curl -sSL -o /tmp/gitleaks.tgz https://github.com/gitleaks/gitleaks/releases/download/v8.21.2/gitleaks_8.21.2_linux_x64.tar.gz
tar xzf /tmp/gitleaks.tgz -C /tmp gitleaks
sudo mv /tmp/gitleaks /usr/local/bin/gitleaks && chmod +x /usr/local/bin/gitleaks

echo ""
echo "✅ Toolbox ready: nmap · gobuster · sqlmap · nikto · gitleaks · semgrep"
echo "   → open TOOLBOX.md for the copy-paste commands."
