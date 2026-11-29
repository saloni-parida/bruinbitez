import { useState, useEffect } from "react";
import Login from "./Login";
import Signup from "./Signup";
import CreateGroup from "./CreateGroup";
import ViewGroups from "./ViewGroups";
import MyDeliveryGroups from "./MyDeliveryGroups";
import GroupChat from "./GroupChat";
import MyImpact from "./MyImpact";

function App() {
  const [token, setToken] = useState(localStorage.getItem('token'));
  const [page, setPage] = useState(token ? 'groups' : 'signup');
  const [notice, setNotice] = useState('');
  const [completedGroupIds, setCompletedGroupIds] = useState([]);
  const [chatGroup, setChatGroup] = useState(null);
  const userId = token ? JSON.parse(atob(token.split('.')[1])).userId : null;
  const [refreshKey, setRefreshKey] = useState(0);

  function logout() {
    localStorage.removeItem('token');
    setToken(null);
    setPage('login');
  }

  useEffect(() => {
    if (!token) return;
    const { exp } = JSON.parse(atob(token.split('.')[1]));
    const timer = setTimeout(logout, exp * 1000 - Date.now());
    return () => clearTimeout(timer);
  }, [token]);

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
          <CreateGroup 
            token={token} 
            onGroupCreated={() => setRefreshKey(prev => prev + 1)}
          />
        </div>
        <details className="card" open>
          <summary><h2 style={{ display: "inline" }}>Available Groups</h2></summary>
          <ViewGroups 
            token={token} 
            completedGroupIds={completedGroupIds} 
            refreshKey={refreshKey}
          />
        </details>
        <div className="card">
          <MyDeliveryGroups
            token={token}
            refreshKey={refreshKey}
            onOrderCompleted={(id) => setCompletedGroupIds(ids => [...ids, id])}
            openChat={(group) => {
              setChatGroup(group);
              setPage('chat');
            }}
          />
        </div>
        <div className="card">
          <MyImpact
            token={token}
            refreshKey={completedGroupIds.length}
          />
        </div>
      </div>
  );
  }
  else if (page === 'chat') {
    return (
      <div className="page">
        <GroupChat
          groupId={chatGroup.id}
          userId={userId}
          token={token}
          onBack={() => setPage('groups')}
        />
      </div>
    );
  }
}
export default App;