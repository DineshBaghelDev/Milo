"""
Automated n8n setup for Milo.
Run after `npm install -g n8n` completes.

What this does:
  1. Starts n8n in the background
  2. Waits for it to be ready (port 5678)
  3. Creates the owner account
  4. Imports all Milo workflows
  5. Configures GitHub credentials (from `gh auth token`)
  6. Activates all workflows
  7. Registers n8n MCP endpoint in ~/.openclaw/openclaw.json
"""

import json, os, sys, time, subprocess, socket, signal
import urllib.request, urllib.error

N8N_URL   = "http://localhost:5678"
API       = f"{N8N_URL}/api/v1"
EMAIL     = "dinesh@kibuschool.com"
FIRST     = "Dinesh"
LAST      = "Baghel"
# Set N8N_MILO_PASSWORD env var before running, or it defaults to a generated one.
# This is a local-only n8n account — n8n runs on localhost only.
PASSWORD  = os.environ.get("N8N_MILO_PASSWORD", "ChangeMeOnFirstRun!")
WORKFLOWS = [
    os.path.join(os.path.dirname(__file__), "..", "..", "config", "n8n", "send-email-workflow.json"),
    os.path.join(os.path.dirname(__file__), "..", "..", "config", "n8n", "create-github-pr-workflow.json"),
]
OPENCLAW_CONFIG = os.path.expanduser(r"~\.openclaw\openclaw.json")

def log(msg): print(f"[n8n-setup] {msg}", flush=True)


def wait_for_port(host, port, timeout=60):
    deadline = time.time() + timeout
    while time.time() < deadline:
        try:
            with socket.create_connection((host, port), timeout=2):
                return True
        except OSError:
            time.sleep(2)
    return False


def api(method, path, body=None, token=None):
    url = f"{API}{path}"
    data = json.dumps(body).encode() if body else None
    headers = {"Content-Type": "application/json", "Accept": "application/json"}
    if token:
        headers["X-N8N-API-KEY"] = token
    req = urllib.request.Request(url, data=data, headers=headers, method=method)
    try:
        with urllib.request.urlopen(req, timeout=15) as r:
            return r.status, json.loads(r.read())
    except urllib.error.HTTPError as e:
        return e.code, json.loads(e.read())


def start_n8n():
    log("Starting n8n...")
    env = os.environ.copy()
    env["N8N_PORT"] = "5678"
    env["N8N_HOST"] = "localhost"
    env["N8N_PROTOCOL"] = "http"
    env["N8N_EDITOR_BASE_URL"] = N8N_URL
    env["WEBHOOK_URL"] = N8N_URL
    # Skip telemetry
    env["N8N_DIAGNOSTICS_ENABLED"] = "false"
    env["N8N_VERSION_NOTIFICATIONS_ENABLED"] = "false"

    if sys.platform == "win32":
        proc = subprocess.Popen(
            ["cmd.exe", "/c", "n8n", "start"],
            env=env,
            stdout=subprocess.DEVNULL,
            stderr=subprocess.DEVNULL,
            creationflags=subprocess.CREATE_NO_WINDOW,
        )
    else:
        proc = subprocess.Popen(
            ["n8n", "start"],
            env=env,
            stdout=subprocess.DEVNULL,
            stderr=subprocess.DEVNULL,
        )
    log(f"n8n process PID: {proc.pid}")
    return proc


def setup_owner(token=None):
    # Try owner setup (first run only)
    status, body = api("POST", "/owner/setup", {
        "email": EMAIL,
        "firstName": FIRST,
        "lastName": LAST,
        "password": PASSWORD,
        "agree": True,
    })
    if status in (200, 201):
        log(f"Owner account created: {EMAIL}")
        return body.get("data", {}).get("token") or body.get("token")
    elif status == 400 and "already" in str(body).lower():
        log("Owner already set up — logging in...")
        return None
    else:
        log(f"Owner setup response {status}: {body}")
        return None


def get_api_key():
    # Login to get a session cookie / API key
    status, body = api("POST", "/login", {"email": EMAIL, "password": PASSWORD})
    if status == 200:
        token = body.get("data", {}).get("token") or body.get("token")
        log(f"Logged in, token: {'ok' if token else 'missing'}")
        return token
    log(f"Login failed {status}: {body}")
    return None


def create_api_key(token):
    status, body = api("POST", "/user/api-key", token=token)
    if status in (200, 201):
        key = body.get("data", {}).get("apiKey") or body.get("apiKey")
        log(f"API key created")
        return key
    log(f"API key creation {status}: {body}")
    return token  # fall back to bearer token


def get_gh_token():
    try:
        out = subprocess.check_output(["gh", "auth", "token"], encoding="utf8", timeout=10).strip()
        if out:
            log("Got GitHub token from gh CLI")
            return out
    except Exception as e:
        log(f"gh auth token failed: {e}")
    return None


