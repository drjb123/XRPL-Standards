// Password Manager JavaScript
// ExecAide Password Manager

// Sample data
let passwords = [];
let currentFilter = 'all';
let editingId = null;

// Initialize
document.addEventListener('DOMContentLoaded', () => {
    loadPasswords();
    initializeSidebar();
    renderPasswords();
    updateStats();
    calculateSecurityScore();
});

// Load passwords from localStorage
function loadPasswords() {
    const stored = localStorage.getItem('execaide_passwords');
    if (stored) {
        passwords = JSON.parse(stored);
    } else {
        // Sample data for demo
        passwords = [
            {
                id: 1,
                website: 'Gmail',
                username: 'john.doe@gmail.com',
                password: 'MyStr0ng!P@ssw0rd',
                url: 'https://mail.google.com',
                category: 'personal',
                twofa: 'app',
                notes: 'Main email account',
                created: new Date().toISOString(),
                modified: new Date().toISOString(),
                favorite: true
            },
            {
                id: 2,
                website: 'LinkedIn',
                username: 'john.doe',
                password: 'LinkedIn2024!',
                url: 'https://linkedin.com',
                category: 'work',
                twofa: 'sms',
                notes: '',
                created: new Date().toISOString(),
                modified: new Date().toISOString(),
                favorite: false
            },
            {
                id: 3,
                website: 'Bank of America',
                username: 'johndoe123',
                password: 'BankPass$2024',
                url: 'https://bankofamerica.com',
                category: 'finance',
                twofa: 'app',
                notes: 'Checking account',
                created: new Date().toISOString(),
                modified: new Date().toISOString(),
                favorite: true
            },
            {
                id: 4,
                website: 'Facebook',
                username: 'john.doe@gmail.com',
                password: 'password123',
                url: 'https://facebook.com',
                category: 'social',
                twofa: 'none',
                notes: '',
                created: new Date().toISOString(),
                modified: new Date().toISOString(),
                favorite: false
            }
        ];
        savePasswords();
    }
}

// Save passwords to localStorage
function savePasswords() {
    localStorage.setItem('execaide_passwords', JSON.stringify(passwords));
}

// Initialize sidebar
function initializeSidebar() {
    document.querySelectorAll('.sidebar-item').forEach(item => {
        item.addEventListener('click', () => {
            document.querySelectorAll('.sidebar-item').forEach(i => i.classList.remove('active'));
            item.classList.add('active');
            currentFilter = item.dataset.filter;
            filterPasswords();
        });
    });
}

// Filter passwords
function filterPasswords() {
    const searchTerm = document.getElementById('searchInput').value.toLowerCase();
    const sortBy = document.getElementById('sortSelect').value;

    let filtered = passwords.filter(p => {
        // Search filter
        const matchesSearch = !searchTerm ||
            p.website.toLowerCase().includes(searchTerm) ||
            p.username.toLowerCase().includes(searchTerm) ||
            (p.notes && p.notes.toLowerCase().includes(searchTerm));

        if (!matchesSearch) return false;

        // Category/special filters
        switch(currentFilter) {
            case 'all': return true;
            case 'favorites': return p.favorite;
            case 'work': return p.category === 'work';
            case 'personal': return p.category === 'personal';
            case 'finance': return p.category === 'finance';
            case 'social': return p.category === 'social';
            case 'weak': return getPasswordStrength(p.password).score < 3;
            case 'no-2fa': return p.twofa === 'none';
            case 'duplicates':
                return passwords.some(other => other.id !== p.id && other.password === p.password);
            default: return true;
        }
    });

    // Sort
    filtered.sort((a, b) => {
        switch(sortBy) {
            case 'name':
                return a.website.localeCompare(b.website);
            case 'strength':
                return getPasswordStrength(b.password).score - getPasswordStrength(a.password).score;
            case 'recent':
            default:
                return new Date(b.modified) - new Date(a.modified);
        }
    });

    renderPasswords(filtered);
    updateFilterTitle();
}

// Update filter title
function updateFilterTitle() {
    const titles = {
        'all': 'All Passwords',
        'favorites': '⭐ Favorites',
        'work': '💼 Work Passwords',
        'personal': '👤 Personal Passwords',
        'finance': '💰 Finance Passwords',
        'social': '🌐 Social Passwords',
        'weak': '⚠️ Weak Passwords',
        'no-2fa': '🔓 Passwords Without 2FA',
        'duplicates': '👥 Duplicate Passwords'
    };
    document.getElementById('contentTitle').textContent = titles[currentFilter] || 'All Passwords';
}

