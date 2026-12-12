// 购物车页面脚本
document.addEventListener('DOMContentLoaded', () => {
    displayCart();
});

function displayCart() {
    const cartItems = Cart.getItems();
    const emptyCart = document.getElementById('emptyCart');
    const cartItemsDiv = document.getElementById('cartItems');
    const cartTableBody = document.getElementById('cartTableBody');

    if (cartItems.length === 0) {
        emptyCart.style.display = 'block';
        cartItemsDiv.style.display = 'none';
    } else {
        emptyCart.style.display = 'none';
        cartItemsDiv.style.display = 'block';
        
        cartTableBody.innerHTML = '';
        
        cartItems.forEach(item => {
            const row = document.createElement('tr');
            row.innerHTML = `
                <td>${item.name}</td>
                <td>¥${item.price.toFixed(2)}</td>
                <td>
                    <button onclick="updateQuantity('${item.name}', ${item.quantity - 1})">-</button>
                    <span style="margin: 0 1rem;">${item.quantity}</span>
                    <button onclick="updateQuantity('${item.name}', ${item.quantity + 1})">+</button>
                </td>
                <td>¥${(item.price * item.quantity).toFixed(2)}</td>
                <td>
                    <button onclick="removeItem('${item.name}')" style="color: red; cursor: pointer; border: none; background: none;">删除</button>
                </td>
            `;
            cartTableBody.appendChild(row);
        });
        
        updateTotal();
    }
}

function updateQuantity(itemName, newQuantity) {
    if (newQuantity <= 0) {
        removeItem(itemName);
    } else {
        Cart.updateQuantity(itemName, newQuantity);
        displayCart();
    }
}

function removeItem(itemName) {
    if (confirm('确定要删除这个商品吗？')) {
        Cart.removeItem(itemName);
        displayCart();
    }
}

function updateTotal() {
    const total = Cart.getTotal();
    document.getElementById('totalPrice').textContent = `¥${total.toFixed(2)}`;
    document.getElementById('finalPrice').textContent = `¥${total.toFixed(2)}`;
}

function checkout() {
    if (!Auth.isLoggedIn()) {
        alert('请先登录！');
        window.location.href = 'login.html';
        return;
    }
    
    const cartItems = Cart.getItems();
    const total = Cart.getTotal();
    
    if (total <= 0 || cartItems.length === 0) {
        alert('购物车是空的，请先添加商品！');
        return;
    }
    
    // 创建订单
    const user = Auth.getCurrentUser();
    const ordersKey = `orders_${user.username}`;
    let orders = JSON.parse(localStorage.getItem(ordersKey) || '[]');
    
    const newOrder = {
        id: `ORD${Date.now()}`,
        date: new Date().toLocaleDateString('zh-CN'),
        status: 'pending',
        items: cartItems.map(item => ({
            name: item.name,
            price: item.price,
            quantity: item.quantity
        })),
        total: total,
        address: '北京市朝阳区宠物大街123号' // 默认地址
    };
    
    orders.unshift(newOrder); // 添加到订单列表开头
    localStorage.setItem(ordersKey, JSON.stringify(orders));
    
    // 显示成功消息
    alert(`订单创建成功！\n订单号：${newOrder.id}\n订单总额：¥${total.toFixed(2)}\n\n您可以在"我的订单"页面查看订单详情。\n\n（这是演示版本，实际不会扣款）`);
    
    // 清空购物车
    Cart.clear();
    displayCart();
    
    // 询问是否跳转到订单页面
    if (confirm('是否前往"我的订单"页面查看？')) {
        window.location.href = 'orders.html';
    }
}
