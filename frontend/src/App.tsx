import { useState, useEffect } from "react";
import {
  Wallet,
  LayoutDashboard,
  ArrowLeftRight,
  ShieldCheck,
  Settings,
  LogOut,
  Plus,
  ArrowUpRight,
  ArrowDownLeft,
  RefreshCw,
  Search,
  Bell,
  Menu,
  X,
  Eye,
  EyeOff,
  ChevronDown,
  CreditCard,
  CircleHelp,
  ShieldAlert,
} from "lucide-react";
import "./index.css";
import { useAuth } from "./context/AuthContext";
import AuthPage from "./pages/AuthPage";
import {
  getWallet,
  getLedger,
  getTodayIST,
  formatPaise,
  createTopup,
  createSpend,
  createRefund,
  verifyLedger,
  type VerificationResponse,
  type LedgerEntry,
} from "./services/wallet";

type Page = "Overview" | "Transactions" | "Ledger Verification";

function App() {
  const { token, user, logout } = useAuth();
  const [balance, setBalance] = useState(0);
  const [entries, setEntries] = useState<LedgerEntry[]>([]);
  const [totalTopups, setTotalTopups] = useState(0);
  const [totalSpends, setTotalSpends] = useState(0);
  const [totalRefunds, setTotalRefunds] = useState(0);
  const [walletLoading, setWalletLoading] = useState(true);
  const [walletError, setWalletError] = useState("");
  const [activePage, setActivePage] = useState<Page>("Overview");
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [showBalance, setShowBalance] = useState(true);
  const [showTransactionForm, setShowTransactionForm] = useState(false);
  const [transactionType, setTransactionType] = useState<"TOPUP" | "SPEND">("TOPUP");
  const [transactionAmount, setTransactionAmount] = useState("");
  const [transactionMemo, setTransactionMemo] = useState("");
  const [transactionLoading, setTransactionLoading] = useState(false);
  const [transactionError, setTransactionError] = useState("");
  const [verification, setVerification] =
    useState<VerificationResponse | null>(null);

  const [verificationLoading, setVerificationLoading] =
    useState(false);

  const [verificationError, setVerificationError] =
    useState("");
  useEffect(() => {
    let cancelled = false;

    async function loadWalletData() {
      if (!token || !user?.businessId) {
        setBalance(0);
        setEntries([]);
        setWalletLoading(false);
        return;
      }

      setWalletLoading(true);
      setWalletError("");

      // Clear previous business data before fetching.
      setBalance(0);
      setEntries([]);

      try {
        const today = getTodayIST();

        const [walletResponse, ledgerResponse] = await Promise.all([
          getWallet(),
          getLedger(today),
        ]);

        if (!cancelled) {
          setBalance(walletResponse.balance);
          setEntries(ledgerResponse.entries);
          setTotalTopups(walletResponse.totalTopups);
          setTotalSpends(walletResponse.totalSpends);
          setTotalRefunds(walletResponse.totalRefunds);
        }
      } catch {
        if (!cancelled) {
          setWalletError("Unable to load wallet data. Please try again.");
        }
      } finally {
        if (!cancelled) {
          setWalletLoading(false);
        }
      }
    }

    loadWalletData();

    return () => {
      cancelled = true;
    };
  }, [token, user?.businessId]);
  if (!token) {
    return <AuthPage />;
  }

  const navigation = [
    { name: "Overview" as Page, icon: LayoutDashboard },
    { name: "Transactions" as Page, icon: ArrowLeftRight },
    { name: "Ledger Verification" as Page, icon: ShieldCheck },
  ];

  return (
    <div className="app-shell">
      {sidebarOpen && (
        <div
          className="sidebar-overlay"
          onClick={() => setSidebarOpen(false)}
        />
      )}

      <aside className={`sidebar ${sidebarOpen ? "sidebar-open" : ""}`}>
        <div className="brand">
          <div className="brand-icon">
            <Wallet size={23} />
          </div>
          <span>team<span className="brand-light">wallet</span></span>
          <button
            className="mobile-close"
            onClick={() => setSidebarOpen(false)}
          >
            <X size={20} />
          </button>
        </div>

        <div className="workspace-label">WORKSPACE</div>

        <nav className="sidebar-nav">
          {navigation.map((item) => {
            const Icon = item.icon;
            return (
              <button
                key={item.name}
                className={`nav-item ${activePage === item.name ? "nav-active" : ""}`}
                onClick={() => {
                  setActivePage(item.name);
                  setSidebarOpen(false);
                }}
              >
                <Icon size={19} />
                <span>{item.name}</span>
              </button>
            );
          })}
        </nav>

        <div className="sidebar-bottom">
          <div className="sidebar-help">
            <div className="help-icon"><CircleHelp size={19} /></div>
            <div>
              <strong>Need help?</strong>
              <span>We're here for you.</span>
            </div>
          </div>

          <button className="nav-item">
            <Settings size={19} />
            <span>Settings</span>
          </button>

          <button
            className="nav-item logout-item"
            onClick={logout}
          >
            <LogOut size={19} />
            <span>Log out</span>
          </button>

          <div className="profile">
            <div className="avatar">TW</div>
            <div className="profile-info">
              <strong>Business account</strong>
              <span>Business account</span>
            </div>
            <ChevronDown size={17} className="profile-chevron" />
          </div>
        </div>
      </aside>

      <main className="main-area">
        <header className="topbar">
          <button
            className="mobile-menu"
            onClick={() => setSidebarOpen(true)}
          >
            <Menu size={22} />
          </button>

          <div className="breadcrumb">
            <span>Workspace</span>
            <span className="breadcrumb-divider">/</span>
            <strong>{activePage}</strong>
          </div>

          <div className="topbar-actions">
            <button className="icon-button" aria-label="Search">
              <Search size={19} />
            </button>
            <button className="icon-button notification-button" aria-label="Notifications">
              <Bell size={19} />
              <span className="notification-dot" />
            </button>
            <div className="topbar-divider" />
            <div className="topbar-user">
              <div className="avatar avatar-small">TW</div>
              <span>Business account</span>
              <ChevronDown size={16} />
            </div>
          </div>
        </header>

        <div className="page-content">
          {walletLoading && (
            <p className="loading-message">Loading wallet data...</p>
          )}

          {walletError && (
            <p className="error-message" role="alert">{walletError}</p>
          )}
          {activePage === "Overview" && (
            <>
              <section className="welcome-section">
                <div>
                  <div className="eyebrow">YOUR WORKSPACE</div>
                  <h1>Welcome back <span className="wave">✦</span></h1>
                  <p>Here's what's happening with your wallet today.</p>
                </div>
                <div className="date-pill">
                  <span className="date-dot" />
                  Your business wallet
                </div>
              </section>

              <section className="balance-card">
                <div className="balance-card-content">
                  <div className="balance-label">
                    <span>AVAILABLE BALANCE</span>
                    <button
                      className="balance-eye"
                      onClick={() => setShowBalance(!showBalance)}
                      aria-label="Toggle balance visibility"
                    >
                      {showBalance ? <Eye size={18} /> : <EyeOff size={18} />}
                    </button>
                  </div>
                  <div className="balance-amount">
                    {walletLoading
                      ? "Loading..."
                      : walletError
                        ? "Error"
                        : showBalance
                          ? formatPaise(balance)
                          : "••••••••"}
                  </div>
                  <div className="balance-caption">
                    <span className="balance-status-dot" />
                    Your wallet is active
                  </div>
                </div>

                <div className="balance-decoration decoration-one" />
                <div className="balance-decoration decoration-two" />

                <div className="balance-card-footer">
                  <div>
                    <span className="card-footer-label">ACCOUNT TYPE</span>
                    <strong>Business Wallet</strong>
                  </div>
                  <div className="wallet-card-symbol">
                    <Wallet size={27} />
                  </div>
                </div>
              </section>

              <section className="quick-actions">
                <div className="section-heading">
                  <div>
                    <h2>Quick actions</h2>
                    <p>Manage your wallet in just a few clicks.</p>
                  </div>
                </div>

                <div className="action-grid">
                  <button
                    className="action-card topup-action"
                    onClick={() => {
                      setTransactionType("TOPUP");
                      setTransactionAmount("");
                      setTransactionMemo("");
                      setTransactionError("");
                      setShowTransactionForm(true);
                    }}
                  >
                    <div className="action-icon"><Plus size={22} /></div>
                    <div className="action-text">
                      <strong>Add money</strong>
                      <span>Top up your wallet</span>
                    </div>
                    <ArrowUpRight className="action-arrow" size={19} />
                  </button>

                  <button
                    className="action-card spend-action"
                    onClick={() => {
                      setTransactionType("SPEND");
                      setTransactionAmount("");
                      setTransactionMemo("");
                      setTransactionError("");
                      setShowTransactionForm(true);
                    }}
                  >
                    <div className="action-icon"><CreditCard size={22} /></div>
                    <div className="action-text">
                      <strong>Make a spend</strong>
                      <span>Record a payment</span>
                    </div>
                    <ArrowUpRight className="action-arrow" size={19} />
                  </button>
                </div>
              </section>

              {showTransactionForm && (
                <div className="transaction-modal-overlay">
                  <div className="transaction-modal">
                    <div className="modal-header">
                      <div>
                        <h2>
                          {transactionType === "TOPUP" ? "Add money" : "Make a spend"}
                        </h2>
                        <p>
                          {transactionType === "TOPUP"
                            ? "Add funds to your wallet."
                            : "Record a payment from your wallet."}
                        </p>
                      </div>

                      <button
                        className="modal-close"
                        onClick={() => setShowTransactionForm(false)}
                        type="button"
                      >
                        ×
                      </button>
                    </div>

                    <form
                      onSubmit={async (e) => {
                        e.preventDefault();
                        setTransactionLoading(true);
                        setTransactionError("");

                        try {
                          const rupees = Number(transactionAmount);
                          const paise = Math.round(rupees * 100);

                          if (!Number.isFinite(rupees) || paise < 1 || paise > 10000000) {
                            throw new Error("Enter an amount between ₹0.01 and ₹1,00,000.");
                          }

                          if (transactionType === "TOPUP") {
                            await createTopup(paise);
                          } else {
                            await createSpend(paise, transactionMemo.trim() || undefined);
                          }

                          const [walletData, ledgerData] = await Promise.all([
                            getWallet(),
                            getLedger(getTodayIST())
                          ]);

                          setBalance(walletData.balance);
                          setTotalTopups(walletData.totalTopups);
                          setTotalSpends(walletData.totalSpends);
                          setTotalRefunds(walletData.totalRefunds);
                          setEntries(ledgerData.entries);
                          setShowTransactionForm(false);
                          setTransactionAmount("");
                          setTransactionMemo("");
                        } catch (error: any) {
                          setTransactionError(
                            error.response?.data?.error ||
                            error.response?.data?.message ||
                            error.message ||
                            "Transaction failed. Please try again."
                          );
                        } finally {
                          setTransactionLoading(false);
                        }
                      }}
                    >
                      <label htmlFor="transactionAmount">Amount (₹)</label>
                      <input
                        id="transactionAmount"
                        type="number"
                        min="0.01"
                        max="100000"
                        step="0.01"
                        placeholder="Enter amount"
                        value={transactionAmount}
                        onChange={(e) => setTransactionAmount(e.target.value)}
                        required
                      />

                      {transactionType === "SPEND" && (
                        <>
                          <label htmlFor="transactionMemo">Description (optional)</label>
                          <input
                            id="transactionMemo"
                            type="text"
                            maxLength={140}
                            placeholder="e.g. Office supplies"
                            value={transactionMemo}
                            onChange={(e) => setTransactionMemo(e.target.value)}
                          />
                        </>
                      )}

                      {transactionError && (
                        <p className="transaction-error">{transactionError}</p>
                      )}

                      <button
                        type="submit"
                        className="modal-submit"
                        disabled={transactionLoading}
                      >
                        {transactionLoading
                          ? "Processing..."
                          : transactionType === "TOPUP"
                            ? "Add money"
                            : "Confirm spend"}
                      </button>
                    </form>
                  </div>
                </div>
              )}

              <section className="stats-grid">
                <div className="stat-card">
                  <div className="stat-top">
                    <span>Total top-ups</span>
                    <div className="stat-icon green-icon">
                      <ArrowDownLeft size={19} />
                    </div>
                  </div>
                  <h3>{walletLoading ? "Loading..." : formatPaise(totalTopups)}</h3>
                  <span className="stat-description">Money added to wallet</span>
                </div>

                <div className="stat-card">
                  <div className="stat-top">
                    <span>Total spent</span>
                    <div className="stat-icon orange-icon">
                      <ArrowUpRight size={19} />
                    </div>
                  </div>
                  <h3>{walletLoading ? "Loading..." : formatPaise(totalSpends)}</h3>
                  <span className="stat-description">Total wallet spending</span>
                </div>

                <div className="stat-card">
                  <div className="stat-top">
                    <span>Total refunds</span>
                    <div className="stat-icon purple-icon">
                      <RefreshCw size={19} />
                    </div>
                  </div>
                  <h3>{walletLoading ? "Loading..." : formatPaise(totalRefunds)}</h3>
                  <span className="stat-description">Money returned to wallet</span>
                </div>
              </section>

              <section className="transactions-card">
                <div className="transactions-heading">
                  <div>
                    <h2>Recent transactions</h2>
                    <p>A quick look at your latest wallet activity.</p>
                  </div>
                  <button
                    className="view-all-button"
                    onClick={() => setActivePage("Transactions")}
                  >
                    View all <ArrowUpRight size={16} />
                  </button>
                </div>

                <TransactionList
                  entries={entries}
                  onRefundSuccess={async () => {
                    const [walletData, ledgerData] = await Promise.all([
                      getWallet(),
                      getLedger(getTodayIST())
                    ]);

                    setBalance(walletData.balance);
                    setTotalTopups(walletData.totalTopups);
                    setTotalSpends(walletData.totalSpends);
                    setTotalRefunds(walletData.totalRefunds);
                    setEntries(ledgerData.entries);
                  }}
                />
              </section>
            </>
          )}

          {activePage === "Transactions" && (
            <section className="transactions-card full-page-card">
              <div className="transactions-heading">
                <div>
                  <div className="eyebrow">WALLET ACTIVITY</div>
                  <h1>Transactions</h1>
                  <p>Review your wallet's transaction history.</p>
                </div>
              </div>
              <TransactionList
                entries={entries}
                onRefundSuccess={async () => {
                  const [walletData, ledgerData] = await Promise.all([
                    getWallet(),
                    getLedger(getTodayIST())
                  ]);

                  setBalance(walletData.balance);
                  setTotalTopups(walletData.totalTopups);
                  setTotalSpends(walletData.totalSpends);
                  setTotalRefunds(walletData.totalRefunds);
                  setEntries(ledgerData.entries);
                }}
              />
            </section>
          )}


          {activePage === "Ledger Verification" && (
            <section className="verification-card">
              <div className="eyebrow">SECURITY & TRANSPARENCY</div>

              <div className="verification-icon">
                <ShieldCheck size={30} />
              </div>

              <h1>Ledger verification</h1>

              <p>
                Verify the integrity of your wallet's append-only transaction ledger.
              </p>

              <div className="verification-status">
                {verification ? (
                  <>
                    {verification.ok ? (
                      <ShieldCheck size={20} color="#16a34a" />
                    ) : (
                      <ShieldAlert size={20} color="#dc2626" />
                    )}

                    <div>
                      <strong>
                        {verification.ok ? "Ledger verified successfully" : "Verification failed"}
                      </strong>
                      <span>
                        {verification.ok
                          ? "No ledger integrity issues detected."
                          : `First problematic entry: ${verification.firstBadEntryId || "Not identified"}`}
                      </span>
                    </div>
                  </>
                ) : (
                  <>
                    <ShieldCheck size={20} />
                    <div>
                      <strong>Ready to verify</strong>
                      <span>Click below to check your ledger integrity.</span>
                    </div>
                  </>
                )}
              </div>

              {verification && (
                <div className="verification-details">
                  <p><strong>Day:</strong> {verification.day}</p>
                  <p><strong>Entries checked:</strong> {verification.count}</p>
                  <p>
                    <strong>Last digest:</strong>
                    <code>{verification.lastDigest}</code>
                  </p>
                </div>
              )}

              {verificationError && (
                <p className="transaction-error">{verificationError}</p>
              )}

              <button
                className="verify-button"
                disabled={verificationLoading}
                onClick={async () => {
                  setVerificationLoading(true);
                  setVerificationError("");
                  setVerification(null);

                  try {
                    const result = await verifyLedger(getTodayIST());
                    setVerification(result);
                  } catch (error: any) {
                    setVerificationError(
                      error.response?.data?.detail ||
                      error.response?.data?.message ||
                      "Unable to verify ledger."
                    );
                  } finally {
                    setVerificationLoading(false);
                  }
                }}
              >
                <ShieldCheck size={18} />
                {verificationLoading ? "Verifying..." : "Verify ledger"}
              </button>
            </section>
          )}

        </div>
      </main>
    </div>
  );
}



