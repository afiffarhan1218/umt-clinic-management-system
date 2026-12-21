/* Home Page Queue Monitor */
let currentQueue = 104;

function refreshLiveQueue() {
    currentQueue += 1;
    const waiting = Math.floor(Math.random() * 5) + 2;
    const queueEl = document.getElementById('queue-number');
    const waitEl = document.getElementById('wait-time');
    const countEl = document.getElementById('waiting-count');

    if (queueEl) queueEl.textContent = `A-${currentQueue}`;
    if (waitEl) waitEl.textContent = `${waiting * 3} min`;
    if (countEl) countEl.textContent = `${waiting} patients waiting`;
}