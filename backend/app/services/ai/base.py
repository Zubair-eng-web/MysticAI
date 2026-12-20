from typing import Protocol


class AIError(Exception):
    """Raised when the AI provider fails. The message is safe to show to users."""


class AIProvider(Protocol):
    def generate_json(self, system: str, user: str) -> str:
        """Return the model reply as a JSON string."""
        ...