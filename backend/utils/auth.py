import hashlib
import logging

logging.basicConfig(level=logging.DEBUG)

def hash_password(password):
    return hashlib.sha256(password.encode()).hexdigest()

def authenticate_user(db, username, password):
    try:
        user = db.users.find_one({"username": username})
        if user:
            hashed_password = hash_password(password)
            logging.debug(f"Stored password hash: {user['password']}")
            logging.debug(f"Computed password hash: {hashed_password}")
            if user["password"] == hashed_password:
                return user
        return None
    except Exception as e:
        logging.error(f"Authentication error: {str(e)}")
        return None