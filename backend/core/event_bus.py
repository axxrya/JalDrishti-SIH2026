import asyncio
import json
import logging
from typing import Callable, Dict, List, Any
from core.config import settings

logger = logging.getLogger("jaldrishti.event_bus")

class EventBus:
    """
    High-performance real-time event bus with Redis Pub/Sub support
    and seamless in-memory fallback for zero-dependency local execution.
    """
    def __init__(self):
        self._subscribers: Dict[str, List[Callable[[Dict[str, Any]], None]]] = {}
        self._redis = None
        self._is_redis_active = False

    async def initialize(self):
        if settings.USE_REDIS:
            try:
                import redis.asyncio as aioredis
                self._redis = aioredis.from_url(settings.REDIS_URL, decode_responses=True)
                await self._redis.ping()
                self._is_redis_active = True
                logger.info("Connected to Redis event bus successfully.")
            except Exception as e:
                logger.warning(f"Redis connection failed ({e}). Falling back to In-Memory Event Bus.")
                self._is_redis_active = False
        else:
            logger.info("In-Memory Event Bus initialized.")

    async def publish(self, channel: str, message: Dict[str, Any]):
        """Publish a message to channel"""
        if self._is_redis_active and self._redis:
            try:
                await self._redis.publish(channel, json.dumps(message))
            except Exception as e:
                logger.error(f"Redis publish error: {e}")
        
        # In-memory distribution
        if channel in self._subscribers:
            for callback in self._subscribers[channel]:
                try:
                    if asyncio.iscoroutinefunction(callback):
                        asyncio.create_task(callback(message))
                    else:
                        callback(message)
                except Exception as e:
                    logger.error(f"Error executing event callback for channel {channel}: {e}")

    def subscribe(self, channel: str, callback: Callable[[Dict[str, Any]], None]):
        """Subscribe a handler to channel"""
        if channel not in self._subscribers:
            self._subscribers[channel] = []
        self._subscribers[channel].append(callback)

    def unsubscribe(self, channel: str, callback: Callable[[Dict[str, Any]], None]):
        if channel in self._subscribers and callback in self._subscribers[channel]:
            self._subscribers[channel].remove(callback)

event_bus = EventBus()
