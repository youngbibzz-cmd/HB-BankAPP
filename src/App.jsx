import { useEffect, useMemo, useState } from 'react'
import {
  ArrowDownLeft, ArrowDownToLine, ArrowLeftRight, ArrowRight, ArrowUpRight,
  Banknote, Bell, Bolt, Check, ChevronDown, CircleHelp, CreditCard, Eye,
  EyeOff, FileText, Fingerprint, Gift, Grid2X2, Headphones, History,
  Home, LockKeyhole, LogOut, Menu, MoreHorizontal, PiggyBank, Plus,
  ReceiptText, Search, Settings, ShieldCheck, Smartphone, Sparkles,
  TrendingDown, TrendingUp, UserRound, Users, Wallet, X, Zap,
} from 'lucide-react'

const money = (value) => new Intl.NumberFormat('en-NG', { style: 'currency', currency: 'NGN', maximumFractionDigits: 0 }).format(Number(value || 0))
const dayLabel = (date) => new Intl.DateTimeFormat('en-NG', { day: '2-digit', month: 'short' }).format(date)
const navSections = [
  { title: 'MY MONEY', items: [['Overview', Home], ['Transactions', History], ['Transfer', ArrowLeftRight], ['Pay bills', ReceiptText], ['Airtime & data', Smartphone]] },
  { title: 'PLAN AHEAD', items: [['Savings', PiggyBank], ['Fixed deposits', LockKeyhole], ['Cards', CreditCard], ['Loans', Banknote]] },
]
const serviceKinds = {
  Deposit: { icon: ArrowDownToLine, subtitle: 'Move money into your HB account.', fields: [['amount', 'Amount', 'number', '₦ 0.00'], ['source', 'Deposit method', 'select', ['Bank transfer', 'Debit card', 'Cash deposit']]] },
  Withdraw: { icon: ArrowUpRight, subtitle: 'Withdraw funds from your available balance.', fields: [['amount', 'Amount', 'number', '₦ 0.00'], ['destination', 'Send to', 'select', ['My linked bank account', 'Cash pickup']]] },
  Transfer: { icon: ArrowLeftRight, subtitle: 'Send money to another bank account.', fields: [['recipient', 'Recipient name', 'text', 'e.g. Tolu Adeyemi'], ['accountNumber', 'Account number', 'text', '10-digit account number'], ['bank', 'Bank', 'select', ['Access Bank', 'First Bank', 'GTBank', 'Kuda', 'Moniepoint', 'Other bank']], ['amount', 'Amount', 'number', '₦ 0.00'], ['note', 'Description (optional)', 'text', 'What is it for?']] },
  'Pay bill': { icon: ReceiptText, subtitle: 'Pay for a service from your HB account.', fields: [['service', 'Bill type', 'select', ['Electricity', 'Internet / TV', 'Betting wallet']], ['provider', 'Provider', 'select', ['Ikeja Electric', 'Eko Electric', 'Abuja Electric', 'DSTV', 'GOtv', 'StarTimes', 'Bet9ja', 'SportyBet']], ['customerRef', 'Meter, smartcard or account number', 'text', 'Enter customer reference'], ['amount', 'Amount', 'number', '₦ 0.00']] },
  'Airtime & data': { icon: Smartphone, subtitle: 'Top up a phone or buy a data bundle.', fields: [['bundle', 'Purchase type', 'select', ['Airtime', 'Data bundle']], ['network', 'Network', 'select', ['MTN', 'Airtel', 'Glo', '9mobile']], ['phone', 'Phone number', 'tel', '080 0000 0000'], ['amount', 'Amount', 'number', '₦ 0.00']] },
  'Fixed deposit': { icon: LockKeyhole, subtitle: 'Set money aside until maturity. This sandbox returns principal only.', fields: [['amount', 'Amount to lock', 'number', '₦ 0.00'], ['term', 'Investment term', 'select', ['3 months', '6 months', '12 months']]] },
  'Create savings goal': { icon: PiggyBank, subtitle: 'Give your next big idea a name and a target.', fields: [['goalName', 'Goal name', 'text', 'e.g. Holiday fund'], ['target', 'Savings target', 'number', '₦ 0.00'], ['amount', 'Start with (optional)', 'number', '₦ 0.00']] },
  'Add to savings': { icon: PiggyBank, subtitle: 'Move money from your balance into a savings goal.', fields: [['goalId', 'Savings goal', 'goals'], ['amount', 'Amount to save', 'number', '₦ 0.00']] },
}

const TOKEN_KEY = 'hb-bankapp-token'

async function api(path, { token, method = 'GET', body } = {}) {
  let response
  try {
    response = await fetch(`/api${path}`, {
      method,
      headers: { ...(body ? { 'Content-Type': 'application/json' } : {}), ...(token ? { Authorization: `Bearer ${token}` } : {}) },
      ...(body ? { body: JSON.stringify(body) } : {}),
    })
  } catch {
    throw new Error('Cannot reach the Harbor API. Start the backend and try again.')
  }
  const data = await response.json().catch(() => ({}))
  if (!response.ok) {
    const error = new Error(data.message || 'The request could not be completed.')
    error.status = response.status
    throw error
  }
  return data
}

function mapDashboard(data) {
  const transactions = data.transactions.map((item) => ({
    id: item.id,
    title: item.description,
    detail: item.counterparty || item.kind.replaceAll('_', ' '),
    category: item.kind.replaceAll('_', ' '),
    amount: item.amount_cents / 100,
    direction: item.direction,
    status: item.status,
    date: item.created_at,
    icon: item.direction === 'in' ? ArrowDownLeft : ArrowUpRight,
  }))
  const goals = data.savings.map((item, index) => ({
    id: item.id, name: item.name, target: item.target_cents / 100,
    current: item.saved_cents / 100, color: index % 2 ? 'lilac' : 'mint',
  }))
  const fixedDeposits = data.fixedDeposits.filter((item) => item.status === 'LOCKED').map((item) => ({
    id: item.id, name: `${item.term_days}-day fixed deposit`, principal: item.principal_cents / 100,
    rate: 0, days: Math.max(0, Math.ceil((new Date(item.matures_at) - Date.now()) / 86400000)),
  }))
  return {
    name: data.user.fullName, email: data.user.email,
    account: data.user.accountNumber.replace(/(\d{3})(?=\d)/g, '$1 '),
    balance: data.balanceCents / 100,
    savings: goals.reduce((sum, goal) => sum + goal.current, 0),
    fixed: fixedDeposits.reduce((sum, item) => sum + item.principal, 0),
    transactions, goals, fixedDeposits,
  }
}