// Render passwords
function renderPasswords(filtered = passwords) {
    const container = document.getElementById('passwordList');

    if (filtered.length === 0) {
        container.innerHTML = `
            <div class="empty-state">
                <div class="empty-icon">🔐</div>
                <div class="empty-title">No passwords found</div>
                <div class="empty-text">Try adjusting your filters or add a new password</div>
                <button class="btn btn-primary" onclick="showAddPassword()">➕ Add Your First Password</button>
            </div>
        `;
        return;
    }

    container.innerHTML = filtered.map(p => {
        const strength = getPasswordStrength(p.password);
        const isDuplicate = passwords.some(other => other.id !== p.id && other.password === p.password);

        return `
            <div class="password-item" onclick="viewPassword(${p.id})">
                <div class="password-icon">${getCategoryIcon(p.category)}</div>
                <div class="password-details">
                    <div class="password-title">
                        ${p.favorite ? '⭐ ' : ''}${p.website}
                    </div>
                    <div class="password-meta">
                        <div class="password-meta-item">
                            <span>👤</span>
                            <span>${p.username}</span>
                        </div>
                        <div class="password-meta-item">
                            <span class="badge ${strength.class}">${strength.label}</span>
                        </div>
                        ${p.twofa !== 'none' ? '<div class="password-meta-item"><span class="badge badge-success">2FA ✓</span></div>' : ''}
                        ${isDuplicate ? '<div class="password-meta-item"><span class="badge badge-warning">Duplicate</span></div>' : ''}
                    </div>
                </div>
                <div class="password-actions" onclick="event.stopPropagation()">
                    <button class="action-btn" onclick="copyPassword(${p.id})">📋 Copy</button>
                    <button class="action-btn" onclick="editPassword(${p.id})">✏️ Edit</button>
                </div>
            </div>
        `;
    }).join('');
}

// Get category icon
function getCategoryIcon(category) {
    const icons = {
        'work': '💼',
        'personal': '👤',
        'finance': '💰',
        'social': '🌐'
    };
    return icons[category] || '🔑';
}

// Update stats
function updateStats() {
    const stats = {
        total: passwords.length,
        weak: passwords.filter(p => getPasswordStrength(p.password).score < 3).length,
        no2fa: passwords.filter(p => p.twofa === 'none').length,
        duplicates: new Set(passwords.filter((p, i) =>
            passwords.findIndex(other => other.password === p.password) !== i
        ).map(p => p.password)).size
    };

    // Update sidebar counts
    document.getElementById('count-all').textContent = passwords.length;
    document.getElementById('count-favorites').textContent = passwords.filter(p => p.favorite).length;
    document.getElementById('count-work').textContent = passwords.filter(p => p.category === 'work').length;
    document.getElementById('count-personal').textContent = passwords.filter(p => p.category === 'personal').length;
    document.getElementById('count-finance').textContent = passwords.filter(p => p.category === 'finance').length;
    document.getElementById('count-social').textContent = passwords.filter(p => p.category === 'social').length;
    document.getElementById('count-weak').textContent = stats.weak;
    document.getElementById('count-no-2fa').textContent = stats.no2fa;
    document.getElementById('count-duplicates').textContent = stats.duplicates;

    // Render stat cards
    const statsGrid = document.getElementById('statsGrid');
    statsGrid.innerHTML = `
        <div class="stat-card">
            <div class="stat-icon">🔑</div>
            <div class="stat-info">
                <div class="stat-value">${stats.total}</div>
                <div class="stat-label">Total Passwords</div>
            </div>
        </div>
        <div class="stat-card ${stats.weak > 0 ? 'warning' : 'success'}">
            <div class="stat-icon">⚠️</div>
            <div class="stat-info">
                <div class="stat-value">${stats.weak}</div>
                <div class="stat-label">Weak Passwords</div>
            </div>
        </div>
        <div class="stat-card ${stats.no2fa > 0 ? 'danger' : 'success'}">
            <div class="stat-icon">🔓</div>
            <div class="stat-info">
                <div class="stat-value">${stats.no2fa}</div>
                <div class="stat-label">Without 2FA</div>
            </div>
        </div>
        <div class="stat-card ${stats.duplicates > 0 ? 'warning' : 'success'}">
            <div class="stat-icon">👥</div>
            <div class="stat-info">
                <div class="stat-value">${stats.duplicates}</div>
                <div class="stat-label">Duplicates</div>
            </div>
        </div>
    `;
}

