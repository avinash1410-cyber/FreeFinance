import logging
import os
from django.core.cache import cache

logger = logging.getLogger(__name__)

def safe_cache_get(key, default=None):
    """
    Safely retrieve a value from Redis cache.
    Falls back to default if Redis is unreachable or error occurs.
    """
    try:
        val = cache.get(key, default)
        return val
    except Exception as e:
        logger.warning(f"[Redis Cache] GET failed for key '{key}': {e}")
        return default

def safe_cache_set(key, value, timeout=300):
    """
    Safely store a value into Redis cache with TTL in seconds.
    """
    try:
        cache.set(key, value, timeout)
    except Exception as e:
        logger.warning(f"[Redis Cache] SET failed for key '{key}': {e}")

def safe_cache_delete(key):
    """
    Safely delete a key from Redis cache.
    """
    try:
        cache.delete(key)
    except Exception as e:
        logger.warning(f"[Redis Cache] DELETE failed for key '{key}': {e}")

def safe_cache_delete_pattern(pattern):
    """
    Safely delete keys matching a pattern (e.g. 'freefinance:trader:client_detail:*')
    """
    try:
        import redis
        redis_url = os.environ.get('REDIS_URL', 'redis://redis:6379/1')
        client = redis.Redis.from_url(redis_url)
        # Scan for matching keys with prefix
        prefix = getattr(cache, 'key_prefix', '')
        search_pattern = f":1:*{pattern}*"
        for k in client.scan_iter(match=search_pattern):
            client.delete(k)
        for k in client.scan_iter(match=f"*{pattern}*"):
            client.delete(k)
    except Exception as e:
        logger.warning(f"[Redis Cache] DELETE PATTERN failed for '{pattern}': {e}")

def get_redis_info():
    """
    Return diagnostic statistics about the Redis connection.
    """
    try:
        import redis
        redis_url = os.environ.get('REDIS_URL', 'redis://redis:6379/1')
        client = redis.Redis.from_url(redis_url)
        info = client.info()
        dbsize = client.dbsize()
        return {
            "status": "connected",
            "redis_version": info.get("redis_version", "unknown"),
            "used_memory_human": info.get("used_memory_human", "unknown"),
            "total_keys": dbsize,
            "connected_clients": info.get("connected_clients", 0),
            "uptime_in_days": info.get("uptime_in_days", 0),
        }
    except Exception as e:
        return {
            "status": "disconnected",
            "error": str(e)
        }
