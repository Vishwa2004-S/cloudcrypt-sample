const fs = require("fs");
const { execSync } = require("child_process");

// Create backend structure
fs.mkdirSync("backend/utils", { recursive: true });
fs.mkdirSync("backend/models", { recursive: true });
fs.writeFileSync("backend/app.py", "");
fs.writeFileSync("backend/requirements.txt", "");
fs.writeFileSync("backend/utils/auth.py", "");
fs.writeFileSync("backend/utils/noise_generator.py", "");
fs.writeFileSync("backend/models/user.py", "");
fs.writeFileSync("backend/models/sensitive_data.py", "");

// Create frontend structure
execSync("npx create-react-app frontend");
fs.mkdirSync("frontend/src/components", { recursive: true });
fs.writeFileSync("frontend/src/components/Login.js", "");
fs.writeFileSync("frontend/src/components/SignUp.js", "");
fs.writeFileSync("frontend/src/components/RequestAccess.js", "");
fs.writeFileSync("frontend/src/components/StoreData.js", "");
fs.writeFileSync("frontend/src/App.js", "");
fs.writeFileSync("frontend/src/index.js", "");

console.log("File structure created successfully!");