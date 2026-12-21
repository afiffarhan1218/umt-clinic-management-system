/* Services Category Filter */
function filterServices(category, buttonEl) {
    const cards = document.querySelectorAll('.service-item');
    const buttons = document.querySelectorAll('.filter-btn');

    buttons.forEach(btn => btn.classList.remove('active'));
    if (buttonEl) buttonEl.classList.add('active');

    cards.forEach(card => {
        const match = category === 'all' || card.dataset.category === category;
        card.classList.toggle('d-none', !match);
    });
}