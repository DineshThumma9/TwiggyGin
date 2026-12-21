class AppError(Exception):
    def __init__(self, message: str, code: str = "app_error") -> None:
        super().__init__(message)
        self.message = message
        self.code = code


class NotFoundError(AppError):
    def __init__(self, message: str = "Resource not found", code: str = "not_found") -> None:
        super().__init__(message, code)


class ConflictError(AppError):
    def __init__(self, message: str = "Resource conflict", code: str = "conflict") -> None:
        super().__init__(message, code)


class GuardrailError(AppError):
    def __init__(self, message: str, code: str = "guardrail_violation") -> None:
        super().__init__(message, code)


class UnauthorizedError(AppError):
    def __init__(self, message: str = "Invalid or missing credentials", code: str = "unauthorized") -> None:
        super().__init__(message, code)


class BadRequestError(AppError):
    def __init__(self, message: str, code: str = "bad_request") -> None:
        super().__init__(message, code)