// Calculate security score
function calculateSecurityScore() {
    if (passwords.length === 0) {
        document.getElementById('scoreValue').textContent = '--';
        document.getElementById('scoreFill').style.width = '0%';
        document.getElementById('scoreIssues').innerHTML = '<div class="score-issue">No passwords to analyze</div>';
        return;
    }

    let score = 100;
    const issues = [];

    // Weak passwords (-10 each)
    const weakPasswords = passwords.filter(p => getPasswordStrength(p.password).score < 3);
    if (weakPasswords.length > 0) {
        const penalty = Math.min(weakPasswords.length * 10, 40);
        score -= penalty;
        issues.push({
            icon: '⚠️',
            text: `${weakPasswords.length} weak password(s) found`,
            severity: 'warning'
        });
    }

    // No 2FA (-5 each)
    const no2fa = passwords.filter(p => p.twofa === 'none');
    if (no2fa.length > 0) {
        const penalty = Math.min(no2fa.length * 5, 30);
        score -= penalty;
        issues.push({
            icon: '🔓',
            text: `${no2fa.length} account(s) without 2FA`,
            severity: 'danger'
        });
    }

    // Duplicate passwords (-15 for each duplicate set)
    const duplicates = {};
    passwords.forEach(p => {
        if (!duplicates[p.password]) duplicates[p.password] = [];
        duplicates[p.password].push(p);
    });
    const duplicateSets = Object.values(duplicates).filter(arr => arr.length > 1);
    if (duplicateSets.length > 0) {
        const penalty = Math.min(duplicateSets.length * 15, 30);
        score -= penalty;
        issues.push({
            icon: '👥',
            text: `${duplicateSets.length} duplicate password(s) detected`,
            severity: 'warning'
        });
    }

    score = Math.max(0, score);

    document.getElementById('scoreValue').textContent = score;
    document.getElementById('scoreFill').style.width = score + '%';

    const issuesHtml = issues.length === 0
        ? '<div class="score-issue">✅ No security issues detected!</div>'
        : issues.map(issue => `
            <div class="score-issue">
                <span>${issue.icon}</span>
                <span>${issue.text}</span>
            </div>
        `).join('');

    document.getElementById('scoreIssues').innerHTML = issuesHtml;
}

// Password strength checker
function getPasswordStrength(password) {
    let score = 0;

    if (password.length >= 8) score++;
    if (password.length >= 12) score++;
    if (/[a-z]/.test(password) && /[A-Z]/.test(password)) score++;
    if (/\d/.test(password)) score++;
    if (/[^a-zA-Z0-9]/.test(password)) score++;

    const labels = ['Very Weak', 'Weak', 'Fair', 'Good', 'Strong'];
    const classes = ['badge-danger', 'badge-danger', 'badge-warning', 'badge-success', 'badge-success'];

    return {
        score,
        label: labels[score] || 'Very Weak',
        class: classes[score] || 'badge-danger'
    };
}

// Check password strength in form
function checkPasswordStrength() {
    const password = document.getElementById('password').value;
    const strength = getPasswordStrength(password);
    const fill = document.getElementById('strengthFill');
    const text = document.getElementById('strengthText');

    const width = (strength.score / 5) * 100;
    fill.style.width = width + '%';

    const colors = ['#ef4444', '#f59e0b', '#f59e0b', '#10b981', '#10b981'];
    fill.style.background = colors[strength.score];

    text.textContent = strength.label;
    text.style.color = colors[strength.score];
}

// Show add password modal
function showAddPassword() {
    editingId = null;
    document.getElementById('modalTitle').textContent = 'Add New Password';
    document.getElementById('passwordForm').reset();
    document.getElementById('strengthFill').style.width = '0%';
    document.getElementById('strengthText').textContent = '';
    openModal('passwordModal');
}

// Edit password
function editPassword(id) {
    const password = passwords.find(p => p.id === id);
    if (!password) return;

    editingId = id;
    document.getElementById('modalTitle').textContent = 'Edit Password';
    document.getElementById('website').value = password.website;
    document.getElementById('username').value = password.username;
    document.getElementById('password').value = password.password;
    document.getElementById('url').value = password.url || '';
    document.getElementById('category').value = password.category;
    document.getElementById('twofa').value = password.twofa;
    document.getElementById('notes').value = password.notes || '';

    checkPasswordStrength();
    openModal('passwordModal');
}

