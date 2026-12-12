// 商品详情页脚本 - 使用本地图片
const productData = {
    1: { name: '温暖冬季外套', price: 89, category: 'winter', image: 'images/温暖冬季外套.webp' },
    2: { name: '萌系连帽卫衣', price: 68, category: 'winter', image: 'images/萌系连帽卫衣.webp' },
    3: { name: '防水透气雨衣', price: 56, category: 'raincoat', image: 'images/防水透气雨衣.webp' },
    4: { name: '夏日清凉T恤', price: 45, category: 'summer', image: 'images/夏日清凉T恤.webp' },
    5: { name: '可爱公主裙', price: 78, category: 'costume', image: 'images/可爱公主裙.webp' },
    6: { name: '帅气牛仔外套', price: 95, category: 'winter', image: 'images/帅气牛仔外套.webp' },
    7: { name: '运动休闲套装', price: 88, category: 'summer', image: 'images/运动休闲套装.webp' },
    8: { name: '圣诞节装扮', price: 66, category: 'costume', image: 'images/圣诞节装扮.webp' },
    9: { name: '保暖羽绒服', price: 128, category: 'winter', image: 'images/保暖羽绒服.webp' },
    10: { name: '透气网眼背心', price: 38, category: 'summer', image: 'images/透气网眼背心.webp' },
    11: { name: '时尚雨披', price: 52, category: 'raincoat', image: 'images/时尚雨披.webp' },
    12: { name: '超人造型服', price: 72, category: 'costume', image: 'images/超人造型服.webp' }
};

let currentProduct = null;

document.addEventListener('DOMContentLoaded', () => {
    // 从URL获取商品ID
    const urlParams = new URLSearchParams(window.location.search);
    const productId = urlParams.get('id') || '1';
    
    loadProduct(productId);
    
    // 标签页切换
    const tabBtns = document.querySelectorAll('.tab-btn');
    tabBtns.forEach(btn => {
        btn.addEventListener('click', function() {
            tabBtns.forEach(b => b.classList.remove('active'));
            document.querySelectorAll('.detail-tab-content').forEach(t => t.classList.remove('active'));
            
            this.classList.add('active');
            const tabName = this.getAttribute('data-tab');
            document.getElementById(tabName + 'Tab').classList.add('active');
        });
    });
    
    // 尺码选择
    const sizeBtns = document.querySelectorAll('.size-btn');
    sizeBtns.forEach(btn => {
        btn.addEventListener('click', function() {
            sizeBtns.forEach(b => b.classList.remove('active'));
            this.classList.add('active');
        });
    });
    
    // 颜色选择
    const colorBtns = document.querySelectorAll('.color-btn');
    colorBtns.forEach(btn => {
        btn.addEventListener('click', function() {
            colorBtns.forEach(b => b.classList.remove('active'));
            this.classList.add('active');
        });
    });
    
    // 缩略图切换
    const thumbnails = document.querySelectorAll('.thumbnail');
    thumbnails.forEach((thumb, index) => {
        thumb.addEventListener('click', function() {
            thumbnails.forEach(t => t.classList.remove('active'));
            this.classList.add('active');
            document.getElementById('mainImage').src = this.src;
        });
    });
});

function loadProduct(productId) {
    currentProduct = productData[productId];
    
    if (!currentProduct) {
        alert('商品不存在');
        window.location.href = 'products.html';
        return;
    }
    
    // 更新页面内容
    document.getElementById('productName').textContent = currentProduct.name;
    document.getElementById('breadcrumbName').textContent = currentProduct.name;
    document.getElementById('productPrice').textContent = `¥${currentProduct.price.toFixed(2)}`;
    
    // 设置图片
    const mainImage = document.getElementById('mainImage');
    mainImage.src = currentProduct.image;
    mainImage.alt = currentProduct.name;
    
    const thumbnails = document.querySelectorAll('.thumbnail');
    thumbnails.forEach((thumb, index) => {
        thumb.src = currentProduct.image;
        thumb.alt = `${currentProduct.name} - 图片${index + 1}`;
    });
}

function changeQuantity(delta) {
    const quantityInput = document.getElementById('quantity');
    let currentValue = parseInt(quantityInput.value);
    let newValue = currentValue + delta;
    
    if (newValue < 1) newValue = 1;
    if (newValue > 99) newValue = 99;
    
    quantityInput.value = newValue;
}

function addToCartDetail() {
    if (!currentProduct) return;
    
    const quantity = parseInt(document.getElementById('quantity').value);
    const selectedSize = document.querySelector('.size-btn.active').textContent;
    const selectedColor = document.querySelector('.color-btn.active').textContent;
    
    Cart.addItem({
        name: `${currentProduct.name} (${selectedSize}/${selectedColor})`,
        price: currentProduct.price,
        quantity: quantity
    });
    
    alert(`已添加 ${quantity} 件商品到购物车！`);
}

function buyNow() {
    if (!Auth.isLoggedIn()) {
        alert('请先登录！');
        window.location.href = 'login.html';
        return;
    }
    
    addToCartDetail();
    window.location.href = 'cart.html';
}
