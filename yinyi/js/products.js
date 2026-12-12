// 商品数据 - 使用本地图片
const products = [
    { id: 1, name: '温暖冬季外套', price: 89, category: 'winter', image: 'images/温暖冬季外套.webp' },
    { id: 2, name: '萌系连帽卫衣', price: 68, category: 'winter', image: 'images/萌系连帽卫衣.webp' },
    { id: 3, name: '防水透气雨衣', price: 56, category: 'raincoat', image: 'images/防水透气雨衣.webp' },
    { id: 4, name: '夏日清凉T恤', price: 45, category: 'summer', image: 'images/夏日清凉T恤.webp' },
    { id: 5, name: '可爱公主裙', price: 78, category: 'costume', image: 'images/可爱公主裙.webp' },
    { id: 6, name: '帅气牛仔外套', price: 95, category: 'winter', image: 'images/帅气牛仔外套.webp' },
    { id: 7, name: '运动休闲套装', price: 88, category: 'summer', image: 'images/运动休闲套装.webp' },
    { id: 8, name: '圣诞节装扮', price: 66, category: 'costume', image: 'images/圣诞节装扮.webp' },
    { id: 9, name: '保暖羽绒服', price: 128, category: 'winter', image: 'images/保暖羽绒服.webp' },
    { id: 10, name: '透气网眼背心', price: 38, category: 'summer', image: 'images/透气网眼背心.webp' },
    { id: 11, name: '时尚雨披', price: 52, category: 'raincoat', image: 'images/时尚雨披.webp' },
    { id: 12, name: '超人造型服', price: 72, category: 'costume', image: 'images/超人造型服.webp' }
];

let currentProducts = [...products];

document.addEventListener('DOMContentLoaded', () => {
    displayProducts(currentProducts);
    
    // 分类筛选
    document.getElementById('categoryFilter').addEventListener('change', filterProducts);
    
    // 排序
    document.getElementById('sortFilter').addEventListener('change', sortProducts);
});

function displayProducts(productsToShow) {
    const productList = document.getElementById('productList');
    productList.innerHTML = '';
    
    productsToShow.forEach(product => {
        const productCard = document.createElement('div');
        productCard.className = 'product-card';
        productCard.innerHTML = `
            <img src="${product.image}" alt="${product.name}" onclick="viewProduct(${product.id})" style="cursor: pointer;">
            <h3 onclick="viewProduct(${product.id})" style="cursor: pointer;">${product.name}</h3>
            <p class="price">¥${product.price.toFixed(2)}</p>
            <button class="btn-add-cart" onclick="addToCart(${product.id})">加入购物车</button>
        `;
        productList.appendChild(productCard);
    });
}

function filterProducts() {
    const category = document.getElementById('categoryFilter').value;
    
    if (category === 'all') {
        currentProducts = [...products];
    } else {
        currentProducts = products.filter(p => p.category === category);
    }
    
    sortProducts();
}

function sortProducts() {
    const sortType = document.getElementById('sortFilter').value;
    
    switch(sortType) {
        case 'price-low':
            currentProducts.sort((a, b) => a.price - b.price);
            break;
        case 'price-high':
            currentProducts.sort((a, b) => b.price - a.price);
            break;
        default:
            currentProducts.sort((a, b) => a.id - b.id);
    }
    
    displayProducts(currentProducts);
}

function addToCart(productId) {
    const product = products.find(p => p.id === productId);
    if (product) {
        Cart.addItem({
            name: product.name,
            price: product.price,
            quantity: 1
        });
        alert('已添加到购物车！');
    }
}

function viewProduct(productId) {
    window.location.href = `product-detail.html?id=${productId}`;
}