// Save password
function savePassword(event) {
    event.preventDefault();

    const passwordData = {
        website: document.getElementById('website').value,
        username: document.getElementById('username').value,
        password: document.getElementById('password').value,
        url: document.getElementById('url').value,
        category: document.getElementById('category').value,
        twofa: document.getElementById('twofa').value,
        notes: document.getElementById('notes').value,
        modified: new Date().toISOString()
    };

    if (editingId) {
        const index = passwords.findIndex(p => p.id === editingId);
        passwords[index] = { ...passwords[index], ...passwordData };
        showToast('✅ Password updated successfully!');
    } else {
        passwordData.id = Date.now();
        passwordData.created = new Date().toISOString();
        passwordData.favorite = false;
        passwords.push(passwordData);
        showToast('✅ Password added successfully!');
    }

    savePasswords();
    closeModal('passwordModal');
    filterPasswords();
    updateStats();
    calculateSecurityScore();
}

// Generate password
function generatePassword() {
    const length = 16;
    const charset = 'abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789!@#$%^&*()_+-=[]{}|;:,.<>?';
    let password = '';

    // Ensure at least one of each type
    password += 'ABCDEFGHIJKLMNOPQRSTUVWXYZ'[Math.floor(Math.random() * 26)];
    password += 'abcdefghijklmnopqrstuvwxyz'[Math.floor(Math.random() * 26)];
    password += '0123456789'[Math.floor(Math.random() * 10)];
    password += '!@#$%^&*'[Math.floor(Math.random() * 8)];

    for (let i = password.length; i < length; i++) {
        password += charset[Math.floor(Math.random() * charset.length)];
    }

    // Shuffle
    password = password.split('').sort(() => Math.random() - 0.5).join('');

    document.getElementById('password').value = password;
    checkPasswordStrength();
}

// Toggle password visibility
function togglePassword(fieldId) {
    const field = document.getElementById(fieldId);
    const button = field.nextElementSibling;

    if (field.type === 'password') {
        field.type = 'text';
        button.textContent = '🙈';
    } else {
        field.type = 'password';
        button.textContent = '👁️';
    }
}

// View password
function viewPassword(id) {
    const password = passwords.find(p => p.id === id);
    if (!password) return;

    const strength = getPasswordStrength(password.password);
    const isDuplicate = passwords.some(other => other.id !== password.id && other.password === password.password);

    const content = `
        <button class="modal-close" onclick="closeModal('viewModal')">×</button>
        <h2 class="modal-title">${password.favorite ? '⭐ ' : ''}${password.website}</h2>

        <div style="margin-bottom: 20px;">
            <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 10px;">
                <strong>Username:</strong>
                <button class="btn btn-secondary" style="padding: 6px 12px;" onclick="copyText('${password.username}')">📋 Copy</button>
            </div>
            <div style="background: #f8f9fa; padding: 12px; border-radius: 8px; font-family: monospace;">
                ${password.username}
            </div>
        </div>

        <div style="margin-bottom: 20px;">
            <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 10px;">
                <strong>Password:</strong>
                <button class="btn btn-secondary" style="padding: 6px 12px;" onclick="copyPassword(${password.id})">📋 Copy</button>
            </div>
            <div style="background: #f8f9fa; padding: 12px; border-radius: 8px; font-family: monospace; display: flex; align-items: center; gap: 10px;">
                <span id="viewPasswordText" style="flex: 1; filter: blur(5px);">${password.password}</span>
                <button onclick="document.getElementById('viewPasswordText').style.filter = 'blur(0px)'"
                    style="background: none; border: none; cursor: pointer; font-size: 1.2em;">👁️</button>
            </div>
            <div style="margin-top: 8px;">
                <span class="badge ${strength.class}">${strength.label}</span>
                ${isDuplicate ? '<span class="badge badge-warning">⚠️ Duplicate Password</span>' : ''}
            </div>
        </div>

        ${password.url ? `
        <div style="margin-bottom: 20px;">
            <strong>URL:</strong>
            <div style="margin-top: 8px;">
                <a href="${password.url}" target="_blank" style="color: #667eea; text-decoration: none;">
                    🔗 ${password.url}
                </a>
            </div>
        </div>
        ` : ''}

        <div style="margin-bottom: 20px;">
            <strong>Category:</strong>
            <div style="margin-top: 8px;">
                ${getCategoryIcon(password.category)} ${password.category.charAt(0).toUpperCase() + password.category.slice(1)}
            </div>
        </div>

        <div style="margin-bottom: 20px;">
            <strong>Two-Factor Authentication:</strong>
            <div style="margin-top: 8px;">
                ${password.twofa !== 'none' ?
                    `<span class="badge badge-success">✅ ${password.twofa.toUpperCase()}</span>` :
                    '<span class="badge badge-warning">⚠️ Not Enabled</span>'}
            </div>
        </div>

        ${password.notes ? `
        <div style="margin-bottom: 20px;">
            <strong>Notes:</strong>
            <div style="margin-top: 8px; background: #f8f9fa; padding: 12px; border-radius: 8px;">
                ${password.notes}
            </div>
        </div>
        ` : ''}

        <div style="display: flex; gap: 12px; margin-top: 30px;">
            <button class="btn btn-primary" style="flex: 1;" onclick="editPassword(${password.id}); closeModal('viewModal');">
                ✏️ Edit
            </button>
            <button class="btn btn-secondary" onclick="toggleFavorite(${password.id}); closeModal('viewModal');">
                ${password.favorite ? '⭐ Remove Favorite' : '☆ Add to Favorites'}
            </button>
            <button class="btn btn-secondary" style="background: linear-gradient(135deg, #ef4444 0%, #dc2626 100%); color: white; border: none;"
                onclick="deletePassword(${password.id})">
                🗑️ Delete
            </button>
        </div>
    `;

    document.getElementById('viewModalContent').innerHTML = content;
    openModal('viewModal');
}

