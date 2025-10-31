import React, { useState, useEffect } from 'react';

const API = process.env.REACT_APP_API || 'http://localhost:6000/api';

function Auth({ onAuth }) {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [mode, setMode] = useState('login');

  async function submit(e) {
    e.preventDefault();
    const res = await fetch(`${API}/auth/${mode}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email, password })
    });
    const j = await res.json();
    if (j.token) {
      localStorage.setItem('token', j.token);
      onAuth(j.token);
    } else {
      alert(j.error || 'auth failed');
    }
  }

  return (
    <div style={{maxWidth:400, margin:'40px auto'}}>
      <h2>{mode === 'login' ? 'Login' : 'Register'}</h2>
      <form onSubmit={submit}>
        <input value={email} onChange={e=>setEmail(e.target.value)} placeholder="email" required style={{width:'100%',padding:8,marginBottom:8}}/>
        <input value={password} onChange={e=>setPassword(e.target.value)} type="password" placeholder="password" required style={{width:'100%',padding:8,marginBottom:8}}/>
        <button type="submit" style={{padding:8}}>{mode}</button>
      </form>
      <button onClick={()=>setMode(mode==='login'?'register':'login')} style={{marginTop:8}}>
        Switch to {mode==='login'?'register':'login'}
      </button>
    </div>
  );
}

function AddVault({ token, onAdded }) {
  const [name, setName] = useState('');
  async function submit(e) {
    e.preventDefault();
    const res = await fetch(`${API}/secrets/vault`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: 'Bearer '+token },
      body: JSON.stringify({ name })
    });
    const j = await res.json();
    if (j.id) {
      alert('Vault created');
      onAdded();
    } else alert(j.error || 'failed');
  }
  return (
    <form onSubmit={submit} style={{marginBottom:20}}>
      <h3>Create Vault</h3>
      <input placeholder="Vault name" value={name} onChange={e=>setName(e.target.value)} required style={{width:'100%',padding:8,marginBottom:8}}/>
      <button type="submit">Create</button>
    </form>
  );
}

function AddSecret({ token, vaultId, onAdded }) {
  const [key, setKey] = useState('');
  const [value, setValue] = useState('');
  async function submit(e) {
    e.preventDefault();
    const res = await fetch(`${API}/secrets/vault/${encodeURIComponent(vaultId)}/secret`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: 'Bearer '+token },
      body: JSON.stringify({ key, value })
    });
    const j = await res.json();
    if (j.id) {
      alert('Secret stored (version '+j.version+')');
      onAdded();
    } else alert(j.error || 'failed');
  }
  return (
    <form onSubmit={submit} style={{marginBottom:20}}>
      <h4>Add Secret to Vault</h4>
      <input placeholder="Key (e.g. DB_PASSWORD)" value={key} onChange={e=>setKey(e.target.value)} required style={{width:'100%',padding:8,marginBottom:8}}/>
      <textarea placeholder="Secret value" value={value} onChange={e=>setValue(e.target.value)} required style={{width:'100%',padding:8,marginBottom:8}}/>
      <button type="submit">Store Secret</button>
    </form>
  );
}

function App() {
  const [token, setToken] = useState(localStorage.getItem('token') || '');
  const [vaults, setVaults] = useState([]);
  const [selectedVault, setSelectedVault] = useState(null);
  const [secrets, setSecrets] = useState([]);

  useEffect(()=>{ if(token) fetchVaults(); }, [token]);

  async function fetchVaults() {
    const res = await fetch(`${API}/secrets/vaults`, { headers: { Authorization: 'Bearer '+token }});
    const j = await res.json();
    setVaults(j.vaults || []);
    if ((j.vaults || []).length) setSelectedVault(j.vaults[0].id);
  }

  async function fetchSecrets(vaultId) {
    const res = await fetch(`${API}/secrets/vault/${encodeURIComponent(vaultId)}/secrets`, { headers: { Authorization: 'Bearer '+token }});
    const j = await res.json();
    setSecrets(j.secrets || []);
  }

  useEffect(()=>{ if (selectedVault) fetchSecrets(selectedVault); }, [selectedVault]);

  if (!token) return <Auth onAuth={t=>setToken(t)} />;

  return (
    <div style={{maxWidth:900, margin:'20px auto', padding:20}}>
      <h1>CloudVault</h1>
      <button onClick={()=>{ localStorage.removeItem('token'); setToken(''); }}>Logout</button>

      <AddVault token={token} onAdded={fetchVaults} />

      <h3>Your Vaults</h3>
      <select value={selectedVault || ''} onChange={e=>setSelectedVault(e.target.value)}>
        <option value="">-- select vault --</option>
        {vaults.map(v => <option key={v.id} value={v.id}>{v.name}</option>)}
      </select>

      {selectedVault && <>
        <AddSecret token={token} vaultId={selectedVault} onAdded={()=>fetchSecrets(selectedVault)} />
        <h4>Secrets (latest versions)</h4>
        <ul>
          {secrets.map(s => (
            <li key={s.id} style={{marginBottom:8}}>
              <strong>{s.key}</strong> — version {s.version} — {new Date(s.created_at).toLocaleString()}
              <div>
                <button onClick={async ()=> {
                  const res = await fetch(`${API}/secrets/vault/${encodeURIComponent(selectedVault)}/secret/${encodeURIComponent(s.key)}`, { headers: { Authorization: 'Bearer '+token }});
                  const j = await res.json();
                  if (j.value) alert('Value:\n' + j.value);
                  else alert(j.error || 'failed');
                }}>Reveal</button>
              </div>
            </li>
          ))}
        </ul>
      </>}
    </div>
  );
}

export default App;
