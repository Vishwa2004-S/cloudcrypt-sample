from flask import Flask, request, jsonify
from flask_cors import CORS
from pymongo import MongoClient
from urllib.parse import quote_plus
from bson import ObjectId
from datetime import datetime
from utils.auth import authenticate_user, hash_password
from utils.noise_generator import generate_noise_image
import base64
from io import BytesIO
import logging
import certifi
from dotenv import load_dotenv
import os

# Load environment variables
load_dotenv()

app = Flask(__name__)
CORS(app)

# Configure logging
logging.basicConfig(level=logging.DEBUG)

# MongoDB connection
username = os.getenv("MONGO_USERNAME")
password = os.getenv("MONGO_PASSWORD")
cluster = os.getenv("MONGO_CLUSTER")
db_name = os.getenv("MONGO_DB")

encoded_password = quote_plus(password)
connection_string = (
    f"mongodb+srv://{username}:{encoded_password}@{cluster}/"
    "?retryWrites=true&w=majority&tls=true&tlsAllowInvalidCertificates=true"
)

client = MongoClient(
    connection_string,
    tls=True,
    tlsCAFile=certifi.where()
)

db = client[db_name]

# Create indexes for performance
db.sensitive_data.create_index([("file_name", 1)])
db.access_requests.create_index([("staff_id", 1)])
db.access_requests.create_index([("manager_id", 1)])
db.access_requests.create_index([("status", 1)])

@app.route("/signup", methods=["POST"])
def signup():
    try:
        data = request.json
        if db.users.find_one({"username": data["username"]}):
            return jsonify({"message": "User already exists"}), 400

        hashed_password = hash_password(data["password"])
        user_id = db.users.insert_one({
            "username": data["username"],
            "password": hashed_password,
            "role": data.get("role", "staff")
        }).inserted_id

        return jsonify({
            "message": "User registered successfully",
            "user_id": str(user_id)
        }), 201

    except Exception as e:
        logging.error(f"Signup error: {str(e)}")
        return jsonify({"error": str(e)}), 500

@app.route("/login", methods=["POST"])
def login():
    try:
        data = request.json
        user = authenticate_user(db, data["username"], data["password"])
        if user:
            return jsonify({
                "message": "Login successful", 
                "role": user["role"],
                "user_id": str(user["_id"]),
                "username": user["username"]
            }), 200
        return jsonify({"message": "Invalid credentials"}), 401
    except Exception as e:
        logging.error(f"Login error: {str(e)}")
        return jsonify({"error": str(e)}), 500

@app.route("/store_data", methods=["POST"])
def store_data():
    try:
        data = request.json
        required_fields = ["owner_id", "file_name", "file_data"]
        if not all(field in data for field in required_fields):
            return jsonify({"error": "Missing required fields"}), 400

        # Verify manager status
        owner = db.users.find_one({
            "_id": ObjectId(data["owner_id"]),
            "role": "manager"
        })
        if not owner:
            return jsonify({"error": "Only managers can store data"}), 403

        # Store file
        file_id = db.sensitive_data.insert_one({
            "file_name": data["file_name"],
            "file_data": data["file_data"],
            "owner_id": ObjectId(data["owner_id"]),
            "upload_date": datetime.now(),
            "allowed_staff": [ObjectId(staff_id) for staff_id in data.get("allowed_staff", [])]  # New field
        }).inserted_id

        return jsonify({
            "message": "File stored successfully",
            "file_id": str(file_id)
        }), 201

    except Exception as e:
        logging.error(f"Store data error: {str(e)}")
        return jsonify({"error": f"Upload failed: {str(e)}"}), 500

@app.route("/get_pending_requests", methods=["GET"])
def get_pending_requests():
    try:
        manager_id = request.args.get("manager_id")
        if not manager_id:
            return jsonify({"error": "Manager ID required"}), 400

        requests = list(db.access_requests.find({
            "manager_id": ObjectId(manager_id),
            "status": "pending"
        }))

        for req in requests:
            req["_id"] = str(req["_id"])
            req["staff_id"] = str(req["staff_id"])
            req["manager_id"] = str(req["manager_id"])
            req["request_date"] = req["request_date"].isoformat()

        return jsonify(requests), 200

    except Exception as e:
        logging.error(f"Get pending requests error: {str(e)}")
        return jsonify({"error": str(e)}), 500