// Copy password
function copyPassword(id) {
    const password = passwords.find(p => p.id === id);
    if (!password) return;
    copyText(password.password);
}

// Copy text
function copyText(text) {
    if (navigator.clipboard) {
        navigator.clipboard.writeText(text).then(() => {
            showToast('✅ Copied to clipboard!');
        });
    } else {
        const textarea = document.createElement('textarea');
        textarea.value = text;
        document.body.appendChild(textarea);
        textarea.select();
        document.execCommand('copy');
        document.body.removeChild(textarea);
        showToast('✅ Copied to clipboard!');
    }
}

// Toggle favorite
function toggleFavorite(id) {
    const password = passwords.find(p => p.id === id);
    if (!password) return;

    password.favorite = !password.favorite;
    savePasswords();
    filterPasswords();
    updateStats();
    showToast(password.favorite ? '⭐ Added to favorites!' : '☆ Removed from favorites!');
}

// Delete password
function deletePassword(id) {
    if (!confirm('Are you sure you want to delete this password?')) return;

    passwords = passwords.filter(p => p.id !== id);
    savePasswords();
    closeModal('viewModal');
    filterPasswords();
    updateStats();
    calculateSecurityScore();
    showToast('🗑️ Password deleted!');
}

// AI Query Processing
function processAIQuery() {
    const query = document.getElementById('aiQuery').value.trim().toLowerCase();
    if (!query) return;

    let response = '';
    let title = '🤖 AI Analysis';

    // Analyze security
    if (query.includes('analyze') || query.includes('security') || query.includes('audit')) {
        const weak = passwords.filter(p => getPasswordStrength(p.password).score < 3);
        const no2fa = passwords.filter(p => p.twofa === 'none');
        const duplicates = getDuplicatePasswords();

        response = `
            <div style="margin-bottom: 20px;">
                <h3 style="color: #667eea; margin-bottom: 15px;">🔍 Security Analysis</h3>
                <div style="background: #f8f9fa; padding: 20px; border-radius: 12px; line-height: 1.8;">
                    <strong>Overall Health:</strong><br>
                    • Total Passwords: ${passwords.length}<br>
                    • Weak Passwords: ${weak.length} ${weak.length > 0 ? '⚠️' : '✅'}<br>
                    • Without 2FA: ${no2fa.length} ${no2fa.length > 0 ? '⚠️' : '✅'}<br>
                    • Duplicate Passwords: ${duplicates.length} ${duplicates.length > 0 ? '⚠️' : '✅'}<br><br>

                    ${weak.length > 0 ? `<strong>⚠️ Weak Passwords Found:</strong><br>${weak.map(p => `• ${p.website}`).join('<br>')}<br><br>` : ''}
                    ${no2fa.length > 0 ? `<strong>🔓 Enable 2FA on:</strong><br>${no2fa.map(p => `• ${p.website}`).join('<br>')}<br><br>` : ''}
                    ${duplicates.length > 0 ? `<strong>👥 Duplicate Passwords:</strong><br>${duplicates.map(p => `• ${p.website}`).join('<br>')}<br><br>` : ''}

                    ${weak.length === 0 && no2fa.length === 0 && duplicates.length === 0 ? '<strong>✅ Great job! Your password security is excellent!</strong>' : ''}
                </div>
            </div>
            <button class="btn btn-primary" onclick="closeModal('aiModal')">Got it!</button>
        `;
    }
    // Find duplicates
    else if (query.includes('duplicate')) {
        const duplicates = getDuplicatePasswords();
        if (duplicates.length === 0) {
            response = `
                <div style="text-align: center; padding: 20px;">
                    <div style="font-size: 3em; margin-bottom: 15px;">✅</div>
                    <p style="font-size: 1.2em; color: #10b981; font-weight: 600;">No duplicate passwords found!</p>
                    <p style="color: #666; margin-top: 10px;">You're using unique passwords for each account.</p>
                </div>
                <button class="btn btn-primary" onclick="closeModal('aiModal')" style="width: 100%; margin-top: 20px;">Close</button>
            `;
        } else {
            response = `
                <div style="margin-bottom: 20px;">
                    <div style="background: #fee2e2; padding: 15px; border-radius: 12px; border-left: 4px solid #ef4444; margin-bottom: 20px;">
                        <strong>⚠️ Warning:</strong> Found ${duplicates.length} accounts using duplicate passwords
                    </div>
                    <div style="background: #f8f9fa; padding: 20px; border-radius: 12px;">
                        ${duplicates.map(p => `• ${p.website} (${p.username})`).join('<br>')}
                    </div>
                    <p style="margin-top: 15px; color: #666;">
                        <strong>Recommendation:</strong> Change these passwords to unique ones to improve security.
                    </p>
                </div>
                <button class="btn btn-primary" onclick="closeModal('aiModal')">Got it!</button>
            `;
        }
    }
    // Show weak passwords
    else if (query.includes('weak')) {
        const weak = passwords.filter(p => getPasswordStrength(p.password).score < 3);
        if (weak.length === 0) {
            response = `
                <div style="text-align: center; padding: 20px;">
                    <div style="font-size: 3em; margin-bottom: 15px;">💪</div>
                    <p style="font-size: 1.2em; color: #10b981; font-weight: 600;">All passwords are strong!</p>
                    <p style="color: #666; margin-top: 10px;">Keep up the good work!</p>
                </div>
                <button class="btn btn-primary" onclick="closeModal('aiModal')" style="width: 100%; margin-top: 20px;">Close</button>
            `;
        } else {
            response = `
                <div style="margin-bottom: 20px;">
                    <div style="background: #fef3c7; padding: 15px; border-radius: 12px; border-left: 4px solid #f59e0b; margin-bottom: 20px;">
                        <strong>⚠️ Warning:</strong> Found ${weak.length} weak password(s)
                    </div>
                    <div style="background: #f8f9fa; padding: 20px; border-radius: 12px;">
                        ${weak.map(p => {
                            const strength = getPasswordStrength(p.password);
                            return `• ${p.website} - <span class="badge ${strength.class}">${strength.label}</span>`;
                        }).join('<br>')}
                    </div>
                    <p style="margin-top: 15px; color: #666;">
                        <strong>Recommendation:</strong> Update these passwords to stronger ones (12+ characters, mixed case, numbers, symbols).
                    </p>
                </div>
                <button class="btn btn-primary" onclick="closeModal('aiModal')">Got it!</button>
            `;
        }
    }
    // Generate password
    else if (query.includes('generate')) {
        const newPassword = generateStrongPassword();
        response = `
            <div style="margin-bottom: 20px;">
                <p style="margin-bottom: 15px;">Here's a strong password for you:</p>
                <div style="background: #f8f9fa; padding: 20px; border-radius: 12px; text-align: center;">
                    <div style="font-family: monospace; font-size: 1.5em; color: #667eea; margin-bottom: 15px; word-break: break-all;">
                        ${newPassword}
                    </div>
                    <button class="btn btn-primary" onclick="copyText('${newPassword}')">📋 Copy Password</button>
                </div>
                <div style="margin-top: 15px; padding: 15px; background: #d1fae5; border-radius: 8px; border-left: 4px solid #10b981;">
                    <strong>✅ Strong Password:</strong> 16 characters with uppercase, lowercase, numbers, and symbols
                </div>
            </div>
            <button class="btn btn-secondary" onclick="closeModal('aiModal')" style="width: 100%;">Close</button>
        `;
    }
    // 2FA query
    else if (query.includes('2fa') || query.includes('two factor')) {
        const no2fa = passwords.filter(p => p.twofa === 'none');
        const with2fa = passwords.filter(p => p.twofa !== 'none');

        response = `
            <div style="margin-bottom: 20px;">
                <h3 style="color: #667eea; margin-bottom: 15px;">🔐 Two-Factor Authentication Status</h3>
                <div style="display: grid; gap: 15px; margin-bottom: 20px;">
                    <div style="background: #d1fae5; padding: 15px; border-radius: 8px; border-left: 4px solid #10b981;">
                        <strong>✅ With 2FA:</strong> ${with2fa.length} accounts
                    </div>
                    <div style="background: #fee2e2; padding: 15px; border-radius: 8px; border-left: 4px solid #ef4444;">
                        <strong>⚠️ Without 2FA:</strong> ${no2fa.length} accounts
                    </div>
                </div>
                ${no2fa.length > 0 ? `
                <div style="background: #f8f9fa; padding: 20px; border-radius: 12px;">
                    <strong>Accounts needing 2FA:</strong><br>
                    ${no2fa.map(p => `• ${p.website}`).join('<br>')}
                </div>
                <p style="margin-top: 15px; color: #666;">
                    <strong>Tip:</strong> Enable 2FA on these accounts for better security!
                </p>
                ` : '<p style="color: #10b981; font-weight: 600;">🎉 All accounts have 2FA enabled!</p>'}
            </div>
            <button class="btn btn-primary" onclick="closeModal('aiModal')">Got it!</button>
        `;
    }
    // Category queries
    else if (query.includes('work') || query.includes('personal') || query.includes('finance') || query.includes('social')) {
        const category = query.includes('work') ? 'work' :
                       query.includes('finance') ? 'finance' :
                       query.includes('social') ? 'social' : 'personal';
        const filtered = passwords.filter(p => p.category === category);

        response = `
            <div style="margin-bottom: 20px;">
                <h3 style="color: #667eea; margin-bottom: 15px;">${getCategoryIcon(category)} ${category.charAt(0).toUpperCase() + category.slice(1)} Accounts</h3>
                ${filtered.length > 0 ? `
                <div style="background: #f8f9fa; padding: 20px; border-radius: 12px;">
                    ${filtered.map(p => {
                        const strength = getPasswordStrength(p.password);
                        return `
                            <div style="margin-bottom: 15px; padding-bottom: 15px; border-bottom: 1px solid #e9ecef;">
                                <strong>${p.website}</strong><br>
                                <small style="color: #666;">${p.username}</small><br>
                                <span class="badge ${strength.class}" style="margin-top: 5px;">${strength.label}</span>
                                ${p.twofa !== 'none' ? '<span class="badge badge-success">2FA ✓</span>' : ''}
                            </div>
                        `;
                    }).join('')}
                </div>
                ` : `<p style="color: #666;">No ${category} accounts found.</p>`}
            </div>
            <button class="btn btn-primary" onclick="closeModal('aiModal')">Got it!</button>
        `;
    }
    // Default response
    else {
        response = `
            <div style="margin-bottom: 20px;">
                <p style="margin-bottom: 15px;">I can help you with:</p>
                <div style="background: #f8f9fa; padding: 20px; border-radius: 12px; line-height: 2;">
                    • Analyze your password security<br>
                    • Find duplicate passwords<br>
                    • Show weak passwords<br>
                    • Generate strong passwords<br>
                    • Check 2FA status<br>
                    • Filter by category (work, personal, finance, social)
                </div>
            </div>
            <button class="btn btn-primary" onclick="closeModal('aiModal')">Got it!</button>
        `;
    }

    document.getElementById('aiModalTitle').textContent = title;
    document.getElementById('aiModalContent').innerHTML = response;
    openModal('aiModal');
    document.getElementById('aiQuery').value = '';
}

