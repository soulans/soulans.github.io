// 认证管理模块
const Auth = {
    // 检查用户是否已登录
    isLoggedIn() {
        return localStorage.getItem('currentUser') !== null;
    },

    // 获取当前用户
    getCurrentUser() {
        const userStr = localStorage.getItem('currentUser');
        return userStr ? JSON.parse(userStr) : null;
    },

    // 登录
    login(username, password) {
        const users = this.getUsers();
        const user = users.find(u => u.username === username && u.password === password);
        
        if (user) {
            const userSession = {
                username: user.username,
                email: user.email,
                regDate: user.regDate
            };
            localStorage.setItem('currentUser', JSON.stringify(userSession));
            return { success: true, user: userSession };
        }
        return { success: false, message: '用户名或密码错误' };
    },

    // 注册
    register(username, email, password) {
        const users = this.getUsers();
        
        // 检查用户名是否已存在
        if (users.find(u => u.username === username)) {
            return { success: false, message: '用户名已存在' };
        }
        
        // 检查邮箱是否已存在
        if (users.find(u => u.email === email)) {
            return { success: false, message: '邮箱已被注册' };
        }
        
        // 创建新用户
        const newUser = {
            username,
            email,
            password,
            regDate: new Date().toLocaleDateString('zh-CN')
        };
        
        users.push(newUser);
        localStorage.setItem('users', JSON.stringify(users));
        
        return { success: true, message: '注册成功' };
    },

    // 登出
    logout() {
        localStorage.removeItem('currentUser');
        window.location.href = 'index.html';
    },

    // 获取所有用户
    getUsers() {
        const usersStr = localStorage.getItem('users');
        return usersStr ? JSON.parse(usersStr) : [];
    },

    // 更新页面用户信息显示
    updateUserDisplay() {
        const user = this.getCurrentUser();
        const userDisplay = document.getElementById('userDisplay');
        const username = document.getElementById('username');
        const loginBtn = document.getElementById('loginBtn');
        const registerBtn = document.getElementById('registerBtn');
        const profileBtn = document.getElementById('profileBtn');
        const logoutBtn = document.getElementById('logoutBtn');

        if (user) {
            if (userDisplay) userDisplay.style.display = 'inline';
            if (username) username.textContent = user.username;
            if (loginBtn) loginBtn.style.display = 'none';
            if (registerBtn) registerBtn.style.display = 'none';
            if (profileBtn) profileBtn.style.display = 'inline-block';
            if (logoutBtn) {
                logoutBtn.style.display = 'inline-block';
                logoutBtn.onclick = () => this.logout();
            }
        } else {
            if (userDisplay) userDisplay.style.display = 'none';
            if (loginBtn) loginBtn.style.display = 'inline-block';
            if (registerBtn) registerBtn.style.display = 'inline-block';
            if (profileBtn) profileBtn.style.display = 'none';
            if (logoutBtn) logoutBtn.style.display = 'none';
        }
    }
};

// 页面加载时更新用户显示
document.addEventListener('DOMContentLoaded', () => {
    Auth.updateUserDisplay();
});
