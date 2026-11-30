from pwdlib import PasswordHash

password_hash = PasswordHash.recommended()


def hash_pin(pin: str) -> str:
    """Securely hash a transaction PIN."""
    return password_hash.hash(pin)


def verify_pin(pin: str, hashed_pin: str) -> bool:
    """Verify a PIN against its stored hash."""
    return password_hash.verify(pin, hashed_pin)