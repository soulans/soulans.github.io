// 订单页面脚本
document.addEventListener('DOMContentLoaded', () => {
    // 检查登录状态
    if (!Auth.isLoggedIn()) {
        alert('请先登录！');
        window.location.href = 'login.html';
        return;
    }

    loadOrders();
    
    // 筛选按钮事件
    const filterBtns = document.querySelectorAll('.filter-btn');
    filterBtns.forEach(btn => {
        btn.addEventListener('click', function() {
            filterBtns.forEach(b => b.classList.remove('active'));
            this.classList.add('active');
            const status = this.getAttribute('data-status');
            filterOrders(status);
        });
    });
});

// 订单管理
const Orders = {
    getOrders() {
        const user = Auth.getCurrentUser();
        if (!user) return [];
        
        const ordersStr = localStorage.getItem(`orders_${user.username}`);
        return ordersStr ? JSON.parse(ordersStr) : [];
    },
    
    addOrder(order) {
        const user = Auth.getCurrentUser();
        if (!user) return;
        
        const orders = this.getOrders();
        orders.unshift(order);
        localStorage.setItem(`orders_${user.username}`, JSON.stringify(orders));
    },
    
    updateOrderStatus(orderId, newStatus) {
        const user = Auth.getCurrentUser();
        if (!user) return;
        
        const orders = this.getOrders();
        const order = orders.find(o => o.id === orderId);
        if (order) {
            order.status = newStatus;
            localStorage.setItem(`orders_${user.username}`, JSON.stringify(orders));
        }
    }
};

function loadOrders() {
    const orders = Orders.getOrders();
    displayOrders(orders);
}

function displayOrders(orders) {
    const container = document.getElementById('ordersContainer');
    const emptyDiv = document.getElementById('emptyOrders');
    
    if (orders.length === 0) {
        container.innerHTML = '';
        emptyDiv.style.display = 'block';
        return;
    }
    
    emptyDiv.style.display = 'none';
    container.innerHTML = '';
    
    orders.forEach(order => {
        const orderCard = document.createElement('div');
        orderCard.className = 'order-card';
        
        const statusText = getStatusText(order.status);
        const statusClass = `status-${order.status}`;
        
        let itemsHtml = order.items.map(item => `
            <div class="order-item">
                <span>${item.name}</span>
                <span>x${item.quantity}</span>
                <span>¥${(item.price * item.quantity).toFixed(2)}</span>
            </div>
        `).join('');
        
        orderCard.innerHTML = `
            <div class="order-header">
                <div class="order-info">
                    <span class="order-id">订单号：${order.id}</span>
                    <span class="order-date">${order.date}</span>
                </div>
                <span class="order-status ${statusClass}">${statusText}</span>
            </div>
            <div class="order-items">${itemsHtml}</div>
            <div class="order-footer">
                <div class="order-address"><strong>收货地址：</strong>${order.address}</div>
                <div class="order-total">
                    <span>订单总额：</span>
                    <span class="total-price">¥${order.total.toFixed(2)}</span>
                </div>
            </div>
            <div class="order-actions">
                ${getOrderActions(order.status, order.id)}
            </div>
        `;
        
        container.appendChild(orderCard);
    });
}

function getOrderActions(status, orderId) {
    switch(status) {
        case 'pending':
            return `
                <button class="btn-action btn-pay" onclick="payOrder('${orderId}')">立即付款</button>
                <button class="btn-action btn-cancel" onclick="cancelOrder('${orderId}')">取消订单</button>
            `;
        case 'paid':
            return `<button class="btn-action" onclick="alert('商家正在准备发货中...')">催发货</button>`;
        case 'shipped':
            return `
                <button class="btn-action btn-primary" onclick="confirmReceipt('${orderId}')">确认收货</button>
                <button class="btn-action" onclick="alert('物流信息：商品正在配送中')">查看物流</button>
            `;
        case 'completed':
            return `
                <button class="btn-action" onclick="alert('评价功能开发中...')">评价</button>
                <button class="btn-action" onclick="alert('再次购买功能开发中...')">再次购买</button>
            `;
        case 'cancelled':
            return `<button class="btn-action" onclick="deleteOrder('${orderId}')">删除订单</button>`;
        default:
            return '';
    }
}

function payOrder(orderId) {
    if (confirm('确认支付订单吗？\n（演示版本，实际不会扣款）')) {
        Orders.updateOrderStatus(orderId, 'paid');
        alert('支付成功！订单状态已更新为"待发货"');
        loadOrders();
    }
}

function cancelOrder(orderId) {
    if (confirm('确定要取消这个订单吗？')) {
        Orders.updateOrderStatus(orderId, 'cancelled');
        alert('订单已取消');
        loadOrders();
    }
}

function confirmReceipt(orderId) {
    if (confirm('确认已收到商品吗？')) {
        Orders.updateOrderStatus(orderId, 'completed');
        alert('确认收货成功！感谢您的购买。');
        loadOrders();
    }
}

function deleteOrder(orderId) {
    if (confirm('确定要删除这个订单吗？删除后无法恢复。')) {
        const user = Auth.getCurrentUser();
        if (!user) return;
        
        let orders = Orders.getOrders();
        orders = orders.filter(o => o.id !== orderId);
        localStorage.setItem(`orders_${user.username}`, JSON.stringify(orders));
        
        alert('订单已删除');
        loadOrders();
    }
}

function getStatusText(status) {
    const statusMap = {
        'pending': '待付款',
        'paid': '待发货',
        'shipped': '待收货',
        'completed': '已完成',
        'cancelled': '已取消'
    };
    return statusMap[status] || '未知状态';
}

function filterOrders(status) {
    const allOrders = Orders.getOrders();
    const filtered = status === 'all' ? allOrders : allOrders.filter(o => o.status === status);
    displayOrders(filtered);
}