function mapLoan(row) {
  const status = { PENDING_REVIEW: 'Pending', APPROVED: 'Approved', DECLINED: 'Declined' }[row.status] || row.status
  return {
    id: row.id, name: row.applicant?.fullName || '', email: row.applicant?.email || '',
    amount: row.amount_cents / 100, purpose: row.purpose, term: row.term_months,
    status, date: row.created_at,
  }
}

function App() {
  const [token, setToken] = useState(() => localStorage.getItem(TOKEN_KEY))
  const [session, setSession] = useState(null)
  const [account, setAccount] = useState(null)
  const [loanApplications, setLoanApplications] = useState([])
  const [active, setActive] = useState('Overview')
  const [modal, setModal] = useState('')
  const [toast, setToast] = useState('')
  const [mobileOpen, setMobileOpen] = useState(false)
  const [hideBalance, setHideBalance] = useState(false)
  const [query, setQuery] = useState('')
  const [transactionFilter, setTransactionFilter] = useState('All')
  const [busy, setBusy] = useState(false)
  const [loadError, setLoadError] = useState('')

  const refresh = async (activeToken = token) => {
    if (!activeToken) return
    setLoadError('')
    const profile = await api('/me', { token: activeToken })
    const user = profile.user
    if (user.role === 'admin') {
      const result = await api('/admin/loans', { token: activeToken })
      setSession({ role: user.role, name: user.fullName, email: user.email })
      setAccount({ name: user.fullName, email: user.email, account: 'ADMIN', balance: 0, savings: 0, fixed: 0, transactions: [], goals: [], fixedDeposits: [] })
      setLoanApplications(result.loans.map(mapLoan))
      setActive('Loan applications')
      return
    }
    const data = await api('/dashboard', { token: activeToken })
    const mapped = mapDashboard(data)
    setSession({ role: user.role, name: mapped.name, email: mapped.email })
    setAccount(mapped)
    setLoanApplications(data.loans.map((loan) => mapLoan({ ...loan, applicant: user })))
  }

  useEffect(() => {
    if (!token) { setAccount(null); setSession(null); return }
    refresh(token).catch((error) => {
      if (error.status === 401) { localStorage.removeItem(TOKEN_KEY); setToken(null); return }
      setLoadError(error.message)
    })
  }, [token])

  useEffect(() => {
    if (!toast) return undefined
    const timer = setTimeout(() => setToast(''), 3200)
    return () => clearTimeout(timer)
  }, [toast])

  const greeting = useMemo(() => {
    const hour = new Date().getHours()
    return hour < 12 ? 'Good morning' : hour < 17 ? 'Good afternoon' : 'Good evening'
  }, [])
  const transactions = account?.transactions || []

  async function enterDemo(credentials) {
    const { expectedRole, ...login } = credentials
    const result = await api('/auth/login', { method: 'POST', body: login })
    if (expectedRole && result.user.role !== expectedRole) throw new Error(`These credentials are for a ${result.user.role} account. Choose the matching sign-in type.`)
    localStorage.setItem(TOKEN_KEY, result.token)
    setToken(result.token)
    setActive(result.user.role === 'admin' ? 'Loan applications' : 'Overview')
  }
  async function register(name, email, password) {
    const result = await api('/auth/register', { method: 'POST', body: { fullName: name, email, password } })
    localStorage.setItem(TOKEN_KEY, result.token)
    setToken(result.token)
    setActive('Overview')
  }
  function logout() {
    localStorage.removeItem(TOKEN_KEY); setToken(null); setSession(null); setAccount(null)
    setActive('Overview'); setModal(''); setLoanApplications([])
  }
  function navigate(page) { setActive(page); setMobileOpen(false) }

  async function decideLoan(applicationId, decision) {
    const result = await api(`/admin/loans/${encodeURIComponent(applicationId)}`, {
      token, method: 'PATCH', body: { decision: decision.toUpperCase() },
    })
    setLoanApplications(result.loans.map(mapLoan))
    setToast(result.notice)
  }

  async function submitAction(kind, values) {
    const amount = Number(values.amount || 0)
    const amountBody = { amount }
    let path
    let body = amountBody
    if (kind === 'Deposit') path = '/wallet/deposit'
    else if (kind === 'Withdraw') path = '/wallet/withdraw'
    else if (kind === 'Transfer') {
      path = '/transfers'
      body = { ...amountBody, bankName: values.bank || 'Other bank', recipientName: values.recipient, accountNumber: values.accountNumber }
    } else if (kind === 'Pay bill' || kind === 'Airtime & data') {
      path = '/bills/pay'
      const type = kind === 'Airtime & data' || values.service === 'Airtime' ? 'airtime' : values.service === 'Betting wallet' ? 'betting' : values.service === 'Internet / TV' ? 'tv' : 'electricity'
      body = { ...amountBody, billType: type, provider: kind === 'Airtime & data' ? `${values.network} ${values.bundle}` : values.provider || 'Demo provider', recipient: values.customerRef || values.phone || 'Demo recipient' }
    } else if (kind === 'Fixed deposit') {
      path = '/fixed-deposits'
      body = { ...amountBody, termDays: values.term?.startsWith('3') ? 90 : values.term?.startsWith('6') ? 180 : 365 }
    } else if (kind === 'Create savings goal') {
      path = '/savings'
      body = { name: values.goalName, targetAmount: Number(values.target), initialAmount: amount }
    } else if (kind === 'Add to savings') {
      if (!values.goalId) throw new Error('Create a savings goal before adding money.')
      path = `/savings/${encodeURIComponent(values.goalId)}/contributions`
    } else throw new Error('This action is not available.')

    setBusy(true)
    try {
      const result = await api(path, { token, method: 'POST', body })
      const mapped = mapDashboard(result)
      setAccount(mapped)
      setLoanApplications(result.loans.map((loan) => mapLoan({ ...loan, applicant: { fullName: mapped.name, email: mapped.email } })))
      setModal('')
      setToast(result.notice || `${kind} completed · ${money(amount)}`)
    } catch (error) { if (error.status === 401) logout(); throw error }
    finally { setBusy(false) }
  }

  async function applyForLoan(values) {
    setBusy(true)
    try {
      const result = await api('/loans/apply', { token, method: 'POST', body: { amount: Number(values.amount), purpose: values.purpose.trim(), termMonths: Number(values.term) } })
      const mapped = mapDashboard(result)
      setAccount(mapped)
      setLoanApplications(result.loans.map((loan) => mapLoan({ ...loan, applicant: { fullName: mapped.name, email: mapped.email } })))
      setToast(result.notice || 'Loan application saved.')
    } catch (error) { if (error.status === 401) logout(); throw error }
    finally { setBusy(false) }
  }

  if (!token) return <AuthScreen onLogin={enterDemo} onRegister={register} />
  if (!session || !account) return <div className="loading-screen">{loadError ? <><p>{loadError}</p><button className="primary-button" onClick={() => refresh().catch((error) => { if (error.status === 401) logout(); else setLoadError(error.message) })}>Try again</button><button className="outline-button" onClick={logout}>Sign out</button></> : 'Loading your account…'}</div>
  const isAdmin = session.role === 'admin'
  return (
    <div className="app-shell">
      <Sidebar active={active} onNavigate={navigate} onLogout={logout} isAdmin={isAdmin} account={account} mobileOpen={mobileOpen} onClose={() => setMobileOpen(false)} onAction={setModal} transactionCount={transactions.length} />
      <main className="main-area">
        <header className="topbar">
          <button className="mobile-menu icon-button" onClick={() => setMobileOpen(true)} aria-label="Open menu"><Menu size={20} /></button>
          <div className="breadcrumb"><span>{isAdmin ? 'ADMIN CONSOLE' : 'PERSONAL BANKING'}</span><span className="crumb-dot">/</span><strong>{active}</strong></div>
          <div className="topbar-actions"><button className="help-link" onClick={() => setToast('Support is available in this sandbox.') }><CircleHelp size={17} /> <span>Help centre</span></button><button className="icon-button notification" onClick={() => setToast('You’re all caught up.')} aria-label="Notifications"><Bell size={19} /><i /></button><button className="profile-chip" onClick={logout}><span className="avatar">{session.name.split(' ').map((part) => part[0]).slice(0, 2).join('')}</span><span className="profile-name">{session.name.split(' ')[0]}</span><ChevronDown size={15} /></button></div>
        </header>
        <div className="page-content">
          {isAdmin ? <AdminLoans applications={loanApplications} onDecision={decideLoan} /> : <>
            {active === 'Overview' && <Overview account={account} transactions={transactions} greeting={greeting} hideBalance={hideBalance} onToggleBalance={() => setHideBalance(!hideBalance)} onAction={setModal} onNavigate={navigate} />}
            {active === 'Transactions' && <Transactions transactions={transactions} query={query} onQuery={setQuery} filter={transactionFilter} onFilter={setTransactionFilter} />}
            {active === 'Transfer' && <ServicePage title="Transfer money" subtitle="Simulate a sandbox account transfer." icon={ArrowLeftRight} action={() => setModal('Transfer')} account={account} />}
            {active === 'Pay bills' && <ServicePage title="Pay a bill" subtitle="Simulate a sandbox bill payment." icon={ReceiptText} action={() => setModal('Pay bill')} account={account} />}
            {active === 'Airtime & data' && <ServicePage title="Airtime & data" subtitle="Simulate a sandbox top-up." icon={Smartphone} action={() => setModal('Airtime & data')} account={account} />}
            {active === 'Savings' && <Savings account={account} onAction={setModal} />}
            {active === 'Fixed deposits' && <FixedDeposits account={account} onAction={setModal} />}
            {active === 'Cards' && <Cards account={account} />}
            {active === 'Loans' && <Loans account={account} applications={loanApplications.filter((item) => item.email === account.email)} onApply={applyForLoan} busy={busy} />}
            {active === 'Settings' && <SettingsPage session={session} onNotify={setToast} />}
          </>}
        </div>
      </main>
      {modal && <ActionModal kind={modal} account={account} onClose={() => setModal('')} onSubmit={submitAction} busy={busy} />}
      {toast && <div className="toast"><span className="toast-check"><Check size={15} /></span>{toast}</div>}
    </div>
  )
}

