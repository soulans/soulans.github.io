// 联系我们页面脚本
document.addEventListener('DOMContentLoaded', () => {
    const contactForm = document.getElementById('contactForm');
    const messageDiv = document.getElementById('contactMessage');

    // 如果用户已登录，自动填充邮箱
    if (Auth.isLoggedIn()) {
        const user = Auth.getCurrentUser();
        document.getElementById('email').value = user.email;
    }

    contactForm.addEventListener('submit', (e) => {
        e.preventDefault();
        
        const name = document.getElementById('name').value.trim();
        const email = document.getElementById('email').value.trim();
        const subject = document.getElementById('subject').value.trim();
        const message = document.getElementById('message').value.trim();

        if (!name || !email || !subject || !message) {
            showMessage('请填写所有字段', 'error');
            return;
        }

        // 模拟发送留言
        showMessage('留言发送成功！我们会尽快回复您。', 'success');
        
        // 清空表单
        setTimeout(() => {
            contactForm.reset();
            messageDiv.style.display = 'none';
        }, 3000);
    });

    function showMessage(text, type) {
        messageDiv.textContent = text;
        messageDiv.className = `message ${type}`;
        messageDiv.style.display = 'block';
    }
});
