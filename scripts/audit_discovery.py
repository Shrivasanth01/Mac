import os
import glob
import re
import json

def parse_api_endpoints():
    api_files = glob.glob('frontend-v2/src/lib/api/*.ts')
    v2_apis = {}
    all_unique_endpoints = set()
    
    # Regex to capture http.get/post/put/delete/patch calls
    pattern = re.compile(r'http\.(get|post|put|delete|patch)(?:<[^>]+>)?\s*\(\s*[`\'"]([^`\'"]+)[`\'"]')
    
    for f in sorted(api_files):
        mod_name = os.path.basename(f)
        with open(f, 'r', encoding='utf-8') as fh:
            content = fh.read()
            matches = pattern.findall(content)
            endpoints = []
            for method, url in matches:
                endpoints.append((method.upper(), url))
                all_unique_endpoints.add((method.upper(), url))
            v2_apis[mod_name] = endpoints

    print(f"=== FRONTEND-V2 API CLIENT AUDIT ===")
    print(f"Total API files: {len(v2_apis)}")
    print(f"Total API method calls: {sum(len(v) for v in v2_apis.values())}")
    print(f"Total unique (method, endpoint) pairs: {len(all_unique_endpoints)}")
    for mod, endpoints in v2_apis.items():
        print(f"\n{mod} ({len(endpoints)} calls):")
        for m, u in endpoints:
            print(f"   [{m:6}] {u}")

    return v2_apis

def parse_backend_endpoints():
    backend_endpoint_files = glob.glob('backend/app/api/v1/endpoints/*.py')
    backend_routes = {}
    route_pattern = re.compile(r'@(?:router|[a-zA-Z0-9_]+_router)\.(get|post|put|delete|patch)\s*\(\s*[\'"]([^\'"]*)[\'"]')
    
    for bf in sorted(backend_endpoint_files):
        if '__pycache__' in bf:
            continue
        mod_name = os.path.basename(bf)
        with open(bf, 'r', encoding='utf-8') as fh:
            content = fh.read()
            matches = route_pattern.findall(content)
            backend_routes[mod_name] = [(m.upper(), p) for m, p in matches]

    total_routes = sum(len(v) for v in backend_routes.values())
    print(f"\n=== BACKEND ROUTES AUDIT ===")
    print(f"Total backend files: {len(backend_routes)}")
    print(f"Total backend route endpoints: {total_routes}")
    for mod, rts in backend_routes.items():
        print(f"  {mod:25}: {len(rts):2} routes")
        
    return backend_routes

def parse_pages():
    v2_pages = sorted(glob.glob('frontend-v2/src/app/**/page.tsx', recursive=True))
    print(f"\n=== FRONTEND-V2 PAGES AUDIT ({len(v2_pages)} total) ===")
    workspaces = {}
    for p in v2_pages:
        rel = os.path.relpath(p, 'frontend-v2/src/app').replace('\\', '/')
        # calculate route path
        route_path = '/' + rel.replace('/page.tsx', '').replace('page.tsx', '')
        # clean route grouping
        route_path = re.sub(r'\(.*?\)/?', '', route_path)
        if not route_path:
            route_path = '/'
        if not route_path.startswith('/'):
            route_path = '/' + route_path
            
        parts = rel.split('/')
        ws = 'root'
        if '(workspace)' in rel:
            ws = parts[1]
        elif '(auth)' in rel:
            ws = 'auth'
            
        workspaces.setdefault(ws, []).append((route_path, rel))
        
    for ws, pages in sorted(workspaces.items()):
        print(f"\nWorkspace: {ws} ({len(pages)} pages)")
        for rp, rel in pages:
            print(f"   Route: {rp:32} (file: {rel})")

if __name__ == '__main__':
    parse_api_endpoints()
    parse_backend_endpoints()
    parse_pages()
