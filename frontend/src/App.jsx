import { useCallback, useEffect, useState } from "react";
import * as api from "./api.js";

export default function App() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [token, setTokenState] = useState(() => api.getToken());
  const [err, setErr] = useState("");
  const [accounts, setAccounts] = useState([]);
  const [dashboard, setDashboard] = useState(null);
  const [txList, setTxList] = useState({ items: [], total: 0, page: 1 });
  const [filters, setFilters] = useState({ category: "", min_amount: "", max_amount: "", type: "", suspicious: "" });

  const [newAccType, setNewAccType] = useState("bank");
  const [newAccBal, setNewAccBal] = useState("0");

  const [txAccountId, setTxAccountId] = useState("");
  const [txAmount, setTxAmount] = useState("");
  const [txType, setTxType] = useState("debit");
  const [txCategory, setTxCategory] = useState("food");
  const [txDesc, setTxDesc] = useState("");

  const loadProtected = useCallback(async () => {
    setErr("");
    try {
      const [acc, dash, txs] = await Promise.all([
        api.fetchAccounts(),
        api.fetchDashboard(),
        api.fetchTransactions({ page: 1, limit: 20 }),
      ]);
      setAccounts(acc);
      setDashboard(dash);
      setTxList(txs);
      if (acc.length) {
        setTxAccountId((prev) => prev || String(acc[0].id));
      }
    } catch (e) {
      setErr(e.message);
      if (e.message.includes("401") || e.message.toLowerCase().includes("credential")) {
        api.clearToken();
        setTokenState(null);
      }
    }
  }, []);

  useEffect(() => {
    if (token) loadProtected();
  }, [token, loadProtected]);

  async function handleRegister() {
    setErr("");
    try {
      await api.register(email, password);
      setErr("Registered. Now log in.");
    } catch (e) {
      setErr(e.message);
    }
  }

  async function handleLogin() {
    setErr("");
    try {
      const data = await api.login(email, password);
      api.setToken(data.access_token);
      setTokenState(data.access_token);
    } catch (e) {
      setErr(e.message);
    }
  }

  function handleLogout() {
    api.clearToken();
    setTokenState(null);
    setAccounts([]);
    setDashboard(null);
    setTxList({ items: [], total: 0, page: 1 });
  }

  async function handleCreateAccount() {
    setErr("");
    try {
      await api.createAccount(newAccType, Number(newAccBal));
      await loadProtected();
    } catch (e) {
      setErr(e.message);
    }
  }

  async function handleCreateTx() {
    setErr("");
    try {
      await api.createTransaction({
        account_id: Number(txAccountId),
        amount: Number(txAmount),
        type: txType,
        category: txCategory,
        description: txDesc || null,
      });
      setTxAmount("");
      setTxDesc("");
      await loadProtected();
    } catch (e) {
      setErr(e.message);
    }
  }

  async function applyFilters() {
    setErr("");
    try {
      const suspicious =
        filters.suspicious === "" ? undefined : filters.suspicious === "true";
      const txs = await api.fetchTransactions({
        category: filters.category || undefined,
        min_amount: filters.min_amount || undefined,
        max_amount: filters.max_amount || undefined,
        type: filters.type || undefined,
        suspicious,
        page: 1,
        limit: 20,
      });
      setTxList(txs);
    } catch (e) {
      setErr(e.message);
    }
  }

  if (!token) {
    return (
      <main>
        <h1>Risk &amp; portfolio tracker</h1>
        <p className="muted">Login connects the browser to FastAPI using JWT in localStorage.</p>
        <section>
          <label>Email</label>
          <input value={email} onChange={(e) => setEmail(e.target.value)} autoComplete="username" />
          <label>Password</label>
          <input
            type="password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            autoComplete="current-password"
          />
          <div className="row">
            <button type="button" onClick={handleRegister}>
              Register
            </button>
            <button type="button" className="secondary" onClick={handleLogin}>
              Login
            </button>
          </div>
          {err && <p className="error">{err}</p>}
        </section>
      </main>
    );
  }

  return (
    <main>
      <h1>Dashboard</h1>
      <button type="button" className="secondary" onClick={handleLogout}>
        Log out
      </button>

      {dashboard && (
        <section>
          <h2 className="muted" style={{ marginTop: 0 }}>
            Analytics
          </h2>
          <p>Total balance: {dashboard.total_balance}</p>
          <p>Monthly spend (debits this month): {dashboard.monthly_spend}</p>
          <p>Suspicious count: {dashboard.suspicious_count}</p>
          <p className="muted">Category breakdown</p>
          <ul>
            {Object.entries(dashboard.category_breakdown || {}).map(([k, v]) => (
              <li key={k}>
                {k}: {v}
              </li>
            ))}
          </ul>
        </section>
      )}

      <section>
        <h2 className="muted" style={{ marginTop: 0 }}>
          New account
        </h2>
        <div className="row">
          <div>
            <label>Type</label>
            <select value={newAccType} onChange={(e) => setNewAccType(e.target.value)}>
              <option value="bank">bank</option>
              <option value="investment">investment</option>
              <option value="wallet">wallet</option>
            </select>
          </div>
          <div>
            <label>Initial balance</label>
            <input value={newAccBal} onChange={(e) => setNewAccBal(e.target.value)} />
          </div>
        </div>
        <button type="button" onClick={handleCreateAccount}>
          Create
        </button>
      </section>

      <section>
        <h2 className="muted" style={{ marginTop: 0 }}>
          New transaction
        </h2>
        <label>Account</label>
        <select value={txAccountId} onChange={(e) => setTxAccountId(e.target.value)}>
          {accounts.map((a) => (
            <option key={a.id} value={a.id}>
              #{a.id} {a.account_type} (bal {a.balance})
            </option>
          ))}
        </select>
        <div className="row">
          <div>
            <label>Amount</label>
            <input value={txAmount} onChange={(e) => setTxAmount(e.target.value)} />
          </div>
          <div>
            <label>Type</label>
            <select value={txType} onChange={(e) => setTxType(e.target.value)}>
              <option value="debit">debit</option>
              <option value="credit">credit</option>
            </select>
          </div>
        </div>
        <label>Category</label>
        <input value={txCategory} onChange={(e) => setTxCategory(e.target.value)} />
        <label>Description (optional; empty may mark suspicious)</label>
        <input value={txDesc} onChange={(e) => setTxDesc(e.target.value)} />
        <button type="button" onClick={handleCreateTx}>
          Add transaction
        </button>
      </section>

      <section>
        <h2 className="muted" style={{ marginTop: 0 }}>
          Transactions (filter)
        </h2>
        <div className="row">
          <div>
            <label>Category</label>
            <input
              value={filters.category}
              onChange={(e) => setFilters((f) => ({ ...f, category: e.target.value }))}
            />
          </div>
          <div>
            <label>Min amount</label>
            <input
              value={filters.min_amount}
              onChange={(e) => setFilters((f) => ({ ...f, min_amount: e.target.value }))}
            />
          </div>
        </div>
        <div className="row">
          <div>
            <label>Max amount</label>
            <input
              value={filters.max_amount}
              onChange={(e) => setFilters((f) => ({ ...f, max_amount: e.target.value }))}
            />
          </div>
          <div>
            <label>Type</label>
            <select
              value={filters.type}
              onChange={(e) => setFilters((f) => ({ ...f, type: e.target.value }))}
            >
              <option value="">any</option>
              <option value="debit">debit</option>
              <option value="credit">credit</option>
            </select>
          </div>
        </div>
        <label>Suspicious</label>
        <select
          value={filters.suspicious}
          onChange={(e) => setFilters((f) => ({ ...f, suspicious: e.target.value }))}
        >
          <option value="">any</option>
          <option value="true">true</option>
          <option value="false">false</option>
        </select>
        <button type="button" className="secondary" onClick={applyFilters}>
          Apply filters
        </button>
        <p className="muted">
          Showing {txList.items?.length ?? 0} of {txList.total ?? 0} (page {txList.page})
        </p>
        <table>
          <thead>
            <tr>
              <th>ID</th>
              <th>Acct</th>
              <th>Amt</th>
              <th>Type</th>
              <th>Cat</th>
              <th>?</th>
            </tr>
          </thead>
          <tbody>
            {(txList.items || []).map((t) => (
              <tr key={t.id}>
                <td>{t.id}</td>
                <td>{t.account_id}</td>
                <td>{t.amount}</td>
                <td>{t.type}</td>
                <td>{t.category}</td>
                <td>{t.is_suspicious ? "yes" : ""}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </section>

      {err && <p className="error">{err}</p>}
    </main>
  );
}
