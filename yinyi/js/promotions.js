// 优惠活动页面脚本
document.addEventListener('DOMContentLoaded', () => {
    startCountdown();
});

// 倒计时功能
function startCountdown() {
    const endTime = new Date().getTime() + (12 * 60 * 60 * 1000) + (34 * 60 * 1000) + (56 * 1000);
    
    const timer = setInterval(() => {
        const now = new Date().getTime();
        const distance = endTime - now;
        
        if (distance < 0) {
            clearInterval(timer);
            document.getElementById('hours').textContent = '00';
            document.getElementById('minutes').textContent = '00';
            document.getElementById('seconds').textContent = '00';
            return;
        }
        
        const hours = Math.floor((distance % (1000 * 60 * 60 * 24)) / (1000 * 60 * 60));
        const minutes = Math.floor((distance % (1000 * 60 * 60)) / (1000 * 60));
        const seconds = Math.floor((distance % (1000 * 60)) / 1000);
        
        document.getElementById('hours').textContent = String(hours).padStart(2, '0');
        document.getElementById('minutes').textContent = String(minutes).padStart(2, '0');
        document.getElementById('seconds').textContent = String(seconds).padStart(2, '0');
    }, 1000);
}

function quickBuy(productId) {
    if (!Auth.isLoggedIn()) {
        alert('请先登录！');
        window.location.href = 'login.html';
        return;
    }
    
    // 根据productId添加对应的商品到购物车
    const products = {
        1: { name: '温暖冬季外套', price: 44.50 },
        2: { name: '萌系连帽卫衣', price: 40.80 },
        3: { name: '防水透气雨衣', price: 39.20 }
    };
    
    const product = products[productId];
    if (product) {
        Cart.addItem({
            name: product.name,
            price: product.price,
            quantity: 1
        });
    }
    
    alert('商品已加入购物车！\n限时优惠，赶快结算吧！');
    window.location.href = 'cart.html';
}

function receiveCoupon(couponName) {
    if (!Auth.isLoggedIn()) {
        alert('请先登录后再领取优惠券！');
        window.location.href = 'login.html';
        return;
    }
    
    const user = Auth.getCurrentUser();
    const couponsKey = `coupons_${user.username}`;
    let coupons = JSON.parse(localStorage.getItem(couponsKey) || '[]');
    
    if (coupons.includes(couponName)) {
        alert('您已经领取过这张优惠券了！');
        return;
    }
    
    coupons.push(couponName);
    localStorage.setItem(couponsKey, JSON.stringify(coupons));
    
    alert(`恭喜您！成功领取【${couponName}】\n可在个人中心查看您的优惠券`);
}
