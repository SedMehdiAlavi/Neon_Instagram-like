from django.core.validators import RegexValidator


username_validator = RegexValidator(
    regex=r"^(?!\.)(?!.*\.\.)(?!.*\.$)[a-z0-9_.]+$",
    message="Username can only contain letters, numbers, underscore, and dot.",
    code="invalid_username",
)