function Brand({ small = false }) {
  return <div className={'brand ' + (small ? 'brand-small' : '')}><span className="brand-icon"><span /><span /><span /><span /></span><span>hb<span className="brand-bank">bank</span></span></div>
}
function AuthScreen({ onLogin, onRegister }) {
  const [mode, setMode] = useState('login')
  const [role, setRole] = useState('customer')
  const [name, setName] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  async function submit(event) {
    event.preventDefault()
    setError('')
    setBusy(true)
    try {
      if (mode === 'register') await onRegister(name, email, password)
      else await onLogin({ email, password, expectedRole: role })
    } catch (exception) { setError(exception.message || 'Could not sign in.') }
    finally { setBusy(false) }
  }
  return (
    <div className="auth-layout">
      <section className="auth-visual">
        <div className="auth-visual-top"><Brand /><span className="secure-label"><ShieldCheck size={15} /> Sandbox banking account</span></div>
        <div className="auth-copy"><span className="overline"><Sparkles size={14} /> BANKING, WITH MORE HEART</span><h1>Your money.<br /><em>Your momentum.</em></h1><p>A calmer, clearer way to move through life. Everything you need, in one little place.</p>
          <div className="visual-card"><div className="visual-card-head"><span>YOUR EVERYDAY ACCOUNT</span><MoreHorizontal size={18} /></div><div className="visual-card-balance">₦ 2,847,500<span>.00</span></div><div className="visual-card-bottom"><span>Amara Okafor</span><span>•••• 4816</span></div><div className="card-glow" /></div>
          <div className="auth-proof"><div className="proof-avatars"><span>AO</span><span>TK</span><span>MI</span><span>+</span></div><p><strong>Made for real life.</strong><br />Move at your own pace, every day.</p><div className="proof-spark">✳</div></div>
        </div>
        <div className="auth-visual-foot"><span>HB Bank · Sandbox experience</span><span><LockKeyhole size={13} /> Sandbox records are stored in the connected database</span></div>
      </section>
      <section className="auth-form-side"><div className="auth-mobile-brand"><Brand /></div><div className="auth-form-wrap">
        <div className="auth-welcome"><span className="overline">WELCOME TO HB BANK</span><h2>{mode === 'login' ? 'A good day starts here.' : 'Let’s get you set up.'}</h2><p>{mode === 'login' ? 'Sign in to pick up right where you left off.' : 'Create your account in just a few moments.'}</p></div>
        <div className="auth-tabs"><button className={mode === 'login' ? 'selected' : ''} onClick={() => { setMode('login'); setError('') }}>Sign in</button><button className={mode === 'register' ? 'selected' : ''} onClick={() => { setMode('register'); setRole('customer'); setError('') }}>Create account</button></div>
        {mode === 'login' && <div className="role-switch" aria-label="Account type"><button type="button" className={role === 'customer' ? 'chosen' : ''} onClick={() => { setRole('customer'); setEmail((current) => current === 'youngbibzz@gmail.com' ? '' : current); setPassword(''); setError('') }}><UserRound size={16} /> Personal</button><button type="button" className={role === 'admin' ? 'chosen' : ''} onClick={() => { setRole('admin'); setEmail('youngbibzz@gmail.com'); setPassword(''); setError('') }}><ShieldCheck size={16} /> Admin</button></div>}
        <form className="auth-form" onSubmit={submit}>
          {mode === 'register' && <label>Full name<div className="input-wrap"><UserRound size={17} /><input placeholder="How should we call you?" value={name} onChange={(e) => setName(e.target.value)} required /></div></label>}
          <label>Email address<div className="input-wrap"><span className="at-sign">@</span><input type="email" placeholder="you@example.com" value={email} onChange={(e) => setEmail(e.target.value)} required /></div></label>
          <label>Password<div className="input-wrap"><LockKeyhole size={17} /><input type={showPassword ? 'text' : 'password'} placeholder="At least 10 characters" value={password} onChange={(e) => setPassword(e.target.value)} required minLength={10} maxLength={128} /><button type="button" className="input-action" onClick={() => setShowPassword(!showPassword)} aria-label="Toggle password visibility">{showPassword ? <EyeOff size={17} /> : <Eye size={17} />}</button></div></label>
          {mode === 'login' && <div className="form-row"><label className="remember"><input type="checkbox" defaultChecked /> <span>Remember me</span></label><button type="button" className="text-button" onClick={() => setError('Password recovery is a demo-only screen.')}>Forgot password?</button></div>}
          {error && <div className="inline-error">{error}</div>}
          <button className="primary-button auth-submit" type="submit" disabled={busy}>{busy ? 'Please wait…' : mode === 'login' ? 'Sign in to HB Bank' : 'Create my account'} <ArrowRight size={17} /></button>
        </form>
        <div className="demo-hint"><Sparkles size={15} /><span><strong>{role === 'admin' && mode === 'login' ? 'Admin access:' : 'Sandbox account:'}</strong> {role === 'admin' && mode === 'login' ? 'Sign in with the administrator credentials configured for this app.' : 'Create an account or sign in with the email and password you registered.'}</span></div>
        <div className="auth-foot"><span>By continuing, you agree to our <a href="#terms" onClick={(e) => { e.preventDefault(); setError('Terms are placeholders in this frontend demo.') }}>Terms</a> and <a href="#privacy" onClick={(e) => { e.preventDefault(); setError('Privacy policy is a placeholder in this frontend demo.') }}>Privacy Policy</a>.</span><span>Need a hand? <button className="text-button" onClick={() => setError('Help centre is a demo placeholder.')}>We’re here</button></span></div>
      </div></section>
    </div>
  )
}
function Sidebar({ active, onNavigate, onLogout, isAdmin, account, mobileOpen, onClose, onAction, transactionCount }) {
  const nav = isAdmin ? [['Loan applications', Banknote]] : navSections.flatMap((section) => section.items)
  return <>
    <aside className={'sidebar ' + (mobileOpen ? 'sidebar-open' : '')}>
      <div className="side-brand"><Brand /><button className="side-close icon-button" onClick={onClose}><X size={18} /></button></div>
      {!isAdmin && <button className="account-switcher"><span className="account-mini-icon"><Wallet size={17} /></span><span><small>PERSONAL ACCOUNT</small><strong>Everyday account</strong></span><ChevronDown size={15} /></button>}
      <nav className="side-nav">
        {!isAdmin ? navSections.map((section) => <div className="nav-section" key={section.title}><p>{section.title}</p>{section.items.map(([label, Icon]) => <NavButton key={label} label={label} Icon={Icon} active={active} onNavigate={onNavigate} count={transactionCount} />)}</div>) : <div className="nav-section"><p>WORKSPACE</p>{nav.map(([label, Icon]) => <NavButton key={label} label={label} Icon={Icon} active={active} onNavigate={onNavigate} count={transactionCount} />)}</div>}
      </nav>
      {!isAdmin && <div className="side-quick"><p>QUICK ACTIONS</p><button onClick={() => onAction('Deposit')}><Plus size={16} /> Add money</button><button onClick={() => onAction('Transfer')}><ArrowUpRight size={16} /> Send money</button></div>}
      <div className="side-spacer" />
      <div className="side-help"><div className="help-art"><Headphones size={19} /><span>We’re all ears</span></div><p>Need a hand with anything?</p><button onClick={() => onNavigate('Settings')}>Visit help centre <ArrowRight size={14} /></button></div>
      <button className="side-profile" onClick={onLogout}><span className="avatar avatar-green">{(account.name || 'HB').split(' ').map((part) => part[0]).slice(0, 2).join('')}</span><span><strong>{account.name}</strong><small>{isAdmin ? 'Administrator' : 'Personal account'}</small></span><LogOut size={16} /></button>
      <div className="side-bottom"><span>HB Bank · Demo v1.0</span><button onClick={onLogout}>Sign out</button></div>
    </aside>
    {mobileOpen && <button className="mobile-scrim" onClick={onClose} aria-label="Close navigation" />}
  </>
}
function NavButton({ label, Icon, active, onNavigate, count }) {
  return <button className={'nav-link ' + (active === label ? 'active' : '')} onClick={() => onNavigate(label)}><Icon size={18} strokeWidth={1.8} /><span>{label}</span>{label === 'Transactions' && count > 0 && <span className="nav-count">{count}</span>}</button>
}
function Overview({ account, transactions, greeting, hideBalance, onToggleBalance, onAction, onNavigate }) {
  const max = Math.max(...account.goals.map((item) => item.target), 1)
  return <>
    <div className="welcome-row"><div><span className="overline">{new Intl.DateTimeFormat('en-NG', { weekday: 'long', day: 'numeric', month: 'long' }).format(new Date()).toUpperCase()}</span><h1>{greeting}, {account.name.split(' ')[0]} <span className="wave">✳</span></h1><p>Here’s your money story, all in one place.</p></div><button className="outline-button" onClick={() => onAction('Deposit')}><Plus size={17} /> Add money</button></div>
    <section className="balance-card">
      <div className="balance-card-top"><span><span className="balance-status" /> TOTAL AVAILABLE BALANCE</span><button className="balance-eye" onClick={onToggleBalance} aria-label="Toggle balance">{hideBalance ? <EyeOff size={17} /> : <Eye size={17} />}</button></div>
      <div className="balance-amount">{hideBalance ? '₦ ••••••••' : money(account.balance)}<span>{hideBalance ? '' : '.00'}</span></div>
      <div className="balance-meta"><span><span className="account-number">{account.account}</span> <button onClick={() => navigator.clipboard?.writeText(account.account.replace(/\D/g, '')).then(() => {})}><FileText size={13} /> Copy account number</button></span><span className="balance-change"><TrendingUp size={15} /> Sandbox <small>ledger</small></span></div>
      <svg className="balance-chart" viewBox="0 0 900 100" preserveAspectRatio="none" aria-label="Balance trend chart"><defs><linearGradient id="chartFill" x1="0" x2="0" y1="0" y2="1"><stop offset="0%" stopColor="#b5f2cc" stopOpacity=".35" /><stop offset="100%" stopColor="#b5f2cc" stopOpacity="0" /></linearGradient></defs><path d="M0 80 C55 75 70 50 130 56 S210 77 260 54 S337 49 380 60 S460 29 500 38 S566 58 610 31 S684 42 720 21 S800 40 840 19 S876 20 900 8 V100 H0Z" fill="url(#chartFill)" /><path d="M0 80 C55 75 70 50 130 56 S210 77 260 54 S337 49 380 60 S460 29 500 38 S566 58 610 31 S684 42 720 21 S800 40 840 19 S876 20 900 8" fill="none" stroke="#a6e8bd" strokeWidth="3" /></svg>
      <div className="chart-dates"><span>01 NOV</span><span>08 NOV</span><span>15 NOV</span><span>22 NOV</span><span>30 NOV</span></div>
    </section>
    <section className="quick-grid">{[['Deposit', ArrowDownToLine, 'Add funds'], ['Withdraw', ArrowUpRight, 'Cash out'], ['Transfer', ArrowLeftRight, 'Send money'], ['Pay bill', ReceiptText, 'Pay a bill'], ['Airtime & data', Smartphone, 'Stay connected']].map(([kind, Icon, label]) => <button className="quick-action" key={kind} onClick={() => onAction(kind)}><span className={'quick-icon qi-' + kind.toLowerCase().replaceAll(' ', '-').replace('&', 'and')}><Icon size={20} /></span><strong>{label}</strong><span className="quick-arrow"><ArrowRight size={14} /></span></button>)}</section>
    <div className="dashboard-grid">
      <section className="panel transactions-panel"><div className="panel-heading"><div><span className="overline">THE LATEST</span><h2>Recent activity</h2></div><button className="text-button panel-link" onClick={() => onNavigate('Transactions')}>All transactions <ArrowRight size={14} /></button></div><TransactionList transactions={transactions.slice(0, 5)} compact /></section>
      <div className="right-stack">
        <section className="panel savings-panel"><div className="panel-heading"><div><span className="overline">YOUR GOALS</span><h2>Savings pots</h2></div><button className="icon-button" onClick={() => onNavigate('Savings')} aria-label="View savings"><ArrowRight size={17} /></button></div>{account.goals.slice(0, 2).map((goal) => <div className="goal-item" key={goal.id}><div className="goal-icon"><PiggyBank size={18} /></div><div className="goal-content"><div className="goal-title"><strong>{goal.name}</strong><span>{Math.round(goal.current / Math.max(goal.target, 1) * 100)}%</span></div><div className="progress-track"><span className={goal.color} style={{ width: Math.min(goal.current / Math.max(goal.target, 1) * 100, 100) + '%' }} /></div><small>{money(goal.current)} <span>of {money(goal.target)}</span></small></div></div>)}<button className="goal-add" onClick={() => onAction('Create savings goal')}><Plus size={16} /> Create a new goal</button></section>
        <section className="insight-card"><span className="insight-mark"><Sparkles size={18} /></span><div><strong>A little progress adds up.</strong><p>You’ve put {money(account.savings)} aside. Future you says thanks.</p><button onClick={() => onNavigate('Savings')}>See your savings <ArrowRight size={13} /></button></div></section>
      </div>
    </div>
    <div className="footnote"><ShieldCheck size={14} /> All balances and transactions are simulated. No real bank, biller, or payment network is contacted.</div>
  </>
}
function TransactionList({ transactions, compact = false }) {
  return <div className={'transaction-list ' + (compact ? 'compact' : '')}>{transactions.length ? transactions.map((item) => {
    const Icon = item.icon || (item.direction === 'in' ? ArrowDownLeft : CreditCard)
    return <div className="transaction-row" key={item.id}><span className={'transaction-icon ' + (item.direction === 'in' ? 'positive-icon' : '')}><Icon size={17} /></span><span className="transaction-info"><strong>{item.title}</strong><small>{item.detail}</small></span><span className="transaction-date">{dayLabel(new Date(item.date))}</span><span className={'transaction-amount ' + (item.direction === 'in' ? 'positive' : '')}>{item.direction === 'in' ? '+' : '−'}{money(item.amount)}</span><span className="transaction-state"><i /> {item.status || 'SIMULATED'}</span></div>
  }) : <div className="empty-state"><History size={22} /><p>No activity yet. Your transactions will show up here.</p></div>}</div>
}
function Transactions({ transactions, query, onQuery, filter, onFilter }) {
  const filtered = transactions.filter((item) => (filter === 'All' || (filter === 'Money in' ? item.direction === 'in' : item.direction === 'out')) && (item.title + item.detail + item.category).toLowerCase().includes(query.toLowerCase()))
  return <><PageHeader eyebrow="YOUR ACTIVITY" title="Transactions" description="A clear view of everything moving in and out." action={<button className="outline-button" onClick={() => window.print()}><FileText size={16} /> Download statement</button>} /><section className="panel full-panel"><div className="table-toolbar"><div className="search-box"><Search size={16} /><input placeholder="Search your activity" value={query} onChange={(e) => onQuery(e.target.value)} /></div><div className="filter-tabs">{['All', 'Money in', 'Money out'].map((value) => <button className={filter === value ? 'active' : ''} key={value} onClick={() => onFilter(value)}>{value}</button>)}</div></div><TransactionList transactions={filtered} /></section><div className="footnote"><ShieldCheck size={14} /> Transaction history is loaded from your sandbox account.</div></>
}
function PageHeader({ eyebrow, title, description, action }) {
  return <div className="page-heading"><div><span className="overline">{eyebrow}</span><h1>{title}</h1><p>{description}</p></div>{action}</div>
}
function ServicePage({ title, subtitle, icon: Icon, action, account }) {
  return <><PageHeader eyebrow="MOVE WITH EASE" title={title} description={subtitle} /><div className="service-layout"><div className="service-main panel"><div className="service-illustration"><span className="service-illustration-icon"><Icon size={26} /></span><Sparkles size={19} className="service-spark" /><span className="service-orb" /></div><h2>{title === 'Transfer money' ? 'Send a little something.' : title === 'Pay a bill' ? 'The boring stuff, sorted.' : 'Stay close to your people.'}</h2><p>Choose an amount and we’ll take care of the rest. It’s quick, simple, and all in one place.</p><button className="primary-button" onClick={action}>{title === 'Transfer money' ? 'Start a transfer' : title === 'Pay a bill' ? 'Choose a bill' : 'Buy airtime or data'} <ArrowRight size={16} /></button></div><aside className="service-aside"><section className="panel account-summary"><span className="overline">PAYING FROM</span><div className="summary-account"><span className="summary-icon"><Wallet size={18} /></span><span><strong>Everyday account</strong><small>{account.account}</small></span></div><div className="summary-balance"><small>Available balance</small><strong>{money(account.balance)}</strong></div></section><section className="trust-card"><ShieldCheck size={18} /><strong>Your money stays protected</strong><p>Review every detail before confirming. This demo won’t connect to real payment networks.</p></section></aside></div></>
}
function Savings({ account, onAction }) {
  const totalTarget = account.goals.reduce((sum, goal) => sum + goal.target, 0)
  const totalSaved = account.goals.reduce((sum, goal) => sum + goal.current, 0)
  return <><PageHeader eyebrow="LITTLE BY LITTLE" title="Your savings" description="Small steps today. A little more freedom tomorrow." action={<button className="primary-button" onClick={() => onAction('Create savings goal')}><Plus size={17} /> New savings goal</button>} /><div className="savings-overview"><div className="panel savings-total"><div><span className="overline">TOTAL IN SAVINGS</span><h2>{money(account.savings)}</h2><p>Across {account.goals.length} personal goals</p></div><span className="savings-total-icon"><PiggyBank size={23} /></span><div className="savings-total-foot"><span><TrendingUp size={15} /> Your goals are growing</span><button onClick={() => onAction('Add to savings')}>Move money in <ArrowRight size={14} /></button></div></div><div className="panel savings-stat"><span className="overline">GOAL PROGRESS</span><div className="big-stat">{Math.round(totalSaved / Math.max(totalTarget, 1) * 100)}<small>%</small></div><p>{money(totalSaved)} saved of {money(totalTarget)} total goal</p><div className="progress-track large"><span className="mint" style={{ width: Math.min(totalSaved / Math.max(totalTarget, 1) * 100, 100) + '%' }} /></div></div></div><div className="section-title"><div><span className="overline">KEEP GOING</span><h2>Your savings pots</h2></div><button className="outline-button" onClick={() => onAction('Add to savings')}><Plus size={15} /> Add money</button></div><div className="goal-grid">{account.goals.map((goal) => <article className="panel goal-card" key={goal.id}><div className="goal-card-top"><span className={'goal-card-icon ' + goal.color}><PiggyBank size={20} /></span><button className="icon-button"><MoreHorizontal size={18} /></button></div><h3>{goal.name}</h3><p>Target {money(goal.target)}</p><div className="progress-track"><span className={goal.color} style={{ width: Math.min(goal.current / Math.max(goal.target, 1) * 100, 100) + '%' }} /></div><div className="goal-card-bottom"><strong>{money(goal.current)}</strong><span>{Math.round(goal.current / Math.max(goal.target, 1) * 100)}% saved</span></div><button className="goal-card-action" onClick={() => onAction('Add to savings')}>Add to this goal <ArrowRight size={14} /></button></article>)}</div><div className="footnote"><ShieldCheck size={14} /> Savings are simulated and stored in your sandbox account.</div></>
}
function FixedDeposits({ account, onAction }) {
  return <><PageHeader eyebrow="GROW AT YOUR OWN PACE" title="Fixed deposits" description="Lock away a little today. Let tomorrow bring the reward." action={<button className="primary-button" onClick={() => onAction('Fixed deposit')}><Plus size={16} /> Open a fixed deposit</button>} /><section className="fixed-hero"><div className="fixed-hero-content"><span className="overline">A LITTLE PATIENCE GOES A LONG WAY</span><h2>Give your goals<br />room to grow.</h2><p>Choose when you want your principal returned. This sandbox calculates no interest.</p><button className="light-button" onClick={() => onAction('Fixed deposit')}>Explore fixed deposits <ArrowRight size={16} /></button></div><div className="fixed-hero-art"><div className="growth-circle circle-one" /><div className="growth-circle circle-two" /><div className="growth-circle circle-three" /><div className="growth-seed">hb<small>grow</small></div><span className="fixed-rate-badge"><TrendingUp size={16} /> Principal returned at maturity</span></div></section><div className="fixed-summary-row"><div className="panel fixed-summary"><span className="overline">TOTAL LOCKED AWAY</span><h2>{money(account.fixed)}</h2><p>Across {account.fixedDeposits.length} active deposit{account.fixedDeposits.length === 1 ? '' : 's'}</p></div><div className="fixed-info"><span className="info-check"><Check size={16} /></span><div><strong>Know before you lock</strong><p>Funds are held until maturity. The sandbox returns principal only and calculates no interest.</p></div></div></div><div className="section-title"><div><span className="overline">YOUR PORTFOLIO</span><h2>Active deposits</h2></div></div><div className="fixed-list">{account.fixedDeposits.map((deposit) => <article className="panel fixed-row" key={deposit.id}><span className="fixed-row-icon"><LockKeyhole size={19} /></span><div className="fixed-row-name"><strong>{deposit.name}</strong><small>No interest in sandbox</small></div><div className="fixed-row-principal"><small>Principal</small><strong>{money(deposit.principal)}</strong></div><div className="fixed-row-time"><small>Matures in</small><strong>{deposit.days} days</strong></div><div className="fixed-row-progress"><span style={{ width: Math.max(10, 100 - deposit.days / 365 * 100) + '%' }} /></div><span className="status-pill">Active</span></article>)}</div><div className="footnote"><ShieldCheck size={14} /> The sandbox returns principal only and is not a financial offer.</div></>
}
function Cards({ account }) {
  return <><PageHeader eyebrow="YOUR HB CARD" title="Cards" description="The little card that goes everywhere with you." action={<button className="outline-button" onClick={() => window.print()}><FileText size={16} /> Card details</button>} /><div className="cards-layout"><div className="debit-card"><div className="debit-card-head"><Brand small /><span>VISA</span></div><div className="chip"><span /><span /><span /><span /></div><div className="card-number">•••• &nbsp; •••• &nbsp; •••• &nbsp; 4816</div><div className="debit-card-bottom"><span><small>CARD HOLDER</small><strong>{account.name.toUpperCase()}</strong></span><span><small>EXPIRES</small><strong>08/28</strong></span></div><span className="card-decoration card-decoration-one" /><span className="card-decoration card-decoration-two" /></div><div className="panel card-settings"><span className="overline">CARD CONTROLS</span><h2>It’s your card.</h2><p>These controls are visual demo settings and do not affect a real card.</p>{[['Online payments', 'Use your card on the web'], ['International payments', 'Shop around the world'], ['Contactless payments', 'Tap to pay in-store']].map(([title, sub], i) => <label className="toggle-row" key={title}><span><strong>{title}</strong><small>{sub}</small></span><input type="checkbox" defaultChecked={i !== 1} /></label>)}<button className="outline-button card-lock" onClick={() => alert('Card control demo only. No real card was changed.')}><LockKeyhole size={16} /> Temporarily freeze card</button></div></div></>
}
function SettingsPage({ session, onNotify }) {
  return <><PageHeader eyebrow="YOUR ACCOUNT, YOUR WAY" title="Settings" description="Manage your preferences and keep your account feeling like yours." /><div className="settings-grid"><section className="panel settings-card"><span className="settings-icon"><UserRound size={19} /></span><span className="overline">PERSONAL DETAILS</span><h2>Your profile</h2><p>Keep your details close at hand.</p><div className="settings-detail"><small>Full name</small><strong>{session.name}</strong></div><div className="settings-detail"><small>Email address</small><strong>{session.email}</strong></div><button className="outline-button" onClick={() => onNotify('Profile editing is a demo placeholder.')}>Edit details <ArrowRight size={14} /></button></section><section className="panel settings-card"><span className="settings-icon lilac-icon"><Fingerprint size={19} /></span><span className="overline">SECURITY & PRIVACY</span><h2>Looking after you.</h2><p>Simple ways to help keep your account secure.</p>{[['Sign-in alerts', true], ['Biometric sign-in', false], ['Marketing updates', true]].map(([label, checked]) => <label key={label} className="toggle-row"><span><strong>{label}</strong></span><input type="checkbox" defaultChecked={checked} /></label>)}</section><section className="panel settings-card help-settings"><span className="settings-icon warm-icon"><Headphones size={19} /></span><span className="overline">HERE TO HELP</span><h2>Let’s talk.</h2><p>Questions about your account? Our support team is happy to help.</p><button className="outline-button" onClick={() => onNotify('Support chat is a placeholder in this frontend demo.')}>Visit help centre <ArrowRight size={14} /></button></section></div><div className="footnote"><ShieldCheck size={14} /> This UI does not store or transmit real personal or financial information.</div></>
}
function AdminDashboard({ onNotify }) {
  return <div className="page-content"><PageHeader eyebrow="OVERVIEW / ADMIN" title="Admin workspace" description="A sample operations view for the HB Bank frontend demo." action={<button className="outline-button" onClick={() => onNotify('Report export is a demo placeholder.')}><FileText size={16} /> Export report</button>} /><div className="admin-alert"><ShieldCheck size={18} /><span><strong>Demo admin session</strong> — activity and customer records below are sample content only.</span></div><div className="metric-grid">{[['Customers', '12,840', '+4.2%', Users], ['Demo deposits', '₦84.2m', '+8.1%', ArrowDownToLine], ['Transfers today', '1,284', '+2.6%', ArrowLeftRight], ['Service health', '99.9%', 'All clear', Zap]].map(([label, value, delta, Icon]) => <div className="panel metric-card" key={label}><span className="metric-icon"><Icon size={18} /></span><span className="metric-label">{label}</span><strong>{value}</strong><small><TrendingUp size={13} /> {delta}</small></div>)}</div><div className="dashboard-grid admin-grid"><section className="panel transactions-panel"><div className="panel-heading"><div><span className="overline">RECENT ACCOUNTS</span><h2>Customer overview</h2></div><button className="text-button" onClick={() => onNotify('Customer management is visual-only in this frontend.')}>View all <ArrowRight size={14} /></button></div><div className="customer-table"><div className="customer-table-head"><span>CUSTOMER</span><span>ACCOUNT TYPE</span><span>STATUS</span></div>{[['Amara Okafor', 'amara@hbdemo.app', 'Personal'], ['Tolu Adeyemi', 'tolu@hbdemo.app', 'Personal'], ['Maya Ibrahim', 'maya@hbdemo.app', 'Business'], ['David Eze', 'david@hbdemo.app', 'Personal']].map((item, i) => <div className="customer-row" key={item[1]}><span className="customer-id"><span className={'avatar ' + (i % 2 ? 'avatar-lilac' : 'avatar-green')}>{item[0].split(' ').map((part) => part[0]).join('')}</span><span><strong>{item[0]}</strong><small>{item[1]}</small></span></span><span>{item[2]}</span><span><i className="status-dot" /> Active</span></div>)}</div></section><section className="panel admin-health"><span className="overline">PLATFORM HEALTH</span><h2>All good here.</h2><div className="health-visual"><div className="health-orbit"><ShieldCheck size={28} /></div><span className="health-line line-one" /><span className="health-line line-two" /></div>{[['Transfers', 'Operational'], ['Bill payments', 'Operational'], ['Airtime & data', 'Operational']].map(([label, status]) => <div className="health-row" key={label}><span><i />{label}</span><strong>{status}</strong></div>)}</section></div><div className="footnote"><ShieldCheck size={14} /> Admin view is a frontend mock. Role selection is not production authentication.</div></div>
}
function Loans({ account, applications, onApply }) {
  const [amount, setAmount] = useState('')
  const [purpose, setPurpose] = useState('')
  const [term, setTerm] = useState('6')
  const [error, setError] = useState('')
  const pending = applications.some((item) => item.status.toLowerCase().startsWith('pending'))
  const [busy, setBusy] = useState(false)
  async function submit(event) {
    event.preventDefault()
    setError('')
    setBusy(true)
    try { await onApply({ amount, purpose, term }); setAmount(''); setPurpose('') } catch (exception) { setError(exception.message) }
    finally { setBusy(false) }
  }
  return <>
    <PageHeader eyebrow="A LITTLE EXTRA ROOM" title="Loan Center" description="Request a demo personal loan and track its review status." />
    <div className="loan-layout">
      <section className="panel loan-form-card">
        <div className="loan-card-heading"><span className="settings-icon"><Banknote size={19} /></span><div><span className="overline">PERSONAL LOAN</span><h2>What would help?</h2></div></div>
        <p className="loan-copy">Tell us how much you need and what it’s for. The sandbox records your request as pending review.</p>
        <form className="loan-form" onSubmit={submit}>
          <label>Amount<input type="number" inputMode="numeric" min="10000" max="1000000" step="1000" placeholder="₦10,000 – ₦1,000,000" value={amount} onChange={(event) => setAmount(event.target.value)} required /></label>
          <label>Loan purpose<input type="text" maxLength="100" placeholder="e.g. Home repairs, school fees" value={purpose} onChange={(event) => setPurpose(event.target.value)} required /></label>
          <label>Preferred repayment term<select value={term} onChange={(event) => setTerm(event.target.value)}><option value="3">3 months</option><option value="6">6 months</option><option value="12">12 months</option></select></label>
          {error && <div className="inline-error">{error}</div>}
          <button className="primary-button" type="submit" disabled={pending || busy}>{busy ? 'Submitting…' : pending ? 'Request under review' : 'Submit loan request'} <ArrowRight size={16} /></button>
        </form>
        <div className="loan-disclaimer"><ShieldCheck size={16} /><span>Demo only: no credit check, interest quote or real disbursement is provided.</span></div>
      </section>
      <aside className="loan-side-stack">
        <section className="panel loan-summary"><span className="overline">YOUR ACCOUNT</span><div className="summary-account"><span className="summary-icon"><Wallet size={18} /></span><span><strong>Everyday account</strong><small>{account.account}</small></span></div><div className="summary-balance"><small>Available balance</small><strong>{money(account.balance)}</strong></div></section>
        <section className="trust-card"><Banknote size={18} /><strong>Clear steps, all in one place</strong><p>Your request is stored as pending review. The sandbox does not approve loans or disburse funds.</p></section>
      </aside>
    </div>
    <div className="section-title"><div><span className="overline">YOUR REQUESTS</span><h2>Loan activity</h2></div></div>
    <div className="loan-request-list">{applications.length ? applications.map((item) => <article className="panel loan-request-row" key={item.id}><span className="loan-request-icon"><Banknote size={18} /></span><div className="loan-request-details"><strong>{money(item.amount)}</strong><small>{item.purpose} · {item.term} months · {dayLabel(new Date(item.date))}</small></div><span className={'loan-status ' + item.status.toLowerCase()}>{item.status}</span></article>) : <section className="panel loan-empty"><Banknote size={21} /><strong>No loan requests yet</strong><span>Your submitted requests will appear here.</span></section>}</div>
    <div className="footnote"><ShieldCheck size={14} /> Loan requests are stored in the sandbox database; no credit decision or disbursement is made.</div>
  </>
}
function AdminLoans({ applications, onDecision }) {
  const [busyId, setBusyId] = useState('')
  const [error, setError] = useState('')
  const pending = applications.filter((item) => item.status === 'Pending').length
  async function decide(id, decision) {
    setBusyId(id)
    setError('')
    try { await onDecision(id, decision) }
    catch (exception) { setError(exception.message || 'Could not update this application.') }
    finally { setBusyId('') }
  }
  return <>
    <PageHeader eyebrow="ADMIN / CREDIT REVIEW" title="Loan applications" description="Review sandbox loan requests submitted by customers." />
    <div className="admin-alert"><ShieldCheck size={18} /><span><strong>Admin review queue</strong> — decisions update application status only. No loan funds are disbursed.</span></div>
    <div className="section-title loan-admin-title"><div><span className="overline">APPLICATIONS</span><h2>{applications.length} request{applications.length === 1 ? '' : 's'} · {pending} pending</h2></div></div>
    {error && <div className="inline-error" role="alert">{error}</div>}
    <div className="loan-request-list">{applications.length ? applications.map((item) => <article className="panel admin-loan-row" key={item.id}>
      <span className="loan-request-icon"><Banknote size={18} /></span>
      <div className="admin-loan-details"><strong>{item.name}</strong><small>{item.email}</small><span>{money(item.amount)} · {item.term} months · {item.purpose}</span><small>{dayLabel(new Date(item.date))}</small></div>
      <span className={'loan-status ' + item.status.toLowerCase()}>{item.status}</span>
      {item.status === 'Pending' && <div className="loan-review-actions"><button className="outline-button" disabled={!!busyId} onClick={() => decide(item.id, 'Declined')}>Decline</button><button className="primary-button" disabled={!!busyId} onClick={() => decide(item.id, 'Approved')}>{busyId === item.id ? 'Saving…' : 'Accept'}</button></div>}
    </article>) : <section className="panel loan-empty"><Banknote size={21} /><strong>No applications to review</strong><span>Customer requests will appear here.</span></section>}</div>
    <div className="footnote"><ShieldCheck size={14} /> Only an authenticated administrator can accept or decline a pending request.</div>
  </>
}
function ActionModal({ kind, account, onClose, onSubmit, busy = false }) {
  const [values, setValues] = useState({ amount: '', source: 'Bank transfer', destination: 'My linked bank account', term: '12 months', service: 'Electricity', bundle: 'Airtime', network: 'MTN' })
  const [error, setError] = useState('')
  const data = serviceKinds[kind]
  if (!data) return null
  const Icon = data.icon
  async function submit(event) {
    event.preventDefault()
    setError('')
    try { await onSubmit(kind, values) } catch (exception) { setError(exception.message) }
  }
  return <div className="modal-scrim" onMouseDown={(event) => { if (event.target === event.currentTarget && !busy) onClose() }}><section className="action-modal" role="dialog" aria-modal="true" aria-labelledby="modal-title"><div className="modal-top"><span className="modal-icon"><Icon size={20} /></span><button className="icon-button" onClick={onClose} aria-label="Close" disabled={busy}><X size={19} /></button></div><span className="overline">HB BANK · SANDBOX</span><h2 id="modal-title">{kind === 'Deposit' ? 'Add money' : kind === 'Withdraw' ? 'Withdraw money' : kind === 'Transfer' ? 'Send money' : kind === 'Pay bill' ? 'Pay a bill' : kind === 'Airtime & data' ? 'Buy airtime or data' : kind === 'Fixed deposit' ? 'Open a fixed deposit' : kind === 'Create savings goal' ? 'Create a savings goal' : 'Add to savings'}</h2><p className="modal-subtitle">{data.subtitle}</p><div className="modal-balance"><span>{['Deposit', 'Create savings goal'].includes(kind) ? 'Available balance' : 'From your everyday account'}</span><strong>{money(account.balance)}</strong></div><form className="action-form" onSubmit={submit}>{data.fields.map(([key, label, type, placeholder]) => <label className={key === 'amount' ? 'amount-field' : ''} key={key}>{label}{type === 'select' ? <select value={values[key] || placeholder[0]} onChange={(e) => setValues({ ...values, [key]: e.target.value })}>{placeholder.map((option) => <option key={option}>{option}</option>)}</select> : type === 'goals' ? <select value={values.goalId || account.goals[0]?.id || ''} onChange={(e) => setValues({ ...values, goalId: e.target.value })}>{account.goals.map((goal) => <option value={goal.id} key={goal.id}>{goal.name}</option>)}</select> : <input type={type} placeholder={placeholder} min={type === 'number' ? '1' : undefined} step={type === 'number' ? '1' : undefined} value={values[key] || ''} onChange={(e) => setValues({ ...values, [key]: e.target.value })} required={key !== 'note' && !(kind === 'Create savings goal' && key === 'amount')} />}</label>)}{error && <div className="inline-error">{error}</div>}<div className="modal-note"><ShieldCheck size={15} /> Sandbox only. No real money moves.</div><button className="primary-button modal-submit" type="submit" disabled={busy}>{busy ? 'Processing…' : kind === 'Deposit' ? 'Add money' : kind === 'Withdraw' ? 'Continue to withdraw' : kind === 'Transfer' ? 'Review transfer' : kind === 'Pay bill' ? 'Continue to payment' : kind === 'Airtime & data' ? 'Buy now' : kind === 'Fixed deposit' ? 'Open fixed deposit' : kind === 'Create savings goal' ? 'Create goal' : 'Move into savings'} <ArrowRight size={16} /></button></form></section></div>
}

export default App