// Use AI suggestion
function useAISuggestion(query) {
    document.getElementById('aiQuery').value = query;
    processAIQuery();
}

// Get duplicate passwords
function getDuplicatePasswords() {
    const passwordMap = {};
    passwords.forEach(p => {
        if (!passwordMap[p.password]) passwordMap[p.password] = [];
        passwordMap[p.password].push(p);
    });

    const duplicates = [];
    Object.values(passwordMap).forEach(accounts => {
        if (accounts.length > 1) {
            duplicates.push(...accounts);
        }
    });

    return duplicates;
}

// Generate strong password
function generateStrongPassword() {
    const length = 16;
    const charset = 'abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789!@#$%^&*()_+-=[]{}|;:,.<>?';
    let password = '';

    password += 'ABCDEFGHIJKLMNOPQRSTUVWXYZ'[Math.floor(Math.random() * 26)];
    password += 'abcdefghijklmnopqrstuvwxyz'[Math.floor(Math.random() * 26)];
    password += '0123456789'[Math.floor(Math.random() * 10)];
    password += '!@#$%^&*'[Math.floor(Math.random() * 8)];

    for (let i = password.length; i < length; i++) {
        password += charset[Math.floor(Math.random() * charset.length)];
    }

    return password.split('').sort(() => Math.random() - 0.5).join('');
}

