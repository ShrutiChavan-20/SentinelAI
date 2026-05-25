"""
Log parsing utilities — used by all agents as CrewAI tools.
"""

from typing import List, Dict, Any
import statistics
import re


def compute_error_rate(logs: List[Dict]) -> float:
    """Return percentage of requests with status >= 400."""
    if not logs:
        return 0.0
    errors = sum(1 for l in logs if l.get("status_code", 200) >= 400)
    return round(errors / len(logs) * 100, 2)


def compute_p95_latency(logs: List[Dict]) -> int:
    """Return 95th percentile latency in ms."""
    latencies = [l.get("latency_ms", 0) for l in logs if "latency_ms" in l]
    if not latencies:
        return 0
    latencies.sort()
    idx = int(len(latencies) * 0.95)
    return latencies[min(idx, len(latencies) - 1)]


def group_errors_by_type(logs: List[Dict]) -> Dict[str, int]:
    """Group errors by status code family."""
    groups: Dict[str, int] = {}
    for log in logs:
        code = log.get("status_code", 200)
        if code >= 400:
            key = f"{code // 100}xx"
            groups[key] = groups.get(key, 0) + 1
    return groups


def extract_slow_queries(logs: List[Dict]) -> List[Dict]:
    """Extract log entries that mention slow DB queries."""
    slow = []
    patterns = [
        r"slow.?quer",
        r"query.?time",
        r"db.?timeout",
        r"connection.?pool",
        r"deadlock",
        r"lock.?wait",
    ]
    compiled = [re.compile(p, re.IGNORECASE) for p in patterns]
    for log in logs:
        msg = log.get("message", "")
        if any(p.search(msg) for p in compiled):
            slow.append({
                "timestamp": log.get("timestamp"),
                "message": msg,
                "latency_ms": log.get("latency_ms", 0),
            })
    return slow[:10]


def find_dependency_failures(logs: List[Dict]) -> List[Dict]:
    """Find logs that indicate upstream/dependency failures."""
    dep_failures = []
    patterns = [
        r"connection.?refused",
        r"upstream.?fail",
        r"service.?unavailable",
        r"ECONNREFUSED",
        r"ETIMEDOUT",
        r"circuit.?open",
        r"dependency",
    ]
    compiled = [re.compile(p, re.IGNORECASE) for p in patterns]
    for log in logs:
        msg = log.get("message", "")
        if any(p.search(msg) for p in compiled):
            dep_failures.append({
                "timestamp": log.get("timestamp"),
                "message": msg,
                "endpoint": log.get("endpoint", ""),
            })
    return dep_failures[:10]


def parse_log_window(logs: List[Dict]) -> Dict[str, Any]:
    """Full parse of a log window — returns all metrics."""
    return {
        "total": len(logs),
        "error_rate": compute_error_rate(logs),
        "p95_latency_ms": compute_p95_latency(logs),
        "error_groups": group_errors_by_type(logs),
        "slow_queries": extract_slow_queries(logs),
        "dependency_failures": find_dependency_failures(logs),
    }
