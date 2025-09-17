import React, { useState } from 'react';
import Login from './components/Login';
import SignUp from './components/SignUp';
import StaffDashboard from './components/StaffDashboard';
import ManagerDashboard from './components/ManagerDashboard';
import './styles.css';

const App = () => {
  const [user, setUser] = useState(null);

  return (
    <div className="app-container">
      <h1>Secure Cloud Storage Portal</h1>
      {!user ? (
        <div className="auth-container">
          <Login setUser={setUser} />
          <SignUp />
        </div>
      ) : (
        user.role === 'manager' ? 
          <ManagerDashboard user={user} setUser={setUser} /> :
          <StaffDashboard user={user} setUser={setUser} />
      )}
    </div>
  );
};

export default App;