// Import/Export
function showImportExport() {
    const content = `
        <button class="modal-close" onclick="closeModal('viewModal')">×</button>
        <h2 class="modal-title">📤 Import / Export</h2>

        <div style="margin-bottom: 30px;">
            <h3 style="color: #667eea; margin-bottom: 15px;">Export Passwords</h3>
            <p style="color: #666; margin-bottom: 15px;">Download your passwords as a JSON file</p>
            <button class="btn btn-primary" onclick="exportPasswords()">
                💾 Export All Passwords
            </button>
        </div>

        <div>
            <h3 style="color: #667eea; margin-bottom: 15px;">Import Passwords</h3>
            <p style="color: #666; margin-bottom: 15px;">Upload a JSON file to import passwords</p>
            <input type="file" id="importFile" accept=".json" style="margin-bottom: 15px;">
            <button class="btn btn-primary" onclick="importPasswords()">
                📥 Import Passwords
            </button>
        </div>

        <div style="background: #fef3c7; padding: 15px; border-radius: 8px; margin-top: 20px; border-left: 4px solid #f59e0b;">
            <strong>⚠️ Security Note:</strong> Exported files contain your passwords in plain text. Store them securely!
        </div>
    `;

    document.getElementById('viewModalContent').innerHTML = content;
    openModal('viewModal');
}

