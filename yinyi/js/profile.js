// 个人中心页面脚本
document.addEventListener('DOMContentLoaded', () => {
    // 检查登录状态
    if (!Auth.isLoggedIn()) {
        alert('请先登录！');
        window.location.href = 'login.html';
        return;
    }

    const user = Auth.getCurrentUser();
    
    // 显示用户信息
    document.getElementById('profileUsername').textContent = user.username;
    document.getElementById('infoUsername').textContent = user.username;
    document.getElementById('infoEmail').textContent = user.email;
    document.getElementById('infoRegDate').textContent = user.regDate;

    // 标签页切换
    const navLinks = document.querySelectorAll('.profile-nav a');
    navLinks.forEach(link => {
        link.addEventListener('click', (e) => {
            e.preventDefault();
            
            // 移除所有active类
            navLinks.forEach(l => l.classList.remove('active'));
            document.querySelectorAll('.tab-content').forEach(t => t.classList.remove('active'));
            
            // 添加active类
            link.classList.add('active');
            const tabName = link.getAttribute('data-tab');
            document.getElementById(tabName + 'Tab').classList.add('active');
        });
    });

    // 修改密码表单
    const changePasswordForm = document.getElementById('changePasswordForm');
    if (changePasswordForm) {
        changePasswordForm.addEventListener('submit', (e) => {
            e.preventDefault();
            alert('密码修改功能在演示版本中不可用');
        });
    }
});
