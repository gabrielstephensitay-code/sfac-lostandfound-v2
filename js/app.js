// ===== SFAC LOST & FOUND - MAIN APP LOGIC =====

const SFAC_APP = {
  // ---- USER LIMITS ----
  LIMITS: { student: 100, teacher: 100, official: 100 },

  // ---- STORAGE KEYS ----
  KEYS: {
    users: 'sfac_users',
    session: 'sfac_session',
    items: 'sfac_items',
    itemCounter: 'sfac_item_counter',
    claimRequests: 'sfac_claim_requests',
    claimReqCounter: 'sfac_claim_req_counter',
    lostReports: 'sfac_lost_reports',
    lostReportCounter: 'sfac_lost_report_counter',
  },

  // ---- HIGH-RISK CATEGORIES ----
  // Denominations/amounts are HIDDEN from public — only officials see them
  HIGH_RISK_CATEGORIES: ['Cash / Money', 'Jewelry & Valuables', 'Electronics'],

  // ---- INIT DEFAULTS ----
  init() {
    if (!localStorage.getItem(this.KEYS.users)) {
      const defaultUsers = [
        { id: 'u1', name: 'Admin Student', username: 'student01', password: 'sfac2024', role: 'student', registeredAt: new Date().toISOString() },
        { id: 'u2', name: 'Admin Teacher', username: 'teacher01', password: 'sfac2024', role: 'teacher', registeredAt: new Date().toISOString() },
        { id: 'u3', name: 'SFAC Official', username: 'official01', password: 'sfac2024', role: 'official', registeredAt: new Date().toISOString() },
      ];
      localStorage.setItem(this.KEYS.users, JSON.stringify(defaultUsers));
    }
    if (!localStorage.getItem(this.KEYS.items)) {
      const sampleItems = [
        { id: 'I001', itemName: 'Black Umbrella', description: 'Small black foldable umbrella found near the canteen', category: 'Accessories', location: 'Canteen Area', foundBy: 'teacher01', foundDate: '2026-09-28', status: 'unclaimed', claimedBy: null, claimedDate: null, reportedAt: new Date().toISOString(), cashAmount: null, cashDenominations: null },
        { id: 'I002', itemName: 'Student ID Card', description: 'ID card for Grade 10 student, name visible on card', category: 'Documents', location: 'Library', foundBy: 'student01', foundDate: '2026-09-30', status: 'claimed', claimedBy: 'Juan Dela Cruz', claimedDate: '2026-10-01', reportedAt: new Date().toISOString(), cashAmount: null, cashDenominations: null },
        { id: 'I003', itemName: 'Blue Water Bottle', description: '500ml blue water bottle with stickers', category: 'Personal Items', location: 'Classroom 3B', foundBy: 'teacher01', foundDate: '2026-10-01', status: 'unclaimed', claimedBy: null, claimedDate: null, reportedAt: new Date().toISOString(), cashAmount: null, cashDenominations: null },
        { id: 'I004', itemName: 'Math Textbook', description: 'Grade 9 Math textbook, has name written inside', category: 'Books & Supplies', location: 'Gym', foundBy: 'student01', foundDate: '2026-10-02', status: 'unclaimed', claimedBy: null, claimedDate: null, reportedAt: new Date().toISOString(), cashAmount: null, cashDenominations: null },
        { id: 'I005', itemName: 'Car Keys', description: 'Toyota key with green lanyard', category: 'Keys', location: 'Parking Lot', foundBy: 'official01', foundDate: '2026-10-02', status: 'claimed', claimedBy: 'Maria Santos', claimedDate: '2026-10-02', reportedAt: new Date().toISOString(), cashAmount: null, cashDenominations: null },
        { id: 'I006', itemName: 'Cash Money', description: 'Found loose bills near the canteen tables', category: 'Cash / Money', location: 'Canteen Area', foundBy: 'teacher01', foundDate: '2026-10-02', status: 'unclaimed', claimedBy: null, claimedDate: null, reportedAt: new Date().toISOString(), cashAmount: 1000, cashDenominations: '1x ₱500, 2x ₱200, 1x ₱100' },
      ];
      localStorage.setItem(this.KEYS.items, JSON.stringify(sampleItems));
      localStorage.setItem(this.KEYS.itemCounter, '6');
    }
    if (!localStorage.getItem(this.KEYS.claimRequests)) {
      localStorage.setItem(this.KEYS.claimRequests, JSON.stringify([]));
      localStorage.setItem(this.KEYS.claimReqCounter, '0');
    }
    if (!localStorage.getItem(this.KEYS.lostReports)) {
      // Seed one sample lost report for the cash item so the system demonstrates cross-referencing
      const sampleLostReports = [
        {
          id: 'LR001',
          reporterName: 'Maria Reyes',
          reporterIdNumber: '2024-00456',
          reporterIdType: 'SFAC School ID',
          reporterUsername: 'student01',
          reporterRole: 'student',
          lostItemDescription: 'Cash money, I lost money in the canteen area',
          lostCategory: 'Cash / Money',
          lostLocation: 'Canteen Area',
          lostDate: '2026-10-02',
          // Cash-specific — claimant states this BEFORE seeing found item record
          statedAmount: 1000,
          statedDenominations: '1x ₱500, 2x ₱200, 1x ₱100',
          linkedItemId: null,   // set when official links to a found item
          status: 'open',       // open | linked | resolved | dismissed
          submittedAt: new Date().toISOString(),
          reviewNote: null,
        },
      ];
      localStorage.setItem(this.KEYS.lostReports, JSON.stringify(sampleLostReports));
      localStorage.setItem(this.KEYS.lostReportCounter, '1');
    }
  },

  // ---- SESSION ----
  getSession() {
    const s = localStorage.getItem(this.KEYS.session);
    return s ? JSON.parse(s) : null;
  },

  setSession(user) {
    localStorage.setItem(this.KEYS.session, JSON.stringify(user));
  },

  clearSession() {
    localStorage.removeItem(this.KEYS.session);
  },

  // ---- ROLE HIERARCHY ----
  // student = 1 (view only)
  // teacher = 2 (view + report items)
  // official = 3 (full control)
  ROLE_LEVEL: { student: 1, teacher: 2, official: 3 },

  requireAuth() {
    const session = this.getSession();
    if (!session) {
      window.location.href = 'index.html';
      return null;
    }
    return session;
  },

  // requireRole('official') → only officials pass; others get redirected
  requireRole(requiredRole) {
    const session = this.requireAuth();
    if (!session) return null;
    const userLevel = this.ROLE_LEVEL[session.role] || 0;
    const neededLevel = this.ROLE_LEVEL[requiredRole] || 99;
    if (userLevel < neededLevel) {
      this._showAccessDenied(requiredRole, session.role);
      return null;
    }
    return session;
  },

  _showAccessDenied(required, current) {
    const labels = { student: 'Student', teacher: 'Teacher', official: 'SFAC Official' };
    document.body.innerHTML = `
      <div style="min-height:100vh;display:flex;align-items:center;justify-content:center;
        background:linear-gradient(135deg,#3d0000,#8B0000);font-family:Poppins,sans-serif;padding:1rem;">
        <div style="background:white;border-radius:16px;padding:2.5rem;max-width:420px;
          text-align:center;box-shadow:0 20px 60px rgba(0,0,0,0.4);">
          <div style="font-size:4rem;margin-bottom:1rem;">🚫</div>
          <h2 style="color:#8B0000;font-size:1.3rem;margin-bottom:8px;">Access Denied</h2>
          <p style="color:#666;font-size:0.88rem;margin-bottom:6px;">
            This page requires <strong style="color:#8B0000;">${labels[required]}</strong> privileges.
          </p>
          <p style="color:#aaa;font-size:0.8rem;margin-bottom:1.5rem;">
            You are logged in as a <strong>${labels[current]}</strong>.
          </p>
          <a href="home.html" style="display:inline-block;padding:10px 24px;
            background:linear-gradient(135deg,#8B0000,#c0392b);color:white;
            border-radius:8px;text-decoration:none;font-weight:600;font-size:0.87rem;">
            ← Go Back to Home
          </a>
        </div>
      </div>`;
  },

  // ---- PERMISSION HELPERS ----
  can(action) {
    const session = this.getSession();
    if (!session) return false;
    const role = session.role;
    const perms = {
      viewPages:        ['student', 'teacher', 'official'],
      reportItem:       ['teacher', 'official'],      // report FOUND item
      submitLostReport: ['student', 'teacher', 'official'], // report that YOU lost something
      claimItem:        ['official'],
      unclaimItem:      ['official'],
      deleteItem:       ['official'],
      manageUsers:      ['official'],
      viewSensitive:    ['official'],  // see cash amounts/denominations on found items
    };
    return (perms[action] || []).includes(role);
  },

  // Returns cash amount display — hides denomination from non-officials
  getCashDisplay(item, showFull = false) {
    if (item.category !== 'Cash / Money' || !item.cashAmount) return null;
    if (showFull) {
      return { amount: `₱${Number(item.cashAmount).toLocaleString()}`, denominations: item.cashDenominations || '—', hidden: false };
    }
    // Non-officials only see "Cash item — amount confidential"
    return { amount: '₱ (confidential)', denominations: '(hidden — state independently when claiming)', hidden: true };
  },

  logout() {
    this.clearSession();
    window.location.href = 'index.html';
  },

  // ---- USERS ----
  getUsers() {
    return JSON.parse(localStorage.getItem(this.KEYS.users) || '[]');
  },

  saveUsers(users) {
    localStorage.setItem(this.KEYS.users, JSON.stringify(users));
  },

  getUsersByRole(role) {
    return this.getUsers().filter(u => u.role === role);
  },

  getRoleCounts() {
    const users = this.getUsers();
    return {
      student: users.filter(u => u.role === 'student').length,
      teacher: users.filter(u => u.role === 'teacher').length,
      official: users.filter(u => u.role === 'official').length,
    };
  },

  getRemainingSlots(role) {
    const counts = this.getRoleCounts();
    return this.LIMITS[role] - (counts[role] || 0);
  },

  login(username, password) {
    const users = this.getUsers();
    const user = users.find(u => u.username === username && u.password === password);
    if (!user) return { success: false, message: 'Invalid username or password.' };
    this.setSession(user);
    return { success: true, user };
  },

  register(data) {
    const users = this.getUsers();
    const { name, username, password, role } = data;

    // Check duplicate username
    if (users.find(u => u.username === username)) {
      return { success: false, message: 'Username already exists. Please choose another.' };
    }

    // Check slot limit
    const roleCount = users.filter(u => u.role === role).length;
    if (roleCount >= this.LIMITS[role]) {
      return { success: false, message: `The ${role} slots are full (${this.LIMITS[role]}/${this.LIMITS[role]}). No more registrations allowed.` };
    }

    const newUser = {
      id: 'u' + Date.now(),
      name,
      username,
      password,
      role,
      registeredAt: new Date().toISOString()
    };

    users.push(newUser);
    this.saveUsers(users);
    return { success: true, user: newUser };
  },

  deleteUser(userId) {
    let users = this.getUsers();
    users = users.filter(u => u.id !== userId);
    this.saveUsers(users);
  },

  // ---- ITEMS ----
  getItems() {
    return JSON.parse(localStorage.getItem(this.KEYS.items) || '[]');
  },

  saveItems(items) {
    localStorage.setItem(this.KEYS.items, JSON.stringify(items));
  },

  getNextItemId() {
    const counter = parseInt(localStorage.getItem(this.KEYS.itemCounter) || '0') + 1;
    localStorage.setItem(this.KEYS.itemCounter, counter.toString());
    return 'I' + String(counter).padStart(3, '0');
  },

  addItem(data) {
    const items = this.getItems();
    const session = this.getSession();
    const newItem = {
      id: this.getNextItemId(),
      itemName: data.itemName,
      description: data.description,
      category: data.category,
      location: data.location,
      foundBy: session ? session.username : 'unknown',
      foundDate: data.foundDate,
      status: 'unclaimed',
      claimedBy: null,
      claimedDate: null,
      claimantIdNumber: null,
      claimProof: null,
      verifiedBy: null,
      reportedAt: new Date().toISOString(),
      // Cash / Money specific fields
      cashAmount: data.cashAmount || null,
      cashDenominations: data.cashDenominations || null,
    };
    items.push(newItem);
    this.saveItems(items);
    return newItem;
  },

  markClaimed(itemId, claimedBy, claimantIdNumber, claimProof) {
    const items = this.getItems();
    const idx = items.findIndex(i => i.id === itemId);
    if (idx > -1) {
      items[idx].status = 'claimed';
      items[idx].claimedBy = claimedBy;
      items[idx].claimedDate = new Date().toISOString().split('T')[0];
      items[idx].claimantIdNumber = claimantIdNumber || null;
      items[idx].claimProof = claimProof || null;
      items[idx].verifiedBy = this.getSession() ? this.getSession().username : null;
      this.saveItems(items);
      return true;
    }
    return false;
  },

  markUnclaimed(itemId) {
    const items = this.getItems();
    const idx = items.findIndex(i => i.id === itemId);
    if (idx > -1) {
      items[idx].status = 'unclaimed';
      items[idx].claimedBy = null;
      items[idx].claimedDate = null;
      items[idx].claimantIdNumber = null;
      items[idx].claimProof = null;
      items[idx].verifiedBy = null;
      this.saveItems(items);
      // Also clear all pending claim requests for this item
      this.clearClaimRequests(itemId);
      return true;
    }
    return false;
  },

  deleteItem(itemId) {
    let items = this.getItems();
    items = items.filter(i => i.id !== itemId);
    this.saveItems(items);
    // Clear any pending claim requests for deleted item
    this.clearClaimRequests(itemId);
  },

  // ---- LOST REPORTS ----
  // Any registered user can file a lost report for something THEY lost.
  // Officials cross-reference with found items. Cash amounts are recorded
  // BEFORE the claimant sees the found item record — preventing coaching.

  getLostReports() {
    return JSON.parse(localStorage.getItem(this.KEYS.lostReports) || '[]');
  },

  saveLostReports(reports) {
    localStorage.setItem(this.KEYS.lostReports, JSON.stringify(reports));
  },

  getNextLostReportId() {
    const counter = parseInt(localStorage.getItem(this.KEYS.lostReportCounter) || '0') + 1;
    localStorage.setItem(this.KEYS.lostReportCounter, counter.toString());
    return 'LR' + String(counter).padStart(3, '0');
  },

  submitLostReport(data) {
    const session = this.getSession();
    const reports = this.getLostReports();

    // One active lost report per user per category per day — prevents spam
    const today = new Date().toISOString().split('T')[0];
    const duplicate = reports.find(r =>
      r.reporterUsername === (session ? session.username : null) &&
      r.lostCategory === data.lostCategory &&
      r.lostDate === data.lostDate &&
      r.status === 'open'
    );
    if (duplicate) {
      return { success: false, message: 'You already have an open lost report for this category on that date. You cannot file duplicate reports.' };
    }

    const newReport = {
      id: this.getNextLostReportId(),
      reporterName: data.reporterName,
      reporterIdNumber: data.reporterIdNumber,
      reporterIdType: data.reporterIdType,
      reporterUsername: session ? session.username : null,
      reporterRole: session ? session.role : null,
      lostItemDescription: data.lostItemDescription,
      lostCategory: data.lostCategory,
      lostLocation: data.lostLocation,
      lostDate: data.lostDate,
      // Cash-specific — filled in BEFORE claimant ever sees found item record
      statedAmount: data.statedAmount || null,
      statedDenominations: data.statedDenominations || null,
      linkedItemId: null,
      status: 'open',       // open | linked | resolved | dismissed
      submittedAt: new Date().toISOString(),
      reviewNote: null,
    };

    reports.push(newReport);
    this.saveLostReports(reports);
    return { success: true, report: newReport };
  },

  // Official links a lost report to a found item for cross-referencing
  linkLostReportToItem(reportId, itemId) {
    const reports = this.getLostReports();
    const idx = reports.findIndex(r => r.id === reportId);
    if (idx === -1) return false;
    reports[idx].linkedItemId = itemId;
    reports[idx].status = 'linked';
    this.saveLostReports(reports);
    return true;
  },

  resolveLostReport(reportId, note) {
    const reports = this.getLostReports();
    const idx = reports.findIndex(r => r.id === reportId);
    if (idx === -1) return false;
    reports[idx].status = 'resolved';
    reports[idx].reviewNote = note || 'Resolved by official.';
    this.saveLostReports(reports);
    return true;
  },

  dismissLostReport(reportId, note) {
    const reports = this.getLostReports();
    const idx = reports.findIndex(r => r.id === reportId);
    if (idx === -1) return false;
    reports[idx].status = 'dismissed';
    reports[idx].reviewNote = note || 'Dismissed by official.';
    this.saveLostReports(reports);
    return true;
  },

  // Get lost reports for a specific item (by category + location + date match)
  getLostReportsForItem(item) {
    return this.getLostReports().filter(r =>
      r.status !== 'dismissed' &&
      r.lostCategory === item.category &&
      r.lostLocation === item.location &&
      r.lostDate === item.foundDate
    );
  },

  // Get the current session user's own lost reports
  getMyLostReports() {
    const session = this.getSession();
    if (!session) return [];
    return this.getLostReports().filter(r => r.reporterUsername === session.username);
  },

  getOpenLostReports() {
    return this.getLostReports().filter(r => r.status === 'open' || r.status === 'linked');
  },

  getLostReportStatusBadge(status) {
    const map = {
      open:      `<span class="badge" style="background:rgba(52,152,219,0.12);color:#2980b9;border:1px solid rgba(52,152,219,0.3);"><span>📋</span><span>Open</span></span>`,
      linked:    `<span class="badge" style="background:rgba(230,126,34,0.12);color:#d35400;border:1px solid rgba(230,126,34,0.3);"><span>🔗</span><span>Linked</span></span>`,
      resolved:  `<span class="badge badge-claimed"><span>✅</span><span>Resolved</span></span>`,
      dismissed: `<span class="badge" style="background:rgba(149,165,166,0.15);color:#888;border:1px solid rgba(149,165,166,0.3);"><span>🚫</span><span>Dismissed</span></span>`,
    };
    return map[status] || `<span class="badge">${status}</span>`;
  },

  // ---- CLAIM REQUESTS (pending queue for disputed / high-risk items) ----
  getClaimRequests() {
    return JSON.parse(localStorage.getItem(this.KEYS.claimRequests) || '[]');
  },

  saveClaimRequests(reqs) {
    localStorage.setItem(this.KEYS.claimRequests, JSON.stringify(reqs));
  },

  getNextReqId() {
    const counter = parseInt(localStorage.getItem(this.KEYS.claimReqCounter) || '0') + 1;
    localStorage.setItem(this.KEYS.claimReqCounter, counter.toString());
    return 'CR' + String(counter).padStart(3, '0');
  },

  // Submit a claim request — used for high-risk / disputed items
  // Any official submitting will queue it; only the reviewing official approves
  submitClaimRequest(itemId, data) {
    const reqs = this.getClaimRequests();
    const session = this.getSession();

    // Check if this item already has an APPROVED request (already claimed)
    const item = this.getItems().find(i => i.id === itemId);
    if (item && item.status === 'claimed') {
      return { success: false, message: 'This item has already been claimed.' };
    }

    const newReq = {
      id: this.getNextReqId(),
      itemId,
      itemName: data.itemName,
      claimantName: data.claimantName,
      claimantIdNumber: data.claimantIdNumber,
      claimantIdType: data.claimantIdType,
      claimProof: data.claimProof,
      // Cash-specific verification
      statedAmount: data.statedAmount || null,
      statedDenominations: data.statedDenominations || null,
      submittedBy: session ? session.username : null,
      submittedAt: new Date().toISOString(),
      status: 'pending',  // pending | approved | rejected
      reviewedBy: null,
      reviewedAt: null,
      reviewNote: null,
    };
    reqs.push(newReq);
    this.saveClaimRequests(reqs);
    return { success: true, request: newReq };
  },

  approveClaimRequest(reqId, reviewNote) {
    const reqs = this.getClaimRequests();
    const session = this.getSession();
    const idx = reqs.findIndex(r => r.id === reqId);
    if (idx === -1) return false;

    const req = reqs[idx];
    reqs[idx].status = 'approved';
    reqs[idx].reviewedBy = session ? session.username : null;
    reqs[idx].reviewedAt = new Date().toISOString();
    reqs[idx].reviewNote = reviewNote || 'Approved by official.';

    // Reject all other pending requests for the same item
    reqs.forEach((r, i) => {
      if (r.itemId === req.itemId && r.id !== reqId && r.status === 'pending') {
        reqs[i].status = 'rejected';
        reqs[i].reviewedBy = session ? session.username : null;
        reqs[i].reviewedAt = new Date().toISOString();
        reqs[i].reviewNote = 'Auto-rejected: another claim for this item was approved.';
      }
    });

    this.saveClaimRequests(reqs);

    // Mark the item as claimed with proof from the request
    this.markClaimed(req.itemId, req.claimantName, req.claimantIdNumber,
      `[${req.claimantIdType}] ${req.claimProof}` + (req.statedAmount ? ` | Stated amount: ₱${req.statedAmount} | Denominations: ${req.statedDenominations}` : ''));
    return true;
  },

  rejectClaimRequest(reqId, reviewNote) {
    const reqs = this.getClaimRequests();
    const session = this.getSession();
    const idx = reqs.findIndex(r => r.id === reqId);
    if (idx === -1) return false;
    reqs[idx].status = 'rejected';
    reqs[idx].reviewedBy = session ? session.username : null;
    reqs[idx].reviewedAt = new Date().toISOString();
    reqs[idx].reviewNote = reviewNote || 'Rejected by official.';
    this.saveClaimRequests(reqs);
    return true;
  },

  clearClaimRequests(itemId) {
    let reqs = this.getClaimRequests();
    reqs = reqs.filter(r => r.itemId !== itemId);
    this.saveClaimRequests(reqs);
  },

  getPendingRequestsForItem(itemId) {
    return this.getClaimRequests().filter(r => r.itemId === itemId && r.status === 'pending');
  },

  getAllPendingRequests() {
    return this.getClaimRequests().filter(r => r.status === 'pending');
  },

  isHighRisk(category) {
    return this.HIGH_RISK_CATEGORIES.includes(category);
  },

  getReqStatusBadge(status) {
    if (status === 'approved') return `<span class="badge badge-claimed"><span>✅</span><span>Approved</span></span>`;
    if (status === 'rejected') return `<span class="badge" style="background:rgba(231,76,60,0.1);color:#c0392b;border:1px solid rgba(231,76,60,0.3);"><span>❌</span><span>Rejected</span></span>`;
    return `<span class="badge" style="background:rgba(230,126,34,0.12);color:#d35400;border:1px solid rgba(230,126,34,0.3);"><span>⏳</span><span>Pending</span></span>`;
  },

  getStats() {
    const items = this.getItems();
    const users = this.getUsers();
    return {
      total: items.length,
      claimed: items.filter(i => i.status === 'claimed').length,
      unclaimed: items.filter(i => i.status === 'unclaimed').length,
      totalUsers: users.length,
      pendingRequests: this.getAllPendingRequests().length,
      openLostReports: this.getOpenLostReports().length,
    };
  },

  // ---- HELPERS ----
  formatDate(dateStr) {
    if (!dateStr) return '—';
    const d = new Date(dateStr);
    return d.toLocaleDateString('en-PH', { year: 'numeric', month: 'short', day: 'numeric' });
  },

  getRoleBadge(role) {
    const badges = {
      student: `<span class="badge badge-student"><span>🎓</span><span>Student</span></span>`,
      teacher: `<span class="badge badge-teacher"><span>📚</span><span>Teacher</span></span>`,
      official: `<span class="badge badge-official"><span>🏛️</span><span>Official</span></span>`,
    };
    return badges[role] || `<span class="badge">${role}</span>`;
  },

  getStatusBadge(status) {
    if (status === 'claimed') return `<span class="badge badge-claimed"><span>✅</span><span>Claimed</span></span>`;
    return `<span class="badge badge-unclaimed"><span>🔍</span><span>Unclaimed</span></span>`;
  },

  showToast(message, type = 'info') {
    const container = document.querySelector('.toast-container') || (() => {
      const c = document.createElement('div');
      c.className = 'toast-container';
      document.body.appendChild(c);
      return c;
    })();

    const icons = { success: '✅', error: '❌', warning: '⚠️', info: 'ℹ️' };
    const toast = document.createElement('div');
    toast.className = `toast ${type}`;
    toast.innerHTML = `<span>${icons[type] || 'ℹ️'}</span><span>${message}</span>`;
    container.appendChild(toast);

    setTimeout(() => {
      toast.style.opacity = '0';
      toast.style.transform = 'translateX(100px)';
      toast.style.transition = 'all 0.3s';
      setTimeout(() => toast.remove(), 300);
    }, 3500);
  },

  renderNavUser() {
    const session = this.getSession();
    if (!session) return;
    const el = document.getElementById('nav-user-name');
    const badge = document.getElementById('nav-user-role');
    if (el) el.textContent = session.name;
    if (badge) badge.textContent = session.role.charAt(0).toUpperCase() + session.role.slice(1);
  },

  setActiveNav(pageId) {
    document.querySelectorAll('.nav-links a').forEach(a => {
      a.classList.toggle('active', a.dataset.page === pageId);
    });
  }
};

// Initialize on load
SFAC_APP.init();
