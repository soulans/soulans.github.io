// 注册页面脚本
document.addEventListener('DOMContentLoaded', () => {
    // 如果已登录，重定向到首页
    if (Auth.isLoggedIn()) {
        window.location.href = 'index.html';
        return;
    }

    const registerForm = document.getElementById('registerForm');
    const messageDiv = document.getElementById('registerMessage');

    registerForm.addEventListener('submit', (e) => {
        e.preventDefault();
        
        const username = document.getElementById('username').value.trim();
        const email = document.getElementById('email').value.trim();
        const password = document.getElementById('password').value;
        const confirmPassword = document.getElementById('confirmPassword').value;

        // 验证
        if (!username || !email || !password || !confirmPassword) {
            showMessage('请填写所有字段', 'error');
            return;
        }

        if (username.length < 3 || username.length > 20) {
            showMessage('用户名长度应在3-20个字符之间', 'error');
            return;
        }

        if (password.length < 6) {
            showMessage('密码长度至少为6位', 'error');
            return;
        }

        if (password !== confirmPassword) {
            showMessage('两次输入的密码不一致', 'error');
            return;
        }

        const result = Auth.register(username, email, password);
        
        if (result.success) {
            showMessage('注册成功！正在跳转到登录页...', 'success');
            setTimeout(() => {
                window.location.href = 'login.html';
            }, 1500);
        } else {
            showMessage(result.message, 'error');
        }
    });

    function showMessage(text, type) {
        messageDiv.textContent = text;
        messageDiv.className = `message ${type}`;
        messageDiv.style.display = 'block';
        
        // 3秒后自动隐藏错误消息
        if (type === 'error') {
            setTimeout(() => {
                messageDiv.style.display = 'none';
            }, 3000);
        }
    }
});
