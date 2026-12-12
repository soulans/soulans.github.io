// 主页面脚本
document.addEventListener('DOMContentLoaded', () => {
    // 添加购物车按钮事件
    const addCartButtons = document.querySelectorAll('.btn-add-cart');
    addCartButtons.forEach(button => {
        button.addEventListener('click', function() {
            const productCard = this.closest('.product-card');
            const productName = productCard.querySelector('h3').textContent;
            const productPrice = productCard.querySelector('.price').textContent;
            
            // 添加到购物车
            Cart.addItem({
                name: productName,
                price: parseFloat(productPrice.replace('¥', '')),
                quantity: 1
            });
            
            // 显示提示
            alert('已添加到购物车！');
        });
    });
});

// 购物车管理
const Cart = {
    getItems() {
        const cartStr = localStorage.getItem('cart');
        return cartStr ? JSON.parse(cartStr) : [];
    },
    
    addItem(item) {
        const items = this.getItems();
        const existingItem = items.find(i => i.name === item.name);
        
        if (existingItem) {
            existingItem.quantity += 1;
        } else {
            items.push(item);
        }
        
        localStorage.setItem('cart', JSON.stringify(items));
    },
    
    removeItem(itemName) {
        let items = this.getItems();
        items = items.filter(i => i.name !== itemName);
        localStorage.setItem('cart', JSON.stringify(items));
    },
    
    updateQuantity(itemName, quantity) {
        const items = this.getItems();
        const item = items.find(i => i.name === itemName);
        if (item) {
            item.quantity = quantity;
            localStorage.setItem('cart', JSON.stringify(items));
        }
    },
    
    clear() {
        localStorage.removeItem('cart');
    },
    
    getTotal() {
        const items = this.getItems();
        return items.reduce((total, item) => total + (item.price * item.quantity), 0);
    }
};