@app.route("/request_access", methods=["POST"])
def request_access():
    try:
        data = request.json
        required_fields = ["staff_id", "manager_id", "file_name"]
        if not all(field in data for field in required_fields):
            return jsonify({"error": "Missing required fields"}), 400

        request_id = db.access_requests.insert_one({
            "staff_id": ObjectId(data["staff_id"]),
            "manager_id": ObjectId(data["manager_id"]),
            "file_name": data["file_name"],
            "status": "pending",
            "request_date": datetime.now(),
            "noise_image": None,
            "is_used": False
        }).inserted_id

        return jsonify({
            "message": "Access request submitted",
            "request_id": str(request_id)
        }), 201

    except Exception as e:
        logging.error(f"Request access error: {str(e)}")
        return jsonify({"error": str(e)}), 500

@app.route("/get_requests", methods=["GET"])
def get_requests():
    try:
        staff_id = request.args.get("staff_id")
        if not staff_id:
            return jsonify({"error": "Staff ID required"}), 400

        requests = list(db.access_requests.find({
            "staff_id": ObjectId(staff_id)
        }))

        for req in requests:
            req["_id"] = str(req["_id"])
            req["staff_id"] = str(req["staff_id"])
            req["manager_id"] = str(req["manager_id"])
            req["request_date"] = req["request_date"].isoformat()

        return jsonify(requests), 200

    except Exception as e:
        logging.error(f"Get requests error: {str(e)}")
        return jsonify({"error": str(e)}), 500

@app.route("/handle_request", methods=["POST"])
def handle_request():
    try:
        data = request.json
        required_fields = ["request_id", "action"]
        if not all(field in data for field in required_fields):
            return jsonify({"error": "Missing required fields"}), 400

        if data["action"] not in ["approve", "deny"]:
            return jsonify({"error": "Invalid action"}), 400

        update_data = {
            "status": "approved" if data["action"] == "approve" else "denied",
            "processed_date": datetime.now()
        }

        if data["action"] == "approve":
            noise_image = generate_noise_image()
            buffered = BytesIO()
            noise_image.save(buffered, format="PNG")
            img_str = base64.b64encode(buffered.getvalue()).decode()
            update_data["noise_image"] = img_str
            update_data["is_used"] = False

        result = db.access_requests.update_one(
            {"_id": ObjectId(data["request_id"])},
            {"$set": update_data}
        )

        if result.modified_count == 0:
            return jsonify({"error": "Request not found"}), 404

        return jsonify({
            "message": f"Request {data['action']}ed successfully",
            "noise_image": update_data.get("noise_image")
        }), 200

    except Exception as e:
        logging.error(f"Handle request error: {str(e)}")
        return jsonify({"error": str(e)}), 500
        

@app.route("/access_file", methods=["POST"])
def access_file():
    try:
        data = request.json
        required_fields = ["file_name", "noise_image"]
        if not all(field in data for field in required_fields):
            return jsonify({"error": "Missing required fields"}), 400

        access_request = db.access_requests.find_one({
            "noise_image": data["noise_image"],
            "file_name": data["file_name"],
            "status": "approved",
            "is_used": False
        })
        if not access_request:
            return jsonify({"error": "Invalid noise image, file mismatch, or already used"}), 403

        db.access_requests.update_one(
            {"_id": access_request["_id"]},
            {"$set": {"is_used": True}}
        )

        file = db.sensitive_data.find_one({"file_name": data["file_name"]})
        if not file:
            return jsonify({"error": "File not found"}), 404

        owner = db.users.find_one({"_id": file["owner_id"]})
        owner_name = owner["username"] if owner else "Unknown"

        return jsonify({
            "file_name": file["file_name"],
            "file_data": file["file_data"],
            "owner_name": owner_name,
            "upload_date": file["upload_date"].isoformat(),
            "message": "File accessed successfully"
        }), 200

    except Exception as e:
        logging.error(f"Access file error: {str(e)}")
        return jsonify({"error": str(e)}), 500

@app.route("/get_files", methods=["GET"])
def get_files():
    try:
        # Only fetch necessary fields
        files = list(db.sensitive_data.find({}, {
            "file_name": 1,
            "owner_id": 1,
            "upload_date": 1,
            "_id": 1
        }))
        
        # Get owner names in a single query
        owner_ids = [ObjectId(file["owner_id"]) for file in files]
        owners = {str(owner["_id"]): owner["username"] 
                 for owner in db.users.find({"_id": {"$in": owner_ids}}, {"username": 1})}
        
        for file in files:
            file["_id"] = str(file["_id"])
            file["owner_id"] = str(file["owner_id"])
            file["owner_name"] = owners.get(file["owner_id"], "Unknown")
            file["upload_date"] = file["upload_date"].isoformat()
        
        return jsonify(files), 200
    except Exception as e:
        logging.error(f"Get files error: {str(e)}")
        return jsonify({"error": str(e)}), 500

if __name__ == "__main__":
    debug_mode = os.getenv("FLASK_DEBUG", "False").lower() == "true"
    app.run(host="0.0.0.0", port=5000, debug=debug_mode)