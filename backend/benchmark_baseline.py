import time
import statistics
import httpx

BASE_URL = "http://localhost:8000/api/v1"

def run_benchmark():
    client = httpx.Client(timeout=30.0)
    
    # 1. Login to get auth token
    login_resp = client.post(f"{BASE_URL}/auth/login", json={
        "username_or_email": "admin",
        "password": "admin123"
    })
    
    if login_resp.status_code != 200:
        print(f"Failed to login: {login_resp.status_code} {login_resp.text}")
        return
        
    token = login_resp.json()["access_token"]
    headers = {"Authorization": f"Bearer {token}"}
    
    endpoints = [
        ("Auth Login", "POST", f"{BASE_URL}/auth/login", {"username_or_email": "admin", "password": "admin123"}, None),
        ("Dashboard Stats", "GET", f"{BASE_URL}/dashboard/stats", None, headers),
        ("List Students (50)", "GET", f"{BASE_URL}/students?limit=50", None, headers),
        ("List Attendance", "GET", f"{BASE_URL}/attendance?date=2026-10-25", None, headers),
        ("List Invoices", "GET", f"{BASE_URL}/invoices", None, headers),
        ("List Examinations", "GET", f"{BASE_URL}/examinations", None, headers),
        ("Portal Dashboard", "GET", f"{BASE_URL}/portal/dashboard", None, headers),
        ("Executive Reports", "GET", f"{BASE_URL}/reports/executive", None, headers),
        ("Monitoring Status", "GET", f"{BASE_URL}/monitoring/system-status", None, headers),
    ]
    
    print("\n--- BASELINE LATENCY BENCHMARK (10 iterations each) ---")
    results = {}
    
    for name, method, url, payload, hdrs in endpoints:
        durations = []
        payload_sizes = []
        status_codes = []
        
        # Warmup
        if method == "GET":
            client.get(url, headers=hdrs)
        else:
            client.post(url, json=payload, headers=hdrs)
            
        for _ in range(10):
            t0 = time.perf_counter()
            if method == "GET":
                r = client.get(url, headers=hdrs)
            else:
                r = client.post(url, json=payload, headers=hdrs)
            t1 = time.perf_counter()
            durations.append((t1 - t0) * 1000)
            payload_sizes.append(len(r.content))
            status_codes.append(r.status_code)
            
        durations.sort()
        avg_ms = statistics.mean(durations)
        median_ms = statistics.median(durations)
        p95_ms = durations[int(len(durations) * 0.95)]
        min_ms = min(durations)
        max_ms = max(durations)
        avg_kb = statistics.mean(payload_sizes) / 1024
        
        results[name] = {
            "avg_ms": round(avg_ms, 2),
            "median_ms": round(median_ms, 2),
            "p95_ms": round(p95_ms, 2),
            "min_ms": round(min_ms, 2),
            "max_ms": round(max_ms, 2),
            "avg_kb": round(avg_kb, 2),
            "status": status_codes[0]
        }
        
        print(f"{name:25} | Status: {status_codes[0]} | Avg: {avg_ms:6.2f} ms | Med: {median_ms:6.2f} ms | P95: {p95_ms:6.2f} ms | Size: {avg_kb:5.1f} KB")

if __name__ == "__main__":
    run_benchmark()
