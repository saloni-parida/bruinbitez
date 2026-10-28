import { useState } from "react";

export default function Signup() {
    const [name, setName] = useState('');
    const [email, setEmail] = useState('');
    const [password, setPassword] = useState('');

    return (
      <div>
        <label>Name</label>
        <input type="text" id="name" value={name}/>

        <label>Email</label>
        <input type="email" id="email" value={email}/>

        <label>Password</label>
        <input type="password" id="password" value={password}/>

        <button>
          {"test"}
        </button>
      </div>
    );
}