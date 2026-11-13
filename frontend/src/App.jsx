import Login from "./Login";
import Signup from "./Signup";
import { useState } from "react";


function App() {
  const [page, setPage] = useState('signup');
  
  if (page === 'signup') {
    return (
      <div>
        <Signup goToLogin={() => setPage('login')}/>
      </div>
    );
  }
  else {
    return (
    <div>
      <Login/>
    </div>
    );
  } 
}
export default App;