// Export passwords
function exportPasswords() {
    const dataStr = JSON.stringify(passwords, null, 2);
    const dataBlob = new Blob([dataStr], { type: 'application/json' });
    const url = URL.createObjectURL(dataBlob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `execaide-passwords-${new Date().toISOString().split('T')[0]}.json`;
    link.click();
    URL.revokeObjectURL(url);
    showToast('✅ Passwords exported!');
}

// Import passwords
function importPasswords() {
    const fileInput = document.getElementById('importFile');
    const file = fileInput.files[0];

    if (!file) {
        alert('Please select a file');
        return;
    }

    const reader = new FileReader();
    reader.onload = (e) => {
        try {
            const imported = JSON.parse(e.target.result);
            if (!Array.isArray(imported)) {
                throw new Error('Invalid format');
            }

            if (confirm(`Import ${imported.length} passwords? This will add to your existing passwords.`)) {
                imported.forEach(p => {
                    p.id = Date.now() + Math.random();
                });
                passwords.push(...imported);
                savePasswords();
                closeModal('viewModal');
                filterPasswords();
                updateStats();
                calculateSecurityScore();
                showToast(`✅ Imported ${imported.length} passwords!`);
            }
        } catch (error) {
            alert('Error importing file: ' + error.message);
        }
    };
    reader.readAsText(file);
}

// Show toast
function showToast(message) {
    const toast = document.createElement('div');
    toast.className = 'toast';
    toast.textContent = message;
    document.body.appendChild(toast);
    setTimeout(() => toast.remove(), 3000);
}

// Open modal
function openModal(modalId) {
    document.getElementById(modalId).classList.add('active');
}

// Close modal
function closeModal(modalId) {
    document.getElementById(modalId).classList.remove('active');
}

// Close on background click
document.querySelectorAll('.modal').forEach(modal => {
    modal.addEventListener('click', (e) => {
        if (e.target === modal) {
            closeModal(modal.id);
        }
    });
});

// Handle enter key in AI input
document.getElementById('aiQuery').addEventListener('keypress', (e) => {
    if (e.key === 'Enter') {
        processAIQuery();
    }
});
