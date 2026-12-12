// 帮助中心页面脚本
document.addEventListener('DOMContentLoaded', () => {
    showCategory('all');
});

function toggleAnswer(element) {
    const faqItem = element.parentElement;
    const answer = faqItem.querySelector('.faq-answer');
    const icon = element.querySelector('.toggle-icon');
    
    if (answer.style.display === 'block') {
        answer.style.display = 'none';
        icon.textContent = '▼';
        faqItem.classList.remove('active');
    } else {
        answer.style.display = 'block';
        icon.textContent = '▲';
        faqItem.classList.add('active');
    }
}

function showCategory(category) {
    const sections = document.querySelectorAll('.help-category-section');
    const buttons = document.querySelectorAll('.help-cat-btn');
    
    buttons.forEach(btn => {
        btn.classList.remove('active');
        if ((category === 'all' && btn.textContent === '全部') || 
            btn.getAttribute('onclick').includes(category)) {
            btn.classList.add('active');
        }
    });
    
    sections.forEach(section => {
        if (category === 'all') {
            section.style.display = 'block';
        } else {
            const sectionCategory = section.getAttribute('data-category');
            section.style.display = sectionCategory === category ? 'block' : 'none';
        }
    });
}

function searchHelp() {
    const searchTerm = document.getElementById('helpSearch').value.toLowerCase();
    const faqItems = document.querySelectorAll('.faq-item');
    let hasResults = false;
    
    if (searchTerm === '') {
        faqItems.forEach(item => item.style.display = 'block');
        document.querySelectorAll('.help-category-section').forEach(section => {
            section.style.display = 'block';
        });
        return;
    }
    
    faqItems.forEach(item => {
        const question = item.querySelector('.faq-question span').textContent.toLowerCase();
        const answer = item.querySelector('.faq-answer p').textContent.toLowerCase();
        
        if (question.includes(searchTerm) || answer.includes(searchTerm)) {
            item.style.display = 'block';
            item.parentElement.parentElement.style.display = 'block';
            hasResults = true;
        } else {
            item.style.display = 'none';
        }
    });
    
    document.querySelectorAll('.help-category-section').forEach(section => {
        const visibleItems = section.querySelectorAll('.faq-item[style="display: block;"]');
        if (visibleItems.length === 0) {
            section.style.display = 'none';
        }
    });
    
    if (!hasResults) {
        alert('没有找到相关内容，请尝试其他关键词或联系客服。');
    }
}