function TransactionList({
  entries,
  onRefundSuccess
}: {
  entries: LedgerEntry[];
  onRefundSuccess: () => Promise<void>;
}) {
  const [refundId, setRefundId] = useState<string | null>(null);
  const [refundAmount, setRefundAmount] = useState("");
  const [refundLoading, setRefundLoading] = useState(false);
  const [refundError, setRefundError] = useState("");

  if (entries.length === 0) {
    return (
      <div className="transaction-list">
        <p className="empty-state">No transactions found for today.</p>
      </div>
    );
  }

  const sortedEntries = [...entries].sort(
    (a, b) => b.seq - a.seq
  );

  async function handleRefund(spendId: string) {
    const rupees = Number(refundAmount);
    const paise = Math.round(rupees * 100);

    if (!Number.isFinite(rupees) || paise < 1 || paise > 10000000) {
      setRefundError("Enter a valid refund amount.");
      return;
    }

    setRefundLoading(true);
    setRefundError("");

    try {
      await createRefund(spendId, paise);
      await onRefundSuccess();

      setRefundId(null);
      setRefundAmount("");
    } catch (error: any) {
      setRefundError(
        error.response?.data?.detail ||
        error.response?.data?.message ||
        error.response?.data?.code ||
        "Unable to process refund."
      );
    } finally {
      setRefundLoading(false);
    }
  }

  return (
    <div className="transaction-list">
      {sortedEntries.map((transaction) => {
        const isTopup = transaction.type === "TOPUP";
        const isRefund = transaction.type === "REFUND";

        const title = isTopup
          ? "Wallet top-up"
          : isRefund
            ? "Refund received"
            : "Wallet spend";

        const Icon = isTopup
          ? ArrowDownLeft
          : isRefund
            ? RefreshCw
            : ArrowUpRight;

        const typeClass = transaction.type.toLowerCase();
        const amountPrefix = isTopup || isRefund ? "+" : "-";

        const formattedDate = new Date(
          transaction.createdAt
        ).toLocaleString("en-IN", {
          timeZone: "Asia/Kolkata",
          day: "2-digit",
          month: "short",
          year: "numeric",
          hour: "2-digit",
          minute: "2-digit",
          hour12: true,
        });

        return (
          <div key={transaction.id}>
            <div className="transaction-row">
              <div className={`transaction-icon ${typeClass}`}>
                <Icon size={19} />
              </div>

              <div className="transaction-details">
                <strong>{transaction.memo || title}</strong>
                <span>{title} · #{transaction.seq}</span>
              </div>

              <span className="transaction-date">
                {formattedDate}
              </span>

              <strong className={`transaction-amount ${typeClass}`}>
                {amountPrefix}{formatPaise(transaction.amount)}
              </strong>

              {transaction.type === "SPEND" && (
                <button
                  type="button"
                  onClick={() => {
                    setRefundId(
                      refundId === transaction.id ? null : transaction.id
                    );
                    setRefundAmount("");
                    setRefundError("");
                  }}
                  disabled={refundLoading}
                >
                  Refund
                </button>
              )}
            </div>

            {refundId === transaction.id && (
              <div className="refund-form">
                <label htmlFor={`refund-${transaction.id}`}>
                  Refund amount (₹)
                </label>

                <input
                  id={`refund-${transaction.id}`}
                  type="number"
                  min="0.01"
                  max="100000"
                  step="0.01"
                  placeholder="Enter refund amount"
                  value={refundAmount}
                  onChange={(e) => setRefundAmount(e.target.value)}
                />

                {refundError && (
                  <p className="transaction-error">{refundError}</p>
                )}

                <button
                  type="button"
                  disabled={refundLoading}
                  onClick={() => handleRefund(transaction.id)}
                >
                  {refundLoading ? "Processing..." : "Confirm refund"}
                </button>
              </div>
            )}
          </div>
        );
      })}
    </div>
  );
}



export default App;