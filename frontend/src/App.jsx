import { useState } from "react";
import Login from "./Login";
import Signup from "./Signup";
import CreateGroup from "./CreateGroup";
import ViewGroups from "./ViewGroups";
import MyDeliveryGroups from "./MyDeliveryGroups";

function App() {
  const [page, setPage] = useState('signup');
  const [pageLogin, setPageLogin] = useState('login');
  const [notice, setNotice] = useState('');
  const [token, setToken] = useState(null);
  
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
      <Login
        notice={notice}
        goToSignup={() => setPage('signup')}
        goToGroups={(token) => {
          setToken(token);
          setPage('groups');
        }}
      />
    </div>
    );
  } 
  else if (page === 'groups') {
    return (
      <div>
        <CreateGroup token={token} />
        <ViewGroups token={token} />
        <MyDeliveryGroups token={token} />
      </div>
  );
  }
}
export default App;