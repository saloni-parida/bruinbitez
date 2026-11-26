import { useState } from "react";
import Login from "./Login";
import Signup from "./Signup";
import CreateGroup from "./CreateGroup";
import ViewGroups from "./ViewGroups";
import MyDeliveryGroups from "./MyDeliveryGroups";

function App() {
  const [token, setToken] = useState(localStorage.getItem('token'));
  const [page, setPage] = useState(token ? 'groups' : 'signup');
  const [notice, setNotice] = useState('');

  function logout() {
    localStorage.removeItem('token');
    setToken(null);
    setPage('login');
  }

  if (page === 'signup') {
    return (
      <div>
        <Signup 
          onSignupSuccess={() => {
            setNotice('Account created! Please log in.');
            setPage('login');
          }}
          goToLogin={() => {
            setNotice('');     
            setPage('login');
          }}
        />
      </div>
    );
  }
  else if (page === 'login'){
    return (
    <div>
      <Login goToSignup={() => setPage('signup')} goToGroups={(token) => {
          localStorage.setItem('token', token);
          setToken(token);
          setPage('groups');
        }}
      />
    </div>
    );
  } 
  else if (page === 'groups') {
    return (
      <div className="page">
        <div className="header">
          <h1>BruinBitez</h1>
          <button onClick={logout}>Logout</button>
        </div>
        <div className="card">
          <h2>Create a Group</h2>
          <CreateGroup token={token} />
        </div>
        <div className="card">
          <h2>Available Groups</h2>
          <ViewGroups token={token} />
        </div>
        <div className="card">
          <h2>My Groups</h2>
          <MyDeliveryGroups token={token} />
        </div>
      </div>
  );
  }
}
export default App;