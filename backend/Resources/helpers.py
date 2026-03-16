import hashlib, binascii, secrets

# Password hashing (PBKDF2)
def hash_password(password: str):
    salt = secrets.token_bytes(16)
    dk = hashlib.pbkdf2_hmac('sha256', password.encode('utf-8'), salt, 100000)
    return binascii.hexlify(salt).decode(), binascii.hexlify(dk).decode()

def verify_password(password: str, salt_hex: str, hash_hex: str):
    salt = binascii.unhexlify(salt_hex)
    dk = hashlib.pbkdf2_hmac('sha256', password.encode('utf-8'), salt, 100000)
    return binascii.hexlify(dk).decode() == hash_hex

# OTP generator + hashing
def generate_otp():
    return '{:06d}'.format(secrets.randbelow(10**6))

def hash_otp(otp: str):
    salt = secrets.token_bytes(8)
    dk = hashlib.pbkdf2_hmac('sha256', otp.encode('utf-8'), salt, 100000)
    return binascii.hexlify(salt).decode(), binascii.hexlify(dk).decode()
