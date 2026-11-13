import { useState } from "react";
import Login from "./Login";
import Signup from "./Signup";
import CreateGroup from "./CreateGroup";
import ViewGroups from "./ViewGroups";

function App() {
  const [page, setPage] = useState('signup');
  
  if (page === 'signup') {
    return (
      <div>
        <Signup goToLogin={() => setPage('login')}/>
      </div>
    );
  }
  else if (page === 'login'){
    return (
    <div>
      <Login goToGroups={() => setPage('groups')}/>
    </div>
    );
  } 
  else if (page === 'groups') {
    return (
      <div>
        <CreateGroup />
        <ViewGroups />
      </div>
  );
  }
}
export default App;