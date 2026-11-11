import os
import ast
import inspect
from importlib import import_module

def audit_endpoints():
    endpoints_dir = os.path.join(os.path.dirname(__file__), "app", "api", "v1", "endpoints")
    public_endpoints = []
    authenticated_endpoints = []
    role_restricted_endpoints = []
    
    for fname in sorted(os.listdir(endpoints_dir)):
        if not fname.endswith(".py") or fname.startswith("__"):
            continue
        
        fpath = os.path.join(endpoints_dir, fname)
        with open(fpath, "r", encoding="utf-8") as f:
            tree = ast.parse(f.read(), filename=fname)
            
        for node in ast.walk(tree):
            if isinstance(node, (ast.FunctionDef, ast.AsyncFunctionDef)):
                for dec in node.decorator_list:
                    dec_str = ast.unparse(dec) if hasattr(ast, "unparse") else ""
                    if any(m in dec_str for m in [".get(", ".post(", ".put(", ".patch(", ".delete("]):
                        args_str = [ast.unparse(a) for a in node.args.args] if hasattr(ast, "unparse") else []
                        defaults_str = [ast.unparse(d) for d in node.args.defaults] if hasattr(ast, "unparse") else []
                        all_sig = " ".join(args_str + defaults_str)
                        
                        has_auth = "get_current_user" in all_sig or "get_current_active_user" in all_sig or "RequireRole" in all_sig or "RequirePermission" in all_sig
                        has_role = "RequireRole" in all_sig or "RequirePermission" in all_sig
                        
                        endpoint_desc = f"{fname} :: {node.name} [{dec_str[:40]}]"
                        if not has_auth:
                            public_endpoints.append(endpoint_desc)
                        elif has_role:
                            role_restricted_endpoints.append(endpoint_desc)
                        else:
                            authenticated_endpoints.append(endpoint_desc)
                            
    print(f"\n--- API ENDPOINT SECURITY AUDIT ---")
    print(f"Total Routes Audited: {len(public_endpoints) + len(authenticated_endpoints) + len(role_restricted_endpoints)}")
    print(f"Role/Permission Restricted: {len(role_restricted_endpoints)}")
    print(f"Authenticated (Active User): {len(authenticated_endpoints)}")
    print(f"Public / Unprotected Routes: {len(public_endpoints)}")
    print("\nPublic Endpoints Detail:")
    for ep in public_endpoints:
        print(f"  * {ep}")

if __name__ == "__main__":
    audit_endpoints()

