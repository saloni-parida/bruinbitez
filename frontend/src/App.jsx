import { useState, useEffect } from "react";
import Login from "./Login";
import Signup from "./Signup";
import CreateGroup from "./CreateGroup";
import ViewGroups from "./ViewGroups";
import MyDeliveryGroups from "./MyDeliveryGroups";
import GroupChat from "./GroupChat";
import BlockedCard from "./BlockedCard";
import UnderReviewCard from "./UnderReviewCard";
import AdminDashboard from "./AdminDashboard";
import MyImpact from "./MyImpact";

function App() {
  const [token, setToken] = useState(localStorage.getItem('token'));
  const [page, setPage] = useState(token ? 'groups' : 'signup');
  const [notice, setNotice] = useState('');
  const [completedGroupIds, setCompletedGroupIds] = useState([]);
  const [chatGroup, setChatGroup] = useState(null);
  const [user, setUser] = useState(null);
  const [refreshKey, setRefreshKey] = useState(0);

  async function loadUser() {
    try {
      const response = await fetch('/api/me', {
        headers: { Authorization: `Bearer ${token}` },
      });
      if (response.status === 401) {     // token expired or invalid
        logout();
        return;
      }
      const data = await response.json();
      if (!response.ok) throw new Error(data.error);
      setUser(data);
    } catch (err) {
      console.error('Could not load user', err);
    }
  }

  useEffect(() => {
    if (token) loadUser();
  }, [token]);

  function logout() {
    localStorage.removeItem('token');
    setToken(null);
    setUser(null);
    setChatGroup(null);
    setPage('login');
  }

  // auto-logout when the token expires
  useEffect(() => {
    if (!token) return;
    let exp;
    try {
      ({ exp } = JSON.parse(atob(token.split('.')[1])));
    } catch {
      logout();               // malformed token
      return;
    }
    const timer = setTimeout(logout, exp * 1000 - Date.now());
    return () => clearTimeout(timer);
  }, [token]);

  // not logged in yet - signup / login
  if (!token) {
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
    return (
      <div>
        <Login notice={notice} goToSignup={() => setPage('signup')} goToGroups={(token) => {
            localStorage.setItem('token', token);
            setToken(token);
            setPage('groups');
          }}
        />
      </div>
    );
  }
  // logged in but no answer from /api/me
  if (!user) {
    return <div className="page"><p>Loading...</p></div>;
  }

  // restricted accounts
  if (user.status === 'blocked') {
    return <BlockedCard name={user.name} onLogout={logout} />;
  }
  if (user.status === 'under_review') {
    return <UnderReviewCard name={user.name} onLogout={logout} />;
  }

  if (user.role === 'admin') {
    return <AdminDashboard token={token} onLogout={logout} />;
  }

  if (page === 'chat') {
    return (
      <div className="page">
        <GroupChat
          groupId={chatGroup.id}
          userId={user.userId} 
          token={token}
          onBack={() => setPage('groups')}
          onRestricted={loadUser}   
          onLoggedOut={logout}   
        />
      </div>
    );
  }

// [GenAI Use] Prompt: "Role: React developer. Task: Show the shortest way to import a component from one .jsx file into another and to import a plain .js helper into a .jsx file. Criteria: Minimal example only."

// [GenAI Use] LLM Response Start

// At the top of the file, add the following line to the imports:
// import CreateGroup from "./CreateGroup";
// Near line 6 add this line to display the group feature: 
// return <CreateGroup/>

// [GenAI Use] LLM Response End
// [GenAI Use] Reflection: Early on I was unsure how .js and .jsx imports should look. I used the pattern above as a reference, then adapted paths and names to our folder structure. This was very useful since I felt like I had a better grip of the system once I understood how different files were linked to one another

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
          onMembershipChanged={() => setRefreshKey(prev => prev + 1)}
        />
      </details>
      <div className="card">
        <MyDeliveryGroups
          token={token}
          refreshKey={refreshKey}
          onMembershipChanged={() => setRefreshKey(prev => prev + 1)}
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
export default App;