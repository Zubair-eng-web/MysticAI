class PalmError(Exception):
    """Palm analysis problem. The message is safe to show to users."""

    def __init__(self, message: str, status: int = 422) -> None:
        super().__init__(message)
        self.message = message
        self.status = status