def create_github_credential(api_key, gh_token):
    status, body = api("POST", "/credentials", {
        "name": "GitHub (Milo)",
        "type": "githubApi",
        "data": {
            "user": "DineshBaghelDev",
            "accessToken": gh_token,
        },
    }, token=api_key)
    if status in (200, 201):
        cred_id = body.get("data", {}).get("id") or body.get("id")
        log(f"GitHub credential created, id={cred_id}")
        return cred_id
    log(f"GitHub credential {status}: {body}")
    return None


def import_workflow(api_key, path, github_cred_id=None):
    with open(os.path.normpath(path), encoding="utf-8") as f:
        wf = json.load(f)

    # Patch GitHub credential id into nodes that need it
    if github_cred_id:
        for node in wf.get("nodes", []):
            if node.get("type") == "n8n-nodes-base.github":
                node.setdefault("credentials", {})["githubApi"] = {
                    "id": str(github_cred_id),
                    "name": "GitHub (Milo)",
                }

    status, body = api("POST", "/workflows", wf, token=api_key)
    if status in (200, 201):
        wf_id = body.get("data", {}).get("id") or body.get("id")
        name  = body.get("data", {}).get("name") or body.get("name", path)
        log(f"Workflow imported: '{name}' id={wf_id}")
        return wf_id
    log(f"Workflow import {status}: {body} ({path})")
    return None


def activate_workflow(api_key, wf_id):
    status, body = api("PATCH", f"/workflows/{wf_id}", {"active": True}, token=api_key)
    if status == 200:
        log(f"Workflow {wf_id} activated")
        return True
    log(f"Activate {wf_id}: {status} {body}")
    return False


def get_mcp_url(api_key, wf_id):
    # MCP Server Trigger exposes: GET /mcp/<workflow-id>/sse
    return f"{N8N_URL}/mcp/{wf_id}/sse"


def register_in_openclaw(mcp_urls):
    with open(OPENCLAW_CONFIG, encoding="utf-8") as f:
        c = json.load(f)
    c.setdefault("mcp", {}).setdefault("servers", {})
    for i, url in enumerate(mcp_urls):
        key = f"n8n-{i}" if i > 0 else "n8n"
        c["mcp"]["servers"][key] = {"url": url}
        log(f"Registered MCP server '{key}' -> {url}")
    # Remove old hand-crafted milo-tools if present
    c["mcp"]["servers"].pop("milo-tools", None)
    with open(OPENCLAW_CONFIG, "w", encoding="utf-8") as f:
        json.dump(c, f, indent=2)
    log("openclaw.json updated")


def main():
    proc = None
    try:
        # Check if n8n is already running
        try:
            with socket.create_connection(("localhost", 5678), timeout=2):
                log("n8n already running on port 5678")
        except OSError:
            proc = start_n8n()
            log("Waiting for n8n to be ready (up to 60s)...")
            if not wait_for_port("localhost", 5678, timeout=60):
                log("ERROR: n8n did not start in time")
                sys.exit(1)

        log("n8n is up")
        time.sleep(3)  # let it finish initialising

        # Setup owner
        token = setup_owner()
        if not token:
            token = get_api_key()
        if not token:
            log("ERROR: could not authenticate with n8n")
            sys.exit(1)

        api_key = create_api_key(token) or token

        # GitHub credential
        gh_token = get_gh_token()
        github_cred_id = None
        if gh_token:
            github_cred_id = create_github_credential(api_key, gh_token)

        # Import + activate workflows
        mcp_urls = []
        for wf_path in WORKFLOWS:
            if not os.path.exists(os.path.normpath(wf_path)):
                log(f"Workflow file not found, skipping: {wf_path}")
                continue
            wf_id = import_workflow(api_key, wf_path, github_cred_id)
            if wf_id:
                activate_workflow(api_key, wf_id)
                mcp_urls.append(get_mcp_url(api_key, wf_id))

        if mcp_urls:
            register_in_openclaw(mcp_urls)
        else:
            log("No workflows imported — openclaw not updated")

        log("")
        log("=== Setup complete ===")
        log(f"n8n UI: {N8N_URL}")
        log(f"Login:  {EMAIL} / {PASSWORD}")
        log("")
        log("Remaining manual step:")
        log("  Gmail: open n8n UI → Credentials → Add Gmail OAuth2 credential")
        log("  Then edit the 'Milo — Send Email' workflow and connect it.")
        log("")
        if mcp_urls:
            log("MCP endpoints registered in openclaw. Restart gateway to activate.")

    finally:
        # Don't kill n8n — leave it running
        pass


if __name__ == "__main__":
